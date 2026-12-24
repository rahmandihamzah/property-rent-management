import { Link, usePage } from '@inertiajs/react';
import { Moon, Sun } from 'lucide-react';
import { Fragment } from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useAppearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { edit as editProfile } from '@/routes/profile';
import type { Auth, BreadcrumbItem as BreadcrumbItemType } from '@/types';

type PageProps = {
    auth: Auth;
};

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { auth } = usePage<PageProps>().props;
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const getInitials = useInitials();

    const toggleAppearance = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
    };

    return (
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-6">
            <div className="flex min-w-0 items-center gap-3">
                <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
                <nav
                    aria-label="Breadcrumb"
                    className="flex min-w-0 items-center gap-2 text-[13px]"
                >
                    <span className="truncate text-[var(--subtle-foreground)]">
                        Teduh Properti
                    </span>
                    {breadcrumbs.map((item, index) => {
                        const isLast = index === breadcrumbs.length - 1;

                        return (
                            <Fragment key={index}>
                                <span
                                    aria-hidden="true"
                                    className="text-[var(--subtle-foreground)]"
                                >
                                    /
                                </span>
                                {isLast || !item.href ? (
                                    <span className="truncate font-medium text-foreground">
                                        {item.title}
                                    </span>
                                ) : (
                                    <Link
                                        href={item.href}
                                        className="truncate text-[var(--subtle-foreground)] transition-colors hover:text-foreground"
                                    >
                                        {item.title}
                                    </Link>
                                )}
                            </Fragment>
                        );
                    })}
                </nav>
            </div>

            <div className="flex shrink-0 items-center gap-3">
                <span
                    className={cn(
                        'hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex',
                        auth.user.is_property_admin
                            ? 'bg-[var(--primary-tint)] text-[var(--primary-light)]'
                            : 'bg-[var(--accent-cyan-tint)] text-[var(--accent-cyan-light)]',
                    )}
                >
                    <span
                        aria-hidden="true"
                        className={cn(
                            'size-1.5 rounded-full',
                            auth.user.is_property_admin
                                ? 'bg-[var(--primary-light)]'
                                : 'bg-[var(--accent-cyan)]',
                        )}
                    />
                    {auth.user.role_label}
                </span>

                <button
                    type="button"
                    onClick={toggleAppearance}
                    aria-label={
                        resolvedAppearance === 'dark'
                            ? 'Ganti ke Mode Terang'
                            : 'Ganti ke Mode Gelap'
                    }
                    title={
                        resolvedAppearance === 'dark'
                            ? 'Ganti ke Mode Terang'
                            : 'Ganti ke Mode Gelap'
                    }
                    className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-[var(--surface-2)] text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    {resolvedAppearance === 'dark' ? (
                        <Sun className="size-[15px]" />
                    ) : (
                        <Moon className="size-[15px]" />
                    )}
                </button>

                <Link
                    href={editProfile()}
                    prefetch
                    aria-label="Pengaturan Profil"
                    title={auth.user.name}
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-[var(--accent-cyan)] text-[11px] font-bold text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    {getInitials(auth.user.name)}
                </Link>
            </div>
        </header>
    );
}
