import { createAppColumnHelper } from '@/hooks/data-table/table';
import { humanize } from '@/lib/erp/format';
import { recordActions } from '@/lib/erp/record-actions';
import routes from '@/routes/erp/settings/categories';

export type CategoryRow = {
    id: number;
    name: string;
    deleted_at: string | null;
};

const columnHelper = createAppColumnHelper<CategoryRow>();

export const columns = columnHelper.columns([
    columnHelper.accessor('name', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Name', variant: 'text' },
        cell: ({ getValue }) => humanize(getValue().replaceAll('-', ' ')),
    }),
    columnHelper.display({
        id: 'actions',
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Actions' },
        enableHiding: false,
        enablePinning: false,
        size: 76,
        cell: ({ cell, row }) => <cell.ActionsCell actions={recordActions(row.original, routes, 'category')} modal />,
    }),
]);
