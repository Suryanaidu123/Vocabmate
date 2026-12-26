import { useEffect, useState } from 'react';
import { Globe, LineChart, Settings, UserCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/brand-logo';
import { ThemeQuickToggle } from '@/components/ui/theme-control';
import { NAV_ITEMS } from '@/config/navigation';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/stores/useAppStore';
import type { UiLanguage } from '@/types/app';

export function TopBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const setUiLanguage = useAppStore((s) => s.setUiLanguage);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userLabel, setUserLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      setUserEmail(u?.email ?? null);
      setUserLabel(
        (u?.user_metadata?.full_name as string | undefined)?.trim() ||
          u?.email?.split('@')[0] ||
          null,
      );
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user;
      setUserEmail(u?.email ?? null);
      setUserLabel(
        (u?.user_metadata?.full_name as string | undefined)?.trim() ||
          u?.email?.split('@')[0] ||
          null,
      );
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const matched = NAV_ITEMS.find((item) =>
    item.path === '/' ? pathname === '/' : pathname.startsWith(item.path),
  );
  const title = matched
    ? t(matched.labelKey)
    : pathname === '/daily-words'
      ? t('dailyWords.title')
      : pathname === '/auth'
        ? 'Account'
        : pathname === '/settings'
          ? t('app.settings')
          : t('app.name');

  return (
    <header className="vm-glass sticky top-0 z-30 flex h-[var(--topbar-height)] shrink-0 items-center justify-between gap-3 border-b border-border px-4 lg:px-7">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link to="/" className="lg:hidden">
          <BrandLogo compact />
        </Link>
        <span className="truncate font-display text-sm font-semibold tracking-tight text-foreground sm:text-[0.98rem]">
          {title}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative inline-flex items-center">
          <Globe
            className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-primary"
            aria-hidden="true"
          />
          <select
            aria-label={t('app.interfaceLanguage')}
            value={uiLanguage}
            onChange={(e) => setUiLanguage(e.target.value as UiLanguage)}
            className="h-8.5 rounded-lg border border-border bg-surface/90 ps-7 pe-2 text-xs font-semibold text-foreground transition-colors hover:border-border-strong cursor-pointer"
          >
            <option value="en">EN</option>
            <option value="te">తెలుగు</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>

        <ThemeQuickToggle />

        <Link
          to="/auth"
          aria-label={userEmail ? 'Account' : 'Sign in'}
          title={userEmail ?? 'Sign in / Register'}
          className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted"
        >
          <UserCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="hidden max-w-[8rem] truncate sm:inline">
            {userLabel ?? 'Sign in'}
          </span>
        </Link>

        <Link
          to="/progress"
          aria-label={t('nav.progress')}
          title={t('nav.progress')}
          className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg text-foreground-secondary transition-all hover:bg-surface-muted hover:text-foreground active:scale-95 lg:hidden"
        >
          <LineChart className="h-4 w-4" aria-hidden="true" />
        </Link>

        <Link
          to="/settings"
          aria-label={t('app.settings')}
          title={t('app.settings')}
          className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg text-foreground-secondary transition-all hover:bg-surface-muted hover:text-foreground active:scale-95"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
