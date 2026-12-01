import { createUserColumns } from '@/components/erp/administrative/users/columns';
import type { UserRole, UserRow } from '@/components/erp/administrative/users/columns';
import { RecordTable } from '@/components/erp/records/record-table';
import type { RecordTableProps } from '@/components/erp/records/record-table';
import { administrativeSections } from '@/lib/erp/administrative/sections';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/administrative/users';
import { useMemo } from 'react';

export default function UserIndex({
    availableRoles,
    ...props
}: Readonly<RecordTableProps<UserRow> & { availableRoles: UserRole[] }>) {
    const columns = useMemo(() => createUserColumns(availableRoles), [availableRoles]);
    return <RecordTable section={administrativeSections.users} columns={columns} {...props} />;
}

UserIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Users', href: routes.index() },
    ],
};
