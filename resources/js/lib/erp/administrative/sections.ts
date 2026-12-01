import roles from '@/routes/erp/administrative/roles';
import users from '@/routes/erp/administrative/users';
import { ShieldCheck, Users } from 'lucide-react';

export const administrativeSections = {
    users: { title: 'Users', singular: 'User', permission: 'user', routes: users, icon: Users },
    roles: { title: 'Roles', singular: 'Role', permission: 'role', routes: roles, icon: ShieldCheck },
} as const;
