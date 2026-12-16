<?php

declare(strict_types=1);

use App\Enums\AppointmentStatus;
use App\Enums\RoleEnum;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\Service;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;
use Zap\Enums\ScheduleTypes;

beforeEach(function (): void {
    $this->withoutVite();
});

it('restricts the schedule, contact lookup and changes by permission', function (): void {
    $this->get(route('erp.services.index'))->assertRedirectToRoute('login');
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::User))
        ->get(route('erp.services.index'))->assertForbidden();

    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Auditor));
    $this->get(route('erp.services.appointments.create'))->assertForbidden();
    $this->post(route('erp.services.appointments.store'))->assertForbidden();
    $this->patch(route('erp.services.appointments.update', Appointment::factory()->create()), [
        'status' => 'cancelled',
    ])->assertForbidden();
});

it('defers customer details and lists only current active services in the booking form', function (): void {
    $service = Service::factory()->create();
    $inactive = Service::factory()->create(['is_active' => false]);
    $archived = Service::factory()->trashed()->create();
    $customer = Customer::factory()->create();
    $user = User::factory()->create()->assignRole(RoleEnum::Sales);

    $this->actingAs($user)->get(route('erp.services.appointments.create'))
        ->assertModal('erp/services/create')
        ->assertInertia(fn (Assert $page) => $page
            ->missing('services')->missing('customers')
            ->loadDeferredProps(fn (Assert $reload) => $reload
                ->where('services', fn ($rows) => collect($rows)->pluck('id')
                    ->intersect([$service->id, $inactive->id, $archived->id])->values()->all() === [$service->id])
                ->where('customers', fn ($rows) => collect($rows)->contains($customer->only(['id', 'name', 'phone', 'email'])))));
});

it('books a Zap appointment and keeps the contact snapshot when a customer or service changes', function (): void {
    $user = User::factory()->create()->assignRole(RoleEnum::Sales);
    $service = Service::factory()->create(['name' => 'Lavagem de carro']);
    $customer = Customer::factory()->create(['name' => 'Joana']);
    $date = today()->addMonthsNoOverflow(3)->toDateString();

    $this->actingAs($user)->post(route('erp.services.appointments.store'), [
        'date' => $date, 'start_time' => '09:00', 'end_time' => '10:15',
        'service_id' => $service->id, 'customer_id' => $customer->id,
        'phone' => '555-1234', 'notes' => 'Bring keys', 'status' => 'completed',
    ])->assertRedirectToRoute('erp.services.index', ['date' => $date]);

    $appointment = $customer->appointments()->sole();
    expect($appointment->status)->toBe(AppointmentStatus::Pending)
        ->and($appointment->service_id)->toBe($service->id)
        ->and($appointment->phone)->toBe('555-1234')
        ->and($appointment->email)->toBe($customer->email);
    $schedule = $user->appointmentSchedules()->sole();
    expect($schedule->id)->toBe($appointment->schedule_id)
        ->and($schedule->schedule_type)->toBe(ScheduleTypes::APPOINTMENT);
    $service->delete();
    $customer->update(['name' => 'Updated']);

    $this->get(route('erp.services.index', ['date' => $date]))->assertInertia(fn (Assert $page) => $page
        ->component('erp/services/index')->has('appointments', 1)
        ->where('appointments.0.service', 'Lavagem de carro')
        ->where('appointments.0.customer_name', 'Joana')
        ->where('appointments.0.date', $date)
        ->where('appointments.0.start_time', '09:00')
        ->where('appointments.0.end_time', '10:15')
        ->where('appointments.0.notes', 'Bring keys')
        ->where('appointments.0.transitions', ['confirmed', 'cancelled']));
});

it('accepts an unlinked customer and service with create permission alone', function (): void {
    $user = User::factory()->create()->givePermissionTo('appointment.create');

    $this->actingAs($user)->post(route('erp.services.appointments.store'), [
        'date' => today()->toDateString(), 'start_time' => '11:00', 'end_time' => '12:00',
        'customer_name' => 'Walk-in', 'phone' => null, 'email' => null,
    ])->assertRedirectToRoute('dashboard');

    $this->assertDatabaseHas(Appointment::class, [
        'schedule_id' => $user->appointmentSchedules()->sole()->id,
        'service_id' => null, 'customer_id' => null, 'customer_name' => 'Walk-in', 'status' => 'pending',
    ]);
});

it('prevents overlaps per user and frees the time on cancellation', function (): void {
    $user = User::factory()->create()->assignRole(RoleEnum::Sales);
    $data = [
        'date' => today()->addDay()->toDateString(), 'start_time' => '09:00',
        'end_time' => '10:00', 'customer_name' => 'Walk-in',
    ];
    $store = route('erp.services.appointments.store');
    $this->actingAs($user)->post($store, $data)->assertValid();
    $schedule = $user->appointmentSchedules()->sole();
    $appointment = Appointment::whereBelongsTo($schedule)->sole();

    $this->post($store, [...$data, 'start_time' => '09:30'])->assertInvalid([
        'start_time' => 'You already have an appointment at this time.',
    ]);
    expect($user->appointmentSchedules()->count())->toBe(1);

    $this->patch(route('erp.services.appointments.update', $appointment), ['status' => 'cancelled'])->assertValid();
    expect($schedule->refresh()->is_active)->toBeFalse();
    $this->post($store, $data)->assertValid();
    expect($user->appointmentSchedules()->count())->toBe(2);
});

it('confirms and completes an appointment and rejects invalid or terminal transitions', function (): void {
    $appointment = Appointment::factory()->create();
    $url = route('erp.services.appointments.update', $appointment);
    $this->actingAs(User::factory()->create()->assignRole(RoleEnum::Sales));

    $this->patch($url, ['status' => 'unknown'])->assertInvalid('status');
    $this->patch($url, ['status' => 'completed'])->assertInvalid('status');
    $this->patch($url, ['status' => 'confirmed'])->assertValid();
    $this->patch($url, ['status' => 'completed'])->assertValid();
    $this->patch($url, ['status' => 'cancelled'])->assertInvalid('status');

    expect($appointment->refresh()->status)->toBe(AppointmentStatus::Completed);
});

it('rejects invalid times, contacts and unavailable references before creating a schedule', function (): void {
    $user = User::factory()->create()->assignRole(RoleEnum::Sales);
    $this->actingAs($user)->post(route('erp.services.appointments.store'), [
        'date' => today()->subDay()->toDateString(), 'start_time' => '10:00', 'end_time' => '09:00',
        'service_id' => Service::factory()->create(['is_active' => false])->id,
        'customer_id' => Customer::factory()->trashed()->create()->id, 'email' => 'invalid',
    ])->assertInvalid(['date', 'end_time', 'service_id', 'customer_id', 'email']);
    $this->post(route('erp.services.appointments.store'), [
        'service_id' => Service::factory()->trashed()->create()->id,
    ])->assertInvalid(['customer_name', 'service_id', 'date', 'start_time', 'end_time']);

    expect($user->appointmentSchedules()->count())->toBe(0);
});
