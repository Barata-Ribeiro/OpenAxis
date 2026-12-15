<?php

declare(strict_types=1);

use App\Enums\CashEntryType;
use App\Enums\FeeType;
use App\Enums\FinancialAccountStatus;
use App\Models\CashEntry;
use App\Models\Category;
use App\Models\ExpenseCategory;
use App\Models\FinancialAccount;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\StockMovement;
use App\Models\StorageLocation;
use App\Models\Supplier;
use App\Models\UnitOfMeasure;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use InertiaUI\Modal\Modal;
use InertiaUI\Modal\ModalServiceProvider;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

beforeEach(function (): void {
    $this->withoutVite();
    $this->travelTo(now()->setDate(2026, 11, 23)->setTime(12, 0));
});

it('authorizes a custom role by its permissions and limits access to the corresponding cash data', function (): void {
    $user = User::factory()->create();
    $role = Role::create(['name' => 'payables-reviewer']);
    $role->givePermissionTo('financial-account.index');
    $user->assignRole($role);

    $this->get(route('erp.inventory.index'))->assertRedirect(route('login'));
    $this->actingAs($user)->get(route('erp.inventory.index'))->assertForbidden();
    $this->get(route('erp.cash-flow.index', ['tab' => 'receipts']))->assertForbidden();
    $this->get(route('erp.cash-flow.index'))->assertInertia(fn (Assert $page) => $page
        ->component('erp/cash-flow/index')
        ->where('tab', 'payables')
        ->where('tabs', ['payables'])
        ->where('chartData', null)
        ->where('summary.receipts', null)
        ->where('summary.receipt_count', null));
});

it('returns stock, expiry metrics and valuation from active batch balances', function (): void {
    $user = User::factory()->create()->givePermissionTo('product.index');
    $this->actingAs($user);
    $before = $this->get(route('erp.inventory.index'))->inertiaProps('summary');
    $product = Product::factory()->create(['name' => 'Tea', 'minimum_stock_milliunits' => 2000]);
    $active = ProductBatch::factory()->for($product)->create(['expires_on' => today()->addDays(5)]);
    $empty = ProductBatch::factory()->for($product)->create(['expires_on' => today()->subDays(2)]);
    $location = StorageLocation::factory()->create();
    StockMovement::factory()->for($active)->for($location)->opening(400)->create(['quantity_milliunits' => 2000]);
    StockMovement::factory()->for($empty)->for($location)->opening(900)->create();
    StockMovement::factory()->for($empty)->for($location)->create(['type' => StockMovement::TYPE_ISSUE, 'quantity_milliunits' => -1000]);

    $this->get(route('erp.inventory.index', ['table' => ['search' => 'Tea']]))
        ->assertViewHas('page', fn (array $page): bool => data_get($page, 'liveProps.summary.listeners.0.channel.name') === 'erp.inventory'
            && data_get($page, 'liveProps.table.listeners.0.channel.type') === 'private')
        ->assertInertia(fn (Assert $page) => $page
            ->component('erp/inventory/index')
            ->where('summary.products', $before['products'] + 1)
            ->where('summary.critical', $before['critical'] + 1)
            ->where('summary.in_stock', $before['in_stock'] + 2)
            ->where('summary.expiring', $before['expiring'] + 1)
            ->where('summary.expired', $before['expired'])
            ->where('table.rows.0.quantity', 2)
            ->where('table.rows.0.days_remaining', 5)
            ->where('table.rows.0.average_cost', 2)
            ->where('table.rows.0.current_value', 4)
            ->where('table.rows.0.status', 'expiring'));
});

