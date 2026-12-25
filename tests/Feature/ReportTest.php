<?php

declare(strict_types=1);

use App\Enums\FeeType;
use App\Enums\OrderStatus;
use App\Enums\RoleEnum;
use App\Models\CashEntry;
use App\Models\ExpenseCategory;
use App\Models\FinancialAccount;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Service;
use App\Models\StockMovement;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('requires access to every source of the requested report', function (): void {
    $url = route('erp.reports.index');
    $this->get($url)->assertRedirectToRoute('login');
    foreach (['product.index', 'stock-movement.index', 'cash-entry.index'] as $permission) {
        $this->actingAs(User::factory()->create()->givePermissionTo($permission))->get($url)->assertForbidden();
    }

    $this->actingAs(User::factory()->create()->givePermissionTo(['product.index', 'stock-movement.index']))
        ->get($url)->assertInertia(fn (Assert $page) => $page
        ->component('erp/reports/index')->where('reports', ['inventory'])->where('report', 'inventory'));
    $this->get($url.'?report=sales')->assertForbidden();
    $this->actingAs(User::factory()->create()->givePermissionTo('sale-order.index'))
        ->get($url)->assertInertia(fn (Assert $page) => $page->where('reports', ['products', 'sales']));
    $this->get($url.'?report=financial')->assertForbidden();
    $this->get($url.'?report=inventory')->assertForbidden();
});

it('validates report selection and custom dates', function (): void {
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Finance));
    $url = route('erp.reports.index');
    $this->get($url.'?period=custom')->assertInvalid(['start', 'end']);
    $this->get($url.'?period=custom&start=2031-02-05&end=2031-02-01')->assertInvalid('end');
    $this->get($url.'?period=invalid&report=unknown')->assertInvalid(['period', 'report']);
});

it('keeps current balances independent of the selected movement dates', function (): void {
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Inventory));
    $this->travelTo('2031-04-10 12:00:00');
    $product = Product::factory()->create(['name' => '001 Report stock']);
    $batch = $product->batches()->create();
    StockMovement::factory()->for($batch)->opening(350)->create(['occurred_at' => now()->subMonth()]);
    StockMovement::factory()->for($batch)->create(['occurred_at' => today()->endOfDay(), 'cost_cents' => 650]);
    Product::factory()->create(['name' => '002 Empty']);

    $this->get(route('erp.reports.index', ['period' => 'today']))->assertInertia(fn (Assert $page) => $page
        ->where('result.products.0.quantity', 2000)->where('result.products.0.value', 1000)
        ->where('result.products.0.status', 'low')->where('result.products.1.status', 'empty')
        ->where('result.byType', [['type' => 'receipt', 'quantity' => 1000]])
        ->has('result.movements', 1)->where('result.movements.0.sku', $product->sku));
});

it('reconciles sales, receipts, delivery and categorized expenses with net profit', function (): void {
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Finance));
    $this->travelTo('2031-04-10 12:00:00');
    $method = PaymentMethod::factory()->create(['fee_rate' => 100]);
    $order = Order::factory()->create([
        'status' => OrderStatus::Completed, 'discount_cents' => 200, 'external_reference' => 'Desk 7',
        'delivery_fee_type' => FeeType::Percentage, 'delivery_fee_rate' => 1000,
    ]);
    OrderItem::factory()->for($order)->create(['quantity_milliunits' => 2000]);
    CashEntry::factory()->for($order)->for($method)->create(['amount_cents' => 3200]);
    OrderItem::factory()->for(Order::factory()->confirmed())->create();
    OrderItem::factory()->for(Order::factory()->create(['status' => OrderStatus::Completed, 'ordered_at' => now()->subMonth()]))->create();
    $category = ExpenseCategory::factory()->create();
    CashEntry::factory()->expense($category)->for($method)->create(['amount_cents' => 200]);
    CashEntry::factory()->forAccount(FinancialAccount::factory()->payable($category)->create())
        ->create(['amount_cents' => 600, 'occurred_at' => now()->subDay()]);
    CashEntry::factory()->expense()->create(['occurred_at' => now()->subMonth()]);
    CashEntry::factory()->create();

    $this->get(route('erp.reports.index', ['report' => 'sales', 'period' => 'today']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('interval', 'hour')->has('result.timeline', 24)
            ->where('result.timeline.2031-04-10 12', 3200)
            ->where('result.payments.0.label', $method->name)->where('result.payments.0.value', 3200)
            ->has('result.rows', 1)->where('result.rows.0.reference', 'Desk 7')
            ->where('result.summary', [
                'subtotal' => 3000, 'discount' => 200, 'fee' => 100, 'delivery' => 300,
                'total' => 3200, 'profit' => 800, 'count' => 1, 'ticket' => 3200, 'averageFee' => 100,
            ]));
    $this->get(route('erp.reports.index', ['report' => 'financial', 'period' => 'custom', 'start' => '2031-04-09', 'end' => '2031-04-10']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('result.summary', ['revenue' => 3200, 'fees' => 100, 'cost' => 2300, 'gross' => 800, 'expenses' => 900, 'net' => -100])
            ->where('result.timeline', ['2031-04-09' => -600, '2031-04-10' => 500])
            ->where('result.categories', [['label' => $category->name, 'value' => 900]]));
});

it('returns zero totals and calendar buckets for periods without sales', function (string $end, string $interval, int $buckets): void {
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Sales));
    $this->get(route('erp.reports.index', ['report' => 'sales', 'period' => 'custom', 'start' => '2032-01-31', 'end' => $end]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('interval', $interval)->has('result.timeline', $buckets)
            ->where('result.rows', [])->where('result.payments', [])
            ->where('result.summary.ticket', 0)->where('result.summary.averageFee', 0));
})->with([
    ['2032-04-30', 'month', 4],
    ['2036-01-01', 'year', 5],
]);

it('ranks products without services and limits only the detail totals to ten', function (): void {
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Sales));
    $this->travelTo('2031-04-10 12:00:00');
    $order = Order::factory()->create(['status' => OrderStatus::Completed]);
    OrderItem::factory()->for($order)->count(10)->create();
    $product = Product::factory()->create();
    OrderItem::factory()->for($order)->for($product)->create(['quantity_milliunits' => 2000]);
    OrderItem::factory()->for($order)->create(['product_id' => null, 'service_id' => Service::factory(), 'quantity_milliunits' => 8000]);
    $product->update(['cost_price_cents' => 650]);

    $this->get(route('erp.reports.index', ['report' => 'products', 'period' => 'week']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('result.summary.quantity', 12000)->where('result.summary.revenue', 18000)
            ->has('result.rows', 10)->where('result.rows.0.name', $product->name)
            ->where('result.rows.0.cost', 2000)->where('result.rows.0.average', 1500)
            ->where('result.totals.quantity', 11000)->where('result.totals.revenue', 16500)
            ->where('result.totals.profit', 5500));
});
