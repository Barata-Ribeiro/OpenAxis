<?php

declare(strict_types=1);

namespace App\Actions\Erp;

use App\Models\StockMovement;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use stdClass;

final class InventoryCharts
{
    private const int PRODUCT_LIMIT = 8;

    private const int CATEGORY_LIMIT = 6;

    private const string RANKING = 'SUM(CASE WHEN stock_movements.type <> ? THEN ABS(stock_movements.quantity_milliunits) ELSE 0 END) DESC';

    /**
     * @param  list<int>  $categoryIds
     * @return array{categoryIds: list<int>, limit: int, rows: list<array{id: int, name: string, sku: string, unit: string, stock: float, inbound: float, outbound: float}>}
     */
    public function products(array $categoryIds): array
    {
        $products = $this->productLedger()
            ->join('unit_of_measures', 'products.unit_of_measure_id', '=', 'unit_of_measures.id')
            ->select('products.id', 'products.name', 'products.sku', 'unit_of_measures.code as unit')
            ->groupBy('products.id', 'products.name', 'products.sku', 'unit_of_measures.code');

        if ($categoryIds !== []) {
            $products->whereExists(fn (Builder $categories) => $categories->selectRaw('1')
                ->from('category_product')
                ->join('categories', 'categories.id', '=', 'category_product.category_id')
                ->whereColumn('category_product.product_id', 'products.id')
                ->whereNull('categories.deleted_at')
                ->whereIn('category_product.category_id', $categoryIds));
        }

        $rows = $this->withVolumes($products)
            ->orderByRaw(self::RANKING, [StockMovement::TYPE_OPENING])
            ->orderBy('products.id')->limit(self::PRODUCT_LIMIT)->get()
            ->map(fn (stdClass $row): array => [
                'id' => (int) $row->id,
                'name' => (string) $row->name,
                'sku' => (string) $row->sku,
                'unit' => (string) $row->unit,
                'stock' => (int) $row->stock / 1000.0,
                ...$this->volumes($row),
            ])->all();

        return ['categoryIds' => $categoryIds, 'limit' => self::PRODUCT_LIMIT, 'rows' => array_values($rows)];
    }

    /** @return array{limit: int, rows: list<array{id: int, name: string, stock: float, inbound: float, outbound: float}>} */
    public function categories(): array
    {
        $rows = $this->withVolumes($this->productLedger()
            ->join('category_product', 'products.id', '=', 'category_product.product_id')
            ->join('categories', 'categories.id', '=', 'category_product.category_id')
            ->whereNull('categories.deleted_at')
            ->select('categories.id', 'categories.name')
            ->groupBy('categories.id', 'categories.name'))
            ->orderByRaw(self::RANKING, [StockMovement::TYPE_OPENING])
            ->orderBy('categories.id')->limit(self::CATEGORY_LIMIT)->get()
            ->map(fn (stdClass $row): array => [
                'id' => (int) $row->id,
                'name' => (string) $row->name,
                'stock' => (int) $row->stock / 1000.0,
                ...$this->volumes($row),
            ])->all();

        return ['limit' => self::CATEGORY_LIMIT, 'rows' => array_values($rows)];
    }

    /** @return array{inbound: float, outbound: float} */
    public function totals(): array
    {
        return $this->volumes($this->withVolumes(StockMovement::query()->toBase())->first());
    }

    /** @return list<array{id: int, name: string, receipts: int}> */
    public function suppliers(): array
    {
        $suppliers = StockMovement::query()->toBase()
            ->leftJoin('order_items', 'stock_movements.order_item_id', '=', 'order_items.id')
            ->leftJoin('orders', 'order_items.order_id', '=', 'orders.id')
            ->join('suppliers', fn (JoinClause $join) => $join->whereRaw('suppliers.id = COALESCE(stock_movements.supplier_id, orders.supplier_id)'))
            ->where('stock_movements.type', StockMovement::TYPE_RECEIPT)
            ->select('suppliers.id', 'suppliers.name')->selectRaw('COUNT(*) AS receipts')
            ->groupBy('suppliers.id', 'suppliers.name')->orderByDesc('receipts')->orderBy('suppliers.id')
            ->limit(5)->get()
            ->map(fn (stdClass $supplier): array => [
                'id' => (int) $supplier->id,
                'name' => (string) $supplier->name,
                'receipts' => (int) $supplier->receipts,
            ])->all();

        return array_values($suppliers);
    }

    /** @return array{period: string, rows: list<array{start: string, end: string, inbound: float, outbound: float}>} */
    public function trend(string $period): array
    {
        $today = today()->toImmutable();
        $start = match ($period) {
            '60' => $today->subDays(59),
            '90' => $today->subDays(89),
            'year' => $today->subYearNoOverflow()->addDay(),
            default => $today->subDays(29),
        };

        $daily = $this->withVolumes(StockMovement::query()->toBase()
            ->where('occurred_at', '>=', $start)->where('occurred_at', '<', $today->addDay())
            ->selectRaw('DATE(occurred_at) AS day')->groupByRaw('DATE(occurred_at)'))
            ->get()->keyBy('day');

        $rows = [];
        for ($from = $start; $from <= $today; $from = $to->addDay()) {
            $to = match ($period) {
                '60', '90' => $from->addDays(6)->min($today),
                'year' => $from->endOfMonth()->startOfDay()->min($today),
                default => $from,
            };

            $inbound = $outbound = 0;
            for ($day = $from; $day <= $to; $day = $day->addDay()) {
                $row = $daily->get($day->toDateString());
                $inbound += (int) ($row->inbound ?? 0);
                $outbound += (int) ($row->outbound ?? 0);
            }

            $rows[] = [
                'start' => $from->toDateString(), 'end' => $to->toDateString(),
                'inbound' => $inbound / 1000, 'outbound' => $outbound / 1000,
            ];
        }

        return ['period' => $period, 'rows' => $rows];
    }

    private function productLedger(): Builder
    {
        return StockMovement::query()->toBase()
            ->join('product_batches', 'stock_movements.product_batch_id', '=', 'product_batches.id')
            ->join('products', 'product_batches.product_id', '=', 'products.id')
            ->whereNull('products.deleted_at');
    }

    private function withVolumes(Builder $query): Builder
    {
        return $query->selectRaw('SUM(stock_movements.quantity_milliunits) AS stock')
            ->selectRaw('SUM(CASE WHEN stock_movements.type <> ? AND stock_movements.quantity_milliunits > 0
                THEN stock_movements.quantity_milliunits ELSE 0 END) AS inbound', [StockMovement::TYPE_OPENING])
            ->selectRaw('SUM(CASE WHEN stock_movements.quantity_milliunits < 0
                THEN -stock_movements.quantity_milliunits ELSE 0 END) AS outbound');
    }

    /** @return array{inbound: float, outbound: float} */
    private function volumes(stdClass $row): array
    {
        return ['inbound' => (int) $row->inbound / 1000, 'outbound' => (int) $row->outbound / 1000];
    }
}
