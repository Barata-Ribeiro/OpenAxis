import { RecordBadges } from '@/components/erp/records/record-badges';
import { createAppColumnHelper } from '@/hooks/data-table/table';
import { humanize } from '@/lib/erp/format';
import { recordActions } from '@/lib/erp/record-actions';
import routes from '@/routes/erp/administrative/users';
import type { Role } from '@/types/role-permission';

export type UserRole = Pick<Role, 'id' | 'name'>;

export type UserRow = {
    id: number;
    name: string;
    email: string;
    roles: UserRole[];
};

const columnHelper = createAppColumnHelper<UserRow>();

function roleLabel(name: string) {
    return humanize(name.replaceAll('-', ' '));
}

export function createUserColumns(availableRoles: UserRole[]) {
    return columnHelper.columns([
        columnHelper.accessor('name', {
            header: ({ header }) => <header.ColumnHeader />,
            meta: { label: 'Name', variant: 'text' },
        }),
        columnHelper.accessor('email', {
            header: ({ header }) => <header.ColumnHeader />,
            meta: { label: 'Email', variant: 'text' },
        }),
        columnHelper.accessor('roles', {
            header: ({ header }) => <header.ColumnHeader />,
            meta: {
                label: 'Roles',
                variant: 'multi-select',
                options: availableRoles.map(({ id, name }) => ({ label: roleLabel(name), value: String(id) })),
            },
            enableSorting: false,
            cell: ({ getValue }) => (
                <RecordBadges badges={getValue().map(({ id, name }) => ({ id, label: roleLabel(name) }))} />
            ),
        }),
        columnHelper.display({
            id: 'actions',
            header: ({ header }) => <header.ColumnHeader />,
            meta: { label: 'Actions' },
            enableHiding: false,
            enablePinning: false,
            size: 76,
            cell: ({ cell, row }) => <cell.ActionsCell actions={recordActions(row.original, routes, 'user')} modal />,
        }),
    ]);
}
