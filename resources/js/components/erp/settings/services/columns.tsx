import { createAppColumnHelper } from '@/hooks/data-table/table';
import { ErpMoney } from '@/components/erp/format';
import { recordActions } from '@/lib/erp/record-actions';
import routes from '@/routes/erp/settings/services';

export type ServiceRow = {
    id: number;
    name: string;
    deleted_at: string | null;
    code: string;
    cost_price_cents: number;
    sale_price_cents: number;
    is_active: 0 | 1;
};

const columnHelper = createAppColumnHelper<ServiceRow>();

export const columns = columnHelper.columns([
    columnHelper.accessor('name', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Name', variant: 'text' },
    }),
    columnHelper.accessor('code', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Code', variant: 'text' },
    }),
    columnHelper.accessor('cost_price_cents', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Cost price', variant: 'number' },
        cell: ({ getValue }) => <ErpMoney amount={getValue() / 100} />,
    }),
    columnHelper.accessor('sale_price_cents', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Sale price', variant: 'number' },
        cell: ({ getValue }) => <ErpMoney amount={getValue() / 100} />,
    }),
    columnHelper.accessor('is_active', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Active', variant: 'number' },
        cell: ({ cell }) => <cell.ActiveBadgeCell />,
    }),
    columnHelper.display({
        id: 'actions',
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Actions' },
        enableHiding: false,
        enablePinning: false,
        size: 76,
        cell: ({ cell, row }) => <cell.ActionsCell actions={recordActions(row.original, routes, 'service')} modal />,
    }),
]);
