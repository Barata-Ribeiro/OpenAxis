<?php

declare(strict_types=1);

namespace App\Http\Requests\Erp\Settings;

use App\Models\Service;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Unique;
use SanderMuller\FluentValidation\Contracts\FluentRuleContract;
use SanderMuller\FluentValidation\FluentRule;
use SanderMuller\FluentValidation\HasFluentRules;

final class ServiceRequest extends FormRequest
{
    use HasFluentRules;

    /** @return array<string, FluentRuleContract> */
    public function rules(): array
    {
        return [
            'name' => FluentRule::string()->required()->max(255),
            'code' => FluentRule::string()->required()->max(48)->unique(Service::class, 'code', fn (Unique $rule) => $rule->ignore($this->route('service'))),
            'description' => FluentRule::string()->nullable()->max(10_000),
            'cost_price_cents' => FluentRule::integer()->required()->between(0, 4_294_967_295),
            'sale_price_cents' => FluentRule::integer()->required()->between(0, 4_294_967_295),
            'is_active' => FluentRule::boolean()->required(),
        ];
    }
}
