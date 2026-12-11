<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\Inventory;

use App\Actions\Erp\IssueStock;
use App\Concerns\Erp\ErpResourceResponses;
use App\Events\ErpDataChanged;
use App\Http\Requests\Erp\DataTableRequest;
use App\Http\Requests\Erp\Inventory\StockMovementRequest;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StorageLocation;
use App\Models\Supplier;
use App\Models\User;
use DomainException;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use InertiaUI\Modal\Modal;

final class StockMovementController extends Controller
{
    use ErpResourceResponses;

    public function index(DataTableRequest $request): Response
    {
        return Inertia::render('erp/inventory/movements/index', [
            'table' => Inertia::live(function () use ($request): array {
                $rows = StockMovement::query()->toBase()
                    ->join('product_batches', 'stock_movements.product_batch_id', '=', 'product_batches.id')
                    ->join('products', 'product_batches.product_id', '=', 'products.id')
                    ->join('storage_locations', 'stock_movements.storage_location_id', '=', 'storage_locations.id')
                    ->select('stock_movements.id', 'stock_movements.type', 'stock_movements.occurred_at', 'product_batches.code as batch', 'products.name as product', 'storage_locations.name as location')
                    ->selectRaw('stock_movements.quantity_milliunits / 1000.0 AS quantity');
                $table = $request->tableQuery();
                $page = $table->paginate(DB::query()->fromSub($rows, 'movements'), [
                    'occurred_at' => 'date', 'type' => 'select', 'batch' => 'text',
                    'product' => 'text', 'location' => 'text', 'quantity' => 'number',
                ], ['product', 'batch', 'location'], 'occurred_at', true);

                return $table->response($page);
            }, on: new ErpDataChanged('movements')),
        ]);
    }

    public function create(Request $request): Response
    {
        $direction = $request->route('direction');
        $products = Product::query()->where('is_active', true);

        if ($direction === StockMovement::TYPE_ISSUE) {
            $products->whereHas('stockMovements', fn ($query) => $query->select('stock_movements.storage_location_id')
                ->whereHas('storageLocation', fn ($locations) => $locations->withoutTrashed()->where('is_active', true))
                ->groupBy('stock_movements.storage_location_id')->havingRaw('SUM(stock_movements.quantity_milliunits) > 0'));
        }

        $return = $direction === StockMovement::TYPE_RETURN;
        if ($return) {
            $products->whereIn('products.id', $this->returnableIssues()->select('product_batches.product_id'));
        }

        return Inertia::render('erp/inventory/movements/create', [
            'direction' => $direction,
            'occurredAt' => now()->format('Y-m-d\TH:i'),
            'locations' => StorageLocation::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'options' => $products->orderBy('name')->orderBy('id')->get(['id', 'name', 'sku'])
                ->map(fn (Product $product): array => ['id' => $product->id, 'name' => "$product->sku · $product->name"]),
            'suppliers' => $direction === StockMovement::TYPE_RECEIPT ? Supplier::query()->orderBy('name')->orderBy('id')->get(['id', 'name']) : [],
            'people' => User::query()->orderBy('name')->orderBy('id')->get(['id', 'name']),
            'responsibleId' => $request->user()->id,
            ...($return ? ['originalIssues' => fn (): array => $this->originalIssues($request->integer('product_id'))] : []),
        ]);
    }

