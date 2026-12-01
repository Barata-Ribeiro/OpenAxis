import { RecordBadges } from '@/components/erp/records/record-badges';
import { createAppColumnHelper } from '@/hooks/data-table/table';
import { humanize } from '@/lib/erp/format';
import { recordActions } from '@/lib/erp/record-actions';
import routes from '@/routes/erp/administrative/users';
import type { Role } from '@/types/role-permission';

export type UserRow = {
    id: number;
    name: string;
    email: string;
    roles: Pick<Role, 'id' | 'name'>[];
};

const columnHelper = createAppColumnHelper<UserRow>();

export const columns = columnHelper.columns([
    columnHelper.accessor('name', {
        header: 'Name',
        meta: { label: 'Name', variant: 'text' },
    }),
    columnHelper.accessor('email', {
        header: 'Email',
        meta: { label: 'Email', variant: 'text' },
    }),
    columnHelper.accessor('roles', {
        header: 'Roles',
        meta: { label: 'Roles' },
        enableSorting: false,
        enableColumnFilter: false,
        cell: ({ getValue }) => (
            <RecordBadges
                badges={getValue().map(({ id, name }) => ({ id, label: humanize(name.replaceAll('-', ' ')) }))}
            />
        ),
    }),
    columnHelper.display({
        id: 'actions',
        header: 'Actions',
        meta: { label: 'Actions' },
        enableHiding: false,
        size: 76,
        cell: ({ cell, row }) => <cell.ActionsCell actions={recordActions(row.original, routes, 'user')} modal />,
    }),
]);