it('matches full-text terms across product fields in the correct archive', function (string $route, bool $archived): void {
    $user = User::factory()->create()->givePermissionTo('product.index');
    $active = Product::factory()->create(['name' => 'Alpine mug', 'description' => 'Brushed titanium']);
    $deleted = Product::factory()->trashed()->create(['name' => 'Alpine cup', 'description' => 'Polished titanium']);

    $this->actingAs($user)->get(route($route, [
        'trashed' => $archived ? 'only' : null,
        'table' => ['search' => 'alpine titanium'],
    ]))->assertInertia(fn (Assert $page) => $page
        ->where('table.total', 1)
        ->where('table.rows.0.id', $archived ? $deleted->id : $active->id));
})->with([
    'inventory' => ['erp.inventory.index', false],
    'archived products' => ['erp.inventory.products.index', true],
])->skip(fn (): bool => ! in_array(DB::getDriverName(), ['pgsql', 'mysql'], true), 'Requires full-text search.');

it('finds products by a partial category name', function (): void {
    $user = User::factory()->create()->givePermissionTo('product.index');
    $product = Product::factory()->hasAttached(Category::factory()->state(['name' => 'Mountaineering']))->create();

    $this->actingAs($user)->get(route('erp.inventory.products.index', ['table' => ['search' => 'mountain']]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('table.total', 1)
            ->where('table.rows.0.id', $product->id));
});

it('filters server rows with grouped conditions, range bounds and literal search characters before pagination', function (): void {
    $user = User::factory()->create()->givePermissionTo('product.index');
    $first = Product::factory()->create(['name' => 'Cocoa 25%']);
    Product::factory()->create(['name' => 'Cocoa 20%']);
    Product::factory()->create(['name' => 'Cocoa 25x']);
    Product::factory()->create(['name' => 'Coffee 25%']);
    $batch = ProductBatch::factory()->for($first)->create(['expires_on' => today()->addDays(2)]);
    StockMovement::factory()->for($batch)->create();
    $this->actingAs($user);

    $this->get(route('erp.inventory.index', ['table' => [
        'search' => '%',
        'perPage' => 1,
        'filters' => [
            ['id' => 'name', 'operator' => 'startsWith', 'value' => 'cocoa', 'joinOperator' => 'or'],
            ['id' => 'name', 'operator' => 'startsWith', 'value' => 'coffee'],
            ['id' => 'quantity', 'operator' => 'inRange', 'value' => [1 => '1']],
        ],
        'sorting' => [['id' => 'name', 'desc' => 1]],
    ]]))->assertInertia(fn (Assert $page) => $page
        ->where('table.total', 3)
        ->where('table.rows.0.name', 'Coffee 25%'));

    $this->get(route('erp.inventory.index', ['table' => [
        'filters' => [['id' => 'expires_on', 'operator' => 'isRelativeToToday', 'value' => [1, 3]]],
    ]]))->assertInertia(fn (Assert $page) => $page
        ->where('table.total', 1)
        ->where('table.rows.0.id', $first->id));

    $this->getJson(route('erp.inventory.index', ['table' => [
        'sorting' => [['id' => 'password', 'desc' => 1]],
    ]]))->assertUnprocessable()->assertJsonValidationErrors('table.sorting');

    $this->getJson(route('erp.inventory.index', ['table' => [
        'filters' => [['id' => 'quantity', 'operator' => 'equals', 'value' => ['unexpected']]],
    ]]))->assertUnprocessable()->assertJsonValidationErrors('table.filters');

    $this->getJson(route('erp.inventory.index', ['table' => [
        'sorting' => [['id' => 'name', 'desc' => 1, 'unexpected' => true]],
    ]]))->assertUnprocessable()->assertJsonValidationErrors('table.sorting.0');
});

it('shows product catalog details and net stock by physical location in the overview modal', function (): void {
    $user = User::factory()->create()->givePermissionTo(['product.index', 'product.show']);
    $unit = UnitOfMeasure::factory()->create(['code' => 'TEST-KG', 'name' => 'Kilogram', 'quantity_decimals' => 3]);
    $preferred = StorageLocation::factory()->create(['name' => 'Receiving']);
    $first = StorageLocation::factory()->create(['name' => 'Aisle A']);
    $second = StorageLocation::factory()->create(['name' => 'Aisle B']);
    $category = Category::factory()->create(['name' => 'Ingredients']);
    $product = Product::factory()->for($unit)->for($preferred)->hasAttached($category, [], 'categories')->create([
        'name' => 'Ground coffee', 'description' => 'Medium roast', 'cost_price_cents' => 450,
        'sale_price_cents' => 900, 'minimum_stock_milliunits' => 3000,
    ]);
    $batch = ProductBatch::factory()->for($product)->create();
    $otherBatch = ProductBatch::factory()->for($product)->create();
    StockMovement::factory()->for($batch)->for($first)->opening(700)->create(['quantity_milliunits' => 1750]);
    $issue = StockMovement::factory()->for($batch)->for($first)->create(['type' => StockMovement::TYPE_ISSUE, 'quantity_milliunits' => -500]);
    StockMovement::factory()->for($batch)->for($first)->create([
        'type' => StockMovement::TYPE_RETURN, 'return_of_id' => $issue->id, 'quantity_milliunits' => 250,
    ]);
    StockMovement::factory()->for($otherBatch)->for($first)->create(['quantity_milliunits' => 250]);
    StockMovement::factory()->for($otherBatch)->for($second)->create(['quantity_milliunits' => 1250]);
    StockMovement::factory()->for($batch)->for($preferred)->create();
    StockMovement::factory()->for($batch)->for($preferred)->create(['type' => StockMovement::TYPE_ISSUE, 'quantity_milliunits' => -1000]);
    StockMovement::factory()->for($first)->create();

    $cover = $product->images()->create(['disk' => 'public', 'path' => 'products/cover.webp', 'sort_order' => 2]);
    $firstImage = $product->images()->create(['disk' => 'public', 'path' => 'products/first.webp', 'sort_order' => 1]);

    $this->actingAs($user)->get(route('erp.inventory.products.show', $product))
        ->assertModal('erp/inventory/products/show', route('erp.inventory.index', absolute: false))
        ->assertInertia(fn (Assert $page) => $page
            ->where('title', 'Ground coffee')
            ->where('details.sku', $product->sku)
            ->where('details.description', 'Medium roast')
            ->where('details.cost_price_cents', 450)
            ->where('details.sale_price_cents', 900)
            ->where('details.categories', [['id' => $category->id, 'name' => 'Ingredients']])
            ->where('details.unit_of_measure', ['name' => 'Kilogram', 'code' => 'TEST-KG'])
            ->where('details.storage_location', ['name' => 'Receiving', 'code' => $preferred->code])
            ->where('details.minimum_stock_milliunits', 3000)
            ->where('details.current_stock_milliunits', 3000)
            ->where('details.stock_by_location', [
                ['id' => $first->id, 'name' => 'Aisle A', 'code' => $first->code, 'quantity_milliunits' => 1750],
                ['id' => $second->id, 'name' => 'Aisle B', 'code' => $second->code, 'quantity_milliunits' => 1250],
            ])
            ->where('images', [
                ['id' => $firstImage->id, 'url' => Storage::disk('public')->url($firstImage->path)],
                ['id' => $cover->id, 'url' => Storage::disk('public')->url($cover->path)],
            ]));
});

it('shows an archived product without images, stock or preferred location as a standalone page', function (): void {
    $user = User::factory()->create()->givePermissionTo('product.show');
    $product = Product::factory()->create(['storage_location_id' => null]);
    $product->delete();

    $this->actingAs($user)->get(route('erp.inventory.products.show', $product))
        ->assertInertia(fn (Assert $page) => $page
            ->component('erp/inventory/products/show')
            ->missing('modal')
            ->where('details.deleted_at', $product->deleted_at->toJSON())
            ->where('details.storage_location', null)
            ->where('details.current_stock_milliunits', 0)
            ->where('details.stock_by_location', [])
            ->where('images', []));
});

it('registers products and posts receipts and issues without bypassing ledger constraints', function (): void {
    $user = User::factory()->create()->givePermissionTo(['product.create', 'stock-movement.create', 'stock-movement.index']);
    $responsible = User::factory()->create();
    $supplier = Supplier::factory()->create();
    $location = StorageLocation::factory()->create(['is_active' => true]);
    $unit = UnitOfMeasure::factory()->create(['quantity_decimals' => 0]);
    $category = Category::factory()->create();
    $this->actingAs($user);

    $this->get(route('erp.inventory.products.create'))->assertInertia(fn (Assert $page) => $page
        ->component('erp/inventory/products/create')
        ->has('units')
        ->has('locations')
        ->missing('categories')
        ->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('categories', fn ($options) => collect($options)->contains($category->only(['id', 'name'])))));
    $this->post(route('erp.inventory.products.store'), [
        'sku' => 'ERP-001', 'name' => 'Widget', 'unit_of_measure_id' => $unit->id, 'category_ids' => [$category->id],
        'cost_price_cents' => 100, 'sale_price_cents' => 200, 'minimum_stock_milliunits' => 0, 'is_active' => true,
    ])->assertRedirect(route('dashboard'));
    $product = Product::query()->where('sku', 'ERP-001')->firstOrFail();
    expect($product->categories()->first()->id)->toBe($category->id);

    $when = now()->format('Y-m-d\TH:i');
    $receipt = [
        'product_id' => $product->id, 'storage_location_id' => $location->id,
        'quantity_milliunits' => 2000, 'occurred_at' => $when,
        'responsible_id' => $responsible->id, 'supplier_id' => $supplier->id, 'external_reference' => 'NF-1001',
    ];
    $archivedSupplier = Supplier::factory()->create();
    $archivedSupplier->delete();
    $this->get(route('erp.inventory.movements.receipt'))->assertInertia(fn (Assert $page) => $page
        ->where('responsibleId', $user->id)
        ->where('suppliers', fn ($options) => collect($options)->pluck('id')->contains($supplier->id)
            && ! collect($options)->pluck('id')->contains($archivedSupplier->id)));
    $this->postJson(route('erp.inventory.movements.store-receipt'), [...$receipt, 'supplier_id' => $archivedSupplier->id, 'responsible_id' => null])
        ->assertUnprocessable()->assertJsonValidationErrors(['supplier_id', 'responsible_id']);
    $this->postJson(route('erp.inventory.movements.store-receipt'), [...$receipt, 'quantity_milliunits' => 500])
        ->assertUnprocessable()->assertJsonValidationErrors('quantity_milliunits');
    expect($product->batches()->count())->toBe(0);
    $this->post(route('erp.inventory.movements.store-receipt'), $receipt)
        ->assertRedirect(route('erp.inventory.movements.index'))
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'Stock movement recorded.']);
    $batch = $product->batches()->firstOrFail();
    $this->assertDatabaseHas('stock_movements', [
        'product_batch_id' => $batch->id, 'created_by_id' => $user->id,
        'responsible_id' => $responsible->id, 'supplier_id' => $supplier->id, 'external_reference' => 'NF-1001',
    ]);

    $this->get(route('erp.inventory.movements.index'))->assertInertia(fn (Assert $page) => $page
        ->component('erp/inventory/movements/index'));

    $this->get(route('erp.inventory.movements.issue'))->assertInertia(fn (Assert $page) => $page
        ->component('erp/inventory/movements/create')
        ->where('direction', 'issue')
        ->where('options', fn ($options) => collect($options)->pluck('id')->contains($product->id)));

    $issue = [
        'product_id' => $product->id, 'storage_location_id' => $location->id,
        'quantity_milliunits' => 1000, 'occurred_at' => $when,
        'responsible_id' => $responsible->id, 'requester_id' => $user->id,
    ];
    $this->postJson(route('erp.inventory.movements.store-issue'), [...$issue, 'quantity_milliunits' => 3000])
        ->assertUnprocessable()->assertJsonValidationErrors('quantity_milliunits');
    $this->post(route('erp.inventory.movements.store-issue'), $issue)
        ->assertRedirect(route('erp.inventory.movements.index'));
    expect($product->currentStockMilliunits())->toBe(1000);
});

