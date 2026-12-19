<?php

declare(strict_types=1);

namespace App\Actions\Erp;

use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StorageLocation;
use Carbon\CarbonInterface;
use DomainException;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

final class IssueStock
{
    /**
     * Allocate stock inside the transaction that locked the product.
     *
     * @param  array{storage_location_id?: int, order_item_id?: int, created_by_id: int, responsible_id: int, requester_id: int, occurred_at: CarbonInterface, notes: ?string}  $attributes
     */
    public function handle(Product $product, int $quantity, array $attributes): void
    {
        $batches = $this->available([$product->id], $attributes['occurred_at'], $attributes['storage_location_id'] ?? null)
            ->orderBy('first_intake')->orderBy('product_batch_id')->orderBy('storage_location_id')->get();

        foreach ($batches as $batch) {
            $allocated = min($quantity, (int) $batch->available);
            if ($allocated <= 0) {
                continue;
            }

            StockMovement::query()->create([
                ...$attributes,
                'storage_location_id' => $batch->storage_location_id,
                'product_batch_id' => $batch->product_batch_id,
                'type' => StockMovement::TYPE_ISSUE,
                'quantity_milliunits' => -$allocated,
            ]);

            $quantity -= $allocated;
            if ($quantity === 0) {
                return;
            }
        }

        throw new DomainException('This product has insufficient available stock at the selected location and date.');
    }

    /**
     * @param  list<int>  $productIds
     * @return array<int, int>
     */
    public function balances(array $productIds): array
    {
        if ($productIds === []) {
            return [];
        }

        return DB::query()->fromSub($this->available($productIds, now()), 'stock')->groupBy('product_id')
            ->select('product_id')->selectRaw('SUM(available) AS total')
            ->pluck('total', 'product_id')->map(fn ($total): int => (int) $total)->all();
    }

    /** @param  list<int>  $productIds */
    private function available(array $productIds, CarbonInterface $date, ?int $locationId = null): Builder
    {
        $ledger = StockMovement::query()->toBase()
            ->join('product_batches', 'product_batches.id', '=', 'stock_movements.product_batch_id')
            ->whereIn('product_batches.product_id', $productIds)
            ->whereIn('storage_location_id', StorageLocation::query()->select('id')->where('is_active', true))
            ->when($locationId, fn (Builder $query) => $query->where('storage_location_id', $locationId))
            ->select('product_id', 'storage_location_id', 'product_batch_id', 'quantity_milliunits', 'occurred_at')
            ->selectRaw('SUM(quantity_milliunits) OVER (
                PARTITION BY product_batch_id, storage_location_id
                ORDER BY occurred_at, stock_movements.id ROWS UNBOUNDED PRECEDING
            ) AS running_balance');

        $batches = DB::query()->fromSub($ledger, 'ledger')
            ->select('product_id', 'product_batch_id', 'storage_location_id')
            ->selectRaw('MIN(CASE WHEN quantity_milliunits > 0 THEN occurred_at END) AS first_intake')
            ->selectRaw('SUM(CASE WHEN occurred_at <= ? THEN quantity_milliunits ELSE 0 END) AS balance_at_issue', [$date])
            ->selectRaw('MIN(CASE WHEN occurred_at > ? THEN running_balance END) AS lowest_later_balance', [$date])
            ->groupBy('product_id', 'product_batch_id', 'storage_location_id');

        return DB::query()->fromSub($batches, 'batches')->select('batches.*')
            ->where('balance_at_issue', '>', 0)
            ->selectRaw('CASE WHEN lowest_later_balance < balance_at_issue THEN lowest_later_balance ELSE balance_at_issue END AS available');
    }
}
