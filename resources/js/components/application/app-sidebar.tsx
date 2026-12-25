import { NavFooter } from '@/components/helpers/nav/nav-footer';
import { NavMain } from '@/components/helpers/nav/nav-main';
import { NavUser } from '@/components/helpers/nav/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from '@/components/ui/sidebar';
import { usePermission } from '@/hooks/use-permission';
import { administrativeSections } from '@/lib/erp/administrative/sections';
import { sections } from '@/lib/erp/settings/sections';
import { dashboard } from '@/routes';
import { index as cashFlow } from '@/routes/erp/cash-flow';
import { index as inventory } from '@/routes/erp/inventory';
import movements from '@/routes/erp/inventory/movements';
import products from '@/routes/erp/inventory/products';
import suppliers from '@/routes/erp/inventory/suppliers';
import { index as reports } from '@/routes/erp/reports';
import { index as sales } from '@/routes/erp/sales';
import { index as schedule } from '@/routes/erp/services';
import appointments from '@/routes/erp/services/appointments';
import services from '@/routes/erp/settings/services';
import type { NavItem } from '@/types';
import type { Permission } from '@/types/role-permission';
import { Link } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Calendar,
    CalendarPlus,
    ChartNoAxesCombined,
    CircleDollarSign,
    FolderGit2,
    HandTruck,
    LayoutGrid,
    PackagePlus,
    RotateCcw,
    ShelvingUnit,
    ShoppingCart,
    Signature,
    Toolbox,
    Truck,
} from 'lucide-react';
import AppLogoBig from './app-logo-big';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        href: 'https://github.com/Barata-Ribeiro/OpenAxis',
        icon: FolderGit2,
    },
    {
        title: 'Author',
        href: 'https://barataribeiro.com',
        icon: Signature,
    },
];

const erpItems: (NavItem & { permissions: Permission['name'][] })[] = [
    { title: 'Sales', href: sales(), icon: ShoppingCart, permissions: ['sale-order.create'] },
    { title: 'Inventory', href: inventory(), icon: ShelvingUnit, permissions: ['product.index'] },
    { title: 'Stock movements', href: movements.index(), icon: HandTruck, permissions: ['stock-movement.index'] },
    { title: 'Suppliers', href: suppliers.index(), icon: Truck, permissions: ['supplier.index'] },
    {
        title: 'Cash flow',
        href: cashFlow(),
        icon: CircleDollarSign,
        permissions: ['cash-entry.index', 'financial-account.index'],
    },
    {
        title: 'Service schedule',
        href: schedule(),
        icon: Calendar,
        permissions: ['appointment.index'],
    },
];

const quickLinks: (NavItem & { permissions: Permission['name'][] })[] = [
    {
        title: 'Stock receipt',
        href: movements.receipt(),
        icon: ArrowDownToLine,
        permissions: ['stock-movement.create'],
    },
    { title: 'Stock issue', href: movements.issue(), icon: ArrowUpFromLine, permissions: ['stock-movement.create'] },
    { title: 'Stock return', href: movements.returnStock(), icon: RotateCcw, permissions: ['stock-movement.create'] },
    { title: 'New product', href: products.create(), icon: PackagePlus, permissions: ['product.create'] },
    {
        title: 'New service',
        href: services.create({ query: { standalone: true } }),
        icon: Toolbox,
        permissions: ['service.create'],
    },
    {
        title: 'New appointment',
        href: appointments.create({ query: { standalone: true } }),
        icon: CalendarPlus,
        permissions: ['appointment.create'],
    },
];

export function AppSidebar() {
    const { can } = usePermission();
    const erp: NavItem[] = erpItems.filter(({ permissions }) => can(...permissions));
    if (can('sale-order.index') || (can('product.index') && can('stock-movement.index')))
        erp.push({ title: 'Reports', href: reports(), icon: ChartNoAxesCombined });
    const systemSettings = Object.values(sections)
        .filter(({ permission }) => can(`${permission}.index`))
        .map(({ title, routes, icon }) => ({ title, href: routes.index(), icon }));

    const administrative = Object.values(administrativeSections)
        .filter(({ permission }) => can(`${permission}.index`))
        .map(({ title, routes, icon }) => ({ title, href: routes.index(), icon }));

    return (
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader className="group-data-[collapsible=icon]:px-0.5">
                <Link
                    href={dashboard()}
                    className="@container"
                    aria-label="Go to dashboard"
                    title="Go to dashboard"
                    prefetch="hover"
                    viewTransition
                >
                    <AppLogoBig
                        aria-hidden
                        className="my-1 h-9 w-full @max-[6rem]:hidden"
                        style={{ viewTransitionName: 'app-logo' }}
                    />
                    <AppLogoBig
                        aria-hidden
                        layout="stacked"
                        className="my-1 hidden h-9 w-full @max-[6rem]:block"
                        style={{ viewTransitionName: 'app-logo' }}
                    />
                </Link>
            </SidebarHeader>

            <SidebarContent className="gap-2 divide-y *:pb-2">
                <NavMain items={mainNavItems} />
                <NavMain label="ERP" items={erp} />
                <NavMain label="Quick actions" items={quickLinks.filter(({ permissions }) => can(...permissions))} />
                <NavMain label="System Settings" items={systemSettings} />
                <NavMain label="Administrative" items={administrative} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
