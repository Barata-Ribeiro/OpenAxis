import InputError from '@/components/common/input-error';
import { CalendarField, InputField, SelectField, TextareaField } from '@/components/erp/forms/fields';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { scaleFields } from '@/lib/erp/forms';
import { dashboard } from '@/routes';
import movements from '@/routes/erp/inventory/movements';
import type { Option } from '@/types/erp/forms';
import { Form, Head } from '@inertiajs/react';
import { Activity } from 'react';

type Props = {
    direction: 'receipt' | 'issue';
    options: Option[];
    locations: Option[];
    occurredAt: string;
    suppliers: Option[];
    people: Option[];
    responsibleId: number;
};

export default function CreateMovement({
    direction,
    options,
    locations,
    occurredAt,
    suppliers,
    people,
    responsibleId,
}: Readonly<Props>) {
    const { moneyLabel } = useErpFormatting();

    const receipt = direction === 'receipt';
    const title = receipt ? 'New stock receipt' : 'New stock issue';

    return (
        <section className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
            <Head title={title} />
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <Card className="w-full max-w-3xl">
                {!receipt && (
                    <CardHeader>
                        <CardDescription>
                            Stock is issued from the oldest available batches at the selected location.
                        </CardDescription>
                    </CardHeader>
                )}
                <CardContent>
                    <Form
                        {...(receipt ? movements.storeReceipt.form() : movements.storeIssue.form())}
                        transform={(data) => scaleFields(data, { quantity_milliunits: 3, cost_cents: 2 })}
                        className="space-y-5"
                        disableWhileProcessing
                    >
                        {({ errors, processing }) => (
                            <>
                                <FieldGroup>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <SelectField
                                            name="product_id"
                                            label="Product"
                                            options={options}
                                            required
                                            error={errors['product_id']}
                                        />
                                        <SelectField
                                            name="storage_location_id"
                                            label="Storage location"
                                            options={locations}
                                            required
                                            error={errors['storage_location_id']}
                                        />
                                        <InputField
                                            name="quantity_milliunits"
                                            label="Quantity"
                                            type="number"
                                            min={0.001}
                                            step={0.001}
                                            required
                                            error={errors['quantity_milliunits']}
                                        />
                                        <CalendarField
                                            name="occurred_at"
                                            label="Date and time (UTC)"
                                            timePicker
                                            defaultValue={occurredAt}
                                            required
                                            error={errors['occurred_at']}
                                        />
                                        <SelectField
                                            name="responsible_id"
                                            label="Responsible"
                                            options={people}
                                            defaultValue={responsibleId}
                                            required
                                            error={errors['responsible_id']}
                                        />
                                        {!receipt && (
                                            <SelectField
                                                name="requester_id"
                                                label="Requester"
                                                options={people}
                                                required
                                                error={errors['requester_id']}
                                            />
                                        )}

                                        {receipt && (
                                            <>
                                                <SelectField
                                                    name="supplier_id"
                                                    label="Supplier"
                                                    options={suppliers}
                                                    required
                                                    error={errors['supplier_id']}
                                                />
                                                <InputField
                                                    name="external_reference"
                                                    label="Document / invoice"
                                                    maxLength={255}
                                                    error={errors['external_reference']}
                                                />
                                                <InputField
                                                    name="supplier_lot_code"
                                                    label="Supplier lot code"
                                                    error={errors['supplier_lot_code']}
                                                />
                                                <CalendarField
                                                    name="expires_on"
                                                    label="Expiry date"
                                                    error={errors['expires_on']}
                                                />
                                                <InputField
                                                    name="cost_cents"
                                                    label={`Total acquisition cost (${moneyLabel})`}
                                                    type="number"
                                                    min={0}
                                                    step={0.01}
                                                    error={errors['cost_cents']}
                                                />
                                            </>
                                        )}
                                    </div>
                                    <TextareaField name="notes" label="Notes" error={errors['notes']} />
                                </FieldGroup>
                                <InputError role="alert" message={errors['record']} />
                                <Button type="submit" isDisabled={processing}>
                                    <Activity mode={processing ? 'visible' : 'hidden'}>
                                        <Spinner />
                                    </Activity>
                                    {receipt ? 'Record receipt' : 'Record issue'}
                                </Button>
                            </>
                        )}
                    </Form>
                </CardContent>
            </Card>
        </section>
    );
}

CreateMovement.layout = (props: Props & { auth: { permissions: string[] } }) => ({
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        ...(props.auth.permissions.includes('stock-movement.index')
            ? [{ title: 'Stock movements', href: movements.index() }]
            : []),
        props.direction === 'receipt'
            ? { title: 'New stock receipt', href: movements.receipt() }
            : { title: 'New stock issue', href: movements.issue() },
    ],
});
