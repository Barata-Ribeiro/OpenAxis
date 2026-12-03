<?php

namespace App\Enums;

enum FinancialAccountStatus: string
{
    case Pending = 'pending';
    case PartiallyPaid = 'partially_paid';
    case Paid = 'paid';
    case Overdue = 'overdue';
    case Cancelled = 'cancelled';

    public static function fromSettlement(int $amountCents, int $settledCents, bool $isOverdue): self
    {
        return match (true) {
            $settledCents >= $amountCents => self::Paid,
            $isOverdue => self::Overdue,
            $settledCents > 0 => self::PartiallyPaid,
            default => self::Pending,
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Pending',
            self::PartiallyPaid => 'Partially Paid',
            self::Paid => 'Paid',
            self::Overdue => 'Overdue',
            self::Cancelled => 'Cancelled',
        };
    }
}
