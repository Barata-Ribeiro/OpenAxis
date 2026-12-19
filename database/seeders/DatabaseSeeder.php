<?php

namespace Database\Seeders;

use Illuminate\Database\Eloquent\Model;

class DatabaseSeeder extends ErpSeeder
{
    public function run(): void
    {
        Model::withoutEvents(fn () => $this->call([
            PermissionSeeder::class,
            RoleSeeder::class,
            AdminSeeder::class,
        ]));

        $this->call(ErpReferenceSeeder::class);
        $this->call(DeliveryFeeSettingSeeder::class);

        if (app()->environment('local', 'testing')) {
            $this->call(ErpDemoSeeder::class);
        }
    }
}
