import { SettingsTable, type SettingsTableProps } from '@/components/erp/settings/settings-table';
import { columns, type SupplierRow } from '@/components/erp/settings/suppliers/columns';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/settings/suppliers';

export default function SupplierIndex(props: Readonly<SettingsTableProps<SupplierRow>>) {
    return <SettingsTable section="suppliers" columns={columns} {...props} />;
}

SupplierIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Suppliers', href: routes.index() },
    ],
};
