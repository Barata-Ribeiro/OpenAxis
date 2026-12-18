import type { FieldDefinition } from '@/types/erp/forms';
import { MailSend } from 'lucide-react';

const name = { name: 'name', label: 'Name', required: true } satisfies FieldDefinition;

export const roleFields = [
    name,
    { name: 'permission_ids', label: 'Permissions', type: 'multi' },
] satisfies FieldDefinition[];

export function userFields(editing: boolean, self = false): FieldDefinition[] {
    return [
        name,
        { name: 'email', label: 'Email', type: 'email', Icon: MailSend, required: true },
        { name: 'password', label: 'Password', type: 'password', required: !editing },
        { name: 'password_confirmation', label: 'Confirm password', type: 'password', required: !editing },
        ...(!self ? [{ name: 'role_ids', label: 'Roles', type: 'multi' } satisfies FieldDefinition] : []),
    ];
}
