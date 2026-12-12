import { columns, type SupplierRow } from '@/components/erp/inventory/suppliers/columns';
import { RecordTable, type RecordTableProps } from '@/components/erp/records/record-table';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/inventory/suppliers';

const section = { title: 'Suppliers', singular: 'Supplier', permission: 'supplier', routes };

export default function SupplierIndex(props: Readonly<RecordTableProps<SupplierRow>>) {
    return <RecordTable section={section} columns={columns} {...props} />;
}

SupplierIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Suppliers', href: routes.index() },
    ],
};
