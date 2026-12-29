import { FormEditor } from '@/components/erp/forms/form-editor';
import { recordLayout } from '@/lib/erp/navigation';
import { contactFields } from '@/lib/erp/settings/fields';
import routes from '@/routes/erp/settings/customers';
import type { EditFormProps } from '@/types/erp/forms';

export default function EditCustomer(props: Readonly<EditFormProps & { id: number }>) {
    return <FormEditor props={props} target={routes.update.form.patch(props.id)} fields={contactFields} />;
}

EditCustomer.layout = recordLayout({ title: 'Customers', href: routes.index() }, 'customer.index');
