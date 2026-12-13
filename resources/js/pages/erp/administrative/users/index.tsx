import { createUserColumns, type UserRole } from '@/components/erp/administrative/users/columns';
import { RecordTable, type RecordTableProps } from '@/components/erp/records/record-table';
import { administrativeSections } from '@/lib/erp/administrative/sections';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/administrative/users';
import type { User } from '@/types/auth';
import { useMemo } from 'react';

export default function UserIndex({
    availableRoles,
    ...props
}: Readonly<
    RecordTableProps<Pick<User, 'id' | 'name' | 'email' | 'avatar' | 'roles'>> & { availableRoles: UserRole[] }
>) {
    const columns = useMemo(() => createUserColumns(availableRoles), [availableRoles]);
    return <RecordTable section={administrativeSections.users} columns={columns} {...props} />;
}

UserIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Users', href: routes.index() },
    ],
};
