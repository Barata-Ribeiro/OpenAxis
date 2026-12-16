import { ComboboxField, InputField, TextareaField } from '@/components/erp/forms/fields';
import { RecordScreen, type RecordScreenProps } from '@/components/erp/records/record-screen';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { useErpFormatting } from '@/hooks/erp/use-erp-formatting';
import { recordLayout } from '@/lib/erp/navigation';
import { index } from '@/routes/erp/services';
import { store } from '@/routes/erp/services/appointments';
import { Form, Deferred as PageDeferred } from '@inertiajs/react';
import { Deferred as ModalDeferred } from '@inertiaui/modal-react';
import { Activity, useState } from 'react';

type Customer = { id: number; name: string; phone: string | null; email: string | null };
type Service = { id: number; name: string; code: string; sale_price_cents: number };
type AppointmentForm = RecordScreenProps & {
    date: string;
    today: string;
    services?: Service[];
    customers?: Customer[];
};

export default function CreateAppointment({
    title,
    modal,
    date,
    today,
    services,
    customers,
}: Readonly<AppointmentForm>) {
    const [customer, setCustomer] = useState<Customer>();
    const { money } = useErpFormatting();
    const Deferred = modal ? ModalDeferred : PageDeferred;

    return (
        <RecordScreen title={title} modal={modal} description="Choose a time and enter the customer's details.">
            {({ setProcessing }) => (
                <Form
                    {...store.form()}
                    disableWhileProcessing
                    onStart={() => setProcessing(true)}
                    onFinish={() => setProcessing(false)}
                >
                    {({ errors, processing }) => (
                        <FieldGroup className="gap-4">
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="col-span-2">
                                    <InputField
                                        name="date"
                                        label="Date"
                                        type="date"
                                        min={today}
                                        defaultValue={date}
                                        required
                                        error={errors['date']}
                                    />
                                </div>
                                <InputField
                                    name="start_time"
                                    label="Start"
                                    type="time"
                                    required
                                    error={errors['start_time']}
                                />
                                <InputField
                                    name="end_time"
                                    label="End"
                                    type="time"
                                    required
                                    error={errors['end_time']}
                                />
                            </div>
                            <Deferred
                                data="services"
                                fallback={<Skeleton role="status" aria-label="Loading services" className="h-14" />}
                            >
                                <ComboboxField
                                    name="service_id"
                                    label="Service (optional)"
                                    placeholder="Search by name or code"
                                    options={(services ?? []).map((service) => ({
                                        id: service.id,
                                        name: `${service.code} · ${service.name} — ${money.format(service.sale_price_cents / 100)}`,
                                    }))}
                                    error={errors['service_id']}
                                />
                            </Deferred>
                            <Deferred
                                data="customers"
                                fallback={<Skeleton role="status" aria-label="Loading customers" className="h-14" />}
                            >
                                <ComboboxField
                                    name="customer_id"
                                    label="Registered customer (optional)"
                                    placeholder="Search customers or enter details below"
                                    options={(customers ?? []).map(({ id, name, email, phone }) => ({
                                        id,
                                        name: `${name} · ${email || phone || id}`,
                                    }))}
                                    onChange={(id) => setCustomer(customers?.find((item) => item.id === Number(id)))}
                                    error={errors['customer_id']}
                                />
                            </Deferred>
                            <div key={customer?.id ?? 'manual'} className="grid gap-4">
                                <InputField
                                    name="customer_name"
                                    label="Customer name"
                                    defaultValue={customer?.name}
                                    required
                                    maxLength={255}
                                    error={errors['customer_name']}
                                />
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <InputField
                                        name="phone"
                                        label="Phone (optional)"
                                        type="tel"
                                        defaultValue={customer?.phone ?? ''}
                                        maxLength={40}
                                        error={errors['phone']}
                                    />
                                    <InputField
                                        name="email"
                                        label="Email (optional)"
                                        type="email"
                                        defaultValue={customer?.email ?? ''}
                                        maxLength={255}
                                        error={errors['email']}
                                    />
                                </div>
                            </div>
                            <TextareaField name="notes" label="Notes" error={errors['notes']} />
                            <Button className="self-start" type="submit" isDisabled={processing}>
                                <Activity mode={processing ? 'visible' : 'hidden'}>
                                    <Spinner aria-hidden />
                                </Activity>
                                Create appointment
                            </Button>
                        </FieldGroup>
                    )}
                </Form>
            )}
        </RecordScreen>
    );
}

CreateAppointment.layout = recordLayout({ title: 'Service schedule', href: index() }, 'appointment.index');
