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
import { Form, Head, router } from '@inertiajs/react';
import { DollarSign } from 'lucide-react';
import { Activity, useState } from 'react';

const movement = {
    receipt: {
        title: 'New stock receipt',
        action: 'Record receipt',
        route: movements.receipt,
        store: movements.storeReceipt,
    },
    issue: { title: 'New stock issue', action: 'Record issue', route: movements.issue, store: movements.storeIssue },
    return: {
        title: 'New stock return',
        action: 'Record return',
        route: movements.returnStock,
        store: movements.storeReturn,
    },
};

type OriginalIssue = { id: number; batch: string; location: string; occurredAt: string; remaining: number };

type Props = {
    direction: keyof typeof movement;
    options: Option[];
    locations: Option[];
    occurredAt: string;
    suppliers: Option[];
    people: Option[];
    responsibleId: number;
    originalIssues?: { productId: number; rows: OriginalIssue[] };
};

export default function CreateMovement({
    direction,
    options,
    locations,
    occurredAt,
    suppliers,
    people,
    responsibleId,
    originalIssues,
}: Readonly<Props>) {
    const { moneyLabel, date, quantity } = useErpFormatting();
    const [returnProduct, setReturnProduct] = useState(originalIssues?.productId ?? 0);

    const receipt = direction === 'receipt';
    const returning = direction === 'return';
    const { title, action, store } = movement[direction];
    const issues = returnProduct === originalIssues?.productId ? originalIssues.rows : [];
    const waitingForIssues = returnProduct > 0 && returnProduct !== originalIssues?.productId;

    const chooseReturnProduct = (productId: number) => {
        setReturnProduct(productId);
        router.get(
            movements.returnStock.url({ query: { product_id: productId || undefined } }),
            {},
            { only: ['originalIssues'], preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <section className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
            <Head title={title} />
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <Card className="w-full max-w-3xl">
                {direction === 'issue' && (
                    <CardHeader>
                        <CardDescription>
                            Stock is issued from the oldest available batches at the selected location.
                        </CardDescription>
                    </CardHeader>
                )}
                <CardContent>
                    <Form
                        {...store.form()}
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
                                            defaultValue={returning ? returnProduct || null : undefined}
                                            onChange={
                                                returning ? (value) => chooseReturnProduct(Number(value)) : undefined
                                            }
                                            required
                                            error={errors['product_id']}
                                        />
                                        {returning ? (
                                            <div className="grid gap-2">
                                                <SelectField
                                                    key={returnProduct}
                                                    name="return_of_id"
                                                    label="Original issue"
                                                    options={issues.map((issue) => ({
                                                        id: issue.id,
                                                        name: `${date(issue.occurredAt, { withTime: true })} · ${issue.batch} · ${issue.location} · ${quantity.format(issue.remaining)} remaining`,
                                                    }))}
                                                    disabled={issues.length === 0}
                                                    required
                                                    error={errors['return_of_id']}
                                                />
                                                <p role="status" className="text-sm text-muted-foreground">
                                                    {waitingForIssues
                                                        ? 'Loading stock issues…'
                                                        : !returnProduct
                                                          ? 'Select a product to see its stock issues.'
                                                          : issues.length === 0
                                                            ? 'There are no issues with a remaining quantity for this product.'
                                                            : 'The return goes back to the original batch and location.'}
                                                </p>
                                            </div>
                                        ) : (
                                            <SelectField
                                                name="storage_location_id"
                                                label="Storage location"
                                                options={locations}
                                                required
                                                error={errors['storage_location_id']}
                                            />
                                        )}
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
                                                label={returning ? 'Requester (returning the product)' : 'Requester'}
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
                                                    Icon={DollarSign}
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
                                <Button type="submit" isDisabled={processing || (returning && issues.length === 0)}>
                                    <Activity mode={processing ? 'visible' : 'hidden'}>
                                        <Spinner />
                                    </Activity>
                                    {action}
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
        { title: movement[props.direction].title, href: movement[props.direction].route() },
    ],
});
