import { FormEditor } from '@/components/erp/forms/form-editor';
import { supplierFields } from '@/lib/erp/inventory/supplier-fields';
import { recordLayout } from '@/lib/erp/navigation';
import routes from '@/routes/erp/inventory/suppliers';
import type { EditFormProps } from '@/types/erp/forms';

export default function CreateSupplier(props: Readonly<EditFormProps>) {
    return <FormEditor props={props} target={routes.store.form()} fields={supplierFields} />;
}

CreateSupplier.layout = recordLayout({ title: 'Suppliers', href: routes.index() }, 'supplier.index');
