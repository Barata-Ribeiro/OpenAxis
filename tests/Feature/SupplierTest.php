<?php

declare(strict_types=1);

use App\Models\Supplier;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->withoutVite();
});

it('creates a supplier and lists its contact information', function (): void {
    $actor = User::factory()->create()->givePermissionTo(['supplier.index', 'supplier.create', 'supplier.edit']);
    $values = ['name' => 'Hardware Distributor', 'email' => 'sales@example.com', 'phone' => '+55 11 5555-0100'];

    $this->actingAs($actor)->postJson(route('erp.inventory.suppliers.store'), [...$values, 'email' => 'invalid'])
        ->assertUnprocessable()->assertJsonValidationErrors('email');
    $this->post(route('erp.inventory.suppliers.store'), $values)->assertRedirect(route('erp.inventory.suppliers.index'));

    $supplier = Supplier::query()->where('name', $values['name'])->firstOrFail();
    $filteredIndex = route('erp.inventory.suppliers.index', ['table' => ['search' => $values['name']]]);
    $this->get($filteredIndex)
        ->assertInertia(fn (Assert $page) => $page->component('erp/inventory/suppliers/index')
            ->where('table.rows.0.email', $values['email'])
            ->where('table.rows.0.phone', $values['phone']));

    $this->patch(route('erp.inventory.suppliers.update', $supplier), [...$values, 'phone' => null])
        ->assertRedirect($filteredIndex);
    expect($supplier->refresh()->phone)->toBeNull();
});

it('requires supplier permissions for listing and registration', function (): void {
    $this->actingAs(User::factory()->create());
    $this->get(route('erp.inventory.suppliers.index'))->assertForbidden();
    $this->post(route('erp.inventory.suppliers.store'), ['name' => 'Restricted'])->assertForbidden();
});
