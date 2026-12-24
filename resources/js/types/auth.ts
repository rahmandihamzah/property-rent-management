export type StaffRole = 'property_admin' | 'operations_manager';

export type User = {
    id: number;
    name: string;
    email: string;
    role: StaffRole;
    role_label: string;
    is_property_admin: boolean;
    avatar?: string;
    two_factor_enabled?: boolean;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
