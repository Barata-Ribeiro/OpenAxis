<?php

declare(strict_types=1);

namespace App\Actions\Erp;

use Illuminate\Support\Facades\DB;
use stdClass;

final class BestSellingProducts
{
    /** @return array<string, mixed> */
    public function handle(SalesReport $sales): array
    {
        $ranked = $sales->completed()->toBase()
            ->join('order_items', 'order_items.order_id', '=', 'orders.id')
            ->whereNotNull('order_items.product_id')
            ->select('order_items.product_id as id')
            ->selectRaw('MAX(order_items.id) AS latest_item_id, SUM(order_items.quantity_milliunits) AS quantity')
            ->selectRaw('SUM(order_items.line_total_cents) AS revenue, SUM(order_items.line_cost_cents) AS cost')
            ->selectRaw('SUM(SUM(order_items.quantity_milliunits)) OVER () AS total_quantity')
            ->selectRaw('SUM(SUM(order_items.line_total_cents)) OVER () AS total_revenue')
            ->selectRaw('SUM(SUM(order_items.line_cost_cents)) OVER () AS total_cost')
            ->groupBy('order_items.product_id')
            ->orderByDesc('quantity')->orderBy('order_items.product_id')
            ->limit(10);

        $top = DB::query()->fromSub($ranked, 'ranked')
            ->join('order_items', 'order_items.id', '=', 'ranked.latest_item_id')
            ->orderByDesc('ranked.quantity')->orderBy('ranked.id')
            ->get(['ranked.*', 'order_items.product_name as name']);
        $summary = $top->first();

        return [
            'summary' => $this->metrics((int) ($summary->total_quantity ?? 0), (int) ($summary->total_revenue ?? 0), (int) ($summary->total_cost ?? 0)),
            'totals' => $this->metrics($top->sum('quantity'), $top->sum('revenue'), $top->sum('cost')),
            'rows' => $top->map(fn (stdClass $row): array => [
                'id' => $row->id, 'name' => $row->name,
                ...$this->metrics((int) $row->quantity, (int) $row->revenue, (int) $row->cost),
            ]),
        ];
    }

    /** @return array<string, int|float> */
    private function metrics(int $quantity, int $revenue, int $cost): array
    {
        return [
            'quantity' => $quantity,
            'average' => $quantity ? (int) round($revenue * 1000 / $quantity) : 0,
            'revenue' => $revenue,
            'cost' => $cost,
            'profit' => $revenue - $cost,
            'margin' => $revenue ? ($revenue - $cost) / $revenue : 0,
        ];
    }
}
