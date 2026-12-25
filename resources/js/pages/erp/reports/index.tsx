import { periodQuery, ReportPeriod, type Period } from '@/components/erp/report-period';
import { FinancialReport, type FinancialData } from '@/components/erp/reports/financial-report';
import { InventoryReport, type InventoryData } from '@/components/erp/reports/inventory-report';
import { ProductsReport, type ProductsData } from '@/components/erp/reports/products-report';
import type { Interval } from '@/components/erp/reports/report-charts';
import { SalesReport, type SalesData } from '@/components/erp/reports/sales-report';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { dashboard } from '@/routes';
import { index } from '@/routes/erp/reports';
import { Head, router } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import './print.css';

const labels = { inventory: 'Inventory', financial: 'Financial', products: 'Best-selling products', sales: 'Sales' };
type Report = keyof typeof labels;
type Props = { reports: Report[]; period: Period; interval: Interval } & (
    | { report: 'inventory'; result: InventoryData }
    | { report: 'financial'; result: FinancialData }
    | { report: 'products'; result: ProductsData }
    | { report: 'sales'; result: SalesData }
);

export default function Reports({ reports, report, period, interval, result }: Readonly<Props>) {
    const change = (next: Period, target = report) => {
        router.get(
            index.url({ query: { report: target, ...periodQuery(next) } }),
            {},
            { preserveScroll: true, viewTransition: false },
        );
    };

    return (
        <section className="erp-report flex min-w-0 flex-col gap-5 p-4 sm:p-6 print:p-0 [&_.text-muted-foreground]:text-foreground/70">
            <Head title={`${labels[report]} · Reports`} />
            <header className="flex items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold tracking-tight">
                    <span className="print:hidden">Reports</span>
                    <span className="hidden print:inline">{labels[report]} report</span>
                </h1>
                <Button variant="outline" className="print:hidden" onPress={() => window.print()}>
                    <Printer aria-hidden /> Print report
                </Button>
            </header>
            <ReportPeriod period={period} onChange={change} />
            <Tabs
                selectedKey={report}
                keyboardActivation="manual"
                onSelectionChange={(key) => change(period, key as Report)}
                className="min-w-0 gap-5"
            >
                <TabsList aria-label="Reports" className="max-w-full justify-start overflow-x-auto print:hidden">
                    {reports.map((item) => (
                        <TabsTrigger
                            key={item}
                            id={item}
                            aria-label={labels[item]}
                            className="flex-none px-1.5 text-xs sm:px-3 sm:text-sm"
                        >
                            {item === 'products' ? (
                                <>
                                    <span className="sm:hidden">Top products</span>
                                    <span className="hidden sm:inline">{labels[item]}</span>
                                </>
                            ) : (
                                labels[item]
                            )}
                        </TabsTrigger>
                    ))}
                </TabsList>
                <TabsContent id={report} key={report} className="flex min-w-0 flex-col gap-5">
                    {report === 'inventory' && <InventoryReport data={result} />}
                    {report === 'financial' && <FinancialReport data={result} interval={interval} />}
                    {report === 'products' && <ProductsReport data={result} />}
                    {report === 'sales' && <SalesReport data={result} interval={interval} />}
                </TabsContent>
            </Tabs>
        </section>
    );
}

Reports.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Reports', href: index() },
    ],
};
