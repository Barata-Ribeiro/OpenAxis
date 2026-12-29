import type { FieldDefinition } from '@/types/erp/forms';
import { DollarSign, MailSend, Phone } from 'lucide-react';

const name = { name: 'name', label: 'Name', required: true } satisfies FieldDefinition;
const code = { name: 'code', label: 'Code', required: true } satisfies FieldDefinition;
const active = { name: 'is_active', label: 'Active', type: 'checkbox' } satisfies FieldDefinition;

export const nameFields = [name];
export const contactFields = [
    name,
    { name: 'phone', label: 'Phone', Icon: Phone },
    { name: 'email', label: 'Email', type: 'email', Icon: MailSend },
] satisfies FieldDefinition[];
export const paymentMethodFields = [
    name,
    {
        name: 'fee_type',
        label: 'Fee type',
        type: 'select',
        required: true,
        options: [
            { id: 'fixed', name: 'Fixed' },
            { id: 'percentage', name: 'Percentage' },
        ],
    },
    { name: 'fee_rate', label: 'Fee rate (cents or basis points)', type: 'number', required: true },
    active,
] satisfies FieldDefinition[];
export const categoryFields = [
    name,
    { name: 'parent_id', label: 'Parent category', type: 'select' },
] satisfies FieldDefinition[];
export const unitFields = [
    name,
    code,
    { name: 'quantity_decimals', label: 'Quantity decimals', type: 'number', required: true },
] satisfies FieldDefinition[];
export const locationFields = [name, code, active];
export const serviceFields = [
    code,
    name,
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'cost_price_cents', label: 'Cost price', type: 'number', Icon: DollarSign, required: true, precision: 2 },
    { name: 'sale_price_cents', label: 'Sale price', type: 'number', Icon: DollarSign, required: true, precision: 2 },
    active,
] satisfies FieldDefinition[];
