import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent
                variant="sidebar"
                className="relative min-w-0 overflow-x-clip bg-background"
            >
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-36 left-1/3 h-[420px] w-[720px] -translate-x-1/2 rounded-full"
                    style={{
                        background:
                            'radial-gradient(ellipse at center, rgba(124, 58, 237, 0.086) 0%, rgba(0, 0, 0, 0) 70%)',
                    }}
                />
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                <div className="relative z-10 flex flex-1 flex-col">
                    {children}
                </div>
            </AppContent>
        </AppShell>
    );
}