it('keeps selected category IDs available while the product editor loads category options', function (): void {
    $user = User::factory()->create()->givePermissionTo(['product.index', 'product.edit']);
    $product = Product::factory()->create();
    $selected = Category::factory()->create(['name' => 'Tea']);
    $other = Category::factory()->create(['name' => 'Coffee']);
    $product->categories()->attach($selected);

    $this->actingAs($user)->get(route('erp.inventory.products.edit', $product))
        ->assertModal('erp/inventory/products/edit')
        ->assertInertia(fn (Assert $page) => $page
            ->where('productForm.product.category_ids', [$selected->id])
            ->missing('productForm.categories')
            ->loadDeferredProps(fn (Assert $reload) => $reload
                ->where('productForm.categories', fn ($options) => collect($options)->pluck('name', 'id')
                    ->only([$selected->id, $other->id])->all() === [$other->id => 'Coffee', $selected->id => 'Tea'])));
});

it('stores processed product images and enforces the limit across edits', function (): void {
    $disk = Storage::fake('public');
    $user = User::factory()->create()->givePermissionTo(['product.create', 'product.edit']);
    $unit = UnitOfMeasure::factory()->create();
    $this->actingAs($user);

    $values = [
        'name' => 'Product with photos', 'cost_price_cents' => 100, 'sale_price_cents' => 200,
        'minimum_stock_milliunits' => 0, 'is_active' => '1',
    ];
    $create = [...$values, 'sku' => 'PHOTOS-1', 'unit_of_measure_id' => $unit->id];
    $store = route('erp.inventory.products.store');

    $this->post($store, [...$create, 'images' => [UploadedFile::fake()->create('notes.txt', 1, 'text/plain')]], ['Accept' => 'application/json'])
        ->assertUnprocessable()->assertJsonValidationErrors('images.0');
    $this->post($store, [...$create, 'images' => array_map(fn (int $index) => UploadedFile::fake()->image("image-$index.jpg"), range(1, 6))], ['Accept' => 'application/json'])
        ->assertUnprocessable()->assertJsonValidationErrors('images');

    $this->post($store, [...$create, 'images' => array_map(fn (int $index) => UploadedFile::fake()->image("image-$index.jpg"), range(1, 5))])
        ->assertRedirect(route('dashboard'));
    $product = Product::query()->where('sku', 'PHOTOS-1')->firstOrFail();
    $photos = $product->images()->get();
    expect($photos)->toHaveCount(5);
    expect($photos->first()->path)->toEndWith('.webp');
    $disk->assertExists($photos->pluck('path')->all());

    $update = route('erp.inventory.products.update', $product);
    $this->post($update, [...$values, '_method' => 'PATCH', 'images' => [UploadedFile::fake()->image('extra.png')]], ['Accept' => 'application/json'])
        ->assertUnprocessable()->assertJsonValidationErrors('images');
    $this->post($update, [
        ...$values, '_method' => 'PATCH', 'images' => [UploadedFile::fake()->image('replacement.png')],
        'remove_image_ids' => [$photos->first()->id],
    ])->assertRedirect(route('dashboard'));
    expect($product->images()->count())->toBe(5);
    expect($product->images()->whereKey($photos->first()->id)->exists())->toBeFalse();
    $disk->assertMissing($photos->first()->path);
});

