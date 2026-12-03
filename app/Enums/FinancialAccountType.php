<?php

namespace App\Enums;

enum FinancialAccountType: string
{
    case Payable = 'payable';
    case Receivable = 'receivable';

    public function settlementType(): CashEntryType
    {
        return match ($this) {
            self::Payable => CashEntryType::Expense,
            self::Receivable => CashEntryType::Receipt,
        };
    }
}
