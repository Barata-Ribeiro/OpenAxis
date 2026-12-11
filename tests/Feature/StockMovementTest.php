<?php

declare(strict_types=1);

use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\StockMovement;
use App\Models\StorageLocation;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->withoutVite();
});

it('issues stock from the oldest batches at the selected location and records both people on each allocation', function (): void {
    $actor = User::factory()->create()->givePermissionTo(['stock-movement.create', 'stock-movement.show']);
    $responsible = User::factory()->create();
    $requester = User::factory()->create();
    $product = Product::factory()->create();
    $location = StorageLocation::factory()->create();
    $otherLocation = StorageLocation::factory()->create();

    [$recent, $old, $elsewhere] = ProductBatch::factory(3)->for($product)->create()->all();
    StockMovement::factory()->for($recent)->for($location)->create([
        'quantity_milliunits' => 4_000, 'occurred_at' => today()->subDays(2),
    ]);
    StockMovement::factory()->for($old)->for($location)->create([
        'quantity_milliunits' => 3_000, 'occurred_at' => today()->subDays(4),
    ]);
    StockMovement::factory()->for($elsewhere)->for($otherLocation)->create([
        'quantity_milliunits' => 6_000, 'occurred_at' => today()->subDays(6),
    ]);

    $payload = [
        'product_id' => $product->id, 'storage_location_id' => $location->id,
        'responsible_id' => $responsible->id, 'requester_id' => $requester->id,
        'quantity_milliunits' => 5_000, 'occurred_at' => today()->format('Y-m-d\TH:i'),
        'notes' => 'Maintenance request',
    ];
    $this->actingAs($actor);
    $this->postJson(route('erp.inventory.movements.store-issue'), [...$payload, 'requester_id' => null])
        ->assertUnprocessable()->assertJsonValidationErrors('requester_id');
    $this->postJson(route('erp.inventory.movements.store-issue'), [...$payload, 'quantity_milliunits' => 8_000])
        ->assertUnprocessable()->assertJsonValidationErrors('quantity_milliunits');
    expect($product->stockMovements()->where('type', StockMovement::TYPE_ISSUE)->count())->toBe(0);

    $this->post(route('erp.inventory.movements.store-issue'), $payload)->assertRedirect(route('dashboard'));

    $issues = $product->stockMovements()->where('type', StockMovement::TYPE_ISSUE)->orderBy('stock_movements.id')->get();
    expect($issues->pluck('product_batch_id')->all())->toBe([$old->id, $recent->id])
        ->and($issues->pluck('quantity_milliunits')->all())->toBe([-3_000, -2_000])
        ->and($issues->pluck('responsible_id')->all())->toBe([$responsible->id, $responsible->id])
        ->and($issues->pluck('requester_id')->all())->toBe([$requester->id, $requester->id])
        ->and($issues->pluck('created_by_id')->all())->toBe([$actor->id, $actor->id]);
    $this->get(route('erp.inventory.movements.show', $issues->first()))
        ->assertInertia(fn (Assert $page) => $page
            ->where('details.Responsible', $responsible->name)
            ->where('details.Requester', $requester->name)
            ->where('details.Notes', 'Maintenance request'));
});

it('rejects an issue backdated before stock was available or that would overdraw a later balance', function (): void {
    $actor = User::factory()->create()->givePermissionTo('stock-movement.create');
    $location = StorageLocation::factory()->create();
    $batch = ProductBatch::factory()->create();

    foreach ([[-5, 5_000], [-3, -4_000], [-1, 5_000]] as [$day, $quantity]) {
        StockMovement::factory()->for($batch)->for($location)->create([
            'type' => $quantity > 0 ? StockMovement::TYPE_RECEIPT : StockMovement::TYPE_ISSUE,
            'quantity_milliunits' => $quantity,
            'occurred_at' => today()->addDays($day),
        ]);
    }

    $this->actingAs($actor);
    foreach ([8, 4] as $daysAgo) {
        $this->postJson(route('erp.inventory.movements.store-issue'), [
            'product_id' => $batch->product_id, 'storage_location_id' => $location->id,
            'responsible_id' => $actor->id, 'requester_id' => $actor->id,
            'quantity_milliunits' => 2_000, 'occurred_at' => today()->subDays($daysAgo)->format('Y-m-d\TH:i'),
        ])->assertUnprocessable()->assertJsonValidationErrors('quantity_milliunits');
    }

    expect($batch->stockMovements()->count())->toBe(3);
});