it('posts a manual expense and exposes its type as text on cash flow pages', function (): void {
    $user = User::factory()->create()->givePermissionTo(['cash-entry.create', 'cash-entry.show']);
    $category = ExpenseCategory::factory()->create();
    $method = PaymentMethod::factory()->create();

    $this->actingAs($user)->get(route('erp.cash-flow.create-expense'))
        ->assertInertia(fn (Assert $page) => $page->where('kind', 'expense'));

    $this->post(route('erp.cash-flow.store-expense'), [
        'description' => 'Manual expense for cash flow',
        'amount_cents' => 500,
        'expense_category_id' => $category->id,
        'payment_method_id' => $method->id,
        'occurred_at' => now()->format('Y-m-d\TH:i'),
    ])->assertRedirect(route('dashboard'));

    $entry = CashEntry::query()->where('description', 'Manual expense for cash flow')->firstOrFail();
    expect($entry->type)->toBe(CashEntryType::Expense);

    $this->get(route('erp.cash-flow.show-entry', $entry))
        ->assertInertia(fn (Assert $page) => $page->where('details.Type', 'Expense'));
});

it('returns daily cash totals in cents across an inclusive custom period', function (): void {
    $user = User::factory()->create()->givePermissionTo('cash-entry.index');
    $method = PaymentMethod::factory()->create(['fee_type' => FeeType::Fixed, 'fee_rate' => 25]);
    $entries = CashEntry::factory()->for($method);
    $entries->create(['occurred_at' => '2024-11-17 00:00:00', 'amount_cents' => 1000]);
    $entries->create(['occurred_at' => '2024-11-17 13:00:00', 'amount_cents' => 250]);
    $entries->expense()->create(['occurred_at' => '2024-11-17 14:00:00', 'amount_cents' => 200]);
    $entries->expense()->create(['occurred_at' => '2024-11-19 23:59:59', 'amount_cents' => 500]);
    $entries->create(['occurred_at' => '2024-11-16 23:59:59']);
    $entries->expense()->create(['occurred_at' => '2024-11-20 00:00:00']);

    $this->actingAs($user)->get(route('erp.cash-flow.index', [
        'period' => 'custom', 'start' => '2024-11-17', 'end' => '2024-11-19',
    ]))->assertViewHas('page', fn (array $page): bool => data_get($page, 'liveProps.chartData.listeners.0.channel.name') === 'erp.cash-flow')
        ->assertInertia(fn (Assert $page) => $page
            ->where('summary.receipts', 1250)
            ->where('summary.expenses', 700)
            ->where('chartData', [
                ['date' => '2024-11-17', 'receipts' => 1250, 'expenses' => 200],
                ['date' => '2024-11-18', 'receipts' => 0, 'expenses' => 0],
                ['date' => '2024-11-19', 'receipts' => 0, 'expenses' => 500],
            ]));

    $this->get(route('erp.cash-flow.index', ['tab' => 'receipts']))
        ->assertInertia(fn (Assert $page) => $page->where('chartData', null));
});

