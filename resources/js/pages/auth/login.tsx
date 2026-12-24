import { Form, Head } from '@inertiajs/react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/login';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

const HIGHLIGHTS = [
    {
        value: '3 Properti',
        label: 'Portofolio Aktif',
        sub: 'Griya Bintaro, Kos Margonda, Apartemen BSD',
    },
    {
        value: '72 Unit',
        label: 'Total Kapasitas',
        sub: '20 + 36 + 16 Unit sewa',
    },
    {
        value: '≤ 2 Jam/Bln',
        label: 'Target Rekap',
        sub: 'Turun dari ±16 jam manual',
    },
    {
        value: '100% Internal',
        label: 'Akses Tertutup',
        sub: 'Admin Properti & Manajer Operasional',
    },
];

export default function Login({ status }: Props) {
    return (
        <>
            <Head title="Masuk" />

            <div className="grid min-h-screen w-full bg-background lg:grid-cols-2">
                {/* Left Branding Panel */}
                <section className="relative flex flex-col justify-between border-b border-border bg-card p-8 sm:p-12 lg:border-r lg:border-b-0 lg:p-14">
                    <AppLogo size="lg" showSubtitle={false} />

                    <div className="my-10 flex max-w-[608px] flex-col gap-5 lg:my-0">
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--accent-cyan-tint)] px-3 py-[5px] text-[11px] font-semibold text-[var(--accent-cyan-light)]">
                            <span
                                aria-hidden="true"
                                className="size-1.5 rounded-full bg-[var(--accent-cyan)]"
                            />
                            Portal Internal Staf
                        </span>

                        <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[34px] sm:leading-[41px]">
                            Pelaporan sewa properti, terpusat &amp; akurat
                        </h1>

                        <p className="text-[15px] leading-6 text-muted-foreground">
                            Catat Laporan Bulanan setiap Properti, kunci laporan
                            yang telah Final, dan pantau Sewa Diterima serta
                            Tunggakan secara terpusat dalam satu Dashboard.
                        </p>

                        <div className="grid gap-3.5 sm:grid-cols-2">
                            {HIGHLIGHTS.map((item) => (
                                <div
                                    key={item.label}
                                    className="flex flex-col gap-1 rounded-xl border border-border bg-[var(--surface-2)] p-[18px]"
                                >
                                    <span className="text-[22px] leading-[27px] font-bold tracking-tight text-foreground">
                                        {item.value}
                                    </span>
                                    <span className="text-[13px] leading-4 font-medium text-secondary-foreground">
                                        {item.label}
                                    </span>
                                    <span className="text-[11px] leading-[13px] text-[var(--subtle-foreground)]">
                                        {item.sub}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <p className="text-xs text-[var(--subtle-foreground)]">
                        Khusus Staf Internal Teduh Properti · Versi 1.0 (Fase
                        Awal)
                    </p>
                </section>

                {/* Right Form Panel */}
                <section className="relative flex flex-col items-center justify-center overflow-hidden bg-background p-6 sm:p-12 lg:p-16">
                    {/* Subtle Orbit Ambient Glows */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-24 left-1/4 h-[440px] w-[680px] -translate-x-1/2 rounded-full opacity-100"
                        style={{
                            background:
                                'radial-gradient(ellipse at center, rgba(124, 58, 237, 0.12) 0%, rgba(0, 0, 0, 0) 70%)',
                        }}
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute right-0 -bottom-20 h-[380px] w-[520px] rounded-full opacity-100"
                        style={{
                            background:
                                'radial-gradient(ellipse at center, rgba(6, 182, 212, 0.09) 0%, rgba(0, 0, 0, 0) 70%)',
                        }}
                    />

                    <div className="relative z-10 w-full max-w-[400px] rounded-2xl border border-border bg-card p-8 sm:p-9">
                        <div className="mb-6 flex flex-col gap-1.5">
                            <h2 className="text-2xl leading-[29px] font-bold tracking-tight text-foreground">
                                Masuk ke Akun Staf
                            </h2>
                            <p className="text-[13px] leading-5 text-muted-foreground">
                                Gunakan akun resmi Teduh Properti untuk
                                mengakses Dashboard dan Laporan Bulanan.
                            </p>
                        </div>

                        {status && (
                            <div className="mb-5 rounded-lg border border-border bg-[var(--surface-2)] px-3 py-2 text-center text-xs font-medium text-foreground">
                                {status}
                            </div>
                        )}

                        <Form
                            {...store.form()}
                            resetOnSuccess={['password']}
                            className="flex flex-col gap-6"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <div className="flex flex-col gap-4">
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
                                                autoFocus
                                                tabIndex={1}
                                                autoComplete="email"
                                                placeholder="rina@teduhproperti.id"
                                                className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] px-3 text-[13px] text-foreground placeholder:text-[var(--subtle-foreground)]"
                                            />
                                            <InputError
                                                message={errors.email}
                                            />
                                        </div>

                                        <div className="flex flex-col gap-1.5">
                                            <Label
                                                htmlFor="password"
                                                className="text-xs font-medium text-muted-foreground"
                                            >
                                                Password
                                            </Label>
                                            <PasswordInput
                                                id="password"
                                                name="password"
                                                required
                                                tabIndex={2}
                                                autoComplete="current-password"
                                                placeholder="••••••••••••"
                                                className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] px-3 text-[13px] text-foreground placeholder:text-[var(--subtle-foreground)]"
                                            />
                                            <InputError
                                                message={errors.password}
                                            />
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="remember"
                                                name="remember"
                                                tabIndex={3}
                                                className="size-[15px] rounded-[4px] border-border data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-white"
                                            />
                                            <Label
                                                htmlFor="remember"
                                                className="cursor-pointer text-xs font-normal text-muted-foreground"
                                            >
                                                Ingat saya di perangkat ini
                                            </Label>
                                        </div>
                                    </div>

                                    <Button
                                        type="submit"
                                        className="h-[42px] w-full gap-2 rounded-lg bg-primary text-sm font-semibold text-white hover:bg-primary/90"
                                        tabIndex={4}
                                        disabled={processing}
                                        data-test="login-button"
                                    >
                                        {processing ? (
                                            <Spinner />
                                        ) : (
                                            <>
                                                <span>Masuk</span>
                                                <ArrowRight className="size-4" />
                                            </>
                                        )}
                                    </Button>

                                    <div className="flex items-start gap-2.5 rounded-lg border border-border bg-[var(--surface-2)] p-3">
                                        <ShieldCheck className="mt-0.5 size-[15px] shrink-0 text-[var(--subtle-foreground)]" />
                                        <p className="text-[11px] leading-4 text-[var(--subtle-foreground)]">
                                            Registrasi publik dan reset password
                                            mandiri dinonaktifkan. Hubungi
                                            administrator internal jika
                                            membutuhkan akses atau reset
                                            password.
                                        </p>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>
                </section>
            </div>
        </>
    );
}
