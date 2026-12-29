import { createContactColumns, type ContactRow } from '@/components/erp/settings/contacts/columns';
import { SettingsTable, type SettingsTableProps } from '@/components/erp/settings/settings-table';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/settings/suppliers';

const columns = createContactColumns('suppliers');

export default function SupplierIndex(props: Readonly<SettingsTableProps<ContactRow>>) {
    return <SettingsTable section="suppliers" columns={columns} {...props} />;
}

SupplierIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Suppliers', href: routes.index() },
    ],
};
