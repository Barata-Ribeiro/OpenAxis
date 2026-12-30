import { FormEditor } from '@/components/erp/forms/form-editor';
import { recordLayout } from '@/lib/erp/navigation';
import { contactFields } from '@/lib/erp/settings/fields';
import routes from '@/routes/erp/settings/suppliers';
import type { EditFormProps } from '@/types/erp/forms';

export default function CreateSupplier(props: Readonly<EditFormProps>) {
    return <FormEditor props={props} target={routes.store.form()} fields={contactFields} />;
}

CreateSupplier.layout = recordLayout({ title: 'Suppliers', href: routes.index() }, 'supplier.index');