    public function store(StockMovementRequest $request, IssueStock $issueStock): RedirectResponse
    {
        $data = $request->validated();
        $direction = $request->route('direction');

        try {
            DB::transaction(function () use ($data, $direction, $request, $issueStock): void {
                $original = $direction === StockMovement::TYPE_RETURN
                    ? StockMovement::query()->with('productBatch')->where('type', StockMovement::TYPE_ISSUE)->findOrFail((int) $data['return_of_id'])
                    : null;
                $locationId = $original->storage_location_id ?? (int) $data['storage_location_id'];
                $location = StorageLocation::query()->where('is_active', true)->sharedLock()->find($locationId);

                if ($location === null) {
                    throw ValidationException::withMessages([
                        $original ? 'return_of_id' : 'storage_location_id' => 'This location is unavailable.',
                    ]);
                }

                $product = Product::query()->where('is_active', true)->lockForUpdate()->find((int) $data['product_id']);
                if ($product === null) {
                    throw ValidationException::withMessages(['product_id' => 'This product is unavailable.']);
                }

                $quantity = (int) $data['quantity_milliunits'];
                $attributes = [
                    'storage_location_id' => $location->id,
                    'created_by_id' => $request->user()->id,
                    'responsible_id' => (int) $data['responsible_id'],
                    'occurred_at' => Carbon::createFromFormat('Y-m-d\TH:i', $data['occurred_at'])->startOfMinute(),
                    'notes' => $data['notes'] ?? null,
                ];

                if ($original !== null) {
                    if ($original->productBatch->product_id !== $product->id) {
                        throw ValidationException::withMessages(['return_of_id' => 'The original issue must match the selected product.']);
                    }

                    if ($attributes['occurred_at']->lt($original->occurred_at)) {
                        throw ValidationException::withMessages(['occurred_at' => 'The return cannot predate the original issue.']);
                    }

                    $original->productBatch->stockMovements()->create([
                        ...$attributes,
                        'type' => StockMovement::TYPE_RETURN,
                        'return_of_id' => $original->id,
                        'requester_id' => $data['requester_id'],
                        'quantity_milliunits' => $quantity,
                    ]);

                    return;
                }

                if ($direction === StockMovement::TYPE_ISSUE) {
                    $issueStock->handle($product, $quantity, [...$attributes, 'requester_id' => (int) $data['requester_id']]);

                    return;
                }

                if (Supplier::query()->sharedLock()->find((int) $data['supplier_id']) === null) {
                    throw ValidationException::withMessages(['supplier_id' => 'This supplier is unavailable.']);
                }

                $batch = $product->batches()->create([
                    'supplier_lot_code' => $data['supplier_lot_code'] ?? null,
                    'expires_on' => $data['expires_on'] ?? null,
                ]);
                $batch->stockMovements()->create([
                    ...$attributes,
                    'type' => StockMovement::TYPE_RECEIPT,
                    'quantity_milliunits' => $quantity,
                    'cost_cents' => $data['cost_cents'] ?? null,
                    'supplier_id' => $data['supplier_id'],
                    'external_reference' => $data['external_reference'] ?? null,
                ]);
            }, attempts: 3);
        } catch (DomainException $exception) {
            throw ValidationException::withMessages(['quantity_milliunits' => $exception->getMessage()]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Stock movement recorded.')]);

        return to_route(match (true) {
            $request->user()->can('stock-movement.index') => 'erp.inventory.movements.index',
            $request->user()->can('product.index') => 'erp.inventory.index',
            default => 'dashboard',
        });
    }

    public function show(Request $request, StockMovement $stockMovement): Modal|Response
    {
        $stockMovement->load(['productBatch.product', 'storageLocation', 'createdBy', 'supplier', 'responsible', 'requester', 'orderItem.order.supplier']);

        $order = $stockMovement->orderItem?->order;

        return $this->renderResource($request, 'erp/inventory/movements/show', 'erp.inventory.movements.index', 'stock-movement.index', [
            'title' => 'Stock movement',
            'details' => [
                'Product' => $stockMovement->productBatch->product->name,
                'Batch' => $stockMovement->productBatch->code,
                'Location' => $stockMovement->storageLocation->name,
                'Quantity' => $stockMovement->quantity_milliunits / 1000,
                'Type' => ucfirst($stockMovement->type),
                'Original movement' => $stockMovement->return_of_id,
                'Recorded by' => $stockMovement->createdBy?->name,
                'Responsible' => $stockMovement->responsible?->name,
                'Requester' => $stockMovement->requester?->name,
                'Supplier' => ($stockMovement->supplier ?? $order?->supplier)?->name,
                'Document / invoice' => $stockMovement->external_reference ?? $order?->external_reference,
                'Date and time' => ['date' => $stockMovement->occurred_at->toDateTimeString(), 'withTime' => true],
                'Notes' => $stockMovement->notes,
            ],
        ]);
    }

    private function returnableIssues(): Builder
    {
        $returned = StockMovement::query()->toBase()
            ->whereNotNull('return_of_id')
            ->select('return_of_id')->selectRaw('SUM(quantity_milliunits) AS quantity')
            ->groupBy('return_of_id');

        return StockMovement::query()->toBase()
            ->join('product_batches', 'stock_movements.product_batch_id', '=', 'product_batches.id')
            ->join('storage_locations', 'stock_movements.storage_location_id', '=', 'storage_locations.id')
            ->leftJoinSub($returned, 'returned', 'returned.return_of_id', 'stock_movements.id')
            ->where('stock_movements.type', StockMovement::TYPE_ISSUE)
            ->whereNull('storage_locations.deleted_at')->where('storage_locations.is_active', true)
            ->whereRaw('-stock_movements.quantity_milliunits > COALESCE(returned.quantity, 0)');
    }

    /** @return array{productId: int, rows: list<array{id: int, batch: string, location: string, occurredAt: string, remaining: float}>} */
    private function originalIssues(int $productId): array
    {
        $rows = $productId > 0 ? $this->returnableIssues()->where('product_batches.product_id', $productId)
            ->select('stock_movements.id', 'stock_movements.occurred_at', 'product_batches.code as batch', 'storage_locations.name as location')
            ->selectRaw('(-stock_movements.quantity_milliunits - COALESCE(returned.quantity, 0)) / 1000.0 AS remaining')
            ->orderByDesc('stock_movements.occurred_at')->orderByDesc('stock_movements.id')->get()
            ->map(fn ($issue): array => [
                'id' => (int) $issue->id,
                'batch' => (string) $issue->batch,
                'location' => (string) $issue->location,
                'occurredAt' => (string) $issue->occurred_at,
                'remaining' => (float) $issue->remaining,
            ])->all() : [];

        return ['productId' => $productId, 'rows' => array_values($rows)];
    }
}
