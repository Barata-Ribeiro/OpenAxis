import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    DropdownMenu,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useCellContext, useTableContext } from '@/hooks/data-table/table';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { useClipboard } from '@/hooks/use-clipboard';
import { usePermission } from '@/hooks/use-permission';
import { renderInertiaLink } from '@/lib/inertia-link';
import { cn } from '@/lib/utils';
import type { Permission } from '@/types/role-permission';
import { router } from '@inertiajs/react';
import { confirm, visitModal, type ConfirmOptions } from '@inertiaui/modal-react';
import { Subscribe } from '@tanstack/react-table';
import { formatDate } from 'date-fns/format';
import { ChevronDown, ChevronRight, Copy, EllipsisVertical, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';

export type RowAction = {
    label: string;
    href: string;
    icon: LucideIcon;
    permissions?: readonly Permission['name'][];
} & ({ method?: 'patch'; confirmation?: never } | { method: 'delete'; confirmation: ConfirmOptions });

export function SelectCell(): React.ReactNode {
    const cell = useCellContext();
    const table = useTableContext();
    const row = cell.row;

    return (
        <Subscribe source={table.atoms.rowSelection}>
            {() => (
                <Checkbox
                    isSelected={row.getIsSelected()}
                    onChange={(value) => row.toggleSelected(!!value)}
                    aria-label="Select row"
                    className="translate-y-0.5"
                />
            )}
        </Subscribe>
    );
}

export function TextCell(): React.ReactNode {
    const cell = useCellContext<string | undefined>();
    const value = cell.getValue();
    return value === null || value === undefined ? null : String(value);
}

export function DateCell(): React.ReactNode {
    const cell = useCellContext<string>();
    return <time dateTime={cell.getValue()}>{formatDate(cell.getValue(), 'PPP')}</time>;
}

export function GroupedCell(): React.ReactNode {
    const cell = useCellContext();
    const table = useTableContext();
    const row = cell.row;

    return (
        <Subscribe source={table.atoms.expanded}>
            {() => (
                <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-2 h-7 gap-1 px-2"
                    onClick={row.getToggleExpandedHandler()}
                    isDisabled={!row.getCanExpand()}
                    style={{ paddingLeft: `calc(${row.depth} * 1.5rem + 0.5rem)` }}
                >
                    {row.getIsExpanded() ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                    <cell.FlexRender />
                    <span className="text-muted-foreground">({row.subRows.length})</span>
                </Button>
            )}
        </Subscribe>
    );
}

export function JoinDateAggregatedCell(): React.ReactNode {
    const cell = useCellContext<string>();
    const earliest = cell.getValue();
    return <span className="text-muted-foreground">Earliest: {earliest ? formatDate(earliest, 'PPP') : '—'}</span>;
}

export function NumberCell(): React.ReactNode {
    const cell = useCellContext<number>();
    const value = cell.getValue();
    const { quantity } = useErpFormatting();
    const formattedQuantity = quantity.format(value);

    if (value === null || value === undefined) return '—';

    return (
        <Badge className="flex items-center justify-center tabular-nums text-trim-both" variant="outline">
            {formattedQuantity}
        </Badge>
    );
}

export function ActiveBadgeCell(): React.ReactNode {
    const cell = useCellContext<boolean>();
    const value = cell.getValue();
    if (value === null || value === undefined) return null;

    const activeBadgeClass = cn('bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300');
    const inactiveBadgeClass = cn('bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300');

    return <Badge className={cn(value ? activeBadgeClass : inactiveBadgeClass)}>{value ? 'Active' : 'Inactive'}</Badge>;
}

export function ActionsCell({
    actions,
    modal = false,
}: Readonly<{ actions: readonly (RowAction | false)[]; modal?: boolean }>): React.ReactNode {
    const { copy } = useClipboard();
    const { can } = usePermission();
    const cell = useCellContext();
    const availableActions = actions.filter(
        (action): action is RowAction =>
            action !== false && (!action.permissions || action.permissions.every((permission) => can(permission))),
    );

    if (availableActions.length === 0) return null;

    const visibleDataCells = cell.row.getVisibleCells().filter(({ column }) => column.accessorFn);

    async function copyRow() {
        const text = visibleDataCells
            .map((valueCell) => {
                const value = valueCell.getValue();
                return value === null || value === undefined || typeof value === 'string'
                    ? value
                    : JSON.stringify(value);
            })
            .join('\t');

        if (await copy(text)) toast.success('Row copied');
        else toast.error('Could not copy row');
    }

    async function submitAction(href: string, method: 'patch' | 'delete', confirmation?: ConfirmOptions) {
        if (confirmation && !(await confirm(confirmation))) return;

        router.visit(href, {
            method,
            preserveScroll: true,
            preserveState: true,
            onError: (errors) => {
                toast.error(errors['record'] ?? 'Could not complete action');
            },
        });
    }

    return (
        <DropdownMenuTrigger>
            <Button variant="ghost" size="icon-sm" aria-label="Row actions">
                <EllipsisVertical aria-hidden />
            </Button>

            <DropdownMenu placement="bottom end">
                {visibleDataCells.length > 0 && (
                    <>
                        <DropdownMenuItem textValue="Copy row" onAction={() => void copyRow()}>
                            <Copy aria-hidden data-icon="inline-start" />
                            Copy row
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                    </>
                )}
                {availableActions.map(({ href, label, icon: Icon, method, confirmation }) => {
                    let actionConfig;

                    if (method) {
                        actionConfig = {
                            onAction: () =>
                                void submitAction(href, method, confirmation).catch(() =>
                                    toast.error('Could not complete action'),
                                ),
                        };
                    } else if (modal) {
                        actionConfig = {
                            onAction: () =>
                                void visitModal(href, { navigate: true }).catch(() =>
                                    toast.error('Could not open action'),
                                ),
                        };
                    } else actionConfig = { href, render: renderInertiaLink(href) };

                    return (
                        <DropdownMenuItem
                            key={label}
                            textValue={label}
                            variant={confirmation?.variant ?? 'default'}
                            {...actionConfig}
                        >
                            <Icon aria-hidden data-icon="inline-start" />
                            {label}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenu>
        </DropdownMenuTrigger>
    );
}
