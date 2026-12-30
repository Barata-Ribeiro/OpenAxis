import { createAppColumnHelper } from '@/hooks/data-table/table';
import { recordActions } from '@/lib/erp/record-actions';
import { sections } from '@/lib/erp/settings/sections';

export type ContactRow = {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    deleted_at: string | null;
};

const columnHelper = createAppColumnHelper<ContactRow>();

export function createContactColumns(section: 'customers' | 'suppliers') {
    const { routes, permission } = sections[section];

    return columnHelper.columns([
        columnHelper.accessor('name', {
            header: ({ header }) => <header.ColumnHeader />,
            meta: { label: 'Name', variant: 'text' },
        }),
        columnHelper.accessor('phone', {
            header: ({ header }) => <header.ColumnHeader />,
            meta: { label: 'Phone', variant: 'text' },
        }),
        columnHelper.accessor('email', {
            header: ({ header }) => <header.ColumnHeader />,
            meta: { label: 'Email', variant: 'text' },
        }),
        columnHelper.display({
            id: 'actions',
            header: ({ header }) => <header.ColumnHeader />,
            meta: { label: 'Actions' },
            enableHiding: false,
            enablePinning: false,
            size: 76,
            cell: ({ cell, row }) => (
                <cell.ActionsCell actions={recordActions(row.original, routes, permission)} modal />
            ),
        }),
    ]);
}
