<?php

declare(strict_types=1);

namespace App\Http\Requests\Erp\Settings;

use App\Enums\FeeType;
use App\Models\PaymentMethod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Unique;
use SanderMuller\FluentValidation\Contracts\FluentRuleContract;
use SanderMuller\FluentValidation\FluentRule;
use SanderMuller\FluentValidation\HasFluentRules;

final class PaymentMethodRequest extends FormRequest
{
    use HasFluentRules;

    /** @return array<string, FluentRuleContract> */
    public function rules(): array
    {
        return [
            'name' => FluentRule::string()->required()->max(255)->unique(PaymentMethod::class, 'name', fn (Unique $rule) => $rule->ignore($this->route('paymentMethod'))),
            'fee_type' => FluentRule::string()->required()->in(FeeType::class),
            'fee_rate' => FluentRule::integer()->required()->between(0, $this->input('fee_type') === FeeType::Percentage->value ? FeeType::MAX_PERCENTAGE_RATE : 4_294_967_295),
            'is_active' => FluentRule::boolean()->required(),
        ];
    }
}
