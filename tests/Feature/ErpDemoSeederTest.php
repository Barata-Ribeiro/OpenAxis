<?php

declare(strict_types=1);

use App\Enums\CashEntryType;
use App\Enums\FeeType;
use App\Enums\RoleEnum;
use App\Events\ErpDataChanged;
use App\Models\Appointment;
use App\Models\CashEntry;
use App\Models\FinancialAccount;
use App\Models\Order;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Database\Seeders\ErpCashFlowDemoSeeder;
use Database\Seeders\ErpDemoSeeder;
use Database\Seeders\ErpReferenceSeeder;
use Database\Seeders\ErpSeeder;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia as Assert;

it('does not dispatch ERP updates while seeding but dispatches them afterwards', function (): void {
    PaymentMethod::query()->where('name', 'Cash')->update(['name' => 'Previous cash']);
    PaymentMethod::query()->where('name', 'Demo card terminal')->update(['name' => 'Previous demo card']);
    Event::fake([ErpDataChanged::class]);

    $this->seed(ErpReferenceSeeder::class);
    $this->seed(ErpCashFlowDemoSeeder::class);
    PaymentMethod::query()->where('name', 'Cash')->update(['name' => 'Previous cash again']);
    $this->seed();

    $this->assertDatabaseHas('payment_methods', ['name' => 'Cash']);
    $this->assertDatabaseHas('payment_methods', ['name' => 'Demo card terminal']);
    Event::assertNotDispatched(ErpDataChanged::class);

    $method = PaymentMethod::factory()->create();
    $method->delete();
    $method->restore();

    Event::assertDispatchedTimes(ErpDataChanged::class, 4);
});

it('restores ERP updates after a seeder fails', function (): void {
    PaymentMethod::query()->count();
    Event::fake([ErpDataChanged::class]);

    $seeder = new class extends ErpSeeder
    {
        public function run(): void
        {
            throw new RuntimeException('Seeding failed');
        }
    };

    expect(fn () => $seeder())->toThrow(RuntimeException::class, 'Seeding failed');

    PaymentMethod::factory()->create();

    Event::assertDispatched(ErpDataChanged::class);
});

it('repairs missing demo staff roles even when inventory already exists', function (): void {
    $lead = User::where('email', 'warehouse.lead@example.test')->firstOrFail();
    $requester = User::where('email', 'warehouse.requester@example.test')->firstOrFail();
    $lead->syncRoles([]);
    $requester->syncRoles([]);

    $this->seed(ErpDemoSeeder::class);

    expect($lead->refresh()->hasRole(RoleEnum::Inventory))->toBeTrue();
    expect($requester->refresh()->hasRole(RoleEnum::User))->toBeTrue();
});

it('seeds dated stock activity with supplier and staff attribution without duplicating demo movements', function (): void {
    $product = Product::query()->where('sku', 'DEMO-NITRILE-GLOVES')->firstOrFail();

    $this->seed(ErpDemoSeeder::class);

    $receipts = $product->stockMovements()->where('type', StockMovement::TYPE_RECEIPT)->orderBy('occurred_at')->get();
    expect($receipts)->toHaveCount(4)
        ->and($receipts->first()->occurred_at->lt(today()->subMonths(10)))->toBeTrue()
        ->and($receipts->last()->occurred_at->gte(today()->subDays(29)))->toBeTrue()
        ->and($receipts->every(fn (StockMovement $movement): bool => $movement->supplier_id !== null && $movement->responsible_id !== null))->toBeTrue()
        ->and($receipts->first()->external_reference)->toBe('DEMO-NF-01-01');

    $returns = $product->stockMovements()->where('type', StockMovement::TYPE_RETURN)->with('originalMovement')->get();
    expect($returns)->toHaveCount(2)
        ->and($returns->every(fn (StockMovement $return): bool => $return->requester_id !== null
            && $return->originalMovement->requester_id === $return->requester_id))->toBeTrue();
});

