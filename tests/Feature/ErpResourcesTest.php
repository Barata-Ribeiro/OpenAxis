<?php

declare(strict_types=1);

use App\Enums\FeeType;
use App\Models\Category;
use App\Models\Customer;
use App\Models\ExpenseCategory;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Service;
use App\Models\StorageLocation;
use App\Models\Supplier;
use App\Models\UnitOfMeasure;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use InertiaUI\Modal\Modal;
use InertiaUI\Modal\ModalServiceProvider;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

beforeEach(function (): void {
    $this->withoutVite();
});

it('opens quick creation forms as standalone pages while keeping the default modal', function (
    string $route,
    string $permission,
    string $component,
): void {
    $user = User::factory()->create()->givePermissionTo(["$permission.create", "$permission.index"]);

    $this->actingAs($user)->get(route($route, ['standalone' => true]))
        ->assertInertia(fn (Assert $page) => $page
            ->component($component)
            ->missing('modal')
            ->missing(Modal::PROP));

    $this->get(route($route))->assertModal($component);
})->with([
    'service' => ['erp.settings.services.create', 'service', 'erp/settings/services/create'],
    'appointment' => ['erp.services.appointments.create', 'appointment', 'erp/services/create'],
]);

it('lists archived records separately and restores them with the corresponding resource routes', function (
    string $resource,
    string $permission,
    string $page,
    string $title,
    string $model,
): void {
    $actor = User::factory()->create()->givePermissionTo([
        "$permission.index", "$permission.show", "$permission.edit", "$permission.destroy",
    ]);
    $name = 'Archive lifecycle fixture';
    /** @var Model $record */
    $record = $model::factory()->create(['name' => $name]);
    $id = $record->getKey();
    $filter = ['table' => ['search' => $name]];
    $activeUrl = route("$resource.index", $filter);
    $archivedUrl = route("$resource.index", ['trashed' => 'only', ...$filter]);

    $this->actingAs($actor)->from($activeUrl)->delete(route("$resource.destroy", $id))
        ->assertRedirect($activeUrl)
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => "$title archived."]);
    $this->assertSoftDeleted($record);

    $this->get($activeUrl)->assertInertia(fn (Assert $response) => $response
        ->component("$page/index")
        ->where('archived', false)
        ->where('table.total', 0));
    $this->get($archivedUrl)->assertInertia(fn (Assert $response) => $response
        ->component("$page/index")
        ->where('archived', true)
        ->where('table.total', 1)
        ->where('table.rows.0.id', $id)
        ->whereNot('table.rows.0.deleted_at', null));

    $this->get(route("$resource.show", $id), [
        Modal::HEADER_BASE_URL => $archivedUrl,
    ])->assertModal("$page/show", route("$resource.index", ['trashed' => 'only', ...$filter], absolute: false))
        ->assertInertia(fn (Assert $response) => $response->where('title', $name)->where('modal', true));
    $this->get(route("$resource.edit", $id))->assertNotFound();

    $this->from($archivedUrl)->patch(route("$resource.restore", $id))
        ->assertRedirect($archivedUrl)
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => "$title restored."]);
    $this->assertNotSoftDeleted($record);
    $this->get($archivedUrl)->assertInertia(fn (Assert $response) => $response->where('table.total', 0));
    $this->patch(route("$resource.restore", $id))->assertNotFound();
})->with([
    'payment methods' => ['erp.settings.payment-methods', 'payment-method', 'erp/settings/payment-methods', 'Payment method', PaymentMethod::class],
    'expense categories' => ['erp.settings.expense-categories', 'expense-category', 'erp/settings/expense-categories', 'Expense category', ExpenseCategory::class],
    'product categories' => ['erp.settings.categories', 'category', 'erp/settings/categories', 'Product category', Category::class],
    'units of measure' => ['erp.settings.units', 'unit-of-measure', 'erp/settings/units', 'Unit of measure', UnitOfMeasure::class],
    'storage locations' => ['erp.settings.locations', 'storage-location', 'erp/settings/locations', 'Storage location', StorageLocation::class],
    'services' => ['erp.settings.services', 'service', 'erp/settings/services', 'Service', Service::class],
    'suppliers' => ['erp.settings.suppliers', 'supplier', 'erp/settings/suppliers', 'Supplier', Supplier::class],
    'customers' => ['erp.settings.customers', 'customer', 'erp/settings/customers', 'Customer', Customer::class],
    'products' => ['erp.inventory.products', 'product', 'erp/inventory/products', 'Product', Product::class],
]);

it('requires the archive permission to restore an archived record', function (): void {
    $record = PaymentMethod::factory()->create();
    $record->delete();

    $actor = User::factory()->create()->givePermissionTo(['payment-method.index', 'payment-method.edit']);
    $this->actingAs($actor)
        ->patch(route('erp.settings.payment-methods.restore', $record))
        ->assertForbidden();

    $this->assertSoftDeleted($record);
});

