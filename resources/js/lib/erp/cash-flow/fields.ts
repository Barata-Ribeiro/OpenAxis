import type { FieldDefinition } from '@/types/erp/forms';
import { DollarSign, Phone } from 'lucide-react';

const description = { name: 'description', label: 'Description', required: true } satisfies FieldDefinition;
const amount = (moneyLabel: string) =>
    ({
        name: 'amount_cents',
        Icon: DollarSign,
        label: `Amount (${moneyLabel})`,
        type: 'number',
        required: true,
        precision: 2,
    }) satisfies FieldDefinition;
const category = {
    name: 'expense_category_id',
    label: 'Expense category',
    type: 'select',
    required: true,
} satisfies FieldDefinition;
const notes = { name: 'notes', label: 'Notes', type: 'textarea' } satisfies FieldDefinition;

export const paymentFields = [
    { name: 'payment_method_id', label: 'Payment method', type: 'select', required: true },
    { name: 'occurred_at', label: 'Date and time (UTC)', type: 'datetime-local', required: true },
    notes,
] satisfies FieldDefinition[];

export const receiptFields = (moneyLabel: string) => [description, amount(moneyLabel), ...paymentFields];
export const expenseFields = (moneyLabel: string) => [description, amount(moneyLabel), category, ...paymentFields];
export const payableFields = (moneyLabel: string) =>
    [
        description,
        category,
        amount(moneyLabel),
        { name: 'due_on', label: 'Due date', type: 'date', required: true },
        { name: 'contact_name', label: 'Contact name' },
        { name: 'contact_phone', label: 'Contact phone', Icon: Phone },
        notes,
    ] satisfies FieldDefinition[];
