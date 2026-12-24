import { router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { destroy } from '@/actions/App/Http/Controllers/MonthlyReportController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatPeriod } from '@/lib/formatters';

export type DeletableReportTarget = {
    id: number;
    propertyName: string;
    periodMonth: number;
    periodYear: number;
    statusLabel: string;
};

type DeleteReportDialogProps = {
    target: DeletableReportTarget | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onDeleted?: () => void;
};

export function DeleteReportDialog({
    target,
    open,
    onOpenChange,
    onDeleted,
}: DeleteReportDialogProps) {
    const [isDeleting, setIsDeleting] = useState(false);

    const handleConfirm = () => {
        if (!target || isDeleting) {
            return;
        }

        setIsDeleting(true);

        router.delete(destroy.url(target.id), {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                onDeleted?.();
            },
            onFinish: () => {
                setIsDeleting(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="gap-4 rounded-2xl border-border bg-card p-6 sm:max-w-[440px]">
                <div className="flex flex-col gap-3">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-[var(--danger-tint)] text-[var(--danger-fg)]">
                        <Trash2 className="size-5" aria-hidden="true" />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <DialogTitle className="text-[17px] leading-[22px] font-bold text-foreground">
                            Hapus Laporan Draft?
                        </DialogTitle>
                        <DialogDescription className="text-[13px] leading-[19px] text-muted-foreground">
                            Tindakan ini akan menghapus Laporan Bulanan
                            berstatus Draft secara permanen dan tidak dapat
                            dibatalkan.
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
                        disabled={isDeleting}
                        onClick={() => onOpenChange(false)}
                        className="h-9 rounded-lg border-border bg-[var(--surface-2)] px-4 text-[13px] font-medium text-foreground hover:bg-[var(--surface-3)]"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        disabled={isDeleting}
                        onClick={handleConfirm}
                        data-test="confirm-delete-report-button"
                        className="h-9 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-tint)] px-4 text-[13px] font-semibold text-[var(--danger-fg)] hover:bg-[var(--danger-tint)]/80"
                    >
                        {isDeleting ? 'Menghapus...' : 'Hapus Permanen'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