it('covers the full cash flow preset with one chart row per day', function (string $preset, string $start, string $end, int $days): void {
    $user = User::factory()->create()->givePermissionTo('cash-entry.index');

    $this->actingAs($user)->get(route('erp.cash-flow.index', ['period' => $preset]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('period.start', $start)
            ->where('period.end', $end)
            ->where('period.today', '2026-11-23')
            ->has('chartData', $days)
            ->where('chartData.0.date', $start)
            ->where('chartData.'.($days - 1).'.date', $end));
})->with([
    'today' => ['today', '2026-11-23', '2026-11-23', 1],
    'week' => ['week', '2026-11-23', '2026-11-29', 7],
    'month' => ['month', '2026-11-01', '2026-11-30', 30],
]);

it('reports period totals and settles only the remaining balance once', function (): void {
    $user = User::factory()->create()->givePermissionTo(['cash-entry.index', 'cash-entry.create', 'financial-account.index', 'financial-account.show']);
    $this->actingAs($user);
    $before = $this->get(route('erp.cash-flow.index'))->inertiaProps('summary');
    $twoDayRange = route('erp.cash-flow.index', [
        'period' => 'custom', 'start' => today()->subDay()->toDateString(), 'end' => today()->toDateString(),
    ]);
    $beforeRange = $this->get($twoDayRange)->inertiaProps('summary');
    $method = PaymentMethod::factory()->create(['fee_type' => FeeType::Fixed, 'fee_rate' => 25, 'is_active' => true]);
    $payable = FinancialAccount::factory()->payable()->create([
        'description' => 'Payable with a partial settlement', 'amount_cents' => 500, 'due_on' => today(),
    ]);
    CashEntry::factory()->for($method)->create(['amount_cents' => 1000]);
    CashEntry::factory()->for($method)->create(['amount_cents' => 700, 'occurred_at' => today()->subDay()]);
    CashEntry::factory()->forAccount($payable)->for($method)->create(['amount_cents' => 200]);

    $this->actingAs($user)->get(route('erp.cash-flow.index'))->assertInertia(fn (Assert $page) => $page
        ->where('period.preset', 'today')
        ->where('summary.receipts', $before['receipts'] + 1000)
        ->where('summary.expenses', $before['expenses'] + 200)
        ->where('summary.balance', $before['balance'] + 800)
        ->where('summary.net_profit', $before['net_profit'] + 750)
        ->where('summary.payables', $before['payables'] + 300)
        ->where('summary.receipt_count', $before['receipt_count'] + 1)
        ->where('summary.expense_count', $before['expense_count'] + 1));

    $this->get($twoDayRange)->assertInertia(fn (Assert $page) => $page->where('summary.receipt_count', $beforeRange['receipt_count'] + 2));

    $this->get(route('erp.cash-flow.index', ['tab' => 'payables', 'table' => ['search' => $payable->description]]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('table.rows.0.id', $payable->id)
            ->where('table.rows.0.status', 'partially_paid'));
    $this->get(route('erp.cash-flow.payables.show', $payable))
        ->assertModal('erp/cash-flow/payables/show', route('erp.cash-flow.index', absolute: false))
        ->assertInertia(fn (Assert $page) => $page->where('details.Status', 'Partially Paid'));
    $payment = ['payment_method_id' => $method->id, 'occurred_at' => now()->format('Y-m-d\TH:i'), 'expected_amount_cents' => 300];
    $url = route('erp.cash-flow.payables.pay', $payable);
    $form = route('erp.cash-flow.payables.confirm-payment', $payable);
    $query = ['tab' => 'payables', 'period' => 'month'];
    $cashFlow = route('erp.cash-flow.index', $query);
    $headers = [Modal::HEADER_BASE_URL => route('erp.cash-flow.index', $query, absolute: false)];
    $this->get($form, $headers)->assertModal('erp/cash-flow/payables/payments/create', $headers[Modal::HEADER_BASE_URL]);
    $this->from($form)->post($url, [...$payment, 'expected_amount_cents' => 500], $headers)
        ->assertRedirect($cashFlow)
        ->assertSessionHasErrors('record')
        ->assertInertiaFlashMissing(ModalServiceProvider::FLASH_CLOSE);
    $this->from($form)->post($url, $payment, $headers)
        ->assertRedirect($cashFlow)
        ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE, 'top')
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'Payment recorded.']);
    $this->postJson($url, $payment)->assertUnprocessable()->assertJsonValidationErrors('record');

    expect($payable->fresh()->status)->toBe(FinancialAccountStatus::Paid);
    expect($payable->cashEntries()->count())->toBe(2);
    expect($payable->cashEntries()->latest('id')->first()->amount_cents)->toBe(300);

    $cancel = route('erp.cash-flow.payables.destroy', $payable);
    $this->deleteJson($cancel)->assertForbidden();
    $user->givePermissionTo('financial-account.cancel');
    $this->deleteJson($cancel)->assertUnprocessable()->assertJsonValidationErrors('record');
});

it('permits administrators to delegate only permissions they hold and assigns custom roles to users', function (): void {
    $administrator = User::factory()->create()->givePermissionTo(['role.create', 'user.create', 'product.index']);
    $allowed = Permission::findByName('product.index');
    $forbidden = Permission::findByName('cash-entry.index');
    $this->actingAs($administrator);

    $this->post(route('erp.administrative.roles.store'), ['name' => 'inventory-reader', 'permission_ids' => [$forbidden->id]])
        ->assertForbidden();
    $this->post(route('erp.administrative.roles.store'), ['name' => 'inventory-reader', 'permission_ids' => [$allowed->id]])
        ->assertRedirect(route('dashboard'));
    $role = Role::findByName('inventory-reader');

    $this->post(route('erp.administrative.users.store'), [
        'name' => 'Warehouse manager', 'email' => 'warehouse@example.test', 'role_ids' => [$role->id],
        'password' => 'testPass123!', 'password_confirmation' => 'testPass123!',
    ])->assertRedirect(route('dashboard'));

    expect(User::query()->where('email', 'warehouse@example.test')->firstOrFail()->can('product.index'))->toBeTrue();
});
