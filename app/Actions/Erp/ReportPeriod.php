<?php

declare(strict_types=1);

namespace App\Actions\Erp;

use Carbon\CarbonImmutable;

final readonly class ReportPeriod
{
    public CarbonImmutable $start;

    public CarbonImmutable $end;

    public string $interval;

    private CarbonImmutable $today;

    public function __construct(public string $preset, ?string $start = null, ?string $end = null)
    {
        $today = $this->today = CarbonImmutable::today();
        [$this->start, $this->end] = match ($preset) {
            'week' => [$today->startOfWeek(), $today->endOfWeek()->startOfDay()],
            'month' => [$today->startOfMonth(), $today->endOfMonth()->startOfDay()],
            'custom' => [CarbonImmutable::parse($start), CarbonImmutable::parse($end)],
            default => [$today, $today],
        };
        $days = $this->start->diffInDays($this->end);
        $this->interval = match (true) {
            $days === 0.0 => 'hour',
            $days < 62 => 'day',
            $days < 1096 => 'month',
            default => 'year',
        };
    }

    /** @return array{preset: string, start: string, end: string, today: string} */
    public function dates(): array
    {
        return [
            'preset' => $this->preset,
            'start' => $this->start->toDateString(),
            'end' => $this->end->toDateString(),
            'today' => $this->today->toDateString(),
        ];
    }

    public function bucket(string $timestamp): string
    {
        return substr($timestamp, 0, match ($this->interval) {
            'hour' => 13,
            'day' => 10,
            'month' => 7,
            'year' => 4,
        });
    }

    /** @return array<string|int, int> */
    public function timeline(): array
    {
        $interval = $this->interval;
        $buckets = [];
        $end = $this->end->endOfDay();
        for ($date = $this->start->startOf($interval); $date <= $end; $date = $date->addUnit($interval)) {
            $buckets[$this->bucket($date->toDateTimeString())] = 0;
        }

        return $buckets;
    }
}
