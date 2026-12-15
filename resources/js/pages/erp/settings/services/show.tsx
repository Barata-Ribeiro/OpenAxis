import { RecordView, type RecordViewProps } from '@/components/erp/records/record-view';
import { recordLayout } from '@/lib/erp/navigation';
import routes from '@/routes/erp/settings/services';

export default function ShowService(props: Readonly<RecordViewProps>) {
    return <RecordView {...props} />;
}

ShowService.layout = recordLayout({ title: 'Services', href: routes.index() }, 'service.index');
