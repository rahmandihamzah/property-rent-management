import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    FileText,
    Lock,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { DeletableReportTarget } from '@/components/reports/delete-report-dialog';
import { DeleteReportDialog } from '@/components/reports/delete-report-dialog';
import type { FinalizableReportTarget } from '@/components/reports/finalize-report-dialog';
import { FinalizeReportDialog } from '@/components/reports/finalize-report-dialog';
import type { ReopenableReportTarget } from '@/components/reports/reopen-report-dialog';
import { ReopenReportDialog } from '@/components/reports/reopen-report-dialog';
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
    formatOccupancy,
    formatPeriod,
    MONTH_OPTIONS,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import {
    create as reportsCreate,
    edit as reportsEdit,
    index as reportsIndex,
    show as reportsShow,
} from '@/routes/reports';
import type {
    Auth,
    MonthlyReportFilters,
    MonthlyReportListItem,
    MonthlyReportSummary,
    PaginatedResponse,
    PropertySummary,
} from '@/types';

type ReportsIndexProps = {
    reports: PaginatedResponse<MonthlyReportListItem>;
    properties: PropertySummary[];
    available_years: number[];
    filters: MonthlyReportFilters;
    summary: MonthlyReportSummary;
};

const ALL_VALUE = 'all';

export default function ReportsIndex({
    reports,
    properties,
    available_years,
    filters,
    summary,
}: ReportsIndexProps) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const [deleteTarget, setDeleteTarget] =
        useState<DeletableReportTarget | null>(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [finalizeTarget, setFinalizeTarget] =
        useState<FinalizableReportTarget | null>(null);
    const [finalizeDialogOpen, setFinalizeDialogOpen] = useState(false);
    const [reopenTarget, setReopenTarget] =
        useState<ReopenableReportTarget | null>(null);
    const [reopenDialogOpen, setReopenDialogOpen] = useState(false);

    const hasActiveFilters = Boolean(
        filters.property_id ||
        filters.period_month ||
        filters.period_year ||
        filters.status,
    );

    const applyFilters = (overrides: Partial<MonthlyReportFilters>) => {
        const next: MonthlyReportFilters = {
            ...filters,
            ...overrides,
        };

        const query: Record<string, string> = {};

        if (next.property_id) {
            query.property_id = next.property_id;
        }

        if (next.period_month) {
            query.period_month = next.period_month;
        }

        if (next.period_year) {
            query.period_year = next.period_year;
        }

        if (next.status) {
            query.status = next.status;
        }

        router.get(
            reportsIndex.url({ query }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const resetFilters = () => {
        router.get(
            reportsIndex.url(),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const openDeleteDialog = (report: MonthlyReportListItem) => {
        setDeleteTarget({
            id: report.id,
            propertyName: report.property.name,
            periodMonth: report.period_month,
            periodYear: report.period_year,
            statusLabel: report.status_label,
        });
        setDeleteDialogOpen(true);
    };

    const openFinalizeDialog = (report: MonthlyReportListItem) => {
        setFinalizeTarget({
            id: report.id,
            propertyName: report.property.name,
            periodMonth: report.period_month,
            periodYear: report.period_year,
            occupiedUnits: report.occupied_units,
            totalUnits: report.property.total_units,
            rentReceived: report.rent_received,
        });
        setFinalizeDialogOpen(true);
    };

    const openReopenDialog = (report: MonthlyReportListItem) => {
        setReopenTarget({
            id: report.id,
            propertyName: report.property.name,
            periodMonth: report.period_month,
            periodYear: report.period_year,
            statusLabel: report.status_label,
        });
        setReopenDialogOpen(true);
    };

    const navigateToPage = (url: string | null) => {
        if (!url) {
            return;
        }

        router.get(
            url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    return (
        <>
            <Head title="Laporan Bulanan" />

            <div className="mx-auto flex w-full max-w-[1184px] flex-1 flex-col gap-5 px-6 py-7 lg:px-8">
                {/* Page Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-2xl leading-[29px] font-bold tracking-tight text-foreground">
                            Laporan Bulanan
                        </h1>
                        <p className="text-[13px] leading-4 text-muted-foreground">
                            Urutan default Periode Laporan terbaru · Total{' '}
                            {summary.total_count} catatan ·{' '}
                            {summary.total_draft_count} laporan berstatus Draft
                        </p>
                    </div>

                    {auth.user.is_property_admin && (
                        <Button
                            asChild
                            data-test="create-report-button"
                            className="h-9 gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-white hover:bg-primary/90"
                        >
                            <Link href={reportsCreate()}>
                                <Plus className="size-4" aria-hidden="true" />
                                Buat Laporan Bulanan
                            </Link>
                        </Button>
                    )}
                </div>

                {/* Filter Bar Card */}
                <section
                    aria-label="Filter Laporan Bulanan"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5"
                >
                    <div className="flex flex-wrap items-center gap-2.5">
                        <Select
                            value={filters.property_id ?? ALL_VALUE}
                            onValueChange={(value) =>
                                applyFilters({
                                    property_id:
                                        value === ALL_VALUE ? null : value,
                                })
                            }
                        >
                            <SelectTrigger
                                aria-label="Filter Properti"
                                className="h-9 min-w-[180px] rounded-lg border-border bg-[var(--surface-2)] text-[13px] text-secondary-foreground"
                            >
                                <SelectValue placeholder="Semua Properti" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL_VALUE}>
                                    Semua Properti
                                </SelectItem>
                                {properties.map((property) => (
                                    <SelectItem
                                        key={property.id}
                                        value={String(property.id)}
                                    >
                                        {property.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={filters.period_month ?? ALL_VALUE}
                            onValueChange={(value) =>
                                applyFilters({
                                    period_month:
                                        value === ALL_VALUE ? null : value,
                                })
                            }
                        >
                            <SelectTrigger
                                aria-label="Filter Bulan"
                                className="h-9 min-w-[150px] rounded-lg border-border bg-[var(--surface-2)] text-[13px] text-secondary-foreground"
                            >
                                <SelectValue placeholder="Semua Bulan" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL_VALUE}>
                                    Semua Bulan
                                </SelectItem>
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
                            value={filters.period_year ?? ALL_VALUE}
                            onValueChange={(value) =>
                                applyFilters({
                                    period_year:
                                        value === ALL_VALUE ? null : value,
                                })
                            }
                        >
                            <SelectTrigger
                                aria-label="Filter Tahun"
                                className="h-9 min-w-[116px] rounded-lg border-border bg-[var(--surface-2)] text-[13px] text-secondary-foreground"
                            >
                                <SelectValue placeholder="Semua Tahun" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL_VALUE}>
                                    Semua Tahun
                                </SelectItem>
                                {available_years.map((year) => (
                                    <SelectItem key={year} value={String(year)}>
                                        {year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Status Pill Tabs */}
                        <div
                            role="tablist"
                            aria-label="Filter Status"
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-[var(--surface-2)] p-1"
                        >
                            <StatusPill
                                active={!filters.status}
                                onClick={() => applyFilters({ status: null })}
                                label="Semua"
                            />
                            <StatusPill
                                active={filters.status === 'draft'}
                                onClick={() =>
                                    applyFilters({ status: 'draft' })
                                }
                                label={`Draft (${summary.draft_count})`}
                            />
                            <StatusPill
                                active={filters.status === 'final'}
                                onClick={() =>
                                    applyFilters({ status: 'final' })
                                }
                                label={`Final (${summary.final_count})`}
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={resetFilters}
                        disabled={!hasActiveFilters}
                        className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-45"
                    >
                        Reset Filter
                    </button>
                </section>

                {/* Table Card */}
                <section className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] border-collapse text-left">
                            <thead>
                                <tr className="border-b border-border bg-[var(--surface-2)]/60">
                                    <th className="px-5 py-3 text-[11px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                                        Properti
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                                        Periode
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                                        Unit Terisi
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                                        Hunian
                                    </th>
                                    <th className="px-4 py-3 text-right text-[11px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                                        Sewa Diterima
                                    </th>
                                    <th className="px-4 py-3 text-right text-[11px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                                        Tunggakan
                                    </th>
                                    <th className="px-4 py-3 text-[11px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                                        Status
                                    </th>
                                    <th className="px-5 py-3 text-right text-[11px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {reports.data.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="px-6 py-14 text-center"
                                        >
                                            <div className="mx-auto flex max-w-sm flex-col items-center gap-2.5">
                                                <div className="flex size-11 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--subtle-foreground)]">
                                                    <FileText
                                                        className="size-5"
                                                        aria-hidden="true"
                                                    />
                                                </div>
                                                <p className="text-sm font-semibold text-foreground">
                                                    {hasActiveFilters
                                                        ? 'Tidak ada Laporan Bulanan yang cocok'
                                                        : 'Belum ada Laporan Bulanan'}
                                                </p>
                                                <p className="text-xs leading-[18px] text-muted-foreground">
                                                    {hasActiveFilters
                                                        ? 'Coba ubah atau reset filter Properti, Periode Laporan, atau status untuk melihat catatan lainnya.'
                                                        : auth.user
                                                                .is_property_admin
                                                          ? 'Mulai catat Laporan Bulanan pertama dengan menekan tombol Buat Laporan Bulanan.'
                                                          : 'Laporan Bulanan akan tampil di sini setelah dicatat oleh Admin Properti.'}
                                                </p>
                                                {hasActiveFilters && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        onClick={resetFilters}
                                                        className="mt-1 h-8 rounded-lg border-border bg-[var(--surface-2)] px-3 text-xs font-medium text-foreground"
                                                    >
                                                        Reset Filter
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    reports.data.map((report) => (
                                        <tr
                                            key={report.id}
                                            className="transition-colors hover:bg-[var(--surface-2)]/40"
                                        >
                                            <td className="px-5 py-3.5">
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-[13px] leading-4 font-semibold text-foreground">
                                                        {report.property.name}
                                                    </span>
                                                    <span className="text-[11px] leading-[14px] text-[var(--subtle-foreground)]">
                                                        {
                                                            report.property
                                                                .total_units
                                                        }{' '}
                                                        Unit ·{' '}
                                                        {report.creator.name}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-[13px] font-medium whitespace-nowrap text-secondary-foreground">
                                                {formatPeriod(
                                                    report.period_month,
                                                    report.period_year,
                                                    true,
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-[13px] whitespace-nowrap text-secondary-foreground tabular-nums">
                                                {report.occupied_units} /{' '}
                                                {report.property.total_units}
                                            </td>
                                            <td className="px-4 py-3.5 text-[13px] font-semibold whitespace-nowrap text-[var(--accent-cyan-light)] tabular-nums">
                                                {formatOccupancy(
                                                    report.occupied_units,
                                                    report.property.total_units,
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-[13px] font-semibold whitespace-nowrap text-foreground tabular-nums">
                                                {formatIdr(
                                                    report.rent_received,
                                                )}
                                            </td>
                                            <td
                                                className={cn(
                                                    'px-4 py-3.5 text-right text-[13px] font-medium whitespace-nowrap tabular-nums',
                                                    report.arrears > 0
                                                        ? 'text-[var(--danger-fg)]'
                                                        : 'text-[var(--success-fg)]',
                                                )}
                                            >
                                                {formatIdr(report.arrears)}
                                            </td>
                                            <td className="px-4 py-3.5 whitespace-nowrap">
                                                <ReportStatusBadge
                                                    status={report.status}
                                                    label={report.status_label}
                                                    showLockIcon
                                                />
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Link
                                                        href={reportsShow(
                                                            report.id,
                                                        )}
                                                        className="inline-flex h-7 items-center rounded-md border border-border bg-[var(--surface-2)] px-2.5 text-[11px] font-medium text-secondary-foreground transition-colors hover:border-[var(--border-strong)] hover:text-foreground"
                                                    >
                                                        Detail
                                                    </Link>

                                                    {report.can_edit && (
                                                        <Link
                                                            href={reportsEdit(
                                                                report.id,
                                                            )}
                                                            className="inline-flex h-7 items-center rounded-md border border-border bg-[var(--surface-2)] px-2.5 text-[11px] font-medium text-secondary-foreground transition-colors hover:border-[var(--border-strong)] hover:text-foreground"
                                                        >
                                                            Ubah
                                                        </Link>
                                                    )}

                                                    {report.can_finalize && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openFinalizeDialog(
                                                                    report,
                                                                )
                                                            }
                                                            data-test={`finalize-report-${report.id}`}
                                                            className="inline-flex h-7 items-center rounded-md border border-[var(--success)]/35 bg-[var(--success-tint)] px-2.5 text-[11px] font-semibold text-[var(--success-fg)] transition-colors hover:bg-[var(--success-tint)]/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                                        >
                                                            Finalisasi
                                                        </button>
                                                    )}

                                                    {report.can_reopen && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openReopenDialog(
                                                                    report,
                                                                )
                                                            }
                                                            data-test={`reopen-report-${report.id}`}
                                                            className="inline-flex h-7 items-center rounded-md border border-[var(--primary-border)] bg-[var(--primary-tint)] px-2.5 text-[11px] font-semibold text-[var(--primary-light)] transition-colors hover:bg-[var(--primary-tint)]/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                                        >
                                                            Buka Kembali
                                                        </button>
                                                    )}

                                                    {report.can_delete && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openDeleteDialog(
                                                                    report,
                                                                )
                                                            }
                                                            aria-label={`Hapus laporan ${report.property.name} ${formatPeriod(report.period_month, report.period_year)}`}
                                                            title="Hapus Laporan Draft"
                                                            data-test={`delete-report-${report.id}`}
                                                            className="inline-flex size-7 items-center justify-center rounded-md border border-[var(--danger-border)] bg-[var(--danger-tint)] text-[var(--danger-fg)] transition-colors hover:bg-[var(--danger-tint)]/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                                        >
                                                            <Trash2
                                                                className="size-3.5"
                                                                aria-hidden="true"
                                                            />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Table Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5">
                        <p className="text-xs text-[var(--subtle-foreground)]">
                            Menampilkan {reports.data.length} dari{' '}
                            {reports.total} Laporan Bulanan · Tidak ada fitur
                            ekspor Excel/PDF pada Fase Awal
                        </p>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() =>
                                    navigateToPage(reports.prev_page_url)
                                }
                                disabled={!reports.prev_page_url}
                                aria-label="Halaman sebelumnya"
                                className="inline-flex size-7 items-center justify-center rounded-md border border-border bg-[var(--surface-2)] text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ChevronLeft
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                            </button>

                            {reports.links.slice(1, -1).map((link, idx) => {
                                if (link.label === '...') {
                                    return (
                                        <span
                                            key={`ellipsis-${idx}`}
                                            aria-hidden="true"
                                            className="inline-flex h-7 min-w-7 items-center justify-center px-1 text-xs text-[var(--subtle-foreground)]"
                                        >
                                            …
                                        </span>
                                    );
                                }

                                return (
                                    <button
                                        key={link.label}
                                        type="button"
                                        onClick={() => navigateToPage(link.url)}
                                        disabled={!link.url && !link.active}
                                        aria-current={
                                            link.active ? 'page' : undefined
                                        }
                                        className={cn(
                                            'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors',
                                            link.active
                                                ? 'bg-primary text-white'
                                                : 'border border-border bg-[var(--surface-2)] text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40',
                                        )}
                                    >
                                        {link.label}
                                    </button>
                                );
                            })}

                            <button
                                type="button"
                                onClick={() =>
                                    navigateToPage(reports.next_page_url)
                                }
                                disabled={!reports.next_page_url}
                                aria-label="Halaman berikutnya"
                                className="inline-flex size-7 items-center justify-center rounded-md border border-border bg-[var(--surface-2)] text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <ChevronRight
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                            </button>
                        </div>
                    </div>
                </section>

                {/* Locking Rule Info Banner */}
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--primary-border)] bg-[var(--primary-tint)]/50 px-4 py-3 text-xs leading-[18px] text-muted-foreground">
                    <Lock
                        className="mt-0.5 size-4 shrink-0 text-[var(--primary-light)]"
                        aria-hidden="true"
                    />
                    <p>
                        <strong className="font-semibold text-foreground">
                            Aturan Penguncian:
                        </strong>{' '}
                        Laporan berstatus{' '}
                        <strong className="font-semibold text-[var(--success-fg)]">
                            Final
                        </strong>{' '}
                        terkunci dari perubahan maupun penghapusan langsung.{' '}
                        {auth.user.is_property_admin ? (
                            <>
                                Klik “Buka Kembali” untuk mengembalikan ke
                                status{' '}
                                <strong className="font-semibold text-[var(--warning-fg)]">
                                    Draft
                                </strong>{' '}
                                terlebih dahulu.
                            </>
                        ) : (
                            <>
                                Admin Properti harus mengembalikan laporan ke
                                status{' '}
                                <strong className="font-semibold text-[var(--warning-fg)]">
                                    Draft
                                </strong>{' '}
                                terlebih dahulu untuk melakukan koreksi.
                            </>
                        )}
                    </p>
                </div>
            </div>

            <FinalizeReportDialog
                target={finalizeTarget}
                open={finalizeDialogOpen}
                onOpenChange={setFinalizeDialogOpen}
                onFinalized={() => setFinalizeTarget(null)}
            />

            <ReopenReportDialog
                target={reopenTarget}
                open={reopenDialogOpen}
                onOpenChange={setReopenDialogOpen}
                onReopened={() => setReopenTarget(null)}
            />

            <DeleteReportDialog
                target={deleteTarget}
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                onDeleted={() => setDeleteTarget(null)}
            />
        </>
    );
}

function StatusPill({
    active,
    onClick,
    label,
}: {
    active: boolean;
    onClick: () => void;
    label: string;
}) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={active}
            onClick={onClick}
            className={cn(
                'h-7 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors',
                active
                    ? 'bg-primary text-white'
                    : 'text-muted-foreground hover:text-foreground',
            )}
        >
            {label}
        </button>
    );
}

ReportsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Laporan Bulanan',
            href: reportsIndex(),
        },
    ],
};
