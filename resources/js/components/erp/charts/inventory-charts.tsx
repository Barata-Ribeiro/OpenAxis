import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Combobox,
    ComboboxChip,
    ComboboxChipList,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxItem,
    ComboboxList,
    ComboboxTrigger,
} from '@/components/ui/combobox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useErpFormatting, useErpLocale } from '@/hooks/erp/use-erp-formatting';
import { shadcnColors } from '@/lib/charts';
import { Deferred } from '@inertiajs/react';
import { barX, defineChart, group, lineY } from '@tanstack/charts';
import { pie, polar, radialArc } from '@tanstack/charts/polar';
import { Chart } from '@tanstack/charts/react/tooltip';
import { tooltip } from '@tanstack/charts/tooltip';
import { scaleBand, scaleLinear, scaleUtc } from 'd3-scale';
import type { ReactNode } from 'react';
import { Label } from 'react-aria-components';

const series = {
    stock: { label: 'On hand', color: 'var(--color-info)' },
    inbound: { label: 'Inbound', color: 'var(--color-success)' },
    outbound: { label: 'Outbound', color: 'var(--color-destructive)' },
};
const stockSeries = ['stock', 'inbound', 'outbound'] as const;
const movementSeries = ['inbound', 'outbound'] as const;
const periods = [
    { id: '30', name: 'Last 30 days' },
    { id: '60', name: 'Last 60 days' },
    { id: '90', name: 'Last 90 days' },
    { id: 'year', name: 'Last year' },
] as const;

type Period = (typeof periods)[number]['id'];
type Volume = { inbound: number; outbound: number };
type StockRow = Volume & { id: number; name: string; sku?: string; unit?: string; stock: number };
type StockData = { rows: StockRow[]; limit: number };
type StockSupplier = { id: number; name: string; receipts: number };
type TrendRow = Volume & { start: string; end: string };
type ChartCategory = { id: number; name: string };
type ChartFilters = { categoryIds: number[]; period: Period };
type Props = {
    productChart: StockData & { categoryIds: number[] };
    categoryChart: StockData;
    movementTotals: Volume;
    supplierChart: StockSupplier[];
    movementTrend: { period: Period; rows: TrendRow[] };
    categories?: ChartCategory[];
};

const theme = { foreground: 'var(--muted-foreground)', grid: 'var(--border)', background: 'transparent' };
const tooltipStyle = {
    '--ts-chart-tooltip-background': 'var(--popover)',
    '--ts-chart-tooltip-border': '1px solid var(--border)',
    '--ts-chart-tooltip-color': 'var(--popover-foreground)',
};

function Legend({ entries }: Readonly<{ entries: readonly { label: string; color: string; value?: string }[] }>) {
    return (
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            {entries.map(({ label, color, value }) => (
                <li className="inline-flex max-w-full items-start gap-1.5" key={`${label}:${color}`}>
                    <span
                        aria-hidden
                        className="mt-0.5 size-2.5 shrink-0 rounded-xs"
                        style={{ backgroundColor: color }}
                    />
                    <span className="wrap-anywhere">{value === undefined ? label : `${label} · ${value}`}</span>
                </li>
            ))}
        </ul>
    );
}

function Empty({ children }: Readonly<{ children: ReactNode }>) {
    return <p className="grid min-h-32 place-content-center text-center text-sm text-muted-foreground">{children}</p>;
}

function StockBars({
    data,
    title,
    description,
    children,
    busy,
}: Readonly<{
    data: StockData;
    title: string;
    description: string;
    children?: ReactNode;
    busy?: boolean;
}>) {
    const { quantity } = useErpFormatting();
    const locale = useErpLocale();
    const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
    const rows = data.rows.flatMap((item) => stockSeries.map((kind) => ({ item, kind, value: item[kind] })));
    const labels = new Map(data.rows.map(({ id, name }) => [id, name.length > 17 ? `${name.slice(0, 16)}…` : name]));
    const definition = defineChart(
        {
            marks: [
                barX(rows, {
                    id: 'inventory-quantities',
                    x: 'value',
                    y: (row) => row.item.id,
                    z: 'kind',
                    color: 'kind',
                    key: (row) => `${row.item.id}:${row.kind}`,
                    layout: group({ padding: 0.15 }),
                    radius: { end: 3 },
                }),
            ],
            scales: {
                x: {
                    scale: rows.some((row) => row.value !== 0) ? scaleLinear : scaleLinear().domain([0, 1]),
                    grid: true,
                    nice: true,
                    axis: {
                        ticks: { count: 5, format: (value: number) => compact.format(value) },
                        tickLabels: { thin: { minGap: 8 } },
                    },
                },
                y: {
                    scale: () =>
                        scaleBand<number>()
                            .domain(data.rows.map(({ id }) => id))
                            .padding(0.24),
                    axis: { line: false, ticks: { size: 0, padding: 9, format: (id: number) => labels.get(id) ?? '' } },
                },
            },
            color: { domain: stockSeries, range: stockSeries.map((kind) => series[kind].color) },
            theme,
        },
        {
            focus: 'group-y',
            tooltip: {
                use: tooltip,
                anchor: 'group-center',
                sort: 'color-domain',
                content: (points) => {
                    const item = points[0]?.datum.item;
                    return {
                        title: item?.sku ? `${item.name} · ${item.sku}` : item?.name,
                        rows: points.map(({ datum }) => ({
                            ...series[datum.kind],
                            value: [quantity.format(datum.value), item?.unit].filter(Boolean).join(' '),
                        })),
                    };
                },
            },
        },
    );

    return (
        <Card className="min-w-0" aria-busy={busy}>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
                {children}
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-end gap-3">
                {data.rows.length ? (
                    <>
                        <Chart
                            definition={definition}
                            ariaLabel={`${title}. On-hand stock, inbound and outbound quantities.`}
                            ariaDescription="Use the arrow keys to explore the quantities for each group."
                            style={{ ...tooltipStyle, height: 330 }}
                        />
                        <Legend entries={stockSeries.map((kind) => series[kind])} />
                    </>
                ) : (
                    <Empty>No stock movements match this view.</Empty>
                )}
            </CardContent>
        </Card>
    );
}

