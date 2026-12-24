import { Head, Link, setLayoutProps } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    Building2,
    CheckCircle2,
    Info,
    Lock,
    LockOpen,
    Pencil,
    PieChart,
    Trash2,
    User,
    UserPen,
    Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DeleteReportDialog } from '@/components/reports/delete-report-dialog';
import { FinalizeReportDialog } from '@/components/reports/finalize-report-dialog';
import { ReopenReportDialog } from '@/components/reports/reopen-report-dialog';
import {
    LockedReportBadge,
    ReportStatusBadge,
} from '@/components/reports/report-status-badge';
import { Button } from '@/components/ui/button';
import {
    formatIdr,
    formatOccupancy,
    formatPeriod,
    formatWibDateTime,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { edit as reportsEdit, index as reportsIndex } from '@/routes/reports';
import type { MonthlyReportDetail } from '@/types';

type ReportsShowProps = {
    report: MonthlyReportDetail;
};

export default function ReportsShow({ report }: ReportsShowProps) {
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [finalizeDialogOpen, setFinalizeDialogOpen] = useState(false);
    const [reopenDialogOpen, setReopenDialogOpen] = useState(false);

    const periodLabel = formatPeriod(report.period_month, report.period_year);
    const shortPeriodLabel = formatPeriod(
        report.period_month,
        report.period_year,
        true,
    );

    useEffect(() => {
        setLayoutProps({
            breadcrumbs: [
                {
                    title: 'Laporan Bulanan',
                    href: reportsIndex(),
                },
                {
                    title: `${report.property.name} — ${shortPeriodLabel}`,
                },
            ],
        });
    }, [report.property.name, shortPeriodLabel]);
    const totalBill = report.rent_received + report.arrears;
    const vacantUnits = Math.max(
        0,
        report.property.total_units - report.occupied_units,
    );
    const isFinal = report.status === 'final';

    const createdAtFormatted = formatWibDateTime(report.created_at);
    const updatedAtFormatted = formatWibDateTime(report.updated_at);
    const finalizedAtFormatted = formatWibDateTime(report.finalized_at);

    return (
        <>
            <Head title={`${report.property.name} — ${periodLabel}`} />

            <div className="mx-auto flex w-full max-w-[1184px] flex-1 flex-col gap-5 px-6 py-7 lg:px-8">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-2xl leading-[29px] font-bold tracking-tight text-foreground">
                                {report.property.name} — {periodLabel}
                            </h1>
                            <ReportStatusBadge
                                status={report.status}
                                label={report.status_label}
                            />
                            {isFinal && <LockedReportBadge />}
                        </div>
                        <p className="text-[13px] leading-4 text-muted-foreground">
                            Laporan Bulanan · Kapasitas {report.property.name}:{' '}
                            {report.property.total_units} Unit
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            asChild
                            variant="outline"
                            className="h-9 gap-1.5 rounded-lg border-border bg-[var(--surface-2)] px-3.5 text-[13px] font-medium text-foreground hover:bg-[var(--surface-3)]"
                        >
                            <Link href={reportsIndex()}>
                                <ArrowLeft
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Kembali
                            </Link>
                        </Button>

                        {report.can_edit && (
                            <Button
                                asChild
                                className="h-9 gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-white hover:bg-primary/90"
                            >
                                <Link href={reportsEdit(report.id)}>
                                    <Pencil
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                    Ubah
                                </Link>
                            </Button>
                        )}

                        {report.can_finalize && (
                            <Button
                                type="button"
                                onClick={() => setFinalizeDialogOpen(true)}
                                data-test="show-finalize-report-button"
                                className="h-9 gap-1.5 rounded-lg bg-[#047857] px-4 text-[13px] font-semibold text-white hover:bg-[#065f46] dark:bg-[var(--success)] dark:text-[#052e16] dark:hover:bg-[var(--success)]/90"
                            >
                                <CheckCircle2
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Finalisasi Laporan
                            </Button>
                        )}

                        {report.can_reopen && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setReopenDialogOpen(true)}
                                data-test="show-reopen-report-button"
                                className="h-9 gap-1.5 rounded-lg border-[var(--primary-border)] bg-[var(--primary-tint)] px-3.5 text-[13px] font-semibold text-[var(--primary-light)] hover:bg-[var(--primary-tint)]/80"
                            >
                                <LockOpen
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Buka Kembali ke Draft
                            </Button>
                        )}

                        {report.can_delete && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDeleteDialogOpen(true)}
                                data-test="show-delete-report-button"
                                className="h-9 gap-1.5 rounded-lg border-[var(--danger-border)] bg-[var(--danger-tint)] px-3.5 text-[13px] font-medium text-[var(--danger-fg)] hover:bg-[var(--danger-tint)]/80"
                            >
                                <Trash2
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                Hapus Draft
                            </Button>
                        )}
                    </div>
                </div>

                {/* Status Notice Banner */}
                {isFinal ? (
                    <div className="flex items-start gap-3 rounded-xl border border-[var(--primary-border)] bg-[var(--primary-tint)]/60 px-4 py-3 text-[13px] leading-[19px] text-secondary-foreground">
                        <Lock
                            className="mt-0.5 size-4 shrink-0 text-[var(--primary-light)]"
                            aria-hidden="true"
                        />
                        <p>
                            Laporan Bulanan ini berstatus{' '}
                            <strong className="font-semibold text-foreground">
                                Final
                            </strong>{' '}
                            dan terkunci. Tombol ubah dan hapus dinonaktifkan.
                            Untuk mengoreksi data, Admin Properti harus
                            mengembalikan laporan ke status Draft (stempel waktu
                            Difinalisasi pada akan dikosongkan).
                        </p>
                    </div>
                ) : (
                    <div className="flex items-start gap-3 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning-tint)] px-4 py-3 text-[13px] leading-[19px] text-secondary-foreground">
                        <Info
                            className="mt-0.5 size-4 shrink-0 text-[var(--warning-fg)]"
                            aria-hidden="true"
                        />
                        <p>
                            Laporan Bulanan ini berstatus{' '}
                            <strong className="font-semibold text-[var(--warning-fg)]">
                                Draft
                            </strong>
                            . Data masih dapat diubah atau dihapus oleh Admin
                            Properti dan belum dihitung dalam metrik utama
                            Dashboard.
                        </p>
                    </div>
                )}

                {/* KPI Grid */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <KpiCard
                        icon={Building2}
                        iconClassName="bg-[var(--primary-tint)] text-[var(--primary-light)]"
                        label="Unit Terisi"
                        value={`${report.occupied_units} / ${report.property.total_units} Unit`}
                        sub={`${vacantUnits} Unit sedang kosong`}
                    />
                    <KpiCard
                        icon={PieChart}
                        iconClassName="bg-[var(--accent-cyan-tint)] text-[var(--accent-cyan-light)]"
                        label="Tingkat Hunian"
                        value={formatOccupancy(
                            report.occupied_units,
                            report.property.total_units,
                        )}
                        sub="Rasio Unit Terisi / Total Unit"
                    />
                    <KpiCard
                        icon={Wallet}
                        iconClassName="bg-[var(--success-tint)] text-[var(--success-fg)]"
                        label="Sewa Diterima"
                        value={formatIdr(report.rent_received)}
                        sub="Pembayaran masuk periode ini"
                    />
                    <KpiCard
                        icon={AlertCircle}
                        iconClassName="bg-[var(--danger-tint)] text-[var(--danger-fg)]"
                        label="Tunggakan"
                        value={formatIdr(report.arrears)}
                        sub="Tagihan belum dibayar periode ini"
                    />
                </div>

                {/* Bottom Grid: Detail & Audit Metadata */}
                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                    {/* Rincian & Catatan */}
                    <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6">
                        <h2 className="text-[15px] leading-[18px] font-semibold text-foreground">
                            Rincian &amp; Catatan Laporan
                        </h2>

                        <dl className="flex flex-col divide-y divide-border text-[13px]">
                            <DetailRow
                                label="Properti"
                                value={report.property.name}
                            />
                            <DetailRow
                                label="Total Unit"
                                value={`${report.property.total_units} Unit`}
                            />
                            <DetailRow
                                label="Periode Laporan"
                                value={periodLabel}
                            />
                            <DetailRow
                                label="Status Laporan"
                                value={
                                    isFinal
                                        ? 'Final (Dihitung dalam Dashboard Ringkasan)'
                                        : 'Draft (Belum dihitung dalam Dashboard Ringkasan)'
                                }
                            />
                            <DetailRow
                                label="Total Tagihan Periode Ini"
                                value={formatIdr(totalBill)}
                                numeric
                            />
                        </dl>

                        <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-[var(--surface-2)] p-4">
                            <span className="text-[11px] font-semibold tracking-wide text-[var(--subtle-foreground)] uppercase">
                                Catatan dari Penjaga Properti
                            </span>
                            <p className="text-[13px] leading-5 whitespace-pre-wrap text-secondary-foreground">
                                {report.notes && report.notes.trim() !== ''
                                    ? report.notes
                                    : 'Tidak ada catatan tambahan pada Laporan Bulanan ini.'}
                            </p>
                        </div>
                    </section>

                    {/* Metadata Audit */}
                    <aside className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
                        <h2 className="text-[15px] leading-[18px] font-semibold text-foreground">
                            Metadata Audit
                        </h2>

                        <div className="flex flex-col gap-3">
                            <AuditCard
                                icon={User}
                                iconClassName="bg-[var(--primary-tint)] text-[var(--primary-light)]"
                                label="Dibuat oleh"
                                value={report.creator.name}
                                sub={
                                    createdAtFormatted
                                        ? `${report.creator.role_label} · ${createdAtFormatted}`
                                        : report.creator.role_label
                                }
                            />
                            <AuditCard
                                icon={UserPen}
                                iconClassName="bg-[var(--accent-cyan-tint)] text-[var(--accent-cyan-light)]"
                                label="Terakhir diubah oleh"
                                value={report.updater.name}
                                sub={
                                    updatedAtFormatted
                                        ? `${report.updater.role_label} · ${updatedAtFormatted}`
                                        : report.updater.role_label
                                }
                            />
                            <AuditCard
                                icon={CheckCircle2}
                                iconClassName={
                                    finalizedAtFormatted
                                        ? 'bg-[var(--success-tint)] text-[var(--success-fg)]'
                                        : 'bg-[var(--surface-3)] text-[var(--subtle-foreground)]'
                                }
                                label="Difinalisasi pada"
                                value={finalizedAtFormatted ?? '—'}
                                sub={
                                    finalizedAtFormatted
                                        ? 'Dikosongkan jika dibuka kembali ke Draft'
                                        : 'Belum difinalisasi (status Draft)'
                                }
                            />
                        </div>
                    </aside>
                </div>
            </div>

            {report.can_finalize && (
                <FinalizeReportDialog
                    target={{
                        id: report.id,
                        propertyName: report.property.name,
                        periodMonth: report.period_month,
                        periodYear: report.period_year,
                        occupiedUnits: report.occupied_units,
                        totalUnits: report.property.total_units,
                        rentReceived: report.rent_received,
                    }}
                    open={finalizeDialogOpen}
                    onOpenChange={setFinalizeDialogOpen}
                />
            )}

            {report.can_reopen && (
                <ReopenReportDialog
                    target={{
                        id: report.id,
                        propertyName: report.property.name,
                        periodMonth: report.period_month,
                        periodYear: report.period_year,
                        statusLabel: report.status_label,
                    }}
                    open={reopenDialogOpen}
                    onOpenChange={setReopenDialogOpen}
                />
            )}

            {report.can_delete && (
                <DeleteReportDialog
                    target={{
                        id: report.id,
                        propertyName: report.property.name,
                        periodMonth: report.period_month,
                        periodYear: report.period_year,
                        statusLabel: report.status_label,
                    }}
                    open={deleteDialogOpen}
                    onOpenChange={setDeleteDialogOpen}
                />
            )}
        </>
    );
}

