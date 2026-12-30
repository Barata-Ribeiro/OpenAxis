<?php

declare(strict_types=1);

use App\Enums\RoleEnum;
use App\Models\Customer;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->withoutVite();
});

it('lets sales staff register, find and update customer contacts', function (): void {
    $actor = User::factory()->create()->assignRole(RoleEnum::Sales);
    $values = ['name' => 'Ana Souza', 'phone' => '+55 11 5555-0123', 'email' => 'ana.souza@example.com'];

    $this->actingAs($actor)->get(route('erp.settings.customers.create'))
        ->assertModal('erp/settings/customers/create');
    $this->post(route('erp.settings.customers.store'), $values)->assertRedirectToRoute('erp.settings.customers.index');
    $this->assertDatabaseHas(Customer::class, $values);

    $customer = Customer::query()->where('email', $values['email'])->firstOrFail();
    $filteredIndex = route('erp.settings.customers.index', ['table' => ['search' => $values['email']]]);
    $this->get($filteredIndex)->assertInertia(fn (Assert $page) => $page
        ->component('erp/settings/customers/index')
        ->where('table.total', 1)
        ->where('table.rows.0.id', $customer->id)
        ->where('table.rows.0.phone', $values['phone']));
    $this->get(route('erp.settings.customers.edit', $customer))
        ->assertModal('erp/settings/customers/edit')
        ->assertInertia(fn (Assert $page) => $page->where('values', $values));

    $updated = [...$values, 'name' => 'Ana Silva', 'phone' => null];
    $this->from($filteredIndex)->patch(route('erp.settings.customers.update', $customer), $updated)
        ->assertRedirect($filteredIndex);
    $this->assertDatabaseHas(Customer::class, ['id' => $customer->id, ...$updated]);
});

it('rejects invalid customer contact details', function (): void {
    $actor = User::factory()->create()->assignRole(RoleEnum::Sales);

    $this->actingAs($actor)->post(route('erp.settings.customers.store'), [
        'phone' => str_repeat('1', 41), 'email' => 'invalid',
    ])->assertInvalid(['name', 'phone', 'email']);
    $this->assertDatabaseMissing(Customer::class, ['email' => 'invalid']);
});

it('limits finance and auditors to reading customers', function (RoleEnum $role): void {
    $actor = User::factory()->create()->assignRole($role);
    $customer = Customer::factory()->create();

    $this->actingAs($actor)->get(route('erp.settings.customers.index'))->assertOk();
    $this->get(route('erp.settings.customers.show', $customer))
        ->assertModal('erp/settings/customers/show')
        ->assertInertia(fn (Assert $page) => $page->where('details.Name', $customer->name));
    $this->post(route('erp.settings.customers.store'), ['name' => 'Restricted'])->assertForbidden();
    $this->patch(route('erp.settings.customers.update', $customer), ['name' => 'Restricted'])->assertForbidden();
    $this->assertDatabaseMissing(Customer::class, ['name' => 'Restricted']);
})->with([RoleEnum::Finance, RoleEnum::Auditor]);

it('requires archive permission even for staff who can edit customers', function (): void {
    $customer = Customer::factory()->create();
    $sales = User::factory()->create()->assignRole(RoleEnum::Sales);
    $admin = User::factory()->create()->assignRole(RoleEnum::SuperAdmin);

    $this->actingAs($sales)->delete(route('erp.settings.customers.destroy', $customer))->assertForbidden();
    $this->assertNotSoftDeleted($customer);
    $this->actingAs($admin)->delete(route('erp.settings.customers.destroy', $customer))->assertRedirectToRoute('erp.settings.customers.index');
    $this->actingAs($sales)->patch(route('erp.settings.customers.restore', $customer))->assertForbidden();
    $this->assertSoftDeleted($customer);
});

it('protects customer data from guests and purchasing staff', function (): void {
    $this->get(route('erp.settings.customers.index'))->assertRedirectToRoute('login');

    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Purchasing));
    $this->get(route('erp.settings.customers.index'))->assertForbidden();
    $this->get(route('erp.settings.customers.show', Customer::factory()->create()))->assertForbidden();
});
