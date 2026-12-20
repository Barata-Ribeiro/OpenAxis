<?php

declare(strict_types=1);

use App\Enums\FeeType;
use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\RoleEnum;
use App\Models\CashEntry;
use App\Models\DeliveryFeeSetting;
use App\Models\Order;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Service;
use App\Models\StockMovement;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('restricts sales to authenticated sellers with completion permission', function (): void {
    $this->get(route('erp.sales.index'))->assertRedirectToRoute('login');
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Inventory))
        ->get(route('erp.sales.index'))->assertForbidden();
    $this->actingAs(User::factory()->create()->givePermissionTo('sale-order.create'))
        ->post(route('erp.sales.store'))->assertForbidden();
});

it('paginates active products and services with codes, available stock and cover images', function (): void {
    $product = Product::factory()->create(['name' => 'A test catalog', 'sku' => 'UNIQUE-123']);
    $product->images()->create(['disk' => 'public', 'path' => 'products/cover.webp', 'sort_order' => 1]);
    StockMovement::factory()->for($product->batches()->create())->create(['quantity_milliunits' => 3000]);
    Service::factory()->create(['name' => 'B test catalog']);
    Service::factory()->create(['name' => 'A test catalog', 'is_active' => false]);
    Service::factory()->count(23)->create(['name' => 'C test catalog']);
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Sales));

    $this->get(route('erp.sales.index', ['search' => 'test catalog']))
        ->assertViewHas('page', fn (array $page): bool => data_get($page, 'scrollProps.catalog.nextPage') === 2)
        ->assertInertia(fn (Assert $page) => $page->component('erp/sales/index')
            ->has('catalog.data', 24)
            ->where('catalog.data.0.stock_milliunits', 3000)
            ->where('catalog.data.0.image_url', fn ($url): bool => str_ends_with($url, '/products/cover.webp'))
            ->where('catalog.data.1.type', 'service')
            ->where('catalog.data.1.image_url', null));
    $this->get(route('erp.sales.index', ['search' => 'test catalog', 'page' => 2]))
        ->assertInertia(fn (Assert $page) => $page->has('catalog.data', 1));
    $this->get(route('erp.sales.index', ['search' => 'unique-12']))
        ->assertInertia(fn (Assert $page) => $page->has('catalog.data', 1)->where('catalog.data.0.id', $product->id));
});

it('posts a mixed sale, allocates multiple locations and includes one gross receipt in cash flow', function (): void {
    $this->travelTo('2031-04-10 12:00:00');
    $seller = User::factory()->create()->assignRole(RoleEnum::Sales);
    $finance = User::factory()->create()->assignRole(RoleEnum::Finance);
    $method = PaymentMethod::factory()->create(['fee_type' => FeeType::Percentage, 'fee_rate' => 500]);
    $product = Product::factory()->create(['sale_price_cents' => 3000, 'cost_price_cents' => 1000]);
    $batch = $product->batches()->create();
    StockMovement::factory()->for($batch)->count(2)->create();
    $service = Service::factory()->create(['sale_price_cents' => 4000, 'cost_price_cents' => 1200]);
    DeliveryFeeSetting::current()->update(['fee_type' => FeeType::Percentage, 'fee_rate' => 1000, 'is_active' => true]);

    $this->actingAs($seller)->post(route('erp.sales.store'), [
        'reference' => 'Table 24', 'notes' => 'Side door', 'delivery' => true, 'delivery_address' => 'Main St 10',
        'discount_cents' => 1000, 'payment_method_id' => $method->id, 'expected_total_cents' => 10526,
        'items' => [
            ['type' => 'product', 'id' => $product->id, 'quantity_milliunits' => 2000],
            ['type' => 'service', 'id' => $service->id, 'quantity_milliunits' => 1000],
        ],
    ])->assertValid()->assertRedirectToRoute('erp.sales.index');

    $order = Order::where('external_reference', 'Table 24')->sole();
    $service->update(['cost_price_cents' => 500, 'sale_price_cents' => 2500]);
    expect($order->type)->toBe(OrderType::Sale)
        ->and($order->status)->toBe(OrderStatus::Completed)
        ->and($order->created_by_id)->toBe($seller->id)
        ->and($order->notes)->toBe('Side door')
        ->and($order->subtotalCents())->toBe(10000)
        ->and($order->deliveryFeeCents())->toBe(1000)
        ->and($order->totalCents())->toBe(10526)
        ->and($order->costCents())->toBe(4200)
        ->and($order->netProfitCents())->toBe(5800);
    expect($service->orderItems()->sole()->stockMovements()->count())->toBe(0);
    expect($product->orderItems()->sole()->stockMovements()->count())->toBe(2)
        ->and($product->currentStockMilliunits())->toBe(0);
    expect($order->receipt->fee_cents)->toBe(526)
        ->and($order->receipt->payment_method_id)->toBe($method->id);

    $this->actingAs($finance)->get(route('erp.cash-flow.index'))->assertInertia(fn (Assert $page) => $page
        ->where('summary.receipts', 10526)->where('summary.expenses', 0)->where('summary.net_profit', 10000)
        ->where('summary.receipt_count', 1)->where('chartData.0.receipts', 10526));
    $this->get(route('erp.cash-flow.index', ['tab' => 'receipts', 'table' => ['search' => 'Table 24']]))
        ->assertInertia(fn (Assert $page) => $page->where('table.rows.0.type', 'sale')->where('table.rows.0.id', $order->receipt->id));
    $this->actingAs(User::factory()->create()->givePermissionTo(['cash-entry.show', 'sale-order.show']))
        ->get(route('erp.cash-flow.show-entry', $order->receipt))
        ->assertInertia(fn (Assert $page) => $page->where('details.Delivery address', 'Main St 10')->where('details.Net profit.cents', 5800));
});

