import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { ReportForm } from '@/components/reports/report-form';
import { Button } from '@/components/ui/button';
import {
    create as reportsCreate,
    index as reportsIndex,
} from '@/routes/reports';
import type { ExistingPeriod, PropertySummary } from '@/types';

type ReportsCreateProps = {
    properties: PropertySummary[];
    existing_periods: ExistingPeriod[];
    default_month: number;
    default_year: number;
};

export default function ReportsCreate({
    properties,
    existing_periods,
    default_month,
    default_year,
}: ReportsCreateProps) {
    return (
        <>
            <Head title="Buat Laporan Bulanan" />

            <div className="mx-auto flex w-full max-w-[1184px] flex-1 flex-col gap-5 px-6 py-7 lg:px-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-2xl leading-[29px] font-bold tracking-tight text-foreground">
                            Buat Laporan Bulanan Baru
                        </h1>
                        <p className="text-[13px] leading-4 text-muted-foreground">
                            Laporan baru otomatis disimpan dengan status Draft
                            dan belum memengaruhi metrik utama Dashboard.
                        </p>
                    </div>

                    <Button
                        asChild
                        variant="outline"
                        className="h-9 gap-1.5 rounded-lg border-border bg-[var(--surface-2)] px-3.5 text-[13px] font-medium text-foreground hover:bg-[var(--surface-3)]"
                    >
                        <Link href={reportsIndex()}>
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            Kembali ke Daftar
                        </Link>
                    </Button>
                </div>

                <ReportForm
                    mode="create"
                    properties={properties}
                    existingPeriods={existing_periods}
                    defaultMonth={default_month}
                    defaultYear={default_year}
                />
            </div>
        </>
    );
}

ReportsCreate.layout = {
    breadcrumbs: [
        {
            title: 'Laporan Bulanan',
            href: reportsIndex(),
        },
        {
            title: 'Buat Laporan Bulanan',
            href: reportsCreate(),
        },
    ],
};
