<?php

declare(strict_types=1);

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\StockMovement;
use App\Models\StorageLocation;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->withoutVite();
});

it('ranks stock by movement volume and applies multiple categories before limiting products', function (): void {
    $actor = User::factory()->create()->givePermissionTo('product.index');
    $overlapping = Category::factory(2)->create();
    $location = StorageLocation::factory()->create();
    $product = Product::factory()->create();
    $product->categories()->attach($overlapping);
    $batch = ProductBatch::factory()->for($product)->create();
    StockMovement::factory()->for($batch)->for($location)->opening(42_000)->create(['quantity_milliunits' => 40_000_000]);
    StockMovement::factory()->for($batch)->for($location)->create([
        'type' => StockMovement::TYPE_ISSUE, 'quantity_milliunits' => -30_000_000,
    ]);

    $extraCategories = Category::factory(9)->create();
    foreach ($extraCategories as $index => $category) {
        $extra = Product::factory()->create();
        $extra->categories()->attach($category);
        StockMovement::factory()->for(ProductBatch::factory()->for($extra)->create())->for($location)->create([
            'quantity_milliunits' => 20_000_000 - $index * 1_000,
        ]);
    }
    $smallCategory = $extraCategories->last();
    $smallProduct = $smallCategory->products()->firstOrFail();

    $this->actingAs($actor)->get(route('erp.inventory.index'))->assertInertia(fn (Assert $page) => $page
        ->where('productChart.categoryIds', [])
        ->has('productChart.rows', 8)
        ->where('productChart.rows.0.id', $product->id)
        ->where('productChart.rows.0.stock', 10_000)
        ->where('productChart.rows.0.inbound', 0)
        ->where('productChart.rows.0.outbound', 30_000)
        ->has('categoryChart.rows', 6)
        ->where('categoryChart.rows.0.id', $overlapping->first()->id)
        ->where('categoryChart.rows.0.outbound', 30_000)
        ->where('categoryChart.rows.1.id', $overlapping->last()->id)
        ->missing('categories')
        ->loadDeferredProps(fn (Assert $reload) => $reload
            ->where('categories', fn ($rows) => collect($rows)->pluck('id')->contains($smallCategory->id))));

    $categoryIds = [...$overlapping->modelKeys(), $smallCategory->id];
    $this->get(route('erp.inventory.index', ['category_ids' => $categoryIds]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('productChart.categoryIds', $categoryIds)
            ->has('productChart.rows', 2)
            ->where('productChart.rows.0.outbound', 30_000)
            ->where('productChart.rows.1.id', $smallProduct->id)
            ->has('categoryChart.rows', 6));
    $this->get(route('erp.inventory.index', ['category_ids' => [$smallCategory->id]]))
        ->assertInertia(fn (Assert $page) => $page
            ->has('productChart.rows', 1)
            ->where('productChart.rows.0.id', $smallProduct->id));
});

it('counts the top five receipt suppliers including older purchase order receipts', function (): void {
    $actor = User::factory()->create()->givePermissionTo('product.index');
    $location = StorageLocation::factory()->create();
    $batch = ProductBatch::factory()->create();
    $suppliers = Supplier::factory(6)->create();

    foreach ($suppliers as $index => $supplier) {
        StockMovement::factory(15 - $index)->for($batch)->for($location)->for($supplier)->create();
    }

    $leadingSupplier = $suppliers->first();
    $purchase = Order::factory()->purchase($leadingSupplier)->confirmed()->create();
    $item = OrderItem::factory()->for($purchase)->for($batch->product)->create(['quantity_milliunits' => 1_000]);
    StockMovement::factory()->for($batch)->for($location)->for($item)->create();
    $leadingSupplier->delete();

    $this->actingAs($actor)->get(route('erp.inventory.index'))->assertInertia(fn (Assert $page) => $page
        ->has('supplierChart', 5)
        ->where('supplierChart.0.id', $leadingSupplier->id)
        ->where('supplierChart.0.receipts', 16)
        ->where('supplierChart.4.id', $suppliers[4]->id));
});

it('reports inbound and outbound totals and uses the exact date boundaries of all four trend periods', function (): void {
    $actor = User::factory()->create()->givePermissionTo('product.index');
    $location = StorageLocation::factory()->create();
    $batch = ProductBatch::factory()->create();
    $this->actingAs($actor)->travelTo(Carbon::parse('2025-03-15 12:00:00'));
    $url = route('erp.inventory.index');
    $before = $this->get($url)->inertiaProps('movementTotals');

    StockMovement::factory()->for($batch)->for($location)->opening(20_000)->create([
        'quantity_milliunits' => 20_000, 'occurred_at' => today()->subYear(),
    ]);
    foreach ([[-365, 8], [-364, 7], [-90, 6], [-89, 5], [-60, 4], [-59, -1], [-30, 3], [-29, 2], [0, -2], [1, 10]] as [$offset, $units]) {
        $movement = StockMovement::factory()->for($batch)->for($location)->create([
            'type' => $units > 0 ? StockMovement::TYPE_RECEIPT : StockMovement::TYPE_ISSUE,
            'quantity_milliunits' => $units * 1000, 'occurred_at' => today()->addDays($offset)->setTime(6, 15),
        ]);
        if ($offset === 0) {
            StockMovement::factory()->for($batch)->for($location)->create([
                'type' => StockMovement::TYPE_RETURN, 'return_of_id' => $movement->id,
                'quantity_milliunits' => 1_000, 'occurred_at' => today()->setTime(8, 0),
            ]);
        }
    }

    $this->get($url)->assertInertia(fn (Assert $page) => $page
        ->where('movementTotals.inbound', $before['inbound'] + 46)
        ->where('movementTotals.outbound', $before['outbound'] + 3));
    foreach ([
        ['30', 29, 30, 3, 2],
        ['60', 59, 9, 6, 3],
        ['90', 89, 13, 15, 3],
        ['year', 364, 13, 28, 3],
    ] as [$period, $offset, $buckets, $inbound, $outbound]) {
        $this->get(route('erp.inventory.index', ['movement_period' => $period]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('movementTrend.period', $period)
                ->has('movementTrend.rows', $buckets)
                ->where('movementTrend.rows.0.start', today()->subDays($offset)->toDateString())
                ->where('movementTrend.rows.'.($buckets - 1).'.end', today()->toDateString())
                ->where('movementTrend.rows', fn ($rows) => collect($rows)->sum('inbound') === $inbound
                    && collect($rows)->sum('outbound') === $outbound));
    }
});
