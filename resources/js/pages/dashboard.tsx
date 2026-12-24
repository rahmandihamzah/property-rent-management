import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle2,
    CircleDashed,
    Clock,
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
import { ReportStatusBadge } from '@/components/reports/report-status-badge';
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
    DashboardPropertySummary,
    PropertyReportState,
} from '@/types';

type DashboardProps = {
    period: DashboardPeriod;
    available_years: number[];
    metrics: DashboardMetrics;
    drafts: DashboardDraftSummary;
    property_summaries: DashboardPropertySummary[];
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

function PropertyStatusBadge({
    state,
    label,
}: {
    state: PropertyReportState;
    label: string;
}) {
    if (state !== 'missing') {
        return <ReportStatusBadge status={state} label={label} />;
    }

    return (
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-2.5 py-1 text-[11px] leading-[13px] font-semibold whitespace-nowrap text-muted-foreground">
            <span
                className="size-1.5 shrink-0 rounded-full bg-[var(--subtle-foreground)]"
                aria-hidden="true"
            />
            {label}
        </span>
    );
}

const COMPLETENESS_ITEM_CONFIG: Record<
    PropertyReportState,
    { icon: LucideIcon; iconClassName: string; labelClassName: string }
> = {
    final: {
        icon: CheckCircle2,
        iconClassName: 'text-[var(--success-fg)]',
        labelClassName: 'text-[var(--success-fg)]',
    },
    draft: {
        icon: Clock,
        iconClassName: 'text-[var(--warning-fg)]',
        labelClassName: 'text-[var(--warning-fg)]',
    },
    missing: {
        icon: CircleDashed,
        iconClassName: 'text-[var(--subtle-foreground)]',
        labelClassName: 'text-muted-foreground',
    },
};

function calculateBarWidth(
    isFinal: boolean,
    amount: number,
    maxAmount: number,
): number {
    if (!isFinal || amount <= 0 || maxAmount <= 0) {
        return 0;
    }

    return Math.max(2, (amount / maxAmount) * 100);
}

function PropertySummaryTable({
    periodLabel,
    totalProperties,
    finalPropertiesCount,
    totalCapacity,
    hasFinalReports,
    items,
}: {
    periodLabel: string;
    totalProperties: number;
    finalPropertiesCount: number;
    totalCapacity: number;
    hasFinalReports: boolean;
    items: DashboardPropertySummary[];
}) {
    return (
        <section
            data-test="property-summary-section"
            aria-labelledby="property-summary-heading"
            className="overflow-hidden rounded-xl border border-border bg-card"
        >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-[22px] py-[18px]">
                <div className="flex flex-col gap-0.5">
                    <h2
                        id="property-summary-heading"
                        className="text-[15px] leading-5 font-semibold text-foreground"
                    >
                        Ringkasan per Properti — {periodLabel}
                    </h2>
                    <p className="text-xs leading-4 text-[var(--subtle-foreground)]">
                        {hasFinalReports
                            ? `Menampilkan seluruh ${totalProperties} Properti aktif. Nilai metrik hanya tampil jika berstatus Final.`
                            : `Seluruh ${totalProperties} Properti ditampilkan konsisten meski laporan belum tersedia atau masih Draft.`}
                    </p>
                </div>

                <span
                    className={cn(
                        'text-xs text-muted-foreground tabular-nums',
                        hasFinalReports ? 'font-medium' : 'font-semibold',
                    )}
                >
                    {hasFinalReports
                        ? `Total Kapasitas: ${totalCapacity} Unit`
                        : `${finalPropertiesCount}/${totalProperties} Properti Final`}
                </span>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                    <thead>
                        <tr className="h-10 border-b border-border bg-[var(--surface-2)]">
                            <th
                                scope="col"
                                className="min-w-[200px] px-[22px] text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--subtle-foreground)] uppercase"
                            >
                                Properti
                            </th>
                            <th
                                scope="col"
                                className="w-[160px] px-3 text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--subtle-foreground)] uppercase"
                            >
                                Status
                            </th>
                            <th
                                scope="col"
                                className="w-[165px] px-3 text-right text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--subtle-foreground)] uppercase"
                            >
                                Unit Terisi / Total
                            </th>
                            <th
                                scope="col"
                                className="w-[150px] px-3 text-right text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--subtle-foreground)] uppercase"
                            >
                                Tingkat Hunian
                            </th>
                            <th
                                scope="col"
                                className="w-[190px] px-3 text-right text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--subtle-foreground)] uppercase"
                            >
                                Sewa Diterima
                            </th>
                            <th
                                scope="col"
                                className="w-[170px] px-[22px] text-right text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--subtle-foreground)] uppercase"
                            >
                                Tunggakan
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {items.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={6}
                                    className="px-[22px] py-8 text-center text-[13px] text-muted-foreground"
                                >
                                    Belum ada data Properti aktif.
                                </td>
                            </tr>
                        ) : (
                            items.map((item) => {
                                const isFinal = item.report_state === 'final';

                                return (
                                    <tr
                                        key={item.property_id}
                                        data-test={`property-summary-row-${item.property_id}`}
                                        className="h-[58px]"
                                    >
                                        <td className="px-[22px] py-2.5">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-sm leading-5 font-semibold text-foreground">
                                                    {item.property_name}
                                                </span>
                                                <span className="text-xs leading-4 text-[var(--subtle-foreground)]">
                                                    Kapasitas {item.total_units}{' '}
                                                    Unit
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <PropertyStatusBadge
                                                state={item.report_state}
                                                label={item.status_label}
                                            />
                                        </td>
                                        <td
                                            className={cn(
                                                'px-3 py-2.5 text-right text-[13px] font-medium whitespace-nowrap tabular-nums',
                                                isFinal &&
                                                    item.occupied_units !== null
                                                    ? 'text-secondary-foreground'
                                                    : 'text-[var(--subtle-foreground)]',
                                            )}
                                        >
                                            {isFinal &&
                                            item.occupied_units !== null
                                                ? `${item.occupied_units} / ${item.total_units} Unit`
                                                : '—'}
                                        </td>
                                        <td
                                            className={cn(
                                                'px-3 py-2.5 text-right text-[13px] font-semibold whitespace-nowrap tabular-nums',
                                                isFinal &&
                                                    item.occupancy_rate !== null
                                                    ? 'text-[var(--accent-cyan-light)]'
                                                    : 'text-[var(--subtle-foreground)]',
                                            )}
                                        >
                                            {isFinal &&
                                            item.occupancy_rate !== null
                                                ? formatPercent(
                                                      item.occupancy_rate,
                                                  )
                                                : '—'}
                                        </td>
                                        <td
                                            className={cn(
                                                'px-3 py-2.5 text-right text-[13px] font-semibold whitespace-nowrap tabular-nums',
                                                isFinal &&
                                                    item.rent_received !== null
                                                    ? 'text-foreground'
                                                    : 'text-[var(--subtle-foreground)]',
                                            )}
                                        >
                                            {isFinal &&
                                            item.rent_received !== null
                                                ? formatIdr(item.rent_received)
                                                : '—'}
                                        </td>
                                        <td
                                            className={cn(
                                                'px-[22px] py-2.5 text-right text-[13px] font-semibold whitespace-nowrap tabular-nums',
                                                isFinal && item.arrears !== null
                                                    ? item.arrears > 0
                                                        ? 'text-[var(--danger-fg)]'
                                                        : 'text-[var(--success-fg)]'
                                                    : 'text-[var(--subtle-foreground)]',
                                            )}
                                        >
                                            {isFinal && item.arrears !== null
                                                ? formatIdr(item.arrears)
                                                : '—'}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function RentArrearsComparisonCard({
    periodLabel,
    items,
}: {
    periodLabel: string;
    items: DashboardPropertySummary[];
}) {
    const maxFinancialAmount = items.reduce((max, item) => {
        if (item.report_state !== 'final') {
            return max;
        }

        return Math.max(max, item.rent_received ?? 0, item.arrears ?? 0);
    }, 0);

    return (
        <section
            data-test="rent-arrears-comparison"
            className="flex flex-col gap-[18px] rounded-xl border border-border bg-card p-[22px]"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                    <h2 className="text-[15px] leading-5 font-semibold text-foreground">
                        Perbandingan Sewa Diterima & Tunggakan
                    </h2>
                    <p className="text-xs leading-4 text-[var(--subtle-foreground)]">
                        Hanya menghitung Laporan Bulanan berstatus Final ·{' '}
                        {periodLabel}
                    </p>
                </div>

                <div className="flex items-center gap-3.5 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="size-2.5 rounded-[3px] bg-primary"
                            aria-hidden="true"
                        />
                        Sewa Diterima
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span
                            className="size-2.5 rounded-[3px] bg-[var(--danger)]"
                            aria-hidden="true"
                        />
                        Tunggakan
                    </span>
                </div>
            </div>

            <div className="flex flex-col gap-[18px]">
                {items.map((item) => {
                    const isFinal = item.report_state === 'final';
                    const rentAmount = item.rent_received ?? 0;
                    const arrearsAmount = item.arrears ?? 0;
                    const rentWidth = calculateBarWidth(
                        isFinal,
                        rentAmount,
                        maxFinancialAmount,
                    );
                    const arrearsWidth = calculateBarWidth(
                        isFinal,
                        arrearsAmount,
                        maxFinancialAmount,
                    );

                    return (
                        <div
                            key={item.property_id}
                            className="flex flex-col gap-2"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span
                                    className={cn(
                                        'text-[13px] font-medium',
                                        isFinal
                                            ? 'text-foreground'
                                            : 'text-[var(--subtle-foreground)]',
                                    )}
                                >
                                    {item.property_name} ({item.status_label})
                                </span>
                                <span className="text-xs text-muted-foreground tabular-nums">
                                    {isFinal
                                        ? `${formatIdr(rentAmount)} · Tunggakan ${formatIdr(arrearsAmount)}`
                                        : item.report_state === 'draft'
                                          ? 'Belum Final — tidak dihitung'
                                          : 'Belum Dilaporkan — tidak dihitung'}
                                </span>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                                    {rentWidth > 0 && (
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent-cyan)]"
                                            style={{ width: `${rentWidth}%` }}
                                        />
                                    )}
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                                    {arrearsWidth > 0 && (
                                        <div
                                            className="h-full rounded-full bg-[var(--danger)]"
                                            style={{
                                                width: `${arrearsWidth}%`,
                                            }}
                                        />
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

function PeriodCompletenessCard({
    periodLabel,
    totalProperties,
    finalPropertiesCount,
    items,
}: {
    periodLabel: string;
    totalProperties: number;
    finalPropertiesCount: number;
    items: DashboardPropertySummary[];
}) {
    const draftCount = items.filter(
        (item) => item.report_state === 'draft',
    ).length;
    const missingCount = items.filter(
        (item) => item.report_state === 'missing',
    ).length;

    const description =
        draftCount === 0 && missingCount === 0
            ? 'Seluruh Laporan pada periode ini sudah berstatus Final.'
            : draftCount > 0 && missingCount > 0
              ? `${draftCount} Laporan masih Draft dan ${missingCount} Properti belum dilaporkan.`
              : draftCount > 0
                ? `${draftCount} Laporan masih berstatus Draft dan perlu difinalisasi.`
                : `${missingCount} Properti belum dilaporkan pada periode ini.`;

    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const ratio =
        totalProperties > 0
            ? Math.min(1, Math.max(0, finalPropertiesCount / totalProperties))
            : 0;
    const dashOffset = circumference * (1 - ratio);

    return (
        <section
            data-test="period-completeness-card"
            className="flex flex-col gap-[18px] rounded-xl border border-border bg-card p-[22px]"
        >
            <h2 className="text-[15px] leading-5 font-semibold text-foreground">
                Kelengkapan {periodLabel}
            </h2>

            <div className="flex items-center gap-4">
                <div className="relative flex size-[88px] shrink-0 items-center justify-center">
                    <svg
                        viewBox="0 0 88 88"
                        className="size-[88px] -rotate-90"
                        aria-hidden="true"
                    >
                        <circle
                            cx="44"
                            cy="44"
                            r={radius}
                            fill="none"
                            strokeWidth="10"
                            className="stroke-[var(--surface-3)]"
                        />
                        {ratio > 0 && (
                            <circle
                                cx="44"
                                cy="44"
                                r={radius}
                                fill="none"
                                strokeWidth="10"
                                strokeLinecap="round"
                                strokeDasharray={circumference}
                                strokeDashoffset={dashOffset}
                                className="stroke-[var(--success)]"
                            />
                        )}
                    </svg>
                    <span className="absolute text-[22px] font-bold text-foreground tabular-nums">
                        {finalPropertiesCount}/{totalProperties}
                    </span>
                </div>

                <div className="flex flex-col gap-1">
                    <p className="text-sm font-semibold text-foreground">
                        Properti Final
                    </p>
                    <p className="text-xs leading-4 text-muted-foreground">
                        {description}
                    </p>
                </div>
            </div>

            <ul className="flex flex-col gap-2.5">
                {items.map((item) => {
                    const config = COMPLETENESS_ITEM_CONFIG[item.report_state];
                    const Icon = config.icon;
                    const statusText =
                        item.report_state === 'final'
                            ? 'Final · Terkunci'
                            : item.status_label;

                    return (
                        <li
                            key={item.property_id}
                            className="flex items-center justify-between gap-2.5 rounded-lg bg-[var(--surface-2)] px-3 py-2.5"
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                <Icon
                                    className={cn(
                                        'size-[15px] shrink-0',
                                        config.iconClassName,
                                    )}
                                    aria-hidden="true"
                                />
                                <span className="truncate text-[13px] font-medium text-foreground">
                                    {item.property_name}
                                </span>
                            </div>
                            <span
                                className={cn(
                                    'text-[11px] font-semibold whitespace-nowrap',
                                    config.labelClassName,
                                )}
                            >
                                {statusText}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

export default function Dashboard({
    period,
    available_years,
    metrics,
    drafts,
    property_summaries,
}: DashboardProps) {
    const { auth } = usePage<{ auth: Auth }>().props;

    const hasFinalReports = metrics.final_properties_count > 0;
    const totalCapacity = property_summaries.reduce(
        (sum, item) => sum + item.total_units,
        0,
    );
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
                                <Eye className="size-3.5" aria-hidden="true" />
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

                {/* Ringkasan per Properti */}
                <PropertySummaryTable
                    periodLabel={periodLabel}
                    totalProperties={metrics.total_properties}
                    finalPropertiesCount={metrics.final_properties_count}
                    totalCapacity={totalCapacity}
                    hasFinalReports={hasFinalReports}
                    items={property_summaries}
                />

                {/* Bottom Analytics or Quick-Link Footer */}
                {hasFinalReports ? (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
                        <RentArrearsComparisonCard
                            periodLabel={periodLabel}
                            items={property_summaries}
                        />
                        <PeriodCompletenessCard
                            periodLabel={periodLabel}
                            totalProperties={metrics.total_properties}
                            finalPropertiesCount={
                                metrics.final_properties_count
                            }
                            items={property_summaries}
                        />
                    </div>
                ) : (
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
                                    Tinjau Laporan Bulanan Sebelumnya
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
                )}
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
