<?php

namespace Database\Seeders;

use App\Models\DeliveryFeeSetting;

class DeliveryFeeSettingSeeder extends ErpSeeder
{
    public function run(): void
    {
        DeliveryFeeSetting::query()->firstOrCreate(['id' => 1]);
    }
}
