<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\Services;

use App\Actions\Erp\BookAppointment;
use App\Concerns\Erp\ErpResourceResponses;
use App\Enums\AppointmentStatus;
use App\Http\Requests\Erp\Services\AppointmentRequest;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\Service;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;
use InertiaUI\Modal\Modal;
use SanderMuller\FluentValidation\FluentRule;
use stdClass;

final class AppointmentController extends Controller
{
    use ErpResourceResponses;

    public function index(Request $request): Response
    {
        $date = $this->selectedDate($request);
        $month = $date->startOfMonth();

        $appointments = Appointment::query()
            ->join('schedules', 'schedules.id', '=', 'appointments.schedule_id')
            ->join('schedule_periods as periods', 'periods.schedule_id', '=', 'schedules.id')
            ->leftJoin('services', 'services.id', '=', 'appointments.service_id')
            ->leftJoin('users', 'users.id', '=', 'schedules.schedulable_id')
            ->where('periods.date', '>=', $month->toDateString())
            ->where('periods.date', '<', $month->addMonth()->toDateString())
            ->orderBy('periods.date')->orderBy('periods.start_time')->orderBy('appointments.id')
            ->toBase()->get([
                'appointments.id', 'appointments.status', 'appointments.customer_name',
                'appointments.phone', 'appointments.email', 'appointments.notes',
                'services.name as service', 'users.name as owner',
                'periods.date', 'periods.start_time', 'periods.end_time',
            ])->map(function (stdClass $appointment): stdClass {
                $appointment->date = substr($appointment->date, 0, 10);
                $appointment->start_time = substr($appointment->start_time, 0, 5);
                $appointment->end_time = substr($appointment->end_time, 0, 5);
                $appointment->transitions = AppointmentStatus::from($appointment->status)->allowedTransitions();

                return $appointment;
            });

        return Inertia::render('erp/services/index', [
            'date' => $date->toDateString(),
            'today' => today()->toDateString(),
            'appointments' => $appointments,
        ]);
    }

    public function create(Request $request): Modal|Response
    {
        return $this->renderResource($request, 'erp/services/create', 'erp.services.index', 'appointment.index', [
            'title' => 'New appointment',
            'date' => $this->selectedDate($request)->toDateString(),
            'today' => today()->toDateString(),
            'services' => Inertia::defer(fn () => Service::query()->where('is_active', true)
                ->orderBy('name')->orderBy('code')->get(['id', 'code', 'name', 'sale_price_cents'])),
            'customers' => Inertia::defer(fn () => Customer::query()->orderBy('name')->orderBy('id')
                ->get(['id', 'name', 'phone', 'email'])),
        ]);
    }

    public function store(AppointmentRequest $request, BookAppointment $book): RedirectResponse
    {
        $book->handle($request->user(), $request->booking());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Appointment created.')]);

        return $request->user()->can('appointment.index')
            ? to_route('erp.services.index', ['date' => $request->validated('date')])->closeModal()
            : to_route('dashboard');
    }

    public function update(Request $request, Appointment $appointment): RedirectResponse
    {
        $data = $request->validate(['status' => FluentRule::string()->required()->enum(AppointmentStatus::class)]);
        $appointment->changeStatus(AppointmentStatus::from($data['status']));
        Inertia::flash('toast', ['type' => 'success', 'message' => __('Appointment updated.')]);

        return back();
    }

    private function selectedDate(Request $request): CarbonImmutable
    {
        $data = $request->validate(['date' => FluentRule::date()->sometimes()->format('Y-m-d')]);

        return CarbonImmutable::parse($data['date'] ?? 'today');
    }
}
