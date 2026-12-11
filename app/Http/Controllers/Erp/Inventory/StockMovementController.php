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

        return Inertia::render('erp/inventory/movements/create', [
            'direction' => $direction,
            'occurredAt' => now()->format('Y-m-d\TH:i'),
            'locations' => StorageLocation::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'options' => $products->orderBy('name')->orderBy('id')->get(['id', 'name', 'sku'])
                ->map(fn (Product $product): array => ['id' => $product->id, 'name' => "$product->sku · $product->name"]),
            'suppliers' => $direction === StockMovement::TYPE_RECEIPT ? Supplier::query()->orderBy('name')->orderBy('id')->get(['id', 'name']) : [],
            'people' => User::query()->orderBy('name')->orderBy('id')->get(['id', 'name']),
            'responsibleId' => $request->user()->id,
        ]);
    }

    public function store(StockMovementRequest $request, IssueStock $issueStock): RedirectResponse
    {
        $data = $request->validated();
        $receipt = $request->route('direction') === StockMovement::TYPE_RECEIPT;

        try {
            DB::transaction(function () use ($data, $receipt, $request, $issueStock): void {
                $location = StorageLocation::query()->where('is_active', true)->sharedLock()->find((int) $data['storage_location_id']);

                if ($location === null) {
                    throw ValidationException::withMessages(['storage_location_id' => 'This location is unavailable.']);
                }

                $product = Product::query()->where('is_active', true)->lockForUpdate()->find($data['product_id']);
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

                if (! $receipt) {
                    $issueStock->handle($product, $quantity, [...$attributes, 'requester_id' => (int) $data['requester_id']]);

                    return;
                }

                if (Supplier::query()->sharedLock()->find($data['supplier_id']) === null) {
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
}
