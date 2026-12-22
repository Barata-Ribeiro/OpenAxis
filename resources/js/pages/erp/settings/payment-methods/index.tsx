import Heading from '@/components/common/heading';
import { CheckboxField, InputField, SelectField } from '@/components/erp/forms/fields';
import { columns, type PaymentMethodRow } from '@/components/erp/settings/payment-methods/columns';
import { SettingsTable, type SettingsTableProps } from '@/components/erp/settings/settings-table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { usePermission } from '@/hooks/use-permission';
import { scaledInput, scaleFields } from '@/lib/erp/forms';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/settings/payment-methods';
import type { DeliveryFee } from '@/types/erp/sales';
import { Form } from '@inertiajs/react';
import { DollarSign } from 'lucide-react';
import { Activity, useState } from 'react';

type Props = SettingsTableProps<PaymentMethodRow> & { deliveryFee: DeliveryFee };

export default function PaymentMethodIndex({ deliveryFee, ...props }: Readonly<Props>) {
    const { can } = usePermission();
    const { moneyLabel } = useErpFormatting();
    const [percentage, setPercentage] = useState(deliveryFee.fee_type === 'percentage');

    return (
        <SettingsTable section="payment-methods" columns={columns} {...props}>
            {can('payment-method.edit') && (
                <Form
                    {...routes.deliveryFee.form()}
                    aria-labelledby="delivery-fee-title"
                    transform={(data) => ({
                        ...scaleFields(data, { fee_rate: 2 }),
                        is_active: data['is_active'] === '1',
                    })}
                    disableWhileProcessing
                    options={{ preserveScroll: true }}
                    className="inert:pointer-events-none inert:grayscale-100"
                >
                    {({ errors, processing }) => (
                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    <h2 id="delivery-fee-title">Delivery fee</h2>
                                </CardTitle>
                                <CardDescription>
                                    <p>Set a default delivery fee for new sales. You can adjust it at checkout.</p>
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <FieldGroup className="gap-4">
                                    <CheckboxField
                                        name="is_active"
                                        label="Apply the delivery fee by default"
                                        description="Enable or disable the default delivery fee"
                                        defaultSelected={deliveryFee.is_active}
                                        error={errors['is_active']}
                                    />

                                    <FieldGroup className="grid sm:grid-cols-2">
                                        <SelectField
                                            name="fee_type"
                                            label="Delivery fee type"
                                            options={[
                                                { id: 'fixed', name: 'Fixed' },
                                                { id: 'percentage', name: 'Percentage of subtotal' },
                                            ]}
                                            defaultValue={deliveryFee.fee_type}
                                            onChange={(type) => setPercentage(type === 'percentage')}
                                            error={errors['fee_type']}
                                            required
                                        />
                                        <InputField
                                            type="number"
                                            label={`Delivery fee (${percentage ? '%' : moneyLabel})`}
                                            name="fee_rate"
                                            Icon={DollarSign}
                                            min={0}
                                            max={percentage ? 100 : 21474836.47}
                                            step="0.01"
                                            defaultValue={scaledInput(deliveryFee.fee_rate, 2)}
                                            error={errors['fee_rate']}
                                            required
                                        />
                                    </FieldGroup>
                                </FieldGroup>
                            </CardContent>
                            <CardFooter className="justify-end">
                                <Button type="submit" isDisabled={processing} className="max-sm:w-full">
                                    <Activity mode={processing ? 'visible' : 'hidden'}>
                                        <Spinner />
                                    </Activity>
                                    Save delivery fee
                                </Button>
                            </CardFooter>
                        </Card>
                    )}
                </Form>
            )}

            <Heading
                variant="small"
                title="Payment methods and fees"
                description="Manage your payment methods and associated fees"
            />
        </SettingsTable>
    );
}

PaymentMethodIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Payment methods', href: routes.index() },
    ],
};
