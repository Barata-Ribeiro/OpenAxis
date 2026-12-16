<?php

namespace Database\Factories;

use App\Models\Service;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Service> */
class ServiceFactory extends Factory
{
    public function definition(): array
    {
        return [
            'code' => fake()->unique()->bothify('SVC-####??'),
            'name' => fake()->words(3, true),
            'description' => fake()->sentence(),
            'sale_price_cents' => fake()->numberBetween(100, 50000),
            'is_active' => true,
        ];
    }
}
