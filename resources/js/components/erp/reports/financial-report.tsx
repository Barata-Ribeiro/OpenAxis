import { Metrics } from '@/components/erp/metrics';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useErpFormatting, useErpLocale } from '@/hooks/erp/use-erp-formatting';
import { cn } from '@/lib/utils';
import { ChartNoAxesCombined, CircleDollarSign, Receipt, Wallet } from 'lucide-react';
import { CategoryBars, TimelineChart, type Breakdown, type Interval, type Timeline } from './report-charts';
import { ReportTable } from './report-table';

export type FinancialData = {
    summary: { revenue: number; fees: number; cost: number; gross: number; expenses: number; net: number };
    categories: Breakdown[];
    timeline: Timeline;
};

export function FinancialReport({ data, interval }: Readonly<{ data: FinancialData; interval: Interval }>) {
    const { revenue, fees, cost, gross, expenses, net } = data.summary;
    const { money } = useErpFormatting();
    const currency = (value: number) => money.format(value / 100);
    const percent = new Intl.NumberFormat(useErpLocale(), { style: 'percent', maximumFractionDigits: 2 });
    const statement = [
        { label: 'Gross revenue (sales)', value: revenue },
        { label: '(−) Payment fees', value: fees },
        { label: '(−) Cost of goods sold', value: cost },
        { label: '= Gross profit', value: gross, subtotal: true },
        { label: '(−) Operating expenses', value: expenses },
        { label: '= Net profit', value: net, subtotal: true },
    ];

    return (
        <>
            <Metrics
                variant="report"
                items={[
                    { title: 'Gross revenue', value: currency(revenue), Icon: CircleDollarSign },
                    { title: 'Costs and fees', value: currency(cost + fees), Icon: Receipt },
                    { title: 'Expenses', value: currency(expenses), Icon: Wallet },
                    { title: 'Net profit', value: currency(net), Icon: ChartNoAxesCombined },
                ]}
            />
            <div className="grid gap-5 lg:grid-cols-2 print:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Simplified income statement</CardTitle>
                        <CardDescription>Sales costs include products, services and delivery.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <dl className="divide-y">
                            {statement.map(({ label, value, subtotal }) => (
                                <div
                                    key={label}
                                    className={cn(
                                        'flex justify-between gap-2 px-2 py-3',
                                        subtotal && 'bg-muted font-semibold',
                                    )}
                                >
                                    <dt>{label}</dt>
                                    <dd className={cn('tabular-nums', value < 0 && 'text-destructive')}>
                                        {currency(value)}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </CardContent>
                </Card>
                <TimelineChart kind="profit" timeline={data.timeline} interval={interval} />
                <CategoryBars
                    title="Expenses by category"
                    description="Manual expenses and paid bills, including their fees."
                    rows={data.categories}
                    format={currency}
                />
                <ReportTable
                    title="Expense breakdown"
                    headers={['Category', 'Total', '% of total']}
                    numericFrom={1}
                    rows={data.categories}
                    rowKey={(row) => row.label}
                    cells={(row) => [row.label, currency(row.value), percent.format(row.value / expenses)]}
                />
            </div>
        </>
    );
}