type PieRow = { id: string; label: string; value: number; color: string };

export function BreakdownPie({
    title,
    description,
    rows,
    format,
}: Readonly<{ title: string; description: string; rows: PieRow[]; format?: (value: number) => string }>) {
    const { quantity } = useErpFormatting();
    const formatValue = format ?? ((value: number) => quantity.format(value));
    const slices = pie(
        rows.filter(({ value }) => value > 0),
        { value: 'value' },
    );
    const definition = defineChart(
        {
            marks: [
                polar({
                    inset: 6,
                    marks: [
                        radialArc(slices, {
                            color: 'id',
                            key: 'id',
                            cornerRadius: 2,
                            stroke: 'var(--card)',
                            strokeWidth: 1,
                        }),
                    ],
                    scales: { angle: null, radius: null },
                }),
            ],
            scales: { x: null, y: null },
            color: { domain: rows.map(({ id }) => id), range: rows.map(({ color }) => color) },
            theme,
        },
        {
            tooltip: {
                use: tooltip,
                content: (points) => ({
                    rows: points.map(({ datum }) => ({
                        label: datum.label,
                        color: datum.color,
                        value: formatValue(datum.value),
                    })),
                }),
            },
        },
    );

    return (
        <Card className="min-w-0">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-end gap-3">
                {slices.length ? (
                    <>
                        <Chart
                            definition={definition}
                            ariaLabel={`${title}. ${description}`}
                            style={{ ...tooltipStyle, height: 205 }}
                        />
                        <Legend entries={rows.map((row) => ({ ...row, value: formatValue(row.value) }))} />
                    </>
                ) : (
                    <Empty>No activity recorded.</Empty>
                )}
            </CardContent>
        </Card>
    );
}

