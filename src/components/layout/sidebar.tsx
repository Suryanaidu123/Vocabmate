import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/brand-logo';
import { NavList } from '@/components/layout/nav-list';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

export function Sidebar() {
  const { t } = useTranslation();
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebarCollapsed);

  return (
    <aside
      aria-label="Desktop navigation"
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-e border-border bg-surface transition-[inline-size] duration-200 lg:flex',
        collapsed ? 'w-[4.25rem]' : 'w-[var(--sidebar-width)]',
      )}
    >
      <div
        className={cn(
          'flex h-[var(--topbar-height)] shrink-0 items-center border-b border-border px-4',
          collapsed && 'justify-center px-2',
        )}
      >
        <Link to="/" className="rounded-md focus-visible:outline-offset-4">
          <BrandLogo compact={collapsed} />
        </Link>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2.5 py-4">
        <NavList collapsed={collapsed} />
      </nav>

      <div className="border-t border-border p-2.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          aria-label={collapsed ? t('app.expandSidebar') : t('app.collapseSidebar')}
          className={cn('w-full text-xs', collapsed ? 'justify-center px-0' : 'justify-start')}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('app.collapseSidebar')}</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}
