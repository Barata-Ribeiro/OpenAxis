import { Catalog } from '@/components/erp/sales/catalog';
import { Checkout } from '@/components/erp/sales/checkout';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import useIsMobile from '@/hooks/use-mobile';
import { itemKey, milliunits, newSale } from '@/lib/erp/sales';
import { dashboard } from '@/routes';
import { index } from '@/routes/erp/sales';
import type { CatalogItem, DeliveryFee, PaymentMethod, Sale } from '@/types/erp/sales';
import { Head } from '@inertiajs/react';
import { confirm } from '@inertiaui/modal-react';
import { Plus, X } from 'lucide-react';
import { useRef, useState } from 'react';

type Props = {
    catalog: { data: CatalogItem[] };
    search: string;
    paymentMethods: PaymentMethod[];
    deliveryFee: DeliveryFee;
};

export default function Sales({ catalog, search, paymentMethods, deliveryFee }: Readonly<Props>) {
    const { isMobile } = useIsMobile();
    const nextId = useRef(2);
    const [sales, setSales] = useState([newSale(1)]);
    const [active, setActive] = useState(1);
    const [busy, setBusy] = useState(false);
    const current = sales.find((sale) => sale.id === active) ?? newSale(active);
    const latest = new Map(catalog.data.map((item) => [itemKey(item), item]));
    const items = current.items.map((line) => ({ ...line, ...latest.get(itemKey(line)) }));

    function update(changes: Partial<Sale>) {
        setSales((previous) => previous.map((sale) => (sale.id === active ? { ...sale, ...changes } : sale)));
    }

    function add(item: CatalogItem) {
        const existing = items.find((line) => itemKey(line) === itemKey(item));
        const amount = Math.min((existing ? milliunits(existing) : 0) + 1000, item.stock_milliunits ?? 1_000_000_000);
        const updated = { ...item, quantity: String(amount / 1000) };
        update({ items: existing ? items.map((line) => (line === existing ? updated : line)) : [...items, updated] });
    }

    function createSale() {
        const sale = newSale(nextId.current);
        nextId.current += 1;
        return sale;
    }

    function open() {
        const sale = createSale();
        setSales([...sales, sale]);
        setActive(sale.id);
    }

    function close(completed: boolean) {
        const sold = new Map(items.map((line) => [itemKey(line), milliunits(line)]));
        const remaining = sales
            .filter((sale) => sale.id !== active)
            .map((sale) =>
                completed
                    ? {
                          ...sale,
                          items: sale.items.map((line) => ({
                              ...line,
                              stock_milliunits:
                                  line.stock_milliunits === null
                                      ? null
                                      : Math.max(0, line.stock_milliunits - (sold.get(itemKey(line)) ?? 0)),
                          })),
                      }
                    : sale,
            );
        const next = remaining[sales.indexOf(current)] ?? remaining.at(-1) ?? createSale();
        setSales(remaining.length ? remaining : [next]);
        setActive(next.id);
    }

    async function discard() {
        if (
            (current.items.length ||
                current.reference ||
                current.notes ||
                current.delivery ||
                current.discount ||
                current.paymentId) &&
            !(await confirm({
                title: 'Discard this sale?',
                description: 'The order and its items will be removed from this tab.',
                confirmText: 'Discard sale',
                variant: 'destructive',
            }))
        )
            return;
        close(false);
    }

    return (
        <section className="flex min-w-0 flex-col gap-5 p-4 sm:p-6" inert={busy} aria-busy={busy}>
            <Head title="Sales" />
            <header className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                    <h2 className="text-xl font-semibold tracking-tight">Sales</h2>
                    <p className="text-sm text-muted-foreground">
                        Manage and track all your sales orders from this dashboard.
                    </p>
                </div>

                <Button onPress={open}>
                    <Plus aria-hidden data-icon="inline-start" /> New sale
                </Button>
            </header>

            <Tabs selectedKey={active} onSelectionChange={(key) => setActive(Number(key))} className="min-w-0 gap-4">
                <div className="flex items-center justify-between gap-2 border-b pb-2">
                    <div className="min-w-0 overflow-x-auto">
                        <TabsList aria-label="Open sales">
                            {sales.map((sale) => (
                                <TabsTrigger key={sale.id} id={sale.id} className="flex-none px-3">
                                    <span className="max-w-44 truncate">
                                        {sale.reference.trim() || `Sale ${sale.id}`}
                                    </span>
                                    {sale.items.length > 0 && (
                                        <span className="text-xs text-muted-foreground">({sale.items.length})</span>
                                    )}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </div>
                    <Button
                        variant={isMobile ? 'outline' : 'ghost'}
                        size={isMobile ? 'icon-sm' : 'sm'}
                        onPress={discard}
                        aria-label="Discard current sale"
                    >
                        <X aria-hidden data-icon="inline-start" />
                        <span className="hidden sm:inline">Discard</span>
                    </Button>
                </div>

                <TabsContent id={active} className="grid min-w-0 items-start gap-5 lg:grid-cols-2">
                    <Catalog items={catalog.data} lines={items} search={search} onAdd={add} />
                    <div key={active} className="min-w-0">
                        <Checkout
                            sale={{ ...current, items }}
                            deliveryFee={deliveryFee}
                            methods={paymentMethods}
                            update={update}
                            onComplete={() => close(true)}
                            busy={busy}
                            setBusy={setBusy}
                        />
                    </div>
                </TabsContent>
            </Tabs>
        </section>
    );
}

Sales.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Sales', href: index() },
    ],
};
