<?php

namespace Database\Factories;

use App\Enums\FeeType;
use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<PaymentMethod> */
class PaymentMethodFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'name' => fake()->unique()->bothify('Payment method ##???'),
            'fee_type' => FeeType::Fixed,
            'fee_rate' => 0,
            'is_active' => true,
        ];
    }
}
