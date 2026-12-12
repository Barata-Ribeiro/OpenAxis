import DataTable, { type ServerTableData } from '@/components/data-table/data-table';
import { InventoryCharts, type ChartFilters, type InventoryChartProps } from '@/components/erp/charts/inventory-charts';
import { Metrics } from '@/components/erp/metrics';
import { buttonVariants } from '@/components/ui/button';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { usePermission } from '@/hooks/use-permission';
import { dashboard } from '@/routes';
import { index as inventory } from '@/routes/erp/inventory';
import movements from '@/routes/erp/inventory/movements';
import products from '@/routes/erp/inventory/products';
import { Head, Link, router } from '@inertiajs/react';
import { PackagePlus, Plus } from 'lucide-react';

import { columns, type ProductRow } from '@/components/erp/inventory/products/columns';
import { Activity, useState } from 'react';

type Summary = Record<'products' | 'critical' | 'in_stock' | 'expiring' | 'expired', number>;

export default function Inventory({
    summary,
    table,
    ...charts
}: Readonly<{ summary: Summary; table: ServerTableData<ProductRow> } & InventoryChartProps>) {
    const { quantity } = useErpFormatting();
    const { can } = usePermission();
    const [pending, setPending] = useState<ChartFilters | null>(null);
    const applied = { categoryIds: charts.productChart.categoryIds, period: charts.movementTrend.period };
    const query = ({ categoryIds, period }: ChartFilters) => ({
        category_ids: categoryIds,
        movement_period: period === '30' ? undefined : period,
    });

    const updateCharts = (filters: ChartFilters) => {
        router.get(
            inventory.url({ mergeQuery: query(filters) }),
            {},
            {
                only: ['productChart', 'movementTrend'],
                preserveScroll: true,
                preserveState: true,
                replace: true,
                viewTransition: false,
                onStart: () => setPending(filters),
                onFinish: () => setPending((current) => (current === filters ? null : current)),
            },
        );
    };

    return (
        <section className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
            <Head title="Inventory" />
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold tracking-tight">Inventory</h1>
                <div className="flex flex-wrap gap-2">
                    <Link
                        href={products.index({ query: { trashed: 'only' } })}
                        className={buttonVariants({ variant: 'outline' })}
                    >
                        Archived products
                    </Link>
                    <Activity mode={can('product.create') ? 'visible' : 'hidden'}>
                        <Link href={products.create()} className={buttonVariants({ variant: 'outline' })}>
                            <Plus aria-hidden /> New product
                        </Link>
                    </Activity>
                    <Activity mode={can('stock-movement.create') ? 'visible' : 'hidden'}>
                        <Link href={movements.receipt()} className={buttonVariants()}>
                            <PackagePlus aria-hidden /> New stock receipt
                        </Link>
                    </Activity>
                </div>
            </header>
            <Metrics
                items={[
                    { title: 'Total products', value: quantity.format(summary.products) },
                    { title: 'Critical stock', value: quantity.format(summary.critical) },
                    { title: 'Items in stock', value: quantity.format(summary.in_stock) },
                    { title: 'Expiring within 30 days', value: quantity.format(summary.expiring) },
                    { title: 'Expired', value: quantity.format(summary.expired) },
                ]}
            />
            <InventoryCharts {...charts} filters={pending ?? applied} busy={pending !== null} onChange={updateCharts} />
            <DataTable
                columns={columns}
                result={table}
                url={inventory.url({ query: query(applied) })}
                label="Inventory products"
            />
        </section>
    );
}

Inventory.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Inventory', href: inventory() },
    ],
};
