import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpFormatting, useErpLocale } from '@/hooks/erp/use-erp-formatting';
import { cn } from '@/lib/utils';
import { barY, defineChart, stack } from '@tanstack/charts';
import { Chart } from '@tanstack/charts/react/tooltip';
import { tooltip } from '@tanstack/charts/tooltip';
import { scaleBand, scaleLinear } from 'd3-scale';

export type CashFlowChartDay = { date: string; receipts: number; expenses: number };

const SERIES = ['receipts', 'expenses'] as const;

const seriesStyles = {
    receipts: { label: 'Receipts', color: 'var(--color-success)', swatch: 'bg-success' },
    expenses: {
        label: 'Expenses',
        color: 'var(--color-destructive)',
        swatch: 'bg-destructive',
    },
};

const cashFlowLabelMap = {
    today: { title: 'Daily cash flow', description: 'Check the chart data for the daily cash flow' },
    week: { title: 'Weekly cash flow', description: 'Check the chart data for the weekly cash flow' },
    month: { title: 'Monthly cash flow', description: 'Check the chart data for the monthly cash flow' },
    custom: {
        title: 'Cash flow for the selected period',
        description: 'Check the chart data for the selected period (custom range)',
    },
};

const chartStyle = {
    height: 'clamp(11rem, 56cqw, 20rem)',
    '--ts-chart-tooltip-background': 'var(--popover)',
    '--ts-chart-tooltip-border': '1px solid var(--border)',
    '--ts-chart-tooltip-color': 'var(--popover-foreground)',
};

function createSummaryChart(
    data: readonly CashFlowChartDay[],
    shortDate: Intl.DateTimeFormat,
    formatting: ReturnType<typeof useErpFormatting>,
) {
    const rows = data.flatMap((day) => SERIES.map((kind) => ({ date: day.date, kind, cents: day[kind] })));

    return defineChart(
        {
            marks: [
                barY(rows, {
                    id: 'cash-flow-bars',
                    x: 'date',
                    y: 'cents',
                    z: 'kind',
                    color: 'kind',
                    key: (row) => `${row.date}:${row.kind}`,
                    layout: stack({ order: SERIES }),
                    maxThickness: 64,
                    radius: { end: 4 },
                }),
            ],
            scales: {
                x: {
                    scale: () => scaleBand<string>().paddingInner(0.2).paddingOuter(0.1),
                    axis: {
                        line: false,
                        ticks: { size: 0, padding: 8, format: (value: string) => shortDate.format(new Date(value)) },
                        tickLabels: { thin: { minGap: 8, priority: 'ends' } },
                    },
                },
                y: {
                    scale: rows.some((row) => row.cents !== 0) ? scaleLinear : scaleLinear().domain([0, 1]),
                    grid: true,
                    axis: false,
                },
            },
            color: { domain: SERIES, range: SERIES.map((kind) => seriesStyles[kind].color) },
            theme: { foreground: 'var(--muted-foreground)', grid: 'var(--border)', background: 'transparent' },
        },
        {
            focus: 'group-x',
            tooltip: {
                use: tooltip,
                anchor: 'group-center',
                placement: 'auto',
                sort: 'color-domain',
                content: (points) => {
                    const day = points[0]?.datum.date;

                    return {
                        title: day ? formatting.date(day) : undefined,
                        rows: points.map(({ datum }) => ({
                            label: seriesStyles[datum.kind].label,
                            value: formatting.money.format(datum.cents / 100),
                            color: seriesStyles[datum.kind].color,
                        })),
                    };
                },
            },
        },
    );
}

export default function CashFlowSummaryChart({
    data,
    period,
}: Readonly<{
    data: readonly CashFlowChartDay[];
    period: { preset: keyof typeof cashFlowLabelMap; start: string; end: string };
}>) {
    const locale = useErpLocale();
    const formatting = useErpFormatting();
    const shortDate = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
    const definition = createSummaryChart(data, shortDate, formatting);
    const start = formatting.date(period.start);
    const periodLabel = period.start === period.end ? start : `${start} - ${formatting.date(period.end)}`;

    return (
        <Card className="min-w-0">
            <CardHeader>
                <CardTitle>{cashFlowLabelMap[period.preset].title}</CardTitle>
                <CardDescription>{cashFlowLabelMap[period.preset].description}</CardDescription>
            </CardHeader>

            <CardContent className="@container flex flex-col gap-3">
                <Chart
                    definition={definition}
                    ariaLabel={`Daily receipts and expenses, ${periodLabel}`}
                    ariaDescription="Amounts are in Brazilian reais. Use the arrow keys to explore each date."
                    style={chartStyle}
                />

                <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    {SERIES.map((kind) => (
                        <span className="inline-flex items-center gap-2" key={kind}>
                            <span aria-hidden className={cn('size-2.5 rounded-xs', seriesStyles[kind].swatch)} />
                            {seriesStyles[kind].label}
                        </span>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
