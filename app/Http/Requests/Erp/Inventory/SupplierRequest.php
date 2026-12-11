<?php

declare(strict_types=1);

namespace App\Http\Requests\Erp\Inventory;

use Illuminate\Foundation\Http\FormRequest;
use SanderMuller\FluentValidation\Contracts\FluentRuleContract;
use SanderMuller\FluentValidation\FluentRule;
use SanderMuller\FluentValidation\HasFluentRules;

final class SupplierRequest extends FormRequest
{
    use HasFluentRules;

    /** @return array<string, FluentRuleContract> */
    public function rules(): array
    {
        return [
            'name' => FluentRule::string()->required()->max(255),
            'phone' => FluentRule::string()->nullable()->max(40),
            'email' => FluentRule::email()->nullable()->max(255),
        ];
    }
}
