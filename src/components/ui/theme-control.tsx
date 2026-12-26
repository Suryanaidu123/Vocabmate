import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  computeToggledTheme,
  getResolvedTheme,
  getSystemTheme,
} from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import type { ThemePreference } from '@/types/app';

function useSystemThemeValue(): 'light' | 'dark' {
  const [system, setSystem] = useState<'light' | 'dark'>(() => getSystemTheme());

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystem(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return system;
}

export function ThemeQuickToggle() {
  const { t } = useTranslation();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  useSystemThemeValue();

  const resolved = getResolvedTheme(theme);
  const label = resolved === 'dark' ? t('app.switchToLight') : t('app.switchToDark');

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => setTheme(computeToggledTheme(theme))}
      className="h-8 w-8"
    >
      {resolved === 'dark' ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </Button>
  );
}

export function ThemePreferenceSelector() {
  const { t } = useTranslation();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);

  const options: {
    value: ThemePreference;
    label: string;
    icon: typeof Monitor;
  }[] = [
    { value: 'system', label: t('settings.themeSystem'), icon: Monitor },
    { value: 'light', label: t('settings.themeLight'), icon: Sun },
    { value: 'dark', label: t('settings.themeDark'), icon: Moon },
  ];

  return (
    <div
      role="radiogroup"
      aria-label={t('settings.themeTitle')}
      className="grid grid-cols-1 gap-2 sm:grid-cols-3"
    >
      {options.map(({ value, label, icon: Icon }) => {
        const selected = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(value)}
            className={cn(
              'flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer',
              selected
                ? 'border-primary bg-primary-soft text-foreground'
                : 'border-border bg-surface text-foreground-secondary hover:border-border-strong hover:text-foreground',
            )}
          >
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                selected ? 'text-primary' : 'text-foreground-muted',
              )}
              aria-hidden="true"
            />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
