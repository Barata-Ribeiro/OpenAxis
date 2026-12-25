import { Metrics } from '@/components/erp/metrics';
import { Badge } from '@/components/ui/badge';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { Boxes, CircleDollarSign, PackageMinus, PackageX } from 'lucide-react';
import { CategoryBars } from './report-charts';
import { ReportTable } from './report-table';

const movements = { opening: 'Opening balance', receipt: 'Receipt', issue: 'Issue', return: 'Return' };
const status = { empty: 'Out of stock', low: 'Low', available: 'In stock' };
type Item = { id: number; name: string; sku: string; unit: string; quantity: number };
type Movement = { type: keyof typeof movements; quantity: number };
export type InventoryData = {
    summary: { products: number; quantity: number; value: number; low: number; empty: number };
    products: (Item & { minimum: number; status: keyof typeof status; value: number })[];
    byType: Movement[];
    movements: (Item & Movement & { occurred_at: string; location: string })[];
};

export function InventoryReport({ data }: Readonly<{ data: InventoryData }>) {
    const { summary } = data;
    const { money, quantity, date } = useErpFormatting();
    const units = (value: number) => quantity.format(value / 1000);
    return (
        <>
            <Metrics
                variant="report"
                items={[
                    { title: 'Total products', value: quantity.format(summary.products), Icon: Boxes },
                    { title: 'Stock value', value: money.format(summary.value / 100), Icon: CircleDollarSign },
                    { title: 'Out of stock', value: quantity.format(summary.empty), Icon: PackageX },
                    { title: 'Low stock', value: quantity.format(summary.low), Icon: PackageMinus },
                ]}
            />
            <CategoryBars
                title="Movements by type"
                description="Total quantity moved during the selected period."
                rows={data.byType.map((row) => ({ label: movements[row.type], value: row.quantity }))}
                format={units}
            />
            <ReportTable
                title="Current stock"
                description="Balances and stock values include all movements, regardless of the selected period."
                headers={['Product', 'Code', 'Current stock', 'Minimum stock', 'Status', 'Stock value']}
                numericFrom={2}
                rows={data.products}
                rowKey={(row) => row.id}
                cells={(row) => [
                    row.name,
                    row.sku,
                    `${units(row.quantity)} ${row.unit}`,
                    `${units(row.minimum)} ${row.unit}`,
                    <Badge
                        key="status"
                        variant={row.status === 'empty' ? 'destructive' : 'outline'}
                        className={
                            row.status === 'low' ? 'bg-warning/20 text-amber-800 dark:text-amber-300' : undefined
                        }
                    >
                        {status[row.status]}
                    </Badge>,
                    money.format(row.value / 100),
                ]}
                totals={['TOTAL', '', units(summary.quantity), '', '', money.format(summary.value / 100)]}
            />
            <ReportTable
                title="Stock movements"
                headers={['Date / time', 'Product', 'Code', 'Location', 'Type', 'Quantity']}
                numericFrom={5}
                rows={data.movements}
                rowKey={(row) => row.id}
                cells={(row) => [
                    date(row.occurred_at, { withTime: true }),
                    row.name,
                    row.sku,
                    row.location,
                    movements[row.type],
                    `${units(row.quantity)} ${row.unit}`,
                ]}
            />
        </>
    );
}
