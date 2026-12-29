import { createContactColumns, type ContactRow } from '@/components/erp/settings/contacts/columns';
import { SettingsTable, type SettingsTableProps } from '@/components/erp/settings/settings-table';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/settings/customers';

const columns = createContactColumns('customers');

export default function CustomerIndex(props: Readonly<SettingsTableProps<ContactRow>>) {
    return <SettingsTable section="customers" columns={columns} {...props} />;
}

CustomerIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Customers', href: routes.index() },
    ],
};
