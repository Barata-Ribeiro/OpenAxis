<?php

namespace App\Enums;

enum OrderType: string
{
    case Purchase = 'purchase';
    case Sale = 'sale';

    public function financialAccountType(): FinancialAccountType
    {
        return match ($this) {
            self::Purchase => FinancialAccountType::Payable,
            self::Sale => FinancialAccountType::Receivable,
        };
    }
}
