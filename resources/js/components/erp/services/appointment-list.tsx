import InputError from '@/components/common/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/use-permission';
import { humanize } from '@/lib/erp/format';
import { update } from '@/routes/erp/services/appointments';
import { useForm } from '@inertiajs/react';
import { confirm } from '@inertiaui/modal-react';
import { CalendarDays, Mail, Phone } from 'lucide-react';

const statusStyles = {
    pending: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
    confirmed: 'bg-blue-500/15 text-blue-800 dark:text-blue-300',
    completed: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300',
    cancelled: 'bg-muted text-muted-foreground',
};
const actions = { confirmed: 'Confirm', completed: 'Complete', cancelled: 'Cancel' };
type Transition = keyof typeof actions;

export type Appointment = {
    id: number;
    date: string;
    start_time: string;
    end_time: string;
    service: string | null;
    owner: string | null;
    customer_name: string;
    phone: string | null;
    email: string | null;
    notes: string | null;
    status: keyof typeof statusStyles;
    transitions: Transition[];
};

function AppointmentActions({ appointment }: Readonly<{ appointment: Appointment }>) {
    const form = useForm({ status: appointment.status });

    async function changeStatus(status: Transition) {
        if (
            status === 'cancelled' &&
            !(await confirm({
                title: 'Cancel appointment?',
                description: `This will release the ${appointment.start_time} time slot for ${appointment.customer_name}.`,
                confirmText: 'Cancel appointment',
                variant: 'destructive',
            }))
        )
            return;

        form.transform(() => ({ status }));
        form.patch(update.url(appointment.id), { preserveScroll: true });
    }

    return (
        <div className="flex flex-wrap gap-2">
            {appointment.transitions.map((status) => (
                <Button
                    key={status}
                    slot={null}
                    size="sm"
                    variant={status === 'cancelled' ? 'ghost' : 'outline'}
                    isDisabled={form.processing}
                    onPress={() => changeStatus(status)}
                >
                    {actions[status]}
                </Button>
            ))}
            <InputError role="alert" message={form.errors.status} />
        </div>
    );
}

export function AppointmentList({ appointments }: Readonly<{ appointments: Appointment[] }>) {
    const { can } = usePermission();

    if (!appointments.length) {
        return (
            <p className="flex items-center gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                <CalendarDays className="size-4" /> No appointments for this day.
            </p>
        );
    }

    return (
        <ul className="divide-y">
            {appointments.map((item) => (
                <li key={item.id} className="grid gap-2 py-4 text-sm wrap-anywhere first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-medium tabular-nums">
                            {item.start_time} – {item.end_time}
                        </span>
                        <Badge className={statusStyles[item.status]}>{humanize(item.status)}</Badge>
                    </div>
                    <div>
                        <p className="font-semibold">{item.service ?? 'General appointment'}</p>
                        <p>{item.customer_name}</p>
                        {item.owner && <p className="text-xs text-muted-foreground">Booked by {item.owner}</p>}
                    </div>
                    {item.phone && (
                        <a
                            className="flex items-center gap-2 text-muted-foreground hover:underline"
                            href={`tel:${item.phone}`}
                        >
                            <Phone className="size-3.5 shrink-0" />
                            {item.phone}
                        </a>
                    )}
                    {item.email && (
                        <a
                            className="flex items-center gap-2 text-muted-foreground hover:underline"
                            href={`mailto:${item.email}`}
                        >
                            <Mail className="size-3.5 shrink-0" />
                            {item.email}
                        </a>
                    )}
                    {item.notes && <p className="whitespace-pre-wrap text-muted-foreground">{item.notes}</p>}
                    {can('appointment.edit') && item.transitions.length > 0 && (
                        <AppointmentActions appointment={item} />
                    )}
                </li>
            ))}
        </ul>
    );
}
