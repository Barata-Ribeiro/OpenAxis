import { FormEditor } from '@/components/erp/forms/form-editor';
import { recordLayout } from '@/lib/erp/navigation';
import { contactFields } from '@/lib/erp/settings/fields';
import routes from '@/routes/erp/settings/customers';
import type { EditFormProps } from '@/types/erp/forms';

export default function CreateCustomer(props: Readonly<EditFormProps>) {
    return <FormEditor props={props} target={routes.store.form()} fields={contactFields} />;
}

CreateCustomer.layout = recordLayout({ title: 'Customers', href: routes.index() }, 'customer.index');
