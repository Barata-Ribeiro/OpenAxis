<?php

declare(strict_types=1);

use App\Enums\RoleEnum;
use App\Models\Service;
use App\Models\User;

it('lets catalog managers register and update freely named services with prices in cents', function (): void {
    $manager = User::factory()->create()->assignRole(RoleEnum::CatalogManager);
    $data = [
        'code' => 'EL-01',
        'name' => 'Eletricista — instalação & reparo',
        'description' => 'Visita técnica',
        'cost_price_cents' => 4_500,
        'sale_price_cents' => 12_345,
        'is_active' => true,
    ];

    $this->actingAs($manager)->post(route('erp.settings.services.store'), $data)
        ->assertRedirectToRoute('erp.settings.services.index');
    $this->assertDatabaseHas(Service::class, $data);

    $service = Service::where('code', 'EL-01')->firstOrFail();
    $updated = [...$data, 'cost_price_cents' => 0, 'sale_price_cents' => 0, 'is_active' => false];
    $this->patch(route('erp.settings.services.update', $service), $updated)
        ->assertRedirectToRoute('erp.settings.services.index');
    $this->assertDatabaseHas(Service::class, $updated);
});

it('rejects duplicate codes and invalid prices', function (): void {
    $manager = User::factory()->create()->assignRole(RoleEnum::CatalogManager);
    $service = Service::factory()->create();

    $this->actingAs($manager)->post(route('erp.settings.services.store'), [
        'code' => $service->code, 'cost_price_cents' => -1, 'sale_price_cents' => -1, 'is_active' => true,
    ])->assertInvalid(['name', 'code', 'cost_price_cents', 'sale_price_cents']);
});

it('keeps the catalog read-only for sales staff', function (): void {
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Sales))
        ->post(route('erp.settings.services.store'))->assertForbidden();
});
