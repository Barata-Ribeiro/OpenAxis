import { SettingsTable, type SettingsTableProps } from '@/components/erp/settings/settings-table';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/settings/services';
import { columns, type ServiceRow } from '@/components/erp/settings/services/columns';

export default function ServiceIndex(props: Readonly<SettingsTableProps<ServiceRow>>) {
    return <SettingsTable section="services" columns={columns} {...props} />;
}

ServiceIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Services', href: routes.index() },
    ],
};