it('uses the payment method pages and validates updates against the bound record', function (): void {
    $actor = User::factory()->create()->givePermissionTo(['payment-method.create', 'payment-method.edit', 'payment-method.show']);
    $this->actingAs($actor)->get(route('erp.settings.payment-methods.create'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('erp/settings/payment-methods/create')
            ->missing('modal')
            ->where('values.fee_type', 'fixed'));

    $values = ['name' => 'Test terminal', 'fee_type' => 'percentage', 'fee_rate' => 150, 'is_active' => true];
    $this->post(route('erp.settings.payment-methods.store'), $values)
        ->assertRedirect(route('dashboard'))
        ->assertInertiaFlashMissing(ModalServiceProvider::FLASH_CLOSE)
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'Payment method created.']);
    $method = PaymentMethod::query()->where('name', $values['name'])->firstOrFail();
    $other = PaymentMethod::factory()->create();

    $this->get(route('erp.settings.payment-methods.edit', $method))->assertInertia(fn (Assert $page) => $page
        ->component('erp/settings/payment-methods/edit')
        ->where('id', $method->id)
        ->where('values.name', $method->name)
        ->where('values.fee_type', 'percentage'));

    $this->get(route('erp.settings.payment-methods.show', $method))->assertInertia(fn (Assert $page) => $page
        ->where('details.Fee type', 'Percentage')
        ->where('details.Fee rate.feeType', 'percentage'));

    $url = route('erp.settings.payment-methods.update', $method);
    $this->patchJson($url, [...$values, 'name' => $other->name])->assertUnprocessable()->assertJsonValidationErrors('name');
    $this->patchJson($url, [...$values, 'fee_type' => 'variable'])->assertUnprocessable()->assertJsonValidationErrors('fee_type');
    $this->patchJson($url, [...$values, 'fee_rate' => 10_001])->assertUnprocessable()->assertJsonValidationErrors('fee_rate');
    $this->patch($url, [...$values, 'fee_rate' => 225])
        ->assertRedirect(route('dashboard'))
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'Payment method updated.']);

    expect($method->refresh()->fee_type)->toBe(FeeType::Percentage)
        ->and($method->fee_rate)->toBe(225);
});

it('lists administrative roles with their guard and filterable counts', function (): void {
    $actor = User::factory()->create()->givePermissionTo('role.index');
    $role = Role::create(['name' => 'Administrative fixture'])->givePermissionTo(['user.index', 'user.show']);
    User::factory()->count(2)->create()->each->assignRole($role);
    Role::create(['name' => 'Administrative empty fixture']);

    $this->actingAs($actor)->get(route('erp.administrative.roles.index', ['table' => [
        'search' => 'Administrative',
        'filters' => [['id' => 'permissions_count', 'operator' => 'greaterThan', 'value' => 0]],
        'sorting' => [['id' => 'users_count', 'desc' => 1]],
    ]]))->assertInertia(fn (Assert $page) => $page
        ->component('erp/administrative/roles/index')
        ->where('table.total', 1)
        ->where('table.rows.0', [
            'id' => $role->id,
            'name' => $role->name,
            'guard_name' => 'web',
            'users_count' => 2,
            'permissions_count' => 2,
        ]));
});

