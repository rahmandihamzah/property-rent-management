import { router } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { finalize } from '@/actions/App/Http/Controllers/MonthlyReportController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatIdr, formatPeriod } from '@/lib/formatters';

export type FinalizableReportTarget = {
    id: number;
    propertyName: string;
    periodMonth: number;
    periodYear: number;
    occupiedUnits: number;
    totalUnits: number;
    rentReceived: number;
};

type FinalizeReportDialogProps = {
    target: FinalizableReportTarget | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onFinalized?: () => void;
};

export function FinalizeReportDialog({
    target,
    open,
    onOpenChange,
    onFinalized,
}: FinalizeReportDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleConfirm = () => {
        if (!target || isSubmitting) {
            return;
        }

        setIsSubmitting(true);

        router.post(
            finalize.url(target.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    onOpenChange(false);
                    onFinalized?.();
                },
                onFinish: () => {
                    setIsSubmitting(false);
                },
            },
        );
    };

    const handleOpenChange = (nextOpen: boolean) => {
        if (isSubmitting) {
            return;
        }

        onOpenChange(nextOpen);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="gap-4 rounded-2xl border-border bg-card p-6 sm:max-w-[440px]">
                <div className="flex flex-col gap-3">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-[var(--success-tint)] text-[var(--success-fg)]">
                        <CheckCircle2 className="size-5" aria-hidden="true" />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <DialogTitle className="text-[17px] leading-[22px] font-bold text-foreground">
                            Finalisasi Laporan Bulanan?
                        </DialogTitle>
                        <DialogDescription className="text-[13px] leading-[19px] text-muted-foreground">
                            Setelah difinalisasi, laporan akan terkunci dari
                            perubahan maupun penghapusan langsung dan mulai
                            dihitung pada metrik utama Dashboard.
                        </DialogDescription>
                    </div>
                </div>

                {target && (
                    <div className="rounded-lg border border-border bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-4 font-medium text-secondary-foreground tabular-nums">
                        {target.propertyName} ·{' '}
                        {formatPeriod(target.periodMonth, target.periodYear)} ·{' '}
                        {target.occupiedUnits}/{target.totalUnits} Unit ·{' '}
                        {formatIdr(target.rentReceived)}
                    </div>
                )}

                <DialogFooter className="mt-1 gap-2 sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isSubmitting}
                        onClick={() => onOpenChange(false)}
                        className="h-9 rounded-lg border-border bg-[var(--surface-2)] px-4 text-[13px] font-medium text-foreground hover:bg-[var(--surface-3)]"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleConfirm}
                        data-test="confirm-finalize-report-button"
                        className="h-9 rounded-lg bg-[#047857] px-4 text-[13px] font-semibold text-white hover:bg-[#065f46] dark:bg-[var(--success)] dark:text-[#052e16] dark:hover:bg-[var(--success)]/90"
                    >
                        {isSubmitting ? 'Memfinalisasi...' : 'Ya, Finalisasi'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
