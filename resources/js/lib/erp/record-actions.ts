import type { RowAction } from '@/components/data-table/cell-components';
import { Eye, PencilLine, RotateCcw, Trash } from 'lucide-react';

type RecordRoute = { url: (id: number) => string };
type RecordRoutes = {
    show: RecordRoute;
    edit: RecordRoute;
    destroy: RecordRoute;
    restore?: RecordRoute;
};

export function recordActions(
    row: { id: number; name: string; deleted_at?: string | null },
    routes: RecordRoutes,
    permission: string,
    { canEdit = true, canRemove = true }: { canEdit?: boolean; canRemove?: boolean } = {},
): (RowAction | false)[] {
    const id = row.id;
    const canRestore = routes.restore !== undefined;
    const removeLabel = canRestore ? 'Archive' : 'Delete';

    return [
        { label: 'View', href: routes.show.url(id), permissions: [`${permission}.show`], icon: Eye },
        !row.deleted_at &&
            canEdit && {
                label: 'Edit',
                href: routes.edit.url(id),
                permissions: [`${permission}.edit`],
                icon: PencilLine,
            },
        !row.deleted_at &&
            canRemove && {
                label: removeLabel,
                href: routes.destroy.url(id),
                method: 'delete',
                permissions: [`${permission}.destroy`],
                icon: Trash,
                confirmation: {
                    title: `${removeLabel} ${row.name}?`,
                    description: canRestore
                        ? 'You can restore this record from the archive.'
                        : 'This permanently deletes the record.',
                    confirmText: removeLabel,
                    variant: 'destructive',
                },
            },
        Boolean(row.deleted_at) &&
            routes.restore !== undefined && {
                label: 'Restore',
                href: routes.restore.url(id),
                method: 'patch',
                permissions: [`${permission}.destroy`],
                icon: RotateCcw,
            },
    ];
}
