<?php

declare(strict_types=1);

namespace App\Actions\Erp;

use App\Models\Product;
use App\Models\StockMovement;
use Carbon\CarbonInterface;
use DomainException;
use Illuminate\Support\Facades\DB;

final class IssueStock
{
    /**
     * Allocate stock inside the transaction that locked the product.
     *
     * @param  array{storage_location_id: int, created_by_id: int, responsible_id: int, requester_id: int, occurred_at: CarbonInterface, notes: ?string}  $attributes
     */
    public function handle(Product $product, int $quantity, array $attributes): void
    {
        $date = $attributes['occurred_at'];
        $ledger = $product->stockMovements()->toBase()
            ->where('stock_movements.storage_location_id', $attributes['storage_location_id'])
            ->select('stock_movements.product_batch_id', 'stock_movements.quantity_milliunits', 'stock_movements.occurred_at')
            ->selectRaw('SUM(stock_movements.quantity_milliunits) OVER (
                PARTITION BY stock_movements.product_batch_id
                ORDER BY stock_movements.occurred_at, stock_movements.id ROWS UNBOUNDED PRECEDING
            ) AS running_balance');

        $batches = DB::query()->fromSub($ledger, 'ledger')
            ->select('product_batch_id')
            ->selectRaw('MIN(CASE WHEN quantity_milliunits > 0 THEN occurred_at END) AS first_intake')
            ->selectRaw('SUM(CASE WHEN occurred_at <= ? THEN quantity_milliunits ELSE 0 END) AS balance_at_issue', [$date])
            ->selectRaw('MIN(CASE WHEN occurred_at > ? THEN running_balance END) AS lowest_later_balance', [$date])
            ->groupBy('product_batch_id')
            ->havingRaw('SUM(CASE WHEN occurred_at <= ? THEN quantity_milliunits ELSE 0 END) > 0', [$date])
            ->orderBy('first_intake')->orderBy('product_batch_id')
            ->get();

        foreach ($batches as $batch) {
            $available = (int) $batch->balance_at_issue;
            if ($batch->lowest_later_balance !== null) {
                $available = min($available, (int) $batch->lowest_later_balance);
            }

            if ($available <= 0) {
                continue;
            }

            $allocated = min($quantity, $available);
            StockMovement::query()->create([
                ...$attributes,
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
}
