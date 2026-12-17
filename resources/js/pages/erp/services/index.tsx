import { AppointmentList, type Appointment } from '@/components/erp/services/appointment-list';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useErpLocale } from '@/hooks/erp/use-erp-formatting';
import { usePermission } from '@/hooks/use-permission';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index } from '@/routes/erp/services';
import { create } from '@/routes/erp/services/appointments';
import { create as createService } from '@/routes/erp/settings/services';
import { Head, router } from '@inertiajs/react';
import { ModalLink } from '@inertiaui/modal-react';
import { isSameMonth, parseDate, type CalendarDate } from '@internationalized/date';
import { CalendarPlus, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import {
    Calendar,
    CalendarCell,
    CalendarGrid,
    CalendarGridBody,
    CalendarGridHeader,
    CalendarHeaderCell,
    CalendarMonthPicker,
    CalendarYearPicker,
    I18nProvider,
} from 'react-aria-components';

type ScheduleProps = { date: string; today: string; appointments: Appointment[] };

function DateSelectors() {
    return (
        <div className="flex items-center gap-1">
            <CalendarMonthPicker format="long">
                {(props) => (
                    <Select {...props}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {props.items.map((item) => (
                                <SelectItem key={item.id} id={item.id}>
                                    {item.formatted}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}
            </CalendarMonthPicker>
            <CalendarYearPicker>
                {(props) => (
                    <Select {...props}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {props.items.map((item) => (
                                <SelectItem key={item.id} id={item.id}>
                                    {item.formatted}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}
            </CalendarYearPicker>
        </div>
    );
}

export default function ServicesIndex({ date, today, appointments }: Readonly<ScheduleProps>) {
    const { can } = usePermission();
    const locale = useErpLocale();
    const selected = parseDate(date);
    const [focus, setFocus] = useState(selected);
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(
        selected.toDate('UTC'),
    );
    const byDay = Object.groupBy(appointments, (appointment) => appointment.date);

    function chooseDate(value: CalendarDate) {
        const next = value.toString();
        if (next === date) return;
        const url = index.url({ query: { date: next } });
        if (isSameMonth(selected, value)) {
            router.replace({
                url,
                props: (current) => ({ ...current, date: next }),
                preserveScroll: true,
                preserveState: true,
            });
        } else router.get(url, {}, { preserveScroll: true, preserveState: true, replace: true });
    }

    return (
        <section className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
            <Head title="Service schedule" />
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold tracking-tight">Service schedule</h1>
                <div className="flex flex-wrap gap-2">
                    {can('service.create') && (
                        <ModalLink
                            href={createService.url()}
                            className={buttonVariants({ variant: 'outline' })}
                            navigate
                        >
                            <Plus /> New service
                        </ModalLink>
                    )}
                    {can('appointment.create') && (
                        <ModalLink
                            href={create.url({ query: { date: date < today ? today : date } })}
                            className={buttonVariants()}
                            navigate
                        >
                            <CalendarPlus /> New appointment
                        </ModalLink>
                    )}
                </div>
            </header>
            <Card>
                <CardContent className="px-3 sm:px-6">
                    <I18nProvider locale={locale}>
                        <Calendar
                            aria-label="Appointment calendar"
                            value={selected}
                            focusedValue={isSameMonth(focus, selected) ? focus : selected}
                            onChange={chooseDate}
                            onFocusChange={(focused) => {
                                setFocus(focused);
                                if (!isSameMonth(focused, selected)) chooseDate(focused);
                            }}
                            className="grid items-start gap-6 lg:grid-cols-5 lg:gap-x-10"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 lg:col-span-5">
                                <DateSelectors />
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        slot={null}
                                        onPress={() => {
                                            setFocus(parseDate(today));
                                            chooseDate(parseDate(today));
                                        }}
                                    >
                                        Today
                                    </Button>
                                    <Button variant="ghost" size="icon" slot="previous">
                                        <ChevronLeft />
                                    </Button>
                                    <Button variant="ghost" size="icon" slot="next">
                                        <ChevronRight />
                                    </Button>
                                </div>
                            </div>
                            <div className="min-w-0 space-y-5 lg:col-span-2 lg:col-start-1 lg:row-start-2 lg:border-r lg:pr-6">
                                <h2 aria-live="polite" className="flex flex-wrap items-baseline gap-3 lg:block">
                                    <span className="font-mono text-5xl font-medium tracking-tight tabular-nums lg:text-6xl">
                                        {selected.day}
                                    </span>
                                    <span className="block text-2xl tracking-tight text-muted-foreground">
                                        {weekday}
                                    </span>
                                </h2>
                                <AppointmentList appointments={byDay[date] ?? []} />
                            </div>
                            <CalendarGrid
                                weekdayStyle="short"
                                className="row-start-2 w-full table-fixed border-separate border-spacing-y-2 lg:col-span-3 lg:col-start-3"
                            >
                                <CalendarGridHeader>
                                    {(day) => (
                                        <CalendarHeaderCell className="pb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                            {day}
                                        </CalendarHeaderCell>
                                    )}
                                </CalendarGridHeader>
                                <CalendarGridBody>
                                    {(day) => {
                                        const count = byDay[day.toString()]?.length ?? 0;
                                        return (
                                            <CalendarCell date={day} className="group/day p-0.5 outline-none">
                                                {({ formattedDate, isSelected, isOutsideMonth, isFocusVisible }) => (
                                                    <div
                                                        className={cn(
                                                            'relative mx-auto flex aspect-square w-full max-w-16 items-center justify-center rounded-lg text-sm tabular-nums transition-colors select-none sm:text-base',
                                                            isOutsideMonth && 'text-muted-foreground/60',
                                                            day.toString() === today && 'bg-muted font-semibold',
                                                            isSelected
                                                                ? 'bg-primary text-primary-foreground'
                                                                : 'group-hover/day:bg-accent',
                                                            isFocusVisible &&
                                                                'ring-2 ring-ring ring-offset-2 ring-offset-background',
                                                        )}
                                                    >
                                                        {formattedDate}
                                                        {count > 0 && (
                                                            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-xs font-semibold text-white ring-2 ring-card sm:top-0 sm:right-0 sm:h-5 sm:min-w-5">
                                                                {count}
                                                                <span className="sr-only"> appointments</span>
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </CalendarCell>
                                        );
                                    }}
                                </CalendarGridBody>
                            </CalendarGrid>
                        </Calendar>
                    </I18nProvider>
                </CardContent>
            </Card>
        </section>
    );
}

ServicesIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Service schedule', href: index() },
    ],
};