it('offers only assignable permissions by title and id when creating a role', function (): void {
    $actor = User::factory()->create()->givePermissionTo(['role.create', 'product.index']);

    $this->actingAs($actor)->get(route('erp.administrative.roles.create'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('erp/administrative/roles/create')
            ->where('choices.permission_ids', [
                ['id' => Permission::findByName('role.create')->id, 'name' => 'Create role'],
                ['id' => Permission::findByName('product.index')->id, 'name' => 'List products'],
            ]));
});

it('shows every assigned permission with its title in the administrative role details', function (): void {
    $actor = User::factory()->create()->givePermissionTo(['role.index', 'role.show']);
    $create = Permission::findByName('user.create');
    $list = Permission::findByName('user.index');
    $role = Role::create(['name' => 'User manager'])->givePermissionTo([$list, $create]);

    $this->actingAs($actor)->get(route('erp.administrative.roles.show', $role))
        ->assertModal('erp/administrative/roles/show', route('erp.administrative.roles.index', absolute: false))
        ->assertInertia(fn (Assert $page) => $page
            ->where('details.Permissions.badges', [
                ['id' => $create->id, 'label' => 'Create user'],
                ['id' => $list->id, 'label' => 'List users'],
            ]));
});

it('lists administrative users with their roles or an empty list', function (): void {
    $actor = User::factory()->create()->givePermissionTo('user.index');
    $sales = Role::findByName('sales');
    $finance = Role::findByName('finance');
    $assigned = User::factory()->create(['name' => 'Directory fixture assigned'])->assignRole($sales, $finance);
    User::factory()->create(['name' => 'Directory fixture unassigned']);
    $unusedRole = Role::create(['name' => 'unused-directory-role']);

    $this->actingAs($actor)->get(route('erp.administrative.users.index', ['table' => ['search' => 'Directory fixture']]))
        ->assertInertia(fn (Assert $page) => $page
            ->component('erp/administrative/users/index')
            ->where('table.total', 2)
            ->where('table.rows.0', [
                'id' => $assigned->id,
                'avatar' => $assigned->avatar,
                'name' => $assigned->name,
                'email' => $assigned->email,
                'roles' => [$finance->only(['id', 'name']), $sales->only(['id', 'name'])],
            ])
            ->where('table.rows.1.roles', [])
            ->where('availableRoles', fn ($roles) => collect($roles)->pluck('id')->contains($unusedRole->id)));
});

it('finds administrative users by contact details without exposing them in the table', function (array $details, string $term): void {
    $actor = User::factory()->create()->givePermissionTo('user.index');
    $match = User::factory()->create($details);

    $this->actingAs($actor)->get(route('erp.administrative.users.index', ['table' => ['search' => $term]]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('table.total', 1)
            ->where('table.rows.0.id', $match->id)
            ->missing('table.rows.0.address')
            ->missing('table.rows.0.phone_number'));
})->with([
    'address without a phone' => [['address' => 'Rua das Araucárias, 324'], 'araucárias'],
    'phone without an address' => [['phone_number' => '+55 11 99345-6789'], '99345-6789'],
    'partial email' => [['email' => 'warehouse@example.test'], 'house@exa'],
    'literal percentage' => [['address' => 'Rua 100% Natural'], '%'],
]);

it('matches separated words in an address even without a phone number', function (): void {
    $actor = User::factory()->create()->givePermissionTo('user.index');
    $match = User::factory()->create(['address' => 'Alameda das Araucárias']);

    $this->actingAs($actor)->get(route('erp.administrative.users.index', ['table' => ['search' => 'Alameda Araucárias']]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('table.total', 1)
            ->where('table.rows.0.id', $match->id));
})->skip(fn (): bool => ! in_array(DB::getDriverName(), ['pgsql', 'mysql'], true), 'Requires full-text search.');

it('filters administrative users by their assigned roles before pagination', function (
    string $operator,
    array $expectedNames,
): void {
    $actor = User::factory()->create()->givePermissionTo('user.index');
    $sales = Role::findByName('sales');
    $finance = Role::findByName('finance');
    $inventory = Role::findByName('inventory');
    User::factory()->create(['name' => 'Role fixture both'])->assignRole($sales, $finance);
    User::factory()->create(['name' => 'Role fixture finance'])->assignRole($finance);
    User::factory()->create(['name' => 'Role fixture inventory'])->assignRole($inventory);
    User::factory()->create(['name' => 'Role fixture sales'])->assignRole($sales);
    User::factory()->create(['name' => 'Role fixture unassigned']);

    $this->actingAs($actor)->get(route('erp.administrative.users.index', ['table' => [
        'search' => 'Role fixture',
        'perPage' => 2,
        'filters' => [['id' => 'roles', 'operator' => $operator, 'value' => [$sales->id, $finance->id]]],
    ]]))->assertInertia(fn (Assert $page) => $page
        ->where('table.total', count($expectedNames))
        ->where('table.rows', fn ($rows) => collect($rows)->pluck('name')->all() === array_map(
            fn (string $name): string => "Role fixture $name",
            array_slice($expectedNames, 0, 2),
        )));
})->with([
    'any selected role' => ['equals', ['both', 'finance', 'sales']],
    'none of the selected roles' => ['notEquals', ['inventory', 'unassigned']],
    'without roles' => ['isEmpty', ['unassigned']],
    'with roles' => ['isNotEmpty', ['both', 'finance', 'inventory', 'sales']],
]);

it('rejects a malformed role selection in the administrative users filter', function (): void {
    $actor = User::factory()->create()->givePermissionTo('user.index');

    $this->actingAs($actor)->getJson(route('erp.administrative.users.index', ['table' => [
        'filters' => [['id' => 'roles', 'operator' => 'equals', 'value' => ['1x']]],
    ]]))->assertUnprocessable()->assertJsonValidationErrors('table.filters');
});

it('permanently deletes users and roles while enforcing protected records', function (): void {
    $actor = User::factory()->create()->givePermissionTo(['user.index', 'user.destroy', 'role.index', 'role.destroy']);
    $role = Role::create(['name' => 'Temporary role']);
    $user = User::factory()->create()->assignRole($role);
    $this->actingAs($actor);

    $this->deleteJson(route('erp.administrative.roles.destroy', $role))->assertUnprocessable()->assertJsonValidationErrors('record');
    $this->deleteJson(route('erp.administrative.users.destroy', $actor))->assertUnprocessable()->assertJsonValidationErrors('record');
    $this->deleteJson(route('erp.administrative.roles.destroy', Role::findByName('super-admin')))->assertForbidden();

    $this->delete(route('erp.administrative.users.destroy', $user))
        ->assertRedirect(route('erp.administrative.users.index'))
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'User deleted.']);
    $this->assertModelMissing($user);

    $this->delete(route('erp.administrative.roles.destroy', $role))
        ->assertRedirect(route('erp.administrative.roles.index'))
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'Role deleted.']);
    $this->assertModelMissing($role);
});
