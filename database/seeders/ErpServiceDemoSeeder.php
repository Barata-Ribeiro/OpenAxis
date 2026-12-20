<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Actions\Erp\BookAppointment;
use App\Enums\AppointmentStatus;
use App\Enums\RoleEnum;
use App\Models\Customer;
use App\Models\Service;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ErpServiceDemoSeeder extends ErpSeeder
{
    public function run(BookAppointment $book): void
    {
        if (! app()->environment('local', 'testing')) {
            return;
        }

        DB::transaction(function () use ($book): void {
            $staff = User::query()->firstOrCreate(['email' => 'service.desk@example.test'], [
                'name' => 'Demo Service Desk',
                'password' => Str::random(40),
                'email_verified_at' => now(),
            ]);
            $staff->assignRole(RoleEnum::Sales);

            if ($staff->appointmentSchedules()->exists()) {
                return;
            }

            $wash = $this->service('DEMO-WASH', 'Car wash', 'Exterior wash and interior vacuum.', 6500);
            $electrician = $this->service('DEMO-ELEC', 'Electrician', 'On-site electrical inspection.', 18000);
            $repair = $this->service('DEMO-REPAIR', 'Equipment repair', 'Workshop diagnosis and repair.', 12500);

            $customer = Customer::query()->firstOrCreate(['email' => 'marina@example.test'], [
                'name' => 'Marina Costa', 'phone' => '+55 11 5555-0123',
            ]);
            $today = today()->toImmutable();

            foreach ([
                [0, '08:00', '09:00', $wash, null, AppointmentStatus::Completed, 'Keys returned at reception.'],
                [0, '10:30', '11:00', null, 'Bruno Silva', AppointmentStatus::Pending, 'Discuss a custom quote.'],
                [0, '14:00', '15:30', $electrician, null, AppointmentStatus::Confirmed, 'Call before arrival.'],
                [1, '11:00', '11:30', null, 'Ana Lima', AppointmentStatus::Cancelled, 'Customer requested a new date.'],
                [2, '09:30', '10:30', $repair, 'Rafael Alves', AppointmentStatus::Confirmed, 'Inspect the pump.'],
                [5, '16:00', '16:30', null, null, AppointmentStatus::Pending, 'Follow up on the estimate.'],
            ] as [$offset, $start, $end, $service, $name, $status, $notes]) {
                $appointment = $book->handle($staff, [
                    'date' => $today->addDays($offset)->toDateString(),
                    'start_time' => $start,
                    'end_time' => $end,
                    'service_id' => $service?->id,
                    'customer_id' => $name === null ? $customer->id : null,
                    'customer_name' => $name,
                    'notes' => $notes,
                ]);

                if ($status === AppointmentStatus::Completed) {
                    $appointment->changeStatus(AppointmentStatus::Confirmed);
                }
                if ($status !== AppointmentStatus::Pending) {
                    $appointment->changeStatus($status);
                }
            }
        }, attempts: 3);
    }

    private function service(string $code, string $name, string $description, int $price): Service
    {
        return Service::query()->firstOrCreate(['code' => $code], [
            'name' => $name, 'description' => $description, 'sale_price_cents' => $price, 'cost_price_cents' => intdiv($price, 2),
        ]);
    }
}
