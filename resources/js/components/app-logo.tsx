import AppLogoIcon from '@/components/app-logo-icon';
import { cn } from '@/lib/utils';

type AppLogoProps = {
    size?: 'sm' | 'lg';
    showSubtitle?: boolean;
    className?: string;
};

export default function AppLogo({
    size = 'sm',
    showSubtitle = true,
    className,
}: AppLogoProps) {
    const isLarge = size === 'lg';

    return (
        <div className={cn('flex items-center gap-3', className)}>
            <div
                className={cn(
                    'relative flex shrink-0 items-center justify-center bg-primary text-primary-foreground',
                    isLarge ? 'size-10 rounded-[10px]' : 'size-8 rounded-lg',
                )}
            >
                <AppLogoIcon
                    className={isLarge ? 'size-[22px]' : 'size-[18px]'}
                />
                <span
                    aria-hidden="true"
                    className={cn(
                        'absolute size-[5px] rounded-full bg-[var(--accent-cyan)]',
                        isLarge ? 'top-[5px] right-[5px]' : 'top-1 right-1',
                    )}
                />
            </div>
            <div className="grid flex-1 text-left group-data-[collapsible=icon]:hidden">
                <span
                    className={cn(
                        'truncate font-bold tracking-tight text-foreground',
                        isLarge
                            ? 'text-xl leading-6'
                            : 'text-[15px] leading-[18px]',
                    )}
                >
                    Teduh Properti
                </span>
                {showSubtitle && !isLarge && (
                    <span className="truncate text-[11px] leading-[13px] text-[var(--subtle-foreground)]">
                        Property Rent Management
                    </span>
                )}
            </div>
        </div>
    );
}
