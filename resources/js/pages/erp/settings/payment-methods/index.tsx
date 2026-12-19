import { CheckboxField, InputField, SelectField } from '@/components/erp/forms/fields';
import { columns, type PaymentMethodRow } from '@/components/erp/settings/payment-methods/columns';
import { SettingsTable, type SettingsTableProps } from '@/components/erp/settings/settings-table';
import { Button } from '@/components/ui/button';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { usePermission } from '@/hooks/use-permission';
import { scaledInput, scaleFields } from '@/lib/erp/forms';
import { dashboard } from '@/routes';
import routes from '@/routes/erp/settings/payment-methods';
import type { DeliveryFee } from '@/types/erp/sales';
import { Form } from '@inertiajs/react';
import { useState } from 'react';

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
                    className="grid items-end gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 xl:grid-cols-4"
                    transform={(data) => ({
                        ...scaleFields(data, { fee_rate: 2 }),
                        is_active: data['is_active'] === '1',
                    })}
                    disableWhileProcessing
                    options={{ preserveScroll: true }}
                >
                    {({ errors, processing }) => (
                        <>
                            <CheckboxField
                                name="is_active"
                                label="Default delivery fee"
                                description="Prefill the delivery amount on each sale. You can still adjust it at checkout."
                                defaultSelected={deliveryFee.is_active}
                                error={errors['is_active']}
                            />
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
                                label={`Delivery fee (${percentage ? '%' : moneyLabel})`}
                                name="fee_rate"
                                type="number"
                                min={0}
                                max={percentage ? 100 : 21474836.47}
                                step="0.01"
                                defaultValue={scaledInput(deliveryFee.fee_rate, 2)}
                                error={errors['fee_rate']}
                                required
                            />
                            <Button type="submit" isDisabled={processing}>
                                Save delivery fee
                            </Button>
                        </>
                    )}
                </Form>
            )}
        </SettingsTable>
    );
}

PaymentMethodIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Payment methods', href: routes.index() },
    ],
};
