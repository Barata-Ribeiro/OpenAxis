import type { Permission, Role } from '@/types/role-permission';

export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    roles: Role[];
    [key: string]: unknown;
};

export type Auth = {
    user: User;
    permissions: Permission['name'][];
    locale?: string;
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};

export type Session = {
    id: string;
    user_id: number;
    ip_address: string;
    is_current_device: boolean;
    user_agent: string;
    last_activity: string;
    last_activity_label: string;
};
