import type { FieldDefinition } from '@/types/erp/forms';
import { MailSend, Phone } from 'lucide-react';

export const supplierFields = [
    { name: 'name', label: 'Name', required: true },
    { name: 'phone', label: 'Phone', Icon: Phone },
    { name: 'email', label: 'Email', type: 'email', Icon: MailSend },
] satisfies FieldDefinition[];
