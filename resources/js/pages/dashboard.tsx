import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Eye,
    FileClock,
    FileSearch,
    Info,
    PieChart,
    Plus,
    Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    formatIdr,
    formatPercent,
    formatPeriod,
    MONTH_OPTIONS,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import {
    create as reportsCreate,
    index as reportsIndex,
} from '@/routes/reports';
import type {
    Auth,
    DashboardDraftSummary,
    DashboardMetrics,
    DashboardPeriod,
} from '@/types';

type DashboardProps = {
    period: DashboardPeriod;
    available_years: number[];
    metrics: DashboardMetrics;
    drafts: DashboardDraftSummary;
};

type KpiCardProps = {
    testId: string;
    icon: LucideIcon;
    iconClassName: string;
    pillLabel: string;
    pillClassName: string;
    label: string;
    value: string;
    isMutedValue?: boolean;
    subtitle: ReactNode;
};

function KpiCard({
    testId,
    icon: Icon,
    iconClassName,
    pillLabel,
    pillClassName,
    label,
    value,
    isMutedValue = false,
    subtitle,
}: KpiCardProps) {
    return (
        <article
            data-test={testId}
            className="flex flex-col gap-3.5 rounded-xl border border-border bg-card p-5"
        >
            <div className="flex items-center justify-between gap-2">
                <div
                    className={cn(
                        'flex size-9 items-center justify-center rounded-lg',
                        iconClassName,
                    )}
                >
                    <Icon className="size-[18px]" aria-hidden="true" />
                </div>
                <span
                    className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold',
                        pillClassName,
                    )}
                >
                    {pillLabel}
                </span>
            </div>
            <div className="flex flex-col gap-1">
                <p className="text-xs font-medium text-muted-foreground">
                    {label}
                </p>
                <p
                    className={cn(
                        'text-2xl leading-[29px] font-bold tracking-tight tabular-nums',
                        isMutedValue
                            ? 'text-[var(--subtle-foreground)]'
                            : 'text-foreground',
                    )}
                >
                    {value}
                </p>
                <p className="text-xs leading-4 text-[var(--subtle-foreground)]">
                    {subtitle}
                </p>
            </div>
        </article>
    );
}

