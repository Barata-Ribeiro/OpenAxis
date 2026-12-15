<?php

namespace Database\Factories;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Appointment> */
class AppointmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'customer_name' => fake()->name(),
            'status' => AppointmentStatus::Pending,
            'schedule_id' => fn () => User::factory()->create()->createSchedule()
                ->appointment()->named('Appointment')->on(today()->addDay())
                ->addPeriod('09:00', '10:00')->save()->getKey(),
        ];
    }
}