function StockTrend({
    rows,
    period,
    onPeriodChange,
    busy,
}: Readonly<{
    rows: TrendRow[];
    period: Period;
    onPeriodChange: (period: Period) => void;
    busy: boolean;
}>) {
    const { quantity, date } = useErpFormatting();
    const locale = useErpLocale();
    const shortDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
    const data = rows.flatMap((row) =>
        movementSeries.map((kind) => ({
            ...row,
            kind,
            day: new Date(`${row.end}T00:00:00Z`),
            value: row[kind],
        })),
    );
    const hasActivity = data.some(({ value }) => value > 0);
    const definition = defineChart(
        {
            marks: movementSeries.map((kind) =>
                lineY(
                    data.filter((row) => row.kind === kind),
                    {
                        id: `inventory-trend-${kind}`,
                        x: 'day',
                        y: 'value',
                        z: 'kind',
                        color: 'kind',
                        key: (row) => `${row.end}:${row.kind}`,
                        points: true,
                        strokeWidth: 2,
                        strokeDasharray: kind === 'outbound' ? '5 3' : undefined,
                    },
                ),
            ),
            scales: {
                x: {
                    scale: scaleUtc,
                    axis: {
                        ticks: { count: 6, size: 0, padding: 6, format: (value: Date) => shortDate.format(value) },
                        tickLabels: { thin: { minGap: 8 } },
                    },
                },
                y: {
                    scale: scaleLinear()
                        .domain([0, Math.max(1, ...data.map(({ value }) => value))])
                        .nice(),
                    grid: true,
                    axis: { ticks: { count: 4, format: (value: number) => compact.format(value) } },
                },
            },
            color: { domain: movementSeries, range: movementSeries.map((kind) => series[kind].color) },
            theme,
        },
        {
            focus: 'group-x',
            tooltip: {
                use: tooltip,
                anchor: 'group-center',
                sort: 'color-domain',
                content: (points) => {
                    const bucket = points[0]?.datum;
                    return {
                        title:
                            bucket &&
                            (bucket.start === bucket.end
                                ? date(bucket.end)
                                : `${date(bucket.start)} – ${date(bucket.end)}`),
                        rows: points.map(({ datum }) => ({
                            ...series[datum.kind],
                            value: quantity.format(datum.value),
                        })),
                    };
                },
            },
        },
    );
    const start = rows[0]?.start;
    const end = rows.at(-1)?.end;
    const range = start && end ? `${date(start)} – ${date(end)}` : '';

    return (
        <Card className="min-w-0" aria-busy={busy}>
            <CardHeader className="flex flex-wrap justify-between gap-3">
                <div className="grid gap-1">
                    <CardTitle>Stock movements over time</CardTitle>
                    <CardDescription>{range} · Quantities in product base units</CardDescription>
                </div>
                <Select
                    aria-label="Movement period"
                    value={period}
                    onChange={(value) => {
                        const chosen = periods.find(({ id }) => id === value);
                        if (chosen) onPeriodChange(chosen.id);
                    }}
                >
                    <SelectTrigger>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {periods.map(({ id, name }) => (
                            <SelectItem id={id} key={id}>
                                {name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </CardHeader>
            <CardContent className="@container grid gap-3">
                {hasActivity ? (
                    <>
                        <Chart
                            definition={definition}
                            ariaLabel={`Inbound and outbound quantities, ${range}`}
                            ariaDescription="Use the arrow keys to explore the two series. Outbound is shown with a dashed line."
                            style={{ ...tooltipStyle, height: 'clamp(14rem, 35cqw, 20rem)' }}
                        />
                        <Legend entries={movementSeries.map((kind) => series[kind])} />
                    </>
                ) : (
                    <Empty>No stock movements were recorded in this period.</Empty>
                )}
            </CardContent>
        </Card>
    );
}

export function InventoryCharts({
    productChart,
    categoryChart,
    movementTotals,
    supplierChart,
    movementTrend,
    categories,
    filters,
    busy,
    onChange,
}: Readonly<Props & { filters: ChartFilters; busy: boolean; onChange: (filters: ChartFilters) => void }>) {
    return (
        <div className="grid min-w-0 gap-5">
            <div className="grid gap-5 xl:grid-cols-2">
                <StockBars
                    data={productChart}
                    title="Stock by product"
                    description={`Top ${productChart.limit} by inbound and outbound volume`}
                    busy={busy}
                >
                    <Deferred
                        data="categories"
                        fallback={
                            <Skeleton
                                aria-label="Loading categories"
                                role="status"
                                className="mt-2 h-8 w-full max-w-xs"
                            />
                        }
                    >
                        <Combobox
                            selectionMode="multiple"
                            defaultItems={categories ?? []}
                            value={filters.categoryIds}
                            onChange={(value) => onChange({ ...filters, categoryIds: value.map(Number) })}
                            className="mt-2 grid min-w-0 gap-1"
                        >
                            <div className="flex min-h-6 items-center justify-between gap-2">
                                <Label className="text-xs font-medium">Product categories</Label>
                                {filters.categoryIds.length > 0 && (
                                    <Button
                                        size="xs"
                                        variant="ghost"
                                        slot={null}
                                        onPress={() => onChange({ ...filters, categoryIds: [] })}
                                    >
                                        Clear categories
                                    </Button>
                                )}
                            </div>
                            <ComboboxChips>
                                <ComboboxChipList<ChartCategory> aria-label="Selected categories">
                                    {(category) => (
                                        <ComboboxChip id={category.id} className="max-w-full" textValue={category.name}>
                                            <span className="truncate">{category.name}</span>
                                        </ComboboxChip>
                                    )}
                                </ComboboxChipList>
                                <ComboboxChipsInput
                                    placeholder={filters.categoryIds.length ? 'Add category' : 'All categories'}
                                />
                                <ComboboxTrigger aria-label="Show categories" />
                            </ComboboxChips>
                            <ComboboxContent>
                                <ComboboxList<ChartCategory>>
                                    {(category) => <ComboboxItem id={category.id}>{category.name}</ComboboxItem>}
                                </ComboboxList>
                                <ComboboxEmpty>No categories found.</ComboboxEmpty>
                            </ComboboxContent>
                        </Combobox>
                    </Deferred>
                </StockBars>
                <StockBars
                    data={categoryChart}
                    title="Stock by category"
                    description={`Top ${categoryChart.limit} by movement volume. Products contribute to each assigned category, in their base units.`}
                />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
                <BreakdownPie
                    title="Inbound and outbound totals"
                    description="Quantities in product base units across the stock ledger"
                    rows={movementSeries.map((kind) => ({ id: kind, ...series[kind], value: movementTotals[kind] }))}
                />
                <BreakdownPie
                    title="Most active suppliers"
                    description="Top 5 suppliers by number of stock receipts"
                    rows={supplierChart.map(({ id, name, receipts }, index) => ({
                        id: String(id),
                        label: name,
                        value: receipts,
                        color: shadcnColors[index] ?? shadcnColors[0],
                    }))}
                />
            </div>
            <StockTrend
                rows={movementTrend.rows}
                period={filters.period}
                onPeriodChange={(period) => onChange({ ...filters, period })}
                busy={busy}
            />
        </div>
    );
}

export type { ChartFilters, Props as InventoryChartProps };
