import { BadgeOverflow } from '@/components/custom-ui/badge-overflow';
import { ErpDate, ErpMoney } from '@/components/erp/format';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip';
import { createAppColumnHelper } from '@/hooks/data-table/table';
import { choices, humanize } from '@/lib/erp/format';
import products from '@/routes/erp/inventory/products';
import { Eye, ImageIcon, PencilLine, RotateCcw, Trash } from 'lucide-react';

export type ProductRow = {
    id: number;
    deleted_at: string | null;
    sku: string;
    image: string | null;
    name: string;
    quantity: number;
    unit: string;
    expires_on: string | null;
    days_remaining: number | null;
    status: string;
    minimum_stock: number;
    category: string | null;
    average_cost: number;
    current_value: number;
};

const statuses = ['in_stock', 'out_of_stock', 'critical', 'expiring', 'expired', 'inactive'];
const columnHelper = createAppColumnHelper<ProductRow>();

export const columns = columnHelper.columns([
    columnHelper.accessor('sku', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'SKU', variant: 'text' },
    }),
    columnHelper.display({
        id: 'image',
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Image' },
        enableHiding: false,
        enablePinning: false,
        cell: ({ row }) =>
            row.original.image ? (
                <img
                    src={row.original.image}
                    alt=""
                    width={36}
                    height={36}
                    loading="lazy"
                    className="size-9 rounded-md object-cover"
                />
            ) : (
                <span className="grid size-9 place-items-center rounded-md border bg-muted text-muted-foreground">
                    <ImageIcon aria-hidden className="size-4" />
                </span>
            ),
    }),
    columnHelper.accessor('name', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Name', variant: 'text' },
    }),
    columnHelper.accessor('quantity', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Current quantity', variant: 'number' },
        cell: ({ cell }) => <cell.NumberCell />,
    }),
    columnHelper.accessor('unit', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Unit of measure', variant: 'text' },
    }),
    columnHelper.accessor('expires_on', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Expiry date', variant: 'date' },
        cell: ({ getValue }) => <ErpDate value={getValue()} />,
    }),
    columnHelper.accessor('days_remaining', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Days remaining', variant: 'number' },
        cell: ({ cell }) => <cell.NumberCell />,
    }),
    columnHelper.accessor('status', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Status', variant: 'select', options: choices(statuses) },
        cell: ({ getValue }) => (
            <Badge variant={['critical', 'expired', 'out_of_stock'].includes(getValue()) ? 'destructive' : 'secondary'}>
                {humanize(getValue())}
            </Badge>
        ),
    }),
    columnHelper.accessor('minimum_stock', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Minimum stock', variant: 'number' },
        cell: ({ cell }) => <cell.NumberCell />,
    }),
    columnHelper.accessor('category', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Category', variant: 'text' },
        cell: ({ getValue }) => {
            const categories = getValue()?.split(', ') ?? [];

            return (
                <BadgeOverflow
                    className="min-w-44"
                    items={categories}
                    renderBadge={(category) => <Badge variant="secondary">{category}</Badge>}
                    renderOverflow={(count) => (
                        <TooltipTrigger>
                            <Badge
                                variant="secondary"
                                aria-label={`${count} more ${count === 1 ? 'category' : 'categories'}`}
                                render={(props) => <button type="button" {...props} />}
                            >
                                +{count}
                            </Badge>
                            <Tooltip>{categories.join(', ')}</Tooltip>
                        </TooltipTrigger>
                    )}
                />
            );
        },
    }),
    columnHelper.accessor('average_cost', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Average unit cost', variant: 'number' },
        cell: ({ getValue }) => <ErpMoney amount={getValue()} />,
    }),
    columnHelper.accessor('current_value', {
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Current value', variant: 'number' },
        cell: ({ getValue }) => <ErpMoney amount={getValue()} />,
    }),
    columnHelper.display({
        id: 'actions',
        header: ({ header }) => <header.ColumnHeader />,
        meta: { label: 'Actions' },
        enableHiding: false,
        enablePinning: false,
        size: 76,
        cell: ({ cell, row: { original: row } }) => (
            <cell.ActionsCell
                modal
                actions={[
                    { label: 'View', href: products.show.url(row.id), permissions: ['product.show'], icon: Eye },
                    !row.deleted_at && {
                        label: 'Edit',
                        href: products.edit.url(row.id),
                        permissions: ['product.edit'],
                        icon: PencilLine,
                    },
                    !row.deleted_at &&
                        row.quantity === 0 && {
                            label: 'Archive',
                            href: products.destroy.url(row.id),
                            method: 'delete',
                            permissions: ['product.destroy'],
                            icon: Trash,
                            confirmation: {
                                title: `Archive ${row.name}?`,
                                description: 'You can restore this product from the archive.',
                                confirmText: 'Archive',
                                variant: 'destructive',
                            },
                        },
                    Boolean(row.deleted_at) && {
                        label: 'Restore',
                        href: products.restore.url(row.id),
                        permissions: ['product.destroy'],
                        icon: RotateCcw,
                        method: 'patch',
                    },
                ]}
            />
        ),
    }),
]);
