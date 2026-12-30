<?php

declare(strict_types=1);

use App\Enums\RoleEnum;
use App\Models\Supplier;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->withoutVite();
});

it('creates a supplier and lists its contact information', function (): void {
    $actor = User::factory()->create()->assignRole(RoleEnum::Purchasing);
    $values = ['name' => 'Hardware Distributor', 'email' => 'sales@example.com', 'phone' => '+55 11 5555-0100'];

    $this->actingAs($actor)->postJson(route('erp.settings.suppliers.store'), [...$values, 'email' => 'invalid'])
        ->assertUnprocessable()->assertJsonValidationErrors('email');
    $this->post(route('erp.settings.suppliers.store'), $values)->assertRedirectToRoute('erp.settings.suppliers.index');

    $supplier = Supplier::query()->where('name', $values['name'])->firstOrFail();
    $filteredIndex = route('erp.settings.suppliers.index', ['table' => ['search' => $values['name']]]);
    $this->get($filteredIndex)
        ->assertInertia(fn (Assert $page) => $page->component('erp/settings/suppliers/index')
            ->where('table.rows.0.email', $values['email'])
            ->where('table.rows.0.phone', $values['phone']));

    $this->patch(route('erp.settings.suppliers.update', $supplier), [...$values, 'phone' => null])
        ->assertRedirect($filteredIndex);
    expect($supplier->refresh()->phone)->toBeNull();
});

it('requires supplier permissions for listing and registration', function (): void {
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Sales));
    $this->get(route('erp.settings.suppliers.index'))->assertForbidden();
    $this->post(route('erp.settings.suppliers.store'), ['name' => 'Restricted'])->assertForbidden();
});

it('redirects bookmarked inventory supplier pages to system settings', function (string $path, string $action, array $parameters): void {
    $actor = User::factory()->create()->assignRole(RoleEnum::Purchasing);

    $this->actingAs($actor)->get("/erp/inventory/suppliers$path")
        ->assertRedirectToRoute("erp.settings.suppliers.$action", $parameters);
})->with([
    'filtered archive' => ['?trashed=only&table[search]=Hardware', 'index', ['trashed' => 'only', 'table' => ['search' => 'Hardware']]],
    'create' => ['/create?standalone=1', 'create', ['standalone' => 1]],
    'details' => ['/42', 'show', ['supplier' => 42]],
    'edit' => ['/42/edit', 'edit', ['supplier' => 42]],
]);
