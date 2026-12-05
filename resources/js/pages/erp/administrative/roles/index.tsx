import { RecordTable, type RecordTableProps } from '@/components/erp/records/record-table';
import { administrativeSections } from '@/lib/erp/administrative/sections';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/administrative/roles';

import { columns, type RoleRow } from '@/components/erp/administrative/roles/columns';

export default function RoleIndex(props: Readonly<RecordTableProps<RoleRow>>) {
    return <RecordTable section={administrativeSections.roles} columns={columns} {...props} />;
}

RoleIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Roles', href: routes.index() },
    ],
};
