import { ErpDate } from '@/components/erp/format';
import { Button } from '@/components/ui/button';
import { RangeCalendar } from '@/components/ui/calendar';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import { CalendarDays } from 'lucide-react';
import { useState } from 'react';

const presets = { today: 'Today', week: 'This week', month: 'This month' } as const;
export type Period = { preset: keyof typeof presets | 'custom'; start: string; end: string; today: string };

export function periodQuery(period: Period) {
    return {
        period: period.preset,
        start: period.preset === 'custom' ? period.start : undefined,
        end: period.preset === 'custom' ? period.end : undefined,
    };
}

export function ReportPeriod({ period, onChange }: Readonly<{ period: Period; onChange: (next: Period) => void }>) {
    const [calendarOpen, setCalendarOpen] = useState(false);

    return (
        <div
            className="flex flex-wrap items-center gap-x-1 gap-y-2 sm:gap-2 max-sm:[&_button]:px-1.5"
            role="group"
            aria-label="Reporting period"
        >
            {(['today', 'week', 'month'] as const).map((preset) => (
                <Button
                    key={preset}
                    size="sm"
                    variant={period.preset === preset ? 'default' : 'outline'}
                    aria-pressed={period.preset === preset}
                    onPress={() => onChange({ ...period, preset })}
                >
                    {presets[preset]}
                </Button>
            ))}
            <PopoverTrigger isOpen={calendarOpen} onOpenChange={setCalendarOpen}>
                <Button
                    size="sm"
                    variant={period.preset === 'custom' ? 'default' : 'outline'}
                    aria-pressed={period.preset === 'custom'}
                >
                    <CalendarDays aria-hidden /> Custom
                </Button>
                <Popover className="w-auto" placement="bottom start">
                    <RangeCalendar
                        aria-label="Custom reporting period"
                        onChange={(range) => {
                            setCalendarOpen(false);
                            onChange({
                                ...period,
                                preset: 'custom',
                                start: range.start.toString(),
                                end: range.end.toString(),
                            });
                        }}
                    />
                </Popover>
            </PopoverTrigger>
            <p className="text-sm text-muted-foreground" aria-live="polite">
                <ErpDate value={period.start} />
                {period.end !== period.start && (
                    <>
                        {' '}
                        – <ErpDate value={period.end} />
                    </>
                )}
            </p>
        </div>
    );
}
