<?php

declare(strict_types=1);

namespace App\Actions\Erp;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\Service;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Zap\Exceptions\InvalidScheduleException;
use Zap\Exceptions\ScheduleConflictException;

use function array_key_exists;

final class BookAppointment
{
    /**
     * @param  array{date: string, start_time: string, end_time: string, service_id?: int|string|null, customer_id?: int|string|null, customer_name?: string|null, phone?: string|null, email?: string|null, notes?: string|null}  $data
     */
    public function handle(User $user, array $data): Appointment
    {
        return DB::transaction(function () use ($user, $data): Appointment {
            $owner = User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();
            $customer = isset($data['customer_id']) ? Customer::query()->findOrFail($data['customer_id']) : null;
            $service = isset($data['service_id']) ? Service::query()->where('is_active', true)->findOrFail($data['service_id']) : null;

            try {
                $schedule = $owner->createSchedule()->appointment()
                    ->named($service->name ?? 'Appointment')
                    ->on($data['date'])
                    ->addPeriod($data['start_time'], $data['end_time'])
                    ->save();
            } catch (ScheduleConflictException) {
                throw ValidationException::withMessages(['start_time' => __('You already have an appointment at this time.')]);
            } catch (InvalidScheduleException $exception) {
                throw ValidationException::withMessages(['date' => $exception->getMessage()]);
            }

            return Appointment::query()->create([
                'schedule_id' => $schedule->getKey(),
                'service_id' => $service?->getKey(),
                'customer_id' => $customer?->getKey(),
                'customer_name' => $data['customer_name'] ?? $customer?->name,
                'phone' => array_key_exists('phone', $data) ? $data['phone'] : $customer?->phone,
                'email' => array_key_exists('email', $data) ? $data['email'] : $customer?->email,
                'notes' => $data['notes'] ?? null,
                'status' => AppointmentStatus::Pending,
            ]);
        }, attempts: 3);
    }
}
