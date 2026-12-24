<?php

declare(strict_types=1);

namespace App\Actions\Erp;

use App\Enums\CashEntryType;
use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Models\CashEntry;
use App\Models\Order;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

final readonly class SalesReport
{
    public function __construct(private ReportPeriod $period) {}

    /** @return Builder<Order> */
    public function completed(): Builder
    {
        return Order::query()
            ->where('orders.type', OrderType::Sale)
            ->where('orders.status', OrderStatus::Completed)
            ->where('orders.ordered_at', '>=', $this->period->start)
            ->where('orders.ordered_at', '<', $this->period->end->addDay());
    }

    /** @return array<string, mixed> */
    public function sales(): array
    {
        $timeline = $this->period->timeline();
        $payments = $rows = [];
        $totals = ['subtotal' => 0, 'discount' => 0, 'fee' => 0, 'delivery' => 0, 'total' => 0, 'profit' => 0];

        foreach ($this->orders()->with('receipt.paymentMethod:id,name')->lazy() as $order) {
            $payment = $order->receipt?->paymentMethod->name ?? 'Unrecorded';
            $amounts = [
                'subtotal' => $order->subtotalCents(),
                'discount' => $order->discount_cents,
                'fee' => $order->receipt->fee_cents ?? 0,
                'delivery' => $order->deliveryFeeCents(),
                'total' => $order->totalCents(),
                'profit' => $order->netProfitCents(),
            ];
            foreach ($amounts as $key => $amount) {
                $totals[$key] += $amount;
            }
            $date = $order->ordered_at->toDateTimeString();
            $timeline[$this->period->bucket($date)] += $amounts['total'];
            $payments[$payment] = ($payments[$payment] ?? 0) + $amounts['total'];
            $rows[] = [
                'code' => $order->number, 'date' => $date, 'reference' => $order->external_reference,
                'payment' => $payment, ...$amounts,
            ];
        }

        $count = count($rows);

        return [
            'summary' => [
                ...$totals,
                'count' => $count,
                'ticket' => $count ? (int) round($totals['total'] / $count) : 0,
                'averageFee' => $count ? (int) round($totals['fee'] / $count) : 0,
            ],
            'rows' => $rows,
            'payments' => $this->breakdown($payments),
            'timeline' => $timeline,
        ];
    }

    /** @return array<string, mixed> */
    public function financial(): array
    {
        $timeline = $this->period->timeline();
        $revenue = $fees = $cost = 0;
        foreach ($this->orders()->lazy() as $order) {
            $revenue += $order->totalCents();
            $fees += $order->receipt->fee_cents ?? 0;
            $cost += $order->costCents();
            $timeline[$this->period->bucket($order->ordered_at->toDateTimeString())] += $order->netProfitCents();
        }

        $expenses = CashEntry::query()->toBase()
            ->where('cash_entries.type', CashEntryType::Expense)
            ->where('cash_entries.occurred_at', '>=', $this->period->start)
            ->where('cash_entries.occurred_at', '<', $this->period->end->addDay())
            ->leftJoin('financial_accounts', 'financial_accounts.id', '=', 'cash_entries.financial_account_id')
            ->leftJoin('expense_categories', 'expense_categories.id', '=', DB::raw('COALESCE(cash_entries.expense_category_id, financial_accounts.expense_category_id)'))
            ->select('expense_categories.name', 'cash_entries.occurred_at', 'cash_entries.amount_cents', 'cash_entries.fee_cents');

        $categories = [];
        foreach ($expenses->cursor() as $expense) {
            $category = $expense->name ?? 'Uncategorized';
            $amount = $expense->amount_cents + $expense->fee_cents;
            $categories[$category] = ($categories[$category] ?? 0) + $amount;
            $timeline[$this->period->bucket($expense->occurred_at)] -= $amount;
        }

        $gross = $revenue - $fees - $cost;
        $totalExpenses = array_sum($categories);

        return [
            'summary' => [
                'revenue' => $revenue, 'fees' => $fees, 'cost' => $cost, 'gross' => $gross,
                'expenses' => $totalExpenses, 'net' => $gross - $totalExpenses,
            ],
            'categories' => $this->breakdown($categories),
            'timeline' => $timeline,
        ];
    }

    /** @return Builder<Order> */
    private function orders(): Builder
    {
        return $this->completed()
            ->select('id', 'number', 'external_reference', 'ordered_at', 'discount_cents', 'delivery_fee_type', 'delivery_fee_rate')
            ->with(['items:order_id,line_total_cents,line_cost_cents', 'receipt:order_id,payment_method_id,fee_cents'])
            ->orderByDesc('ordered_at')->orderByDesc('id');
    }

    /**
     * @param  array<string, int>  $amounts
     * @return list<array{label: string, value: int}>
     */
    private function breakdown(array $amounts): array
    {
        arsort($amounts);
        $rows = [];
        foreach ($amounts as $label => $value) {
            $rows[] = ['label' => (string) $label, 'value' => $value];
        }

        return $rows;
    }
}
