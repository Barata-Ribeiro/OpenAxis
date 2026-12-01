import { RecordTable } from '@/components/erp/records/record-table';
import type { RecordTableProps } from '@/components/erp/records/record-table';
import type { features } from '@/hooks/data-table/features';
import { sections } from '@/lib/erp/settings/sections';
import type { SettingsSection } from '@/lib/erp/settings/sections';
import type { ColumnDef } from '@tanstack/react-table';

export type { RecordTableProps as SettingsTableProps };

export function SettingsTable<TRow extends { id: number }>({
    section,
    ...props
}: Readonly<
    RecordTableProps<TRow> & {
        section: SettingsSection;
        columns: ColumnDef<typeof features, TRow>[];
    }
>) {
    return <RecordTable section={sections[section]} {...props} />;
}
