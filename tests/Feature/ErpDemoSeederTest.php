<?php

declare(strict_types=1);

use App\Models\Product;
use App\Models\StockMovement;
use Database\Seeders\ErpDemoSeeder;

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