it('returns stock to the original lot and location and limits cumulative returns to the issued quantity', function (): void {
    $actor = User::factory()->create()->givePermissionTo(['stock-movement.create', 'stock-movement.index']);
    $responsible = User::factory()->create();
    $requester = User::factory()->create();
    $batch = ProductBatch::factory()->create();
    $otherProduct = Product::factory()->create();
    $location = StorageLocation::factory()->create();
    $receipt = StockMovement::factory()->for($batch)->for($location)->create([
        'quantity_milliunits' => 8_000, 'occurred_at' => today()->subDays(5),
    ]);
    $issue = StockMovement::factory()->for($batch)->for($location)->create([
        'type' => StockMovement::TYPE_ISSUE, 'quantity_milliunits' => -6_000,
        'occurred_at' => today()->subDays(3),
    ]);
    $url = route('erp.inventory.movements.return-stock', ['product_id' => $batch->product_id]);
    $payload = [
        'product_id' => $batch->product_id, 'return_of_id' => $issue->id,
        'responsible_id' => $responsible->id, 'requester_id' => $requester->id,
        'quantity_milliunits' => 4_000, 'occurred_at' => today()->format('Y-m-d\TH:i'),
        'notes' => 'Unused material',
    ];

    $this->actingAs($actor)->get($url)->assertInertia(fn (Assert $page) => $page
        ->component('erp/inventory/movements/create')
        ->where('direction', 'return')
        ->where('options', fn ($options) => collect($options)->pluck('id')->contains($batch->product_id)
            && ! collect($options)->pluck('id')->contains($otherProduct->id))
        ->where('originalIssues.rows.0.id', $issue->id)
        ->where('originalIssues.rows.0.remaining', 6));

    foreach ([
        ['return_of_id', $receipt->id, 'return_of_id'],
        ['product_id', $otherProduct->id, 'return_of_id'],
        ['occurred_at', today()->subDays(4)->format('Y-m-d\TH:i'), 'occurred_at'],
    ] as [$field, $invalidValue, $errorField]) {
        $this->postJson(route('erp.inventory.movements.store-return'), [...$payload, $field => $invalidValue])
            ->assertUnprocessable()->assertJsonValidationErrors($errorField);
    }

    $this->post(route('erp.inventory.movements.store-return'), $payload)
        ->assertRedirect(route('erp.inventory.movements.index'));
    $this->assertDatabaseHas('stock_movements', [
        'return_of_id' => $issue->id, 'product_batch_id' => $batch->id, 'storage_location_id' => $location->id,
        'created_by_id' => $actor->id, 'responsible_id' => $responsible->id, 'requester_id' => $requester->id,
        'quantity_milliunits' => 4_000, 'type' => StockMovement::TYPE_RETURN, 'notes' => 'Unused material',
    ]);
    $this->get($url)->assertInertia(fn (Assert $page) => $page->where('originalIssues.rows.0.remaining', 2));

    $this->postJson(route('erp.inventory.movements.store-return'), $payload)
        ->assertUnprocessable()->assertJsonValidationErrors('quantity_milliunits');
    $this->post(route('erp.inventory.movements.store-return'), [...$payload, 'quantity_milliunits' => 2_000])
        ->assertRedirect(route('erp.inventory.movements.index'));
    $this->get($url)->assertInertia(fn (Assert $page) => $page->has('originalIssues.rows', 0));
    expect($batch->product->currentStockMilliunits())->toBe(8_000);
});
