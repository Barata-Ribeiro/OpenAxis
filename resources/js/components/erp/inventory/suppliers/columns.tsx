import { createAppColumnHelper } from '@/hooks/data-table/table';
import { recordActions } from '@/lib/erp/record-actions';
import routes from '@/routes/erp/inventory/suppliers';

export type SupplierRow = {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    deleted_at: string | null;
};

const columnHelper = createAppColumnHelper<SupplierRow>();

export const columns = columnHelper.columns([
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
        cell: ({ cell, row }) => <cell.ActionsCell actions={recordActions(row.original, routes, 'supplier')} modal />,
    }),
]);
