import { createAppColumnHelper } from '@/hooks/data-table/table';
import { humanize } from '@/lib/erp/format';
import { recordActions } from '@/lib/erp/record-actions';
import routes from '@/routes/erp/settings/expense-categories';

export type ExpenseCategoryRow = {
    id: number;
    name: string;
    deleted_at: string | null;
    is_system: 0 | 1;
};

const columnHelper = createAppColumnHelper<ExpenseCategoryRow>();

export const columns = columnHelper.columns([
    columnHelper.accessor('name', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Name', variant: 'text' },
        cell: ({ getValue }) => humanize(getValue().replaceAll('-', ' ')),
    }),
    columnHelper.accessor('is_system', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'System category', variant: 'number' },
        cell: ({ getValue }) => (getValue() ? 'Yes' : 'No'),
    }),
    columnHelper.display({
        id: 'actions',
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Actions' },
        enableHiding: false,
        enablePinning: false,
        size: 76,
        cell: ({ cell, row }) => (
            <cell.ActionsCell
                actions={recordActions(row.original, routes, 'expense-category', {
                    canRemove: !row.original.is_system,
                })}
                modal
            />
        ),
    }),
]);
