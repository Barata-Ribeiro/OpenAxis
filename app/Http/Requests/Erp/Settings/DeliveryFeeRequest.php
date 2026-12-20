<?php

declare(strict_types=1);

namespace App\Http\Requests\Erp\Settings;

use App\Enums\FeeType;
use Illuminate\Foundation\Http\FormRequest;
use SanderMuller\FluentValidation\Contracts\FluentRuleContract;
use SanderMuller\FluentValidation\FluentRule;
use SanderMuller\FluentValidation\HasFluentRules;

final class DeliveryFeeRequest extends FormRequest
{
    use HasFluentRules;

    /** @return array<string, FluentRuleContract> */
    public function rules(): array
    {
        return [
            'fee_type' => FluentRule::string()->required()->in(FeeType::class),
            'fee_rate' => FluentRule::integer()->required()->between(0, $this->input('fee_type') === FeeType::Percentage->value ? FeeType::MAX_PERCENTAGE_RATE : 2_147_483_647),
            'is_active' => FluentRule::boolean()->required(),
        ];
    }
}