function KpiCard({
    icon: Icon,
    iconClassName,
    label,
    value,
    sub,
}: {
    icon: LucideIcon;
    iconClassName: string;
    label: string;
    value: string;
    sub: string;
}) {
    return (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
            <div
                className={cn(
                    'flex size-9 items-center justify-center rounded-lg',
                    iconClassName,
                )}
            >
                <Icon className="size-[18px]" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-[var(--subtle-foreground)]">
                    {label}
                </span>
                <span className="text-[22px] leading-[27px] font-bold tracking-tight text-foreground tabular-nums">
                    {value}
                </span>
                <span className="text-[11px] leading-[14px] text-muted-foreground">
                    {sub}
                </span>
            </div>
        </div>
    );
}

function DetailRow({
    label,
    value,
    numeric = false,
}: {
    label: string;
    value: string;
    numeric?: boolean;
}) {
    return (
        <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd
                className={cn(
                    'text-right font-semibold text-foreground',
                    numeric && 'tabular-nums',
                )}
            >
                {value}
            </dd>
        </div>
    );
}

function AuditCard({
    icon: Icon,
    iconClassName,
    label,
    value,
    sub,
}: {
    icon: LucideIcon;
    iconClassName: string;
    label: string;
    value: string;
    sub: string;
}) {
    return (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-[var(--surface-2)] p-3.5">
            <div
                className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-lg',
                    iconClassName,
                )}
            >
                <Icon className="size-4" aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[11px] text-[var(--subtle-foreground)]">
                    {label}
                </span>
                <span className="truncate text-[13px] leading-4 font-semibold text-foreground">
                    {value}
                </span>
                <span className="text-[11px] leading-[15px] text-muted-foreground">
                    {sub}
                </span>
            </div>
        </div>
    );
}

ReportsShow.layout = {
    breadcrumbs: [
        {
            title: 'Laporan Bulanan',
            href: reportsIndex(),
        },
        {
            title: 'Detail Laporan Bulanan',
        },
    ],
};
