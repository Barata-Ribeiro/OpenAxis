<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

use function sprintf;

class PermissionSeeder extends Seeder
{
    public function run(PermissionRegistrar $registrar): void
    {
        $guard = config('auth.defaults.guard', 'web');

        $registrar->forgetCachedPermissions();

        $permissions = [];

        foreach (self::titles() as $name => $title) {
            $permissions[] = ['name' => $name, 'title' => $title, 'guard_name' => $guard];
        }

        Permission::query()->upsert($permissions, ['name', 'guard_name'], ['title']);

        $registrar->forgetCachedPermissions();
    }

    /** @return list<string> */
    public static function names(): array
    {
        return array_keys(self::titles());
    }

    /** @return array<string, string> */
    private static function titles(): array
    {
        $read = ['index', 'show'];
        $maintain = [...$read, 'create', 'edit'];
        $crud = [...$maintain, 'destroy'];
        $order = [...$maintain, 'confirm', 'complete', 'cancel'];

        $formats = [
            'index' => 'List %s',
            'show' => 'View %s',
            'create' => 'Create %s',
            'edit' => 'Edit %s',
            'destroy' => 'Delete %s',
            'confirm' => 'Confirm %s',
            'complete' => 'Complete %s',
            'cancel' => 'Cancel %s',
        ];

        $modules = [
            'dashboard' => ['singular' => 'dashboard', 'plural' => 'dashboards', 'actions' => ['show']],
            'user' => ['singular' => 'user', 'plural' => 'users', 'actions' => $crud],
            'role' => ['singular' => 'role', 'plural' => 'roles', 'actions' => $crud],
            'permission' => ['singular' => 'permission', 'plural' => 'permissions', 'actions' => $crud],
            'customer' => ['singular' => 'customer', 'plural' => 'customers', 'actions' => $crud],
            'service' => ['singular' => 'service', 'plural' => 'services', 'actions' => $crud],
            'appointment' => ['singular' => 'appointment', 'plural' => 'appointments', 'actions' => ['index', 'create', 'edit']],
            'supplier' => ['singular' => 'supplier', 'plural' => 'suppliers', 'actions' => $crud],
            // Product images and order items follow the permissions of their parent.
            'product' => ['singular' => 'product', 'plural' => 'products', 'actions' => $crud],
            'category' => ['singular' => 'product category', 'plural' => 'product categories', 'actions' => $crud],
            'unit-of-measure' => ['singular' => 'unit of measure', 'plural' => 'units of measure', 'actions' => $crud],
            'storage-location' => ['singular' => 'storage location', 'plural' => 'storage locations', 'actions' => $crud],
            'product-batch' => ['singular' => 'product batch', 'plural' => 'product batches', 'actions' => $maintain],
            'stock-movement' => ['singular' => 'stock movement', 'plural' => 'stock movements', 'actions' => [...$read, 'create']],
            'sale-order' => ['singular' => 'sales order', 'plural' => 'sales orders', 'actions' => $order],
            'purchase-order' => ['singular' => 'purchase order', 'plural' => 'purchase orders', 'actions' => $order],
            'financial-account' => ['singular' => 'financial account', 'plural' => 'financial accounts', 'actions' => [...$maintain, 'cancel']],
            'cash-entry' => ['singular' => 'cash entry', 'plural' => 'cash entries', 'actions' => [...$read, 'create']],
            'expense-category' => ['singular' => 'expense category', 'plural' => 'expense categories', 'actions' => $crud],
            'payment-method' => ['singular' => 'payment method', 'plural' => 'payment methods', 'actions' => $crud],
            'audit' => ['singular' => 'audit entry', 'plural' => 'audit entries', 'actions' => $read],
        ];

        $titles = [];

        foreach ($modules as $module => ['singular' => $singular, 'plural' => $plural, 'actions' => $actions]) {
            foreach ($actions as $action) {
                $titles["$module.$action"] = sprintf($formats[$action], $action === 'index' ? $plural : $singular);
            }
        }

        return $titles;
    }
}
