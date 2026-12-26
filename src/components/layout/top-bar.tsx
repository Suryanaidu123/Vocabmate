import { useEffect, useState } from 'react';
import { Globe, Settings, UserCircle2 } from 'lucide-react';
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
  const [userLabel, setUserLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      setUserLabel(
        (u?.user_metadata?.full_name as string | undefined)?.trim() ||
          u?.email?.split('@')[0] ||
          null,
      );
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user;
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
      : pathname === '/sentences'
        ? t('sentences.title')
        : pathname === '/verbs'
          ? t('verbs.title')
          : pathname === '/auth'
            ? 'Profile'
            : pathname === '/settings'
              ? t('app.settings')
              : t('app.name');

  return (
    <header className="vm-glass sticky top-0 z-30 flex min-h-[3.65rem] shrink-0 items-center justify-between gap-2 border-b border-border/80 px-4 pt-[env(safe-area-inset-top)] lg:h-[var(--topbar-height)] lg:px-7">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link to="/" className="shrink-0 lg:hidden">
          <BrandLogo compact />
        </Link>
        <span className="truncate font-display text-[1rem] font-semibold tracking-tight text-foreground">
          {title}
        </span>
      </div>

      {/* Ultra-clean controls: only language + theme on mobile; Account/Settings on desktop */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div className="relative inline-flex items-center">
          <Globe
            className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-primary"
            aria-hidden="true"
          />
          <select
            aria-label={t('app.interfaceLanguage')}
            value={uiLanguage}
            onChange={(e) => setUiLanguage(e.target.value as UiLanguage)}
            className="h-9 rounded-full border border-border bg-surface ps-7 pe-2.5 text-xs font-semibold text-foreground transition-colors hover:border-border-strong cursor-pointer"
          >
            <option value="en">EN</option>
            <option value="te">తెలుగు</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>

        <ThemeQuickToggle />

        <Link
          to="/auth"
          aria-label={userLabel ? 'Account' : 'Sign in'}
          title={userLabel ?? 'Sign in / Register'}
          className="hidden h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted lg:inline-flex"
        >
          <UserCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="max-w-[8rem] truncate">{userLabel ?? 'Sign in'}</span>
        </Link>

        <Link
          to="/settings"
          aria-label={t('app.settings')}
          title={t('app.settings')}
          className="hidden h-9 w-9 items-center justify-center rounded-full text-foreground-secondary transition-colors hover:bg-surface-muted hover:text-foreground lg:inline-flex"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
