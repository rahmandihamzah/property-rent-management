import { Link, usePage } from '@inertiajs/react';
import { FileText, LayoutGrid, LogOut, Settings } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useInitials } from '@/hooks/use-initials';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { cn } from '@/lib/utils';
import { dashboard, logout } from '@/routes';
import { edit as editProfile } from '@/routes/profile';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export function AppSidebar() {
    const { auth } = usePage<PageProps>().props;
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const getInitials = useInitials();
    const cleanup = useMobileNavigation();

    const isDashboardActive = isCurrentUrl(dashboard());
    const isSettingsActive = isCurrentOrParentUrl('/settings');

    return (
        <Sidebar
            collapsible="icon"
            className="border-r border-sidebar-border bg-sidebar"
        >
            <SidebarHeader className="h-[68px] justify-center border-b border-sidebar-border px-5 py-[18px] group-data-[collapsible=icon]:px-2">
                <Link
                    href={dashboard()}
                    prefetch
                    onClick={cleanup}
                    className="flex items-center outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <AppLogo />
                </Link>
            </SidebarHeader>

            <SidebarContent className="gap-5 px-3 py-[18px] group-data-[collapsible=icon]:px-2">
                <SidebarGroup className="p-0">
                    <SidebarGroupLabel className="h-auto px-3 pt-0 pb-1 text-[10px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                        UTAMA
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu className="gap-1">
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={isDashboardActive}
                                    tooltip="Dashboard"
                                    className={cn(
                                        'relative h-10 gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors',
                                        isDashboardActive
                                            ? 'bg-[var(--primary-tint)] text-foreground hover:bg-[var(--primary-tint)] hover:text-foreground'
                                            : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                                    )}
                                >
                                    <Link
                                        href={dashboard()}
                                        prefetch
                                        onClick={cleanup}
                                    >
                                        {isDashboardActive && (
                                            <span
                                                aria-hidden="true"
                                                className="h-5 w-[3px] shrink-0 rounded-full bg-primary group-data-[collapsible=icon]:hidden"
                                            />
                                        )}
                                        <LayoutGrid
                                            className={cn(
                                                'size-[18px] shrink-0',
                                                isDashboardActive
                                                    ? 'text-[var(--primary-light)]'
                                                    : 'text-[var(--subtle-foreground)]',
                                            )}
                                        />
                                        <span>Dashboard</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>

                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    disabled
                                    tooltip="Laporan Bulanan (Segera hadir)"
                                    title="Segera hadir"
                                    className="h-10 cursor-not-allowed gap-2.5 rounded-lg px-3 text-sm font-medium text-muted-foreground opacity-60 hover:bg-transparent hover:text-muted-foreground"
                                >
                                    <FileText className="size-[18px] shrink-0 text-[var(--subtle-foreground)]" />
                                    <span>Laporan Bulanan</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>

                <SidebarGroup className="p-0">
                    <SidebarGroupLabel className="h-auto px-3 pt-0 pb-1 text-[10px] font-semibold tracking-wider text-[var(--subtle-foreground)] uppercase">
                        AKUN
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu className="gap-1">
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    isActive={isSettingsActive}
                                    tooltip="Pengaturan Profil"
                                    className={cn(
                                        'relative h-10 gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors',
                                        isSettingsActive
                                            ? 'bg-[var(--primary-tint)] text-foreground hover:bg-[var(--primary-tint)] hover:text-foreground'
                                            : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                                    )}
                                >
                                    <Link
                                        href={editProfile()}
                                        prefetch
                                        onClick={cleanup}
                                    >
                                        {isSettingsActive && (
                                            <span
                                                aria-hidden="true"
                                                className="h-5 w-[3px] shrink-0 rounded-full bg-primary group-data-[collapsible=icon]:hidden"
                                            />
                                        )}
                                        <Settings
                                            className={cn(
                                                'size-[18px] shrink-0',
                                                isSettingsActive
                                                    ? 'text-[var(--primary-light)]'
                                                    : 'text-[var(--subtle-foreground)]',
                                            )}
                                        />
                                        <span>Pengaturan Profil</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border p-3.5 group-data-[collapsible=icon]:p-2">
                <div className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center">
                    <div className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#7C3AED] to-[#06B6D4] text-xs font-bold text-white">
                        {getInitials(auth.user.name)}
                    </div>
                    <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                        <p className="truncate text-[13px] leading-4 font-semibold text-foreground">
                            {auth.user.name}
                        </p>
                        <p className="truncate text-[11px] leading-[13px] text-[var(--subtle-foreground)]">
                            {auth.user.role_label}
                        </p>
                    </div>
                    <Link
                        href={logout()}
                        method="post"
                        as="button"
                        type="button"
                        onClick={cleanup}
                        aria-label="Keluar"
                        title="Keluar"
                        data-test="logout-button"
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-[var(--subtle-foreground)] transition-colors group-data-[collapsible=icon]:hidden hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <LogOut className="size-4" />
                    </Link>
                </div>
            </SidebarFooter>
        </Sidebar>
    );
}
