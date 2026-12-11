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
