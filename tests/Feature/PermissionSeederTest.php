<?php

declare(strict_types=1);

use Database\Seeders\PermissionSeeder;
use Spatie\Permission\Models\Permission;

it('refreshes the permission title in place when the catalog is reseeded', function (): void {
    $permission = Permission::findByName('unit-of-measure.index');
    $permission->update(['title' => 'Old label']);

    $this->seed(PermissionSeeder::class);

    $this->assertDatabaseHas($permission, [
        'id' => $permission->id,
        'name' => 'unit-of-measure.index',
        'title' => 'List units of measure',
    ]);
});
