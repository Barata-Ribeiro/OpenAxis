<?php

declare(strict_types=1);

namespace App\Http\Requests\Erp\Services;

use App\Models\Customer;
use App\Models\Service;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Exists;
use SanderMuller\FluentValidation\Contracts\FluentRuleContract;
use SanderMuller\FluentValidation\FluentRule;
use SanderMuller\FluentValidation\HasFluentRules;

final class AppointmentRequest extends FormRequest
{
    use HasFluentRules;

    /**
     * @return array{date: string, start_time: string, end_time: string, service_id?: int|string|null, customer_id?: int|string|null, customer_name?: string|null, phone?: string|null, email?: string|null, notes?: string|null}
     */
    public function booking(): array
    {
        $data = $this->validated();

        return [
            'date' => $data['date'],
            'start_time' => $data['start_time'],
            'end_time' => $data['end_time'],
            'service_id' => $data['service_id'] ?? null,
            'customer_id' => $data['customer_id'] ?? null,
            'customer_name' => $data['customer_name'] ?? null,
            'notes' => $data['notes'] ?? null,
            ...array_key_exists('phone', $data) ? ['phone' => $data['phone']] : [],
            ...array_key_exists('email', $data) ? ['email' => $data['email']] : [],
        ];
    }

    /** @return array<string, FluentRuleContract> */
    public function rules(): array
    {
        return [
            'date' => FluentRule::date()->required()->format('Y-m-d')->afterOrEqual('today'),
            'start_time' => FluentRule::date()->required()->format('H:i'),
            'end_time' => FluentRule::date()->required()->format('H:i')->after('start_time'),
            'service_id' => FluentRule::integer()->nullable()
                ->exists(Service::class, 'id', fn (Exists $rule) => $rule->withoutTrashed()->where('is_active', true)),
            'customer_id' => FluentRule::integer()->nullable()
                ->exists(Customer::class, 'id', fn (Exists $rule) => $rule->withoutTrashed()),
            'customer_name' => FluentRule::string()->nullable()->requiredWithout('customer_id')->max(255),
            'phone' => FluentRule::string()->nullable()->max(40),
            'email' => FluentRule::email(defaults: false)->nullable()->max(255),
            'notes' => FluentRule::string()->nullable()->max(10_000),
        ];
    }
}
