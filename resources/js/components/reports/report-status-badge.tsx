import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ReportStatus } from '@/types';

type ReportStatusBadgeProps = {
    status: ReportStatus;
    label?: string;
    showLockIcon?: boolean;
    className?: string;
};

export function ReportStatusBadge({
    status,
    label,
    showLockIcon = false,
    className,
}: ReportStatusBadgeProps) {
    const isFinal = status === 'final';

    return (
        <span
            className={cn(
                'inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] leading-[13px] font-semibold',
                isFinal
                    ? 'bg-[var(--success-tint)] text-[var(--success-fg)]'
                    : 'bg-[var(--warning-tint)] text-[var(--warning-fg)]',
                className,
            )}
        >
            {isFinal && showLockIcon ? (
                <Lock className="size-3 shrink-0" aria-hidden="true" />
            ) : (
                <span
                    aria-hidden="true"
                    className={cn(
                        'size-1.5 shrink-0 rounded-full',
                        isFinal
                            ? 'bg-[var(--success-fg)]'
                            : 'bg-[var(--warning-fg)]',
                    )}
                />
            )}
            {label ?? (isFinal ? 'Final' : 'Draft')}
        </span>
    );
}

export function LockedReportBadge({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                'inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--primary-tint)] px-2.5 py-1 text-[11px] leading-[13px] font-semibold text-[var(--primary-light)]',
                className,
            )}
        >
            <Lock className="size-3 shrink-0" aria-hidden="true" />
            Terkunci
        </span>
    );
}
