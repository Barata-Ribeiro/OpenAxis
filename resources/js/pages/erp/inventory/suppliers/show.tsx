import { RecordView, type RecordViewProps } from '@/components/erp/records/record-view';
import { recordLayout } from '@/lib/erp/navigation';
import routes from '@/routes/erp/inventory/suppliers';

export default function ShowSupplier(props: Readonly<RecordViewProps>) {
    return <RecordView {...props} />;
}

ShowSupplier.layout = recordLayout({ title: 'Suppliers', href: routes.index() }, 'supplier.index');
