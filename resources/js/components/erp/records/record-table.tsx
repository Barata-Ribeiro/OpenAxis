import DataTable, { type ServerTableData } from '@/components/data-table/data-table';
import { ArchiveLinks } from '@/components/erp/records/archive-links';
import { buttonVariants } from '@/components/ui/button';
import type { features } from '@/hooks/data-table/features';
import { usePermission } from '@/hooks/use-permission';
import { Head } from '@inertiajs/react';
import { ModalLink } from '@inertiaui/modal-react';
import type { ColumnDef } from '@tanstack/react-table';
import type { ReactNode } from 'react';

export type RecordTableProps<TRow extends { id: number }> = {
    table: ServerTableData<TRow>;
    archived?: boolean;
    children?: ReactNode;
};

type RecordSection = {
    title: string;
    singular: string;
    permission: string;
    routes: {
        index: { url: (options?: { query: { trashed: string } }) => string };
        create: { url: () => string };
    };
};

export function RecordTable<TRow extends { id: number }>({
    section: { title, singular, routes, permission },
    columns,
    table,
    archived,
    children,
}: Readonly<
    RecordTableProps<TRow> & {
        section: RecordSection;
        columns: ColumnDef<typeof features, TRow>[];
    }
>) {
    const { can } = usePermission();
    const activeUrl = routes.index.url();
    const archivedUrl = routes.index.url({ query: { trashed: 'only' } });
    const url = archived ? archivedUrl : activeUrl;

    return (
        <section className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
            <Head title={title} />
            <header className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                {can(`${permission}.create`) && (
                    <ModalLink href={routes.create.url()} className={buttonVariants()} navigate>
                        New {singular.toLowerCase()}
                    </ModalLink>
                )}
            </header>
            {children}
            {archived !== undefined && (
                <ArchiveLinks activeUrl={activeUrl} archivedUrl={archivedUrl} archived={archived} />
            )}
            <DataTable key={url} columns={columns} result={table} url={url} label={title} />
        </section>
    );
}
