import { FormEditor } from '@/components/erp/forms/form-editor';
import { recordLayout } from '@/lib/erp/navigation';
import { serviceFields } from '@/lib/erp/settings/fields';
import routes from '@/routes/erp/settings/services';
import type { EditFormProps } from '@/types/erp/forms';

export default function EditService(props: Readonly<EditFormProps & { id: number }>) {
    return <FormEditor props={props} target={routes.update.form.patch(props.id)} fields={serviceFields} />;
}

EditService.layout = recordLayout({ title: 'Services', href: routes.index() }, 'service.index');
