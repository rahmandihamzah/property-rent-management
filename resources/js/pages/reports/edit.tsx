import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { ReportForm } from '@/components/reports/report-form';
import { Button } from '@/components/ui/button';
import { formatPeriod } from '@/lib/formatters';
import { index as reportsIndex, show as reportsShow } from '@/routes/reports';
import type {
    ExistingPeriod,
    MonthlyReportFormValues,
    PropertySummary,
} from '@/types';

type ReportsEditProps = {
    report: MonthlyReportFormValues;
    properties: PropertySummary[];
    existing_periods: ExistingPeriod[];
};

export default function ReportsEdit({
    report,
    properties,
    existing_periods,
}: ReportsEditProps) {
    const propertyName =
        properties.find((property) => property.id === report.property_id)
            ?.name ?? 'Properti';

    return (
        <>
            <Head title={`Ubah Laporan — ${propertyName}`} />

            <div className="mx-auto flex w-full max-w-[1184px] flex-1 flex-col gap-5 px-6 py-7 lg:px-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-2xl leading-[29px] font-bold tracking-tight text-foreground">
                            Ubah Laporan Bulanan
                        </h1>
                        <p className="text-[13px] leading-4 text-muted-foreground">
                            {propertyName} —{' '}
                            {formatPeriod(
                                report.period_month,
                                report.period_year,
                            )}{' '}
                            · Status saat ini: {report.status_label}
                        </p>
                    </div>

                    <Button
                        asChild
                        variant="outline"
                        className="h-9 gap-1.5 rounded-lg border-border bg-[var(--surface-2)] px-3.5 text-[13px] font-medium text-foreground hover:bg-[var(--surface-3)]"
                    >
                        <Link href={reportsShow(report.id)}>
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            Kembali ke Detail
                        </Link>
                    </Button>
                </div>

                <ReportForm
                    mode="edit"
                    report={report}
                    properties={properties}
                    existingPeriods={existing_periods}
                />
            </div>
        </>
    );
}

ReportsEdit.layout = {
    breadcrumbs: [
        {
            title: 'Laporan Bulanan',
            href: reportsIndex(),
        },
        {
            title: 'Ubah Laporan Bulanan',
            href: '#',
        },
    ],
};
