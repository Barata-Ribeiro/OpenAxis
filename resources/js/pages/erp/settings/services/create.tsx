import { FormEditor } from '@/components/erp/forms/form-editor';
import { recordLayout } from '@/lib/erp/navigation';
import { serviceFields } from '@/lib/erp/settings/fields';
import routes from '@/routes/erp/settings/services';
import type { EditFormProps } from '@/types/erp/forms';

export default function CreateService(props: Readonly<EditFormProps>) {
    return <FormEditor props={props} target={routes.store.form()} fields={serviceFields} />;
}

CreateService.layout = recordLayout({ title: 'Services', href: routes.index() }, 'service.index');