export default function Dashboard({
    period,
    available_years,
    metrics,
    drafts,
}: DashboardProps) {
    const { auth } = usePage<{ auth: Auth }>().props;

    const hasFinalReports = metrics.final_properties_count > 0;
    const periodLabel = formatPeriod(period.month, period.year);
    const shortPeriodLabel = formatPeriod(period.month, period.year, true);
    const finalCountLabel = `Dari ${metrics.final_properties_count}/${metrics.total_properties} properti final`;

    const changePeriod = (nextMonth: number, nextYear: number) => {
        router.get(
            dashboard.url({
                query: {
                    period_month: String(nextMonth),
                    period_year: String(nextYear),
                },
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const subtitle = auth.user.is_property_admin
        ? hasFinalReports
            ? `Ringkasan performa seluruh Properti dari Laporan Bulanan berstatus Final · ${periodLabel}`
            : `Periode ${periodLabel} belum memiliki laporan berstatus Final`
        : hasFinalReports
          ? `Mode pantau read-only · Ringkasan performa seluruh Properti dari Laporan Bulanan berstatus Final · ${periodLabel}`
          : `Mode pantau read-only · Periode ${periodLabel} belum memiliki laporan Final`;

    const arrearsPill = !hasFinalReports
        ? {
              label: 'Menunggu Final',
              className: 'bg-[var(--surface-3)] text-muted-foreground',
          }
        : (metrics.total_arrears ?? 0) > 0
          ? {
                label: 'Perlu Pantau',
                className: 'bg-[var(--danger-tint)] text-[var(--danger-fg)]',
            }
          : {
                label: 'Nihil',
                className: 'bg-[var(--success-tint)] text-[var(--success-fg)]',
            };

    const draftSubtitlePrefix =
        drafts.total_count === 0
            ? 'Tidak ada laporan Draft'
            : drafts.other_periods_count > 0
              ? `${drafts.selected_period_count} di ${shortPeriodLabel} · ${drafts.other_periods_count} di periode lain`
              : `${drafts.selected_period_count} di ${shortPeriodLabel}`;

    const footerDescription =
        drafts.total_count > 0
            ? `Buka daftar Laporan Bulanan untuk melihat seluruh riwayat atau memantau ${drafts.total_count} laporan yang masih Draft.`
            : 'Buka daftar Laporan Bulanan untuk meninjau seluruh riwayat laporan yang telah tercatat.';

    return (
        <>
            <Head title="Dashboard Ringkasan" />

            <div className="mx-auto flex w-full max-w-[1184px] flex-1 flex-col gap-[22px] px-6 py-7 lg:px-8">
                {/* Page Header & Period Controls */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-2xl leading-[29px] font-bold tracking-tight text-foreground">
                            Dashboard Ringkasan
                        </h1>
                        <p className="text-[13px] leading-4 text-muted-foreground">
                            {subtitle}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <Select
                            value={String(period.month)}
                            onValueChange={(value) =>
                                changePeriod(Number(value), period.year)
                            }
                        >
                            <SelectTrigger
                                aria-label="Pilih Bulan Periode Laporan"
                                data-test="period-month-select"
                                className="h-9 min-w-[136px] rounded-lg border-border bg-card text-[13px] font-medium text-foreground"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {MONTH_OPTIONS.map((month) => (
                                    <SelectItem
                                        key={month.value}
                                        value={String(month.value)}
                                    >
                                        {month.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={String(period.year)}
                            onValueChange={(value) =>
                                changePeriod(period.month, Number(value))
                            }
                        >
                            <SelectTrigger
                                aria-label="Pilih Tahun Periode Laporan"
                                data-test="period-year-select"
                                className="h-9 min-w-[96px] rounded-lg border-border bg-card text-[13px] font-medium text-foreground"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {available_years.map((year) => (
                                    <SelectItem key={year} value={String(year)}>
                                        {year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {auth.user.is_property_admin ? (
                            <Button
                                asChild
                                data-test="dashboard-create-report-button"
                                className="h-9 gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-white hover:bg-primary/90"
                            >
                                <Link href={reportsCreate()}>
                                    <Plus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Buat Laporan Bulanan
                                </Link>
                            </Button>
                        ) : (
                            <span
                                data-test="dashboard-readonly-badge"
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-[var(--accent-cyan-tint)] px-3.5 text-xs font-semibold text-[var(--accent-cyan-light)]"
                            >
                                <Eye
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                Hanya Lihat (Read-only)
                            </span>
                        )}
                    </div>
                </div>

                {/* 4 KPI Metric Cards */}
                <section
                    aria-label="Kartu Metrik Utama"
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
                >
                    <KpiCard
                        testId="kpi-rent-received"
                        icon={Wallet}
                        iconClassName={
                            hasFinalReports
                                ? 'bg-[var(--primary-tint)] text-[var(--primary-light)]'
                                : 'bg-[var(--surface-3)] text-[var(--subtle-foreground)]'
                        }
                        pillLabel={hasFinalReports ? 'Final' : 'Menunggu Final'}
                        pillClassName={
                            hasFinalReports
                                ? 'bg-[var(--success-tint)] text-[var(--success-fg)]'
                                : 'bg-[var(--surface-3)] text-muted-foreground'
                        }
                        label="Total Sewa Diterima"
                        value={
                            metrics.total_rent_received !== null
                                ? formatIdr(metrics.total_rent_received)
                                : '—'
                        }
                        isMutedValue={metrics.total_rent_received === null}
                        subtitle={finalCountLabel}
                    />

                    <KpiCard
                        testId="kpi-arrears"
                        icon={AlertCircle}
                        iconClassName={
                            hasFinalReports
                                ? 'bg-[var(--danger-tint)] text-[var(--danger-fg)]'
                                : 'bg-[var(--surface-3)] text-[var(--subtle-foreground)]'
                        }
                        pillLabel={arrearsPill.label}
                        pillClassName={arrearsPill.className}
                        label="Total Tunggakan"
                        value={
                            metrics.total_arrears !== null
                                ? formatIdr(metrics.total_arrears)
                                : '—'
                        }
                        isMutedValue={metrics.total_arrears === null}
                        subtitle={
                            hasFinalReports
                                ? `Tagihan belum dibayar · ${periodLabel}`
                                : finalCountLabel
                        }
                    />

                    <KpiCard
                        testId="kpi-occupancy"
                        icon={PieChart}
                        iconClassName={
                            hasFinalReports
                                ? 'bg-[var(--accent-cyan-tint)] text-[var(--accent-cyan-light)]'
                                : 'bg-[var(--surface-3)] text-[var(--subtle-foreground)]'
                        }
                        pillLabel={
                            hasFinalReports ? 'Berbobot' : 'Menunggu Final'
                        }
                        pillClassName={
                            hasFinalReports
                                ? 'bg-[var(--accent-cyan-tint)] text-[var(--accent-cyan-light)]'
                                : 'bg-[var(--surface-3)] text-muted-foreground'
                        }
                        label="Tingkat Hunian Semua Properti"
                        value={
                            metrics.occupancy_rate !== null
                                ? formatPercent(metrics.occupancy_rate)
                                : '—'
                        }
                        isMutedValue={metrics.occupancy_rate === null}
                        subtitle={
                            hasFinalReports
                                ? `${finalCountLabel} (${metrics.final_occupied_units}/${metrics.final_total_units} Unit)`
                                : finalCountLabel
                        }
                    />

                    <KpiCard
                        testId="kpi-drafts"
                        icon={FileClock}
                        iconClassName="bg-[var(--warning-tint)] text-[var(--warning-fg)]"
                        pillLabel="Lintas Periode"
                        pillClassName="bg-[var(--warning-tint)] text-[var(--warning-fg)]"
                        label="Jumlah Laporan Draft"
                        value={String(drafts.total_count)}
                        subtitle={
                            <>
                                <span>{draftSubtitlePrefix} · </span>
                                <Link
                                    href={reportsIndex.url({
                                        query: { status: 'draft' },
                                    })}
                                    data-test="view-drafts-link"
                                    className="font-medium text-[var(--primary-light)] hover:underline"
                                >
                                    Lihat Draft →
                                </Link>
                            </>
                        }
                    />
                </section>

                {/* Zero-Final Info Banner */}
                {!hasFinalReports && (
                    <div
                        role="status"
                        data-test="zero-final-banner"
                        className="flex items-start gap-3 rounded-xl border border-[var(--warning)]/50 bg-[var(--warning-tint)] px-4 py-3.5 text-[13px] leading-5 text-[var(--warning-fg)]"
                    >
                        <Info
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <p>
                            Belum ada Laporan Bulanan berstatus Final untuk
                            Periode Laporan {periodLabel}. Nilai metrik
                            ditampilkan sebagai &ldquo;—&rdquo; (bukan Rp 0 atau
                            0%) hingga Admin Properti memfinalisasi laporan.
                        </p>
                    </div>
                )}

                {/* Quick-Link Footer Card */}
                <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
                    <div className="flex items-center gap-3.5">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-tint)] text-[var(--primary-light)]">
                            <FileSearch
                                className="size-5"
                                aria-hidden="true"
                            />
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <h2 className="text-sm font-semibold text-foreground">
                                Tinjau Daftar Laporan Bulanan
                            </h2>
                            <p className="text-xs leading-4 text-muted-foreground">
                                {footerDescription}
                            </p>
                        </div>
                    </div>

                    <Button
                        asChild
                        variant="secondary"
                        className="h-9 rounded-lg border border-border bg-[var(--surface-2)] px-4 text-[13px] font-medium text-foreground hover:bg-[var(--surface-3)]"
                    >
                        <Link href={reportsIndex()}>
                            Lihat Daftar Laporan →
                        </Link>
                    </Button>
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
