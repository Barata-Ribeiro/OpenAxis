import { RecordTable } from '@/components/erp/records/record-table';
import type { RecordTableProps } from '@/components/erp/records/record-table';
import { administrativeSections } from '@/lib/erp/administrative/sections';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/administrative/users';

import { columns } from '@/components/erp/administrative/users/columns';
import type { UserRow } from '@/components/erp/administrative/users/columns';

export default function UserIndex(props: Readonly<RecordTableProps<UserRow>>) {
    return <RecordTable section={administrativeSections.users} columns={columns} {...props} />;
}

UserIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Users', href: routes.index() },
    ],
};
