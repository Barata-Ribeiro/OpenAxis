import type { FieldDefinition } from '@/types/erp/forms';

export const supplierFields = [
    { name: 'name', label: 'Name', required: true },
    { name: 'phone', label: 'Phone' },
    { name: 'email', label: 'Email', type: 'email' },
] satisfies FieldDefinition[];
