import { Metrics } from '@/components/erp/metrics';
import { useErpFormatting, useErpLocale } from '@/hooks/erp/use-erp-formatting';
import { Boxes, CircleDollarSign, Percent, Trophy } from 'lucide-react';
import { CategoryBars } from './report-charts';
import { ReportTable } from './report-table';

type ProductTotals = {
    quantity: number;
    average: number;
    revenue: number;
    cost: number;
    profit: number;
    margin: number;
};
export type ProductsData = {
    summary: ProductTotals;
    totals: ProductTotals;
    rows: (ProductTotals & { id: number; name: string })[];
};

export function ProductsReport({ data }: Readonly<{ data: ProductsData }>) {
    const { rows, totals, summary } = data;
    const { money, quantity } = useErpFormatting();
    const percent = new Intl.NumberFormat(useErpLocale(), { style: 'percent', maximumFractionDigits: 2 });
    const units = (value: number) => quantity.format(value / 1000);
    const amounts = (item: ProductTotals) => [
        units(item.quantity),
        money.format(item.average / 100),
        money.format(item.revenue / 100),
        money.format(item.cost / 100),
        money.format(item.profit / 100),
        percent.format(item.margin),
    ];

    return (
        <>
            <Metrics
                variant="report"
                items={[
                    { title: 'Products sold', value: units(summary.quantity), Icon: Boxes },
                    { title: 'Total revenue', value: money.format(summary.revenue / 100), Icon: CircleDollarSign },
                    { title: 'Best seller', value: rows[0]?.name ?? '—', Icon: Trophy },
                    { title: 'Average margin', value: percent.format(summary.margin), Icon: Percent },
                ]}
            />
            <CategoryBars
                title="Top 10 products by quantity"
                description="Units sold in completed sales. Summary cards cover all products."
                rows={rows.map(({ id, name, quantity }) => ({ id, label: name, value: quantity }))}
                format={units}
            />
            <ReportTable
                title="Product breakdown"
                description="Top 10 only. Product revenue excludes services, order discounts and fees."
                headers={['Product', 'Qty sold', 'Average price', 'Revenue', 'Total cost', 'Profit', 'Margin %']}
                numericFrom={1}
                rows={rows}
                rowKey={(row) => row.id}
                cells={(row) => [row.name, ...amounts(row)]}
                totals={['TOTAL', ...amounts(totals)]}
            />
        </>
    );
}
