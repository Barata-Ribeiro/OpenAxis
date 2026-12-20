<?php

declare(strict_types=1);

namespace App\Http\Requests\Erp\Sales;

use Illuminate\Foundation\Http\FormRequest;
use SanderMuller\FluentValidation\Contracts\FluentRuleContract;
use SanderMuller\FluentValidation\FluentRule;
use SanderMuller\FluentValidation\HasFluentRules;

final class SaleRequest extends FormRequest
{
    use HasFluentRules;

    /** @return array{reference: string, notes: ?string, delivery: bool, delivery_address: ?string, delivery_fee_cents: ?int, discount_cents: int, payment_method_id: int, expected_total_cents: int, items: list<array{type: string, id: int, quantity_milliunits: int}>} */
    public function sale(): array
    {
        $data = $this->validated();

        return [
            'reference' => $data['reference'],
            'notes' => $data['notes'] ?? null,
            'delivery' => (bool) $data['delivery'],
            'delivery_address' => $data['delivery_address'] ?? null,
            'delivery_fee_cents' => isset($data['delivery_fee_cents']) ? (int) $data['delivery_fee_cents'] : null,
            'discount_cents' => (int) $data['discount_cents'],
            'payment_method_id' => (int) $data['payment_method_id'],
            'expected_total_cents' => (int) $data['expected_total_cents'],
            'items' => $data['items'],
        ];
    }

    /** @return array<string, FluentRuleContract> */
    public function rules(): array
    {
        return [
            'reference' => FluentRule::string()->required()->max(200),
            'notes' => FluentRule::string()->nullable()->max(10_000),
            'delivery' => FluentRule::boolean()->required(),
            'delivery_address' => FluentRule::string()->excludeUnless($this->boolean('delivery'))->required()->max(500),
            'delivery_fee_cents' => FluentRule::integer()->excludeUnless($this->boolean('delivery'))->nullable()->between(0, 2_147_483_647),
            'discount_cents' => FluentRule::integer()->required()->min(0),
            'payment_method_id' => FluentRule::integer()->required()->min(1),
            'expected_total_cents' => FluentRule::integer()->required()->min(1),
            'items' => FluentRule::list()->required()->min(1)->max(200)->each(
                FluentRule::array(['type', 'id', 'quantity_milliunits'])->children([
                    'type' => FluentRule::string()->required()->in(['product', 'service']),
                    'id' => FluentRule::integer()->required()->min(1),
                    'quantity_milliunits' => FluentRule::integer()->required()->between(1, 1_000_000_000),
                ]),
            ),
        ];
    }
}
