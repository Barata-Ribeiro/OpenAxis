<?php

namespace Database\Factories;

use App\Enums\FeeType;
use App\Models\DeliveryFeeSetting;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<DeliveryFeeSetting> */
class DeliveryFeeSettingFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return ['fee_type' => FeeType::Fixed, 'fee_rate' => 500, 'is_active' => true];
    }
}
