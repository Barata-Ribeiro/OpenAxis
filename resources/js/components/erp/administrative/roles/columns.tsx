import { createAppColumnHelper } from '@/hooks/data-table/table';
import { humanize } from '@/lib/erp/format';
import { recordActions } from '@/lib/erp/record-actions';
import routes from '@/routes/erp/administrative/roles';

export type RoleRow = {
    id: number;
    name: string;
    guard_name: string;
    users_count: number;
    permissions_count: number;
};

const columnHelper = createAppColumnHelper<RoleRow>();

export const columns = columnHelper.columns([
    columnHelper.accessor('name', {
        header: 'Name',
        meta: { label: 'Name', variant: 'text' },
        cell: ({ getValue }) => humanize(getValue().replaceAll('-', ' ')),
    }),
    columnHelper.accessor('guard_name', {
        header: 'Guard name',
        meta: { label: 'Guard name', variant: 'text' },
    }),
    columnHelper.accessor('users_count', {
        header: 'User count',
        meta: { label: 'User count', variant: 'number' },
    }),
    columnHelper.accessor('permissions_count', {
        header: 'Permission count',
        meta: { label: 'Permission count', variant: 'number' },
    }),
    columnHelper.display({
        id: 'actions',
        header: 'Actions',
        meta: { label: 'Actions' },
        enableHiding: false,
        size: 76,
        cell: ({ cell, row }) => (
            <cell.ActionsCell
                actions={recordActions(row.original, routes, 'role', {
                    canEdit: row.original.name !== 'super-admin',
                    canRemove: row.original.name !== 'super-admin',
                })}
                modal
            />
        ),
    }),
]);
