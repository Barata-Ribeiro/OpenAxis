import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpFormatting, useErpLocale } from '@/hooks/erp/use-erp-formatting';
import { categoryColor, shadcnColors } from '@/lib/charts';
import { barY, defineChart, lineY } from '@tanstack/charts';
import { Chart } from '@tanstack/charts/react/tooltip';
import { tooltip } from '@tanstack/charts/tooltip';
import { scaleBand, scaleLinear } from 'd3-scale';

export type Breakdown = { label: string; value: number };
export type Timeline = Record<string, number>;
export type Interval = 'hour' | 'day' | 'month' | 'year';

const chartStyle = {
    height: 250,
    '--ts-chart-tooltip-background': 'var(--popover)',
    '--ts-chart-tooltip-color': 'var(--popover-foreground)',
};

export function CategoryBars({
    title,
    description,
    rows,
    format,
}: Readonly<{
    title: string;
    description: string;
    rows: (Breakdown & { id?: number })[];
    format: (value: number) => string;
}>) {
    const maximum = Math.max(1, ...rows.map((row) => row.value));
    return (
        <Card className="@container min-w-0">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="my-auto">
                {rows.length ? (
                    <ul className="grid gap-4">
                        {rows.map(({ id, label, value }, index) => (
                            <li
                                key={id ?? label}
                                className="flex break-inside-avoid flex-wrap items-center gap-x-4 gap-y-1.5 @lg:flex-nowrap"
                            >
                                <span className="flex-1 font-medium wrap-anywhere @lg:w-1/4 @lg:flex-none">
                                    {label}
                                </span>
                                <div
                                    aria-hidden
                                    className="order-last h-3.5 w-full rounded-sm bg-muted @lg:order-none @lg:flex-1"
                                >
                                    <div
                                        className="h-full rounded-sm"
                                        style={{
                                            width: `${(value / maximum) * 100}%`,
                                            backgroundColor: categoryColor(index),
                                        }}
                                    />
                                </div>
                                <span className="min-w-16 text-right font-semibold tabular-nums">{format(value)}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="py-8 text-center">No activity in this period.</p>
                )}
            </CardContent>
        </Card>
    );
}

export function TimelineChart({
    timeline,
    interval,
    kind,
}: Readonly<{
    timeline: Timeline;
    interval: Interval;
    kind: 'sales' | 'profit';
}>) {
    const locale = useErpLocale();
    const { money, moneyLabel } = useErpFormatting();
    const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
    const calendar = new Intl.DateTimeFormat(
        locale,
        interval === 'month' ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' },
    );
    const label = (key: string) => {
        if (interval === 'hour') return `${key.slice(-2)}:00`;
        if (interval === 'year') return key;
        return calendar.format(new Date(`${key}${interval === 'month' ? '-01' : ''}T00:00:00`));
    };
    const rows = Object.entries(timeline).map(([key, value]) => ({ key, value: value / 100 }));
    const values = rows.map((row) => row.value);
    const hasData = values.some((value) => value !== 0);
    const sales = kind === 'sales';
    const title = sales ? `Sales by ${interval}` : 'Profit trend';
    const series = sales ? 'Sales' : 'Net profit';
    const color = sales ? shadcnColors[0] : shadcnColors[1];
    const definition = defineChart(
        {
            marks: [
                sales
                    ? barY(rows, {
                          id: 'sales',
                          x: 'key',
                          y: 'value',
                          key: 'key',
                          fill: color,
                          maxThickness: 52,
                          radius: { end: 3 },
                      })
                    : lineY(rows, {
                          id: 'profit',
                          x: 'key',
                          y: 'value',
                          key: 'key',
                          stroke: color,
                          strokeWidth: 2.5,
                          points: true,
                      }),
            ],
            scales: {
                x: {
                    scale: () =>
                        scaleBand<string>()
                            .domain(rows.map((row) => row.key))
                            .padding(0.2),
                    axis: {
                        ticks: { size: 0, padding: 8, format: label },
                        tickLabels: { thin: { minGap: 10, priority: 'ends' } },
                    },
                },
                y: {
                    scale: scaleLinear()
                        .domain([Math.min(0, ...values), hasData ? Math.max(0, ...values) : 1])
                        .nice(),
                    grid: true,
                    axis: {
                        line: false,
                        ticks: { count: 5, size: 0, format: (value: number) => compact.format(value) },
                    },
                },
            },
            theme: { foreground: 'var(--foreground)', grid: 'var(--border)', background: 'transparent' },
        },
        {
            focus: 'group-x',
            tooltip: {
                use: tooltip,
                content: (points) => ({
                    title: points[0] && label(points[0].datum.key),
                    rows: points.map(({ datum }) => ({ label: series, value: money.format(datum.value), color })),
                }),
            },
        },
    );

    return (
        <Card className="min-w-0">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>
                    {series} per {interval} ({moneyLabel})
                </CardDescription>
            </CardHeader>
            <CardContent className="my-auto">
                {hasData ? (
                    <Chart
                        definition={definition}
                        ariaLabel={`${series} per ${interval} (${moneyLabel})`}
                        ariaDescription="Use the arrow keys to explore the amounts."
                        style={chartStyle}
                    />
                ) : (
                    <p className="py-8 text-center">No {series.toLowerCase()} in this period.</p>
                )}
            </CardContent>
        </Card>
    );
}
