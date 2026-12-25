import { BreakdownPie } from '@/components/erp/charts/inventory-charts';
import { Metrics } from '@/components/erp/metrics';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { categoryColor } from '@/lib/charts';
import { CircleDollarSign, CreditCard, Receipt, ShoppingCart } from 'lucide-react';
import { TimelineChart, type Breakdown, type Interval, type Timeline } from './report-charts';
import { ReportTable } from './report-table';

type Amounts = { subtotal: number; discount: number; fee: number; delivery: number; total: number; profit: number };
export type SalesData = {
    summary: Amounts & { count: number; ticket: number; averageFee: number };
    rows: (Amounts & { code: string; date: string; reference: string | null; payment: string })[];
    timeline: Timeline;
    payments: Breakdown[];
};

export function SalesReport({ data, interval }: Readonly<{ data: SalesData; interval: Interval }>) {
    const { money, quantity, date } = useErpFormatting();
    const { summary } = data;
    const currency = (value: number) => money.format(value / 100);
    const amounts = (row: Amounts) =>
        [row.subtotal, row.discount, row.fee, row.delivery, row.total, row.profit].map(currency);

    return (
        <>
            <Metrics
                variant="report"
                items={[
                    { title: 'Total sales', value: currency(summary.total), Icon: CircleDollarSign },
                    { title: 'Sales count', value: quantity.format(summary.count), Icon: ShoppingCart },
                    { title: 'Average ticket', value: currency(summary.ticket), Icon: Receipt },
                    { title: 'Average fee', value: currency(summary.averageFee), Icon: CreditCard },
                ]}
            />
            <div className="grid gap-5 lg:grid-cols-2 print:grid-cols-2">
                <TimelineChart timeline={data.timeline} interval={interval} kind="sales" />
                <BreakdownPie
                    title="Sales by payment method"
                    description="Share of total sales."
                    format={currency}
                    rows={data.payments.map((row, i) => ({ ...row, id: row.label, color: categoryColor(i) }))}
                />
            </div>
            <ReportTable
                title="Sales breakdown"
                headers={[
                    'Code',
                    'Date / time',
                    'Reference',
                    'Payment method',
                    'Subtotal',
                    'Discount',
                    'Fee',
                    'Delivery fee',
                    'Total',
                    'Profit',
                ]}
                numericFrom={4}
                rows={data.rows}
                rowKey={(row) => row.code}
                cells={(row) => [
                    <span key="code" className="font-mono text-xs">
                        {row.code}
                    </span>,
                    date(row.date, { withTime: true, style: 'short' }),
                    row.reference ?? '—',
                    row.payment,
                    ...amounts(row),
                ]}
                totals={['TOTAL', '', '', '', ...amounts(summary)]}
            />
        </>
    );
}
