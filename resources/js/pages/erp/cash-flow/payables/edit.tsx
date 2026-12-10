import { FormEditor } from '@/components/erp/forms/form-editor';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { payableFields } from '@/lib/erp/cash-flow/fields';
import { recordLayout } from '@/lib/erp/navigation';
import cash from '@/routes/erp/cash-flow';
import payables from '@/routes/erp/cash-flow/payables';
import type { EditFormProps } from '@/types/erp/forms';

export default function EditPayable(props: Readonly<EditFormProps & { id: number }>) {
    const { moneyLabel } = useErpFormatting();

    return <FormEditor props={props} target={payables.update.form(props.id)} fields={payableFields(moneyLabel)} />;
}

EditPayable.layout = recordLayout(
    { title: 'Cash flow', href: cash.index() },
    'cash-entry.index',
    'financial-account.index',
);
