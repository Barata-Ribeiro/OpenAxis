import InputError from '@/components/common/input-error';
import { InputField } from '@/components/erp/forms/fields';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useErpFormatting, useErpLocale } from '@/hooks/erp/use-erp-formatting';
import { usePermission } from '@/hooks/use-permission';
import { scaledInput } from '@/lib/erp/forms';
import { itemKey, lineValue, milliunits, saleTotals } from '@/lib/erp/sales';
import { store } from '@/routes/erp/sales';
import type { DeliveryFee, PaymentMethod, Sale, SaleLine } from '@/types/erp/sales';
import { router } from '@inertiajs/react';
import { Check, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Props = {
    sale: Sale;
    deliveryFee: DeliveryFee;
    methods: PaymentMethod[];
    update: (changes: Partial<Sale>) => void;
    onComplete: () => void;
    setBusy: (value: boolean) => void;
    busy: boolean;
};

function Line({
    line,
    change,
    remove,
}: Readonly<{ line: SaleLine; change: (quantity: string) => void; remove: () => void }>) {
    const { money } = useErpFormatting();
    const amount = milliunits(line);
    const limit = Math.min(line.stock_milliunits ?? 1_000_000_000, 1_000_000_000);
    const step = 10 ** -line.quantity_decimals;
    return (
        <li className="grid grid-cols-2 items-center gap-2 py-3">
            <div className="min-w-0">
                <p className="font-medium wrap-anywhere">{line.name}</p>
                <p className="text-xs text-muted-foreground">
                    {money.format(line.sale_price_cents / 100)} / {line.unit ?? 'service'}
                </p>
            </div>
            <strong className="text-right tabular-nums">{money.format(lineValue(line) / 100)}</strong>
            <div className="flex items-center gap-1">
                <Button
                    aria-label={`Decrease ${line.name}`}
                    size="icon-sm"
                    variant="outline"
                    isDisabled={amount <= 1000}
                    onPress={() => change(String((amount - 1000) / 1000))}
                >
                    <Minus />
                </Button>
                <Input
                    type="number"
                    className="w-24 text-center tabular-nums"
                    aria-label={`Quantity of ${line.name}`}
                    value={line.quantity}
                    onChange={(event) => change(event.target.value)}
                    min={step}
                    step={step}
                    max={limit / 1000}
                    required
                />
                <Button
                    aria-label={`Increase ${line.name}`}
                    size="icon-sm"
                    variant="outline"
                    isDisabled={amount >= limit}
                    onPress={() => change(String(Math.min(amount + 1000, limit) / 1000))}
                >
                    <Plus />
                </Button>
            </div>
            <Button
                className="justify-self-end text-destructive"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${line.name}`}
                onPress={remove}
            >
                <Trash2 />
            </Button>
            {amount > limit && (
                <p role="alert" className="col-span-full text-destructive">
                    Only {limit / 1000} {line.unit} available.
                </p>
            )}
        </li>
    );
}

export function Checkout({ sale, deliveryFee, methods, update, onComplete, busy, setBusy }: Readonly<Props>) {
    const { money, moneyLabel } = useErpFormatting();
    const percent = new Intl.NumberFormat(useErpLocale(), { style: 'percent', maximumFractionDigits: 2 });
    const { can } = usePermission();
    const [errors, setErrors] = useState<Record<string, string>>({});
    const method = methods.find(({ id }) => id === sale.paymentId);
    const totals = saleTotals(sale, deliveryFee, method);
    const format = (cents: number) => money.format(cents / 100);
    const disabled =
        !sale.items.length ||
        !method ||
        totals.total <= 0 ||
        busy ||
        !can('sale-order.confirm') ||
        !can('sale-order.complete');

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (disabled || !method) return;
        setBusy(true);
        setErrors({});
        router.post(
            store.url(),
            {
                reference: sale.reference,
                notes: sale.notes,
                delivery: sale.delivery,
                delivery_address: sale.address,
                delivery_fee_cents: totals.automatic ? null : totals.delivery,
                discount_cents: totals.discount,
                payment_method_id: method.id,
                expected_total_cents: totals.total,
                items: sale.items.map((line) => ({
                    type: line.type,
                    id: line.id,
                    quantity_milliunits: milliunits(line),
                })),
            },
            {
                reset: ['catalog'],
                preserveScroll: true,
                onSuccess: onComplete,
                onError: setErrors,
                onFinish: () => setBusy(false),
            },
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="size-4" /> Current order{' '}
                    <Badge variant="secondary">{sale.items.length}</Badge>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <InputField
                        name="reference"
                        label="Reference"
                        placeholder="Customer, table or order number"
                        required
                        maxLength={200}
                        value={sale.reference}
                        onChange={(event) => update({ reference: event.target.value })}
                    />
                    {sale.items.length ? (
                        <ul className="max-h-80 divide-y overflow-y-auto border-y">
                            {sale.items.map((line) => (
                                <Line
                                    key={itemKey(line)}
                                    line={line}
                                    change={(quantity) =>
                                        update({
                                            items: sale.items.map((item) =>
                                                item === line ? { ...item, quantity } : item,
                                            ),
                                        })
                                    }
                                    remove={() => update({ items: sale.items.filter((item) => item !== line) })}
                                />
                            ))}
                        </ul>
                    ) : (
                        <p className="rounded-lg border border-dashed p-5 text-center text-muted-foreground">
                            Add products or services from the catalog.
                        </p>
                    )}
                    <Field>
                        <FieldLabel htmlFor="sale-notes">Notes (optional)</FieldLabel>
                        <Textarea
                            id="sale-notes"
                            rows={2}
                            maxLength={10000}
                            value={sale.notes}
                            onChange={(event) => update({ notes: event.target.value })}
                        />
                    </Field>
                    <FieldLabel htmlFor="sale-delivery" className="items-center">
                        <Checkbox
                            id="sale-delivery"
                            aria-label="Delivery"
                            isSelected={sale.delivery}
                            onChange={(delivery) => update({ delivery })}
                        />
                        Delivery
                    </FieldLabel>
                    {sale.delivery && (
                        <div className="grid gap-3 rounded-lg bg-muted/50 p-3">
                            <InputField
                                name="delivery_address"
                                label="Delivery address"
                                required
                                maxLength={500}
                                value={sale.address}
                                onChange={(event) => update({ address: event.target.value })}
                            />
                            <InputField
                                name="delivery_fee"
                                label={`Delivery fee (${moneyLabel})`}
                                type="number"
                                min={0}
                                max={21474836.47}
                                step="0.01"
                                required
                                value={totals.automatic ? scaledInput(totals.delivery, 2) : (sale.deliveryAmount ?? '')}
                                onChange={(event) => update({ deliveryAmount: event.target.value })}
                            />
                            {deliveryFee.is_active && (
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                    <span>
                                        Default fee ·{' '}
                                        {deliveryFee.fee_type === 'fixed'
                                            ? format(deliveryFee.fee_rate)
                                            : `${percent.format(deliveryFee.fee_rate / 10000)} of subtotal`}
                                    </span>
                                    {!totals.automatic && (
                                        <Button
                                            variant="link"
                                            size="sm"
                                            onPress={() => update({ deliveryAmount: null })}
                                        >
                                            Use default
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                    <div className="flex justify-between border-t pt-3 font-medium">
                        <span>Subtotal</span>
                        <span>{format(totals.subtotal)}</span>
                    </div>
                    <InputField
                        name="discount"
                        label={`Discount (${moneyLabel})`}
                        type="number"
                        min={0}
                        max={totals.subtotal / 100}
                        step="0.01"
                        placeholder="0.00"
                        value={sale.discount}
                        onChange={(event) => update({ discount: event.target.value })}
                    />
                    <Select
                        className="grid w-full gap-2"
                        value={method?.id ?? null}
                        onChange={(id) => update({ paymentId: Number(id) })}
                        isRequired
                        placeholder="Select payment method"
                    >
                        <FieldLabel>Payment method</FieldLabel>
                        <SelectTrigger className="w-full">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {methods.map((payment) => {
                                const fee =
                                    payment.fee_type === 'fixed'
                                        ? format(payment.fee_rate)
                                        : percent.format(payment.fee_rate / 10000);
                                return (
                                    <SelectItem key={payment.id} id={payment.id}>
                                        {payment.fee_rate ? `${payment.name} · ${fee} fee` : payment.name}
                                    </SelectItem>
                                );
                            })}
                        </SelectContent>
                    </Select>
                    {!methods.length && (
                        <p role="alert" className="text-destructive">
                            No payment method available.
                        </p>
                    )}
                    <dl className="grid grid-cols-2 gap-y-2 rounded-lg bg-muted/50 p-4 tabular-nums [&_dd]:text-right">
                        {sale.delivery && (
                            <>
                                <dt>Delivery</dt>
                                <dd>{format(totals.delivery)}</dd>
                            </>
                        )}
                        <dt>Discount</dt>
                        <dd>{format(-totals.discount || 0)}</dd>
                        <dt>Payment fee</dt>
                        <dd>{format(totals.fee)}</dd>
                        <dt className="text-lg font-semibold">Total</dt>
                        <dd className="text-lg font-semibold">{format(totals.total)}</dd>
                        <dt className="border-t pt-2">Cost</dt>
                        <dd className="border-t pt-2">{format(totals.cost)}</dd>
                        <dt>Net profit</dt>
                        <dd
                            className={
                                totals.profit < 0 ? 'font-semibold text-destructive' : 'font-semibold text-success'
                            }
                        >
                            {format(totals.profit)}
                        </dd>
                    </dl>
                    <InputError role="alert" message={Object.values(errors).join(' ')} />
                    <Button type="submit" size="lg" isDisabled={disabled}>
                        {busy ? <Spinner /> : <Check aria-hidden />} Complete sale · {format(totals.total)}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
