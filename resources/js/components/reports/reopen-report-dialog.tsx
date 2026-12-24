import { router } from '@inertiajs/react';
import { LockOpen } from 'lucide-react';
import { useState } from 'react';
import { reopen } from '@/actions/App/Http/Controllers/MonthlyReportController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatPeriod } from '@/lib/formatters';

export type ReopenableReportTarget = {
    id: number;
    propertyName: string;
    periodMonth: number;
    periodYear: number;
    statusLabel: string;
};

type ReopenReportDialogProps = {
    target: ReopenableReportTarget | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onReopened?: () => void;
};

export function ReopenReportDialog({
    target,
    open,
    onOpenChange,
    onReopened,
}: ReopenReportDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleConfirm = () => {
        if (!target || isSubmitting) {
            return;
        }

        setIsSubmitting(true);

        router.post(
            reopen.url(target.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    onOpenChange(false);
                    onReopened?.();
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
                    <div className="flex size-11 items-center justify-center rounded-xl bg-[var(--warning-tint)] text-[var(--warning-fg)]">
                        <LockOpen className="size-5" aria-hidden="true" />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <DialogTitle className="text-[17px] leading-[22px] font-bold text-foreground">
                            Buka Kembali ke Draft?
                        </DialogTitle>
                        <DialogDescription className="text-[13px] leading-[19px] text-muted-foreground">
                            Laporan akan dibuka untuk koreksi, stempel waktu
                            Difinalisasi pada akan dikosongkan, dan angkanya
                            dikeluarkan sementara dari metrik Dashboard.
                        </DialogDescription>
                    </div>
                </div>

                {target && (
                    <div className="rounded-lg border border-border bg-[var(--surface-2)] px-3.5 py-2.5 text-xs leading-4 font-medium text-secondary-foreground">
                        {target.propertyName} ·{' '}
                        {formatPeriod(target.periodMonth, target.periodYear)} ·
                        Status saat ini: {target.statusLabel}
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
                        data-test="confirm-reopen-report-button"
                        className="h-9 rounded-lg bg-primary px-4 text-[13px] font-semibold text-white hover:bg-primary/90"
                    >
                        {isSubmitting ? 'Membuka...' : 'Ya, Buka Kembali'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
