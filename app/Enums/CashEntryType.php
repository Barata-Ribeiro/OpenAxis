<?php

namespace App\Enums;

enum CashEntryType: string
{
    case Receipt = 'receipt';
    case Expense = 'expense';

    public function label(): string
    {
        return ucfirst($this->value);
    }
}
