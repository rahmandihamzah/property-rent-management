import { Form, Head, usePage } from '@inertiajs/react';
import { KeyRound, Monitor, Moon, Sun, User } from 'lucide-react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppearance } from '@/hooks/use-appearance';
import type { Appearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { edit } from '@/routes/profile';
import type { Auth } from '@/types';

type Props = {
    passwordRules?: string;
};

const APPEARANCE_OPTIONS: {
    value: Appearance;
    label: string;
    description: string;
    icon: typeof Moon;
}[] = [
    {
        value: 'dark',
        label: 'Mode Gelap',
        description: 'Default Orbit — nyaman untuk ruang kerja redup',
        icon: Moon,
    },
    {
        value: 'light',
        label: 'Mode Terang',
        description: 'Permukaan terang kontras tinggi',
        icon: Sun,
    },
    {
        value: 'system',
        label: 'Ikuti Sistem',
        description: 'Menyesuaikan pengaturan perangkat',
        icon: Monitor,
    },
];

export default function Profile({ passwordRules }: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const { appearance, updateAppearance } = useAppearance();
    const getInitials = useInitials();

    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    return (
        <>
            <Head title="Pengaturan Profil" />

            <div className="mx-auto flex w-full max-w-[1184px] flex-1 flex-col gap-[22px] px-6 py-7 lg:px-8">
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl leading-[29px] font-bold tracking-tight text-foreground">
                        Pengaturan Profil &amp; Password
                    </h1>
                    <p className="text-[13px] leading-4 text-muted-foreground">
                        Kelola informasi akun Staf Anda, perbarui password, dan
                        pilih preferensi tampilan aplikasi.
                    </p>
                </div>

                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                    {/* Left Column */}
                    <div className="flex flex-col gap-5">
                        {/* Informasi Profil Card */}
                        <section className="overflow-hidden rounded-xl border border-border bg-card">
                            <div className="flex items-center gap-3 border-b border-border p-5">
                                <div className="flex size-[34px] shrink-0 items-center justify-center rounded-lg bg-[var(--primary-tint)] text-[var(--primary-light)]">
                                    <User className="size-4" />
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <h2 className="text-sm leading-[17px] font-semibold text-foreground">
                                        Informasi Profil
                                    </h2>
                                    <p className="text-xs leading-[15px] text-[var(--subtle-foreground)]">
                                        Nama dan alamat email akun Staf resmi
                                        Anda
                                    </p>
                                </div>
                            </div>

                            <Form
                                {...ProfileController.update.form()}
                                options={{ preserveScroll: true }}
                                className="flex flex-col gap-4 p-5"
                            >
                                {({ processing, errors }) => (
                                    <>
                                        <div className="flex items-center gap-4">
                                            <div className="flex size-[58px] shrink-0 items-center justify-center rounded-[14px] bg-linear-to-br from-primary to-[var(--accent-cyan)] text-xl font-bold text-white">
                                                {getInitials(auth.user.name)}
                                            </div>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[15px] leading-[18px] font-semibold text-foreground">
                                                    {auth.user.name}
                                                </span>
                                                <span
                                                    className={cn(
                                                        'inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                                                        auth.user
                                                            .is_property_admin
                                                            ? 'bg-[var(--primary-tint)] text-[var(--primary-light)]'
                                                            : 'bg-[var(--accent-cyan-tint)] text-[var(--accent-cyan-light)]',
                                                    )}
                                                >
                                                    <span
                                                        aria-hidden="true"
                                                        className={cn(
                                                            'size-1.5 rounded-full',
                                                            auth.user
                                                                .is_property_admin
                                                                ? 'bg-[var(--primary-light)]'
                                                                : 'bg-[var(--accent-cyan)]',
                                                        )}
                                                    />
                                                    {auth.user.role_label}{' '}
                                                    (Read-only)
                                                </span>
                                            </div>
                                        </div>

                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="flex flex-col gap-1.5">
                                                <Label
                                                    htmlFor="name"
                                                    className="text-xs font-medium text-muted-foreground"
                                                >
                                                    Nama Lengkap
                                                </Label>
                                                <Input
                                                    id="name"
                                                    name="name"
                                                    required
                                                    autoComplete="name"
                                                    defaultValue={
                                                        auth.user.name
                                                    }
                                                    placeholder="Nama lengkap"
                                                    className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] px-3 text-[13px] text-foreground"
                                                />
                                                <InputError
                                                    message={errors.name}
                                                />
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <Label
                                                    htmlFor="email"
                                                    className="text-xs font-medium text-muted-foreground"
                                                >
                                                    Alamat Email
                                                </Label>
                                                <Input
                                                    id="email"
                                                    type="email"
                                                    name="email"
                                                    required
                                                    autoComplete="username"
                                                    defaultValue={
                                                        auth.user.email
                                                    }
                                                    placeholder="rina@teduhproperti.id"
                                                    className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] px-3 text-[13px] text-foreground"
                                                />
                                                <InputError
                                                    message={errors.email}
                                                />
                                            </div>
                                        </div>

                                        <div className="flex justify-end">
                                            <Button
                                                type="submit"
                                                disabled={processing}
                                                data-test="update-profile-button"
                                                className="h-9 rounded-lg bg-primary px-4 text-[13px] font-medium text-white hover:bg-primary/90"
                                            >
                                                Simpan Perubahan
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        </section>

                        {/* Ubah Password Card */}
                        <section className="overflow-hidden rounded-xl border border-border bg-card">
                            <div className="flex items-center gap-3 border-b border-border p-5">
                                <div className="flex size-[34px] shrink-0 items-center justify-center rounded-lg bg-[var(--accent-cyan-tint)] text-[var(--accent-cyan-light)]">
                                    <KeyRound className="size-4" />
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <h2 className="text-sm leading-[17px] font-semibold text-foreground">
                                        Ubah Password
                                    </h2>
                                    <p className="text-xs leading-[15px] text-[var(--subtle-foreground)]">
                                        Gunakan minimal 8 karakter untuk
                                        keamanan akun internal
                                    </p>
                                </div>
                            </div>

                            <Form
                                {...SecurityController.update.form()}
                                options={{ preserveScroll: true }}
                                resetOnError={[
                                    'password',
                                    'password_confirmation',
                                    'current_password',
                                ]}
                                resetOnSuccess
                                onError={(errors) => {
                                    if (errors.password) {
                                        passwordInput.current?.focus();
                                    }

                                    if (errors.current_password) {
                                        currentPasswordInput.current?.focus();
                                    }
                                }}
                                className="flex flex-col gap-4 p-5"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <div className="flex flex-col gap-1.5">
                                            <Label
                                                htmlFor="current_password"
                                                className="text-xs font-medium text-muted-foreground"
                                            >
                                                Password Saat Ini
                                            </Label>
                                            <PasswordInput
                                                id="current_password"
                                                ref={currentPasswordInput}
                                                name="current_password"
                                                autoComplete="current-password"
                                                placeholder="••••••••••••"
                                                className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] px-3 text-[13px] text-foreground placeholder:text-[var(--subtle-foreground)]"
                                            />
                                            <InputError
                                                message={
                                                    errors.current_password
                                                }
                                            />
                                        </div>

                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="flex flex-col gap-1.5">
                                                <Label
                                                    htmlFor="password"
                                                    className="text-xs font-medium text-muted-foreground"
                                                >
                                                    Password Baru
                                                </Label>
                                                <PasswordInput
                                                    id="password"
                                                    ref={passwordInput}
                                                    name="password"
                                                    autoComplete="new-password"
                                                    placeholder="Minimal 8 karakter"
                                                    passwordrules={
                                                        passwordRules
                                                    }
                                                    className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] px-3 text-[13px] text-foreground placeholder:text-[var(--subtle-foreground)]"
                                                />
                                                <InputError
                                                    message={errors.password}
                                                />
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <Label
                                                    htmlFor="password_confirmation"
                                                    className="text-xs font-medium text-muted-foreground"
                                                >
                                                    Konfirmasi Password Baru
                                                </Label>
                                                <PasswordInput
                                                    id="password_confirmation"
                                                    name="password_confirmation"
                                                    autoComplete="new-password"
                                                    placeholder="Ulangi password baru"
                                                    passwordrules={
                                                        passwordRules
                                                    }
                                                    className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] px-3 text-[13px] text-foreground placeholder:text-[var(--subtle-foreground)]"
                                                />
                                                <InputError
                                                    message={
                                                        errors.password_confirmation
                                                    }
                                                />
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <span className="text-xs text-[var(--subtle-foreground)]">
                                                2FA &amp; reset email
                                                dinonaktifkan pada Fase Awal
                                            </span>
                                            <Button
                                                type="submit"
                                                disabled={processing}
                                                data-test="update-password-button"
                                                className="h-9 rounded-lg bg-primary px-4 text-[13px] font-medium text-white hover:bg-primary/90"
                                            >
                                                Perbarui Password
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        </section>
                    </div>

                    {/* Right Column */}
                    <div className="flex flex-col gap-5">
                        {/* Tampilan Aplikasi Card */}
                        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
                            <div className="flex flex-col gap-1">
                                <h2 className="text-sm leading-[17px] font-semibold text-foreground">
                                    Tampilan Aplikasi
                                </h2>
                                <p className="text-xs leading-[15px] text-muted-foreground">
                                    Pilih mode warna antarmuka sesuai preferensi
                                    Anda.
                                </p>
                            </div>

                            <div className="flex flex-col gap-2">
                                {APPEARANCE_OPTIONS.map((option) => {
                                    const Icon = option.icon;
                                    const isActive =
                                        appearance === option.value;

                                    return (
                                        <button
                                            key={option.value}
                                            type="button"
                                            onClick={() =>
                                                updateAppearance(option.value)
                                            }
                                            aria-pressed={isActive}
                                            className={cn(
                                                'flex w-full items-center gap-3 rounded-[10px] border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                                isActive
                                                    ? 'border-[var(--primary-border)] bg-[var(--primary-tint)]'
                                                    : 'border-border bg-[var(--surface-2)] hover:border-[var(--border-strong)]',
                                            )}
                                        >
                                            <Icon
                                                className={cn(
                                                    'size-4 shrink-0',
                                                    isActive
                                                        ? 'text-[var(--primary-light)]'
                                                        : 'text-[var(--subtle-foreground)]',
                                                )}
                                            />
                                            <div className="flex min-w-0 flex-col gap-0.5">
                                                <span
                                                    className={cn(
                                                        'text-[13px] leading-4 font-semibold',
                                                        isActive
                                                            ? 'text-[var(--primary-light)]'
                                                            : 'text-foreground',
                                                    )}
                                                >
                                                    {option.label}
                                                </span>
                                                <span className="text-[11px] leading-[13px] text-[var(--subtle-foreground)]">
                                                    {option.description}
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        {/* Informasi Akses Internal Card */}
                        <section className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-5">
                            <h2 className="text-sm leading-[17px] font-semibold text-foreground">
                                Informasi Akses Internal
                            </h2>
                            <p className="text-xs leading-[18px] text-muted-foreground">
                                Pembuatan akun Staf baru dan perubahan peran
                                (Admin Properti / Manajer Operasional) dikelola
                                secara internal oleh tim pengelola sistem
                                melalui CLI/seeder.
                            </p>
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Pengaturan Profil',
            href: edit(),
        },
    ],
};