it('seeds a service desk with linked and unlinked appointments only once', function (): void {
    $this->seed(ErpDemoSeeder::class);

    $staff = User::where('email', 'service.desk@example.test')->firstOrFail();
    expect($staff->can('appointment.create'))->toBeTrue();
    $appointments = Appointment::whereIn('schedule_id', $staff->appointmentSchedules()->select('id'))->get();
    expect($appointments)->toHaveCount(6)
        ->and($appointments->whereNull('service_id')->whereNull('customer_id'))->toHaveCount(2)
        ->and($appointments->whereNotNull('service_id')->whereNotNull('customer_id'))->toHaveCount(2)
        ->and($appointments->pluck('status.value')->unique()->sort()->values()->all())
        ->toBe(['cancelled', 'completed', 'confirmed', 'pending']);
});

it('seeds completed checkout examples without duplicating receipts or stock issues', function (): void {
    $product = Product::where('sku', 'DEMO-CLEANER')->sole();
    $stock = $product->currentStockMilliunits();
    $receipts = CashEntry::whereNotNull('order_id')->count();

    $this->seed(ErpDemoSeeder::class);

    $orders = Order::where('external_reference', 'like', 'DEMO-SALE-%')->with('items', 'receipt')->orderBy('external_reference')->get();
    expect($orders)->toHaveCount(3);
    expect($orders[0]->items)->toHaveCount(2)
        ->and($orders[0]->discount_cents)->toBe(500)
        ->and($orders[0]->deliveryFeeCents())->toBe(850)
        ->and($orders[0]->receipt->fee_type)->toBe(FeeType::Percentage)
        ->and($orders[0]->netProfitCents())->toBe(4900);
    expect($orders[1]->receipt->fee_cents)->toBe(175)
        ->and($orders[2]->items->sole()->quantity_milliunits)->toBe(1500);
    expect(CashEntry::whereNotNull('order_id')->count())->toBe($receipts);
    expect($product->currentStockMilliunits())->toBe($stock);
});

it('seeds cash flow history and each payable status once', function (): void {
    $this->withoutVite();
    $entries = CashEntry::query()->where('description', 'like', 'Demo cash flow · %');
    $firstReceipt = (clone $entries)->where('description', 'Demo cash flow · Counter sales #001')->firstOrFail();
    $date = $firstReceipt->occurred_at->copy()->startOfDay();
    $actor = User::factory()->create()->givePermissionTo(['cash-entry.index', 'financial-account.index']);

    $this->travelTo($date->copy()->endOfDay());
    $this->seed(ErpDemoSeeder::class);
    $activity = $entries->orderBy('occurred_at')->get();

    expect($activity->where('type', CashEntryType::Receipt))->toHaveCount(50)
        ->and($activity->where('type', CashEntryType::Expense))->toHaveCount(41)
        ->and($activity->first()->occurred_at->toDateString())->toBe($date->copy()->subDays(82)->toDateString())
        ->and($activity->last()->occurred_at->toDateString())->toBe($date->toDateString())
        ->and($activity->where('fee_cents', '>', 0)->pluck('fee_type')->all())->toContain(FeeType::Fixed, FeeType::Percentage);

    $receivable = FinancialAccount::query()->where('description', 'Demo cash flow · Wholesale customer installments')->firstOrFail();
    expect($receivable->cashEntries()->count())->toBe(2)
        ->and($receivable->outstandingCents())->toBe(49_000);

    $this->actingAs($actor)->get(route('erp.cash-flow.index'))->assertInertia(fn (Assert $page) => $page
        ->where('chartData.0.date', $date->toDateString())
        ->where('chartData.0.receipts', fn (int $amount): bool => $amount > 0)
        ->where('chartData.0.expenses', fn (int $amount): bool => $amount > 0));
    $this->get(route('erp.cash-flow.index', [
        'tab' => 'payables', 'period' => 'custom',
        'start' => $date->copy()->subDays(40)->toDateString(),
        'end' => $date->copy()->addDays(30)->toDateString(),
        'table' => ['search' => 'Demo cash flow'],
    ]))->assertInertia(fn (Assert $page) => $page
        ->where('table.total', 8)
        ->where('table.rows', function ($rows): bool {
            $payables = collect($rows)->keyBy('description');
            $statuses = $payables->pluck('status')->unique()->sort()->values()->all();

            return $statuses === ['cancelled', 'overdue', 'paid', 'partially_paid', 'pending']
                && $payables->get('Demo cash flow · Packaging supplier invoice')['outstanding_cents'] === 49_000;
        }));
});