it('saves a default delivery rate and allows a manual override for one service sale', function (): void {
    $route = route('erp.settings.payment-methods.delivery-fee');
    $seller = User::factory()->create()->assignRole(RoleEnum::Sales);
    $this->actingAs($seller)->put($route)->assertForbidden();
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Finance))
        ->put($route, ['fee_type' => 'percentage', 'fee_rate' => 10001, 'is_active' => true])->assertInvalid('fee_rate');
    $this->put($route, ['fee_type' => 'fixed', 'fee_rate' => 500, 'is_active' => true])->assertValid();
    $this->get(route('erp.settings.payment-methods.index'))->assertInertia(fn (Assert $page) => $page->where('deliveryFee.fee_rate', 500));
    $service = Service::factory()->create(['sale_price_cents' => 1000]);
    $method = PaymentMethod::factory()->create(['fee_type' => FeeType::Fixed, 'fee_rate' => 25]);

    $this->actingAs($seller)->post(route('erp.sales.store'), [
        'reference' => 'Order 32', 'delivery' => true, 'delivery_address' => 'Main St 10', 'delivery_fee_cents' => 200,
        'discount_cents' => 0, 'payment_method_id' => $method->id, 'expected_total_cents' => 2225,
        'items' => [['type' => 'service', 'id' => $service->id, 'quantity_milliunits' => 2000]],
    ])->assertValid();

    $order = Order::where('external_reference', 'Order 32')->sole();
    expect($order->deliveryFeeCents())->toBe(200)->and($order->receipt->amount_cents)->toBe(2225);
    expect(DeliveryFeeSetting::current()->fee_rate)->toBe(500);
});

it('requires a manual amount when delivery defaults are disabled and accepts free delivery', function (): void {
    DeliveryFeeSetting::current()->update(['fee_type' => FeeType::Fixed, 'fee_rate' => 500, 'is_active' => false]);
    $service = Service::factory()->create(['sale_price_cents' => 700]);
    $method = PaymentMethod::factory()->create(['fee_type' => FeeType::Fixed, 'fee_rate' => 0]);
    $sale = [
        'reference' => 'Free delivery', 'delivery' => true, 'delivery_address' => 'Suite 18',
        'discount_cents' => 0, 'payment_method_id' => $method->id, 'expected_total_cents' => 700,
        'items' => [['type' => 'service', 'id' => $service->id, 'quantity_milliunits' => 1000]],
    ];
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Sales));

    $this->post(route('erp.sales.store'), $sale)->assertInvalid(['delivery_fee_cents' => 'Enter the delivery fee.']);
    $this->post(route('erp.sales.store'), [...$sale, 'delivery_fee_cents' => 0])->assertValid();

    $order = Order::where('external_reference', 'Free delivery')->sole();
    expect($order->deliveryFeeCents())->toBe(0)->and($order->receipt->amount_cents)->toBe(700);
});

it('rejects invalid service lines and payment fees before posting any receipt', function (string $case, string $error): void {
    $service = Service::factory()->create(['is_active' => $case !== 'inactive', 'sale_price_cents' => 1000]);
    $method = PaymentMethod::factory()->create(['fee_type' => FeeType::Percentage, 'fee_rate' => $case === 'fee' ? 10000 : 0]);
    $item = ['type' => 'service', 'id' => $service->id, 'quantity_milliunits' => $case === 'fraction' ? 500 : 1000];
    $receipts = CashEntry::count();

    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Sales))->post(route('erp.sales.store'), [
        'reference' => 'Invalid order', 'delivery' => false, 'discount_cents' => 0, 'payment_method_id' => $method->id,
        'expected_total_cents' => match ($case) {
            'fraction' => 500,
            'duplicate' => 2000,
            default => 1000,
        },
        'items' => match ($case) {
            'empty' => [],
            'duplicate' => [$item, $item],
            'price' => [[...$item, 'unit_price_cents' => 1]],
            default => [$item],
        },
    ])->assertInvalid($error);

    $this->assertDatabaseMissing(Order::class, ['external_reference' => 'Invalid order']);
    $this->assertDatabaseCount(CashEntry::class, $receipts);
})->with([
    ['inactive', 'items'], ['empty', 'items'], ['duplicate', 'items'],
    ['fraction', 'items'], ['price', 'items.0'], ['fee', 'payment_method_id'],
]);

it('rolls back stock, order and receipt on a failed checkout', function (string $failure, string $error): void {
    $product = Product::factory()->create(['sale_price_cents' => 1000]);
    StockMovement::factory()->for($product->batches()->create())->create();
    $method = PaymentMethod::factory()->create(['fee_type' => FeeType::Fixed, 'fee_rate' => 0, 'is_active' => $failure !== 'payment']);
    $orders = Order::count();
    $receipts = CashEntry::count();

    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Sales))->post(route('erp.sales.store'), [
        'reference' => 'Table 7', 'delivery' => $failure === 'delivery',
        'discount_cents' => $failure === 'discount' ? 1100 : 0, 'payment_method_id' => $method->id,
        'expected_total_cents' => $failure === 'stale' ? 999 : 1000,
        'items' => [['type' => 'product', 'id' => $product->id, 'quantity_milliunits' => $failure === 'stock' ? 2000 : 1000]],
    ])->assertInvalid($error);

    $this->assertDatabaseCount(Order::class, $orders);
    $this->assertDatabaseCount(CashEntry::class, $receipts);
    expect($product->currentStockMilliunits())->toBe(1000);
})->with([
    ['stock', 'items'], ['stale', 'items'], ['payment', 'payment_method_id'],
    ['discount', 'discount_cents'], ['delivery', 'delivery_address'],
]);
