<?php

namespace App\Models;

use App\Enums\AppointmentStatus;
use Database\Factories\AppointmentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use OwenIt\Auditing\Contracts\Auditable;
use Zap\Models\Schedule;

/** @property AppointmentStatus $status */
#[Fillable(['schedule_id', 'service_id', 'customer_id', 'customer_name', 'phone', 'email', 'notes', 'status'])]
class Appointment extends Model implements Auditable
{
    /** @use HasFactory<AppointmentFactory> */
    use HasFactory, \OwenIt\Auditing\Auditable;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['status' => AppointmentStatus::class];
    }

    /** @return BelongsTo<Schedule, $this> */
    public function schedule(): BelongsTo
    {
        return $this->belongsTo(Schedule::class);
    }

    /** @return BelongsTo<Service, $this> */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class)->withTrashed();
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class)->withTrashed();
    }

    public function changeStatus(AppointmentStatus $status): void
    {
        DB::transaction(function () use ($status): void {
            $appointment = self::query()->whereKey($this->getKey())->lockForUpdate()->firstOrFail();

            if (! $appointment->status->canTransitionTo($status)) {
                throw ValidationException::withMessages(['status' => __('This status change is no longer available.')]);
            }

            $appointment->update(['status' => $status]);
            if ($status === AppointmentStatus::Cancelled) {
                $appointment->schedule()->update(['is_active' => false]);
            }
        }, attempts: 3);
    }
}
