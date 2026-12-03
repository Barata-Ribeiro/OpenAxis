<?php

namespace App\Enums;

use DomainException;

enum FeeType: string
{
    case Fixed = 'fixed';
    case Percentage = 'percentage';

    public const int MAX_PERCENTAGE_RATE = 10_000;

    public function label(): string
    {
        return ucfirst($this->value);
    }

    public function validateRate(int $rate): void
    {
        if ($rate < 0 || ($this === self::Percentage && $rate > self::MAX_PERCENTAGE_RATE)) {
            throw new DomainException('A fee requires a non-negative fixed amount or a percentage from zero to one hundred.');
        }
    }

    public function calculateCents(int $amountCents, int $rate): int
    {
        $this->validateRate($rate);

        if ($amountCents < 0) {
            throw new DomainException('A fee requires a non-negative base amount.');
        }

        return match ($this) {
            self::Fixed => $rate,
            self::Percentage => $this->calculatePercentageCents($amountCents, $rate),
        };
    }

    private function calculatePercentageCents(int $amountCents, int $rate): int
    {
        $whole = intdiv($amountCents, self::MAX_PERCENTAGE_RATE) * $rate;
        $remainder = $amountCents % self::MAX_PERCENTAGE_RATE * $rate;

        return $whole + intdiv($remainder + intdiv(self::MAX_PERCENTAGE_RATE, 2), self::MAX_PERCENTAGE_RATE);
    }
}
