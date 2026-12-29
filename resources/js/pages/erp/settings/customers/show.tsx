import { RecordView, type RecordViewProps } from '@/components/erp/records/record-view';
import { recordLayout } from '@/lib/erp/navigation';
import routes from '@/routes/erp/settings/customers';

export default function ShowCustomer(props: Readonly<RecordViewProps>) {
    return <RecordView {...props} />;
}

ShowCustomer.layout = recordLayout({ title: 'Customers', href: routes.index() }, 'customer.index');
