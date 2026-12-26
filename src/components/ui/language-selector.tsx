import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import type { LearningLanguage, UiLanguage } from '@/types/app';

const LANGUAGES: { code: UiLanguage; nativeLabel: string; key: string }[] = [
  { code: 'en', nativeLabel: 'English', key: 'common.english' },
  { code: 'te', nativeLabel: 'తెలుగు', key: 'common.telugu' },
  { code: 'hi', nativeLabel: 'हिन्दी', key: 'common.hindi' },
];

export function LanguagePreferenceSelector() {
  const { t } = useTranslation();
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const setUiLanguage = useAppStore((s) => s.setUiLanguage);

  return (
    <div
      role="radiogroup"
      aria-label={t('settings.uiLangTitle')}
      className="grid grid-cols-1 gap-2 sm:grid-cols-3"
    >
      {LANGUAGES.map(({ code, nativeLabel, key }) => {
        const selected = uiLanguage === code;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setUiLanguage(code)}
            className={cn(
              'flex flex-col rounded-md border px-3.5 py-2.5 text-left transition-colors cursor-pointer',
              selected
                ? 'border-primary bg-primary-soft text-foreground'
                : 'border-border bg-surface text-foreground-secondary hover:border-border-strong hover:text-foreground',
            )}
          >
            <span lang={code} className="text-sm font-semibold text-foreground">
              {nativeLabel}
            </span>
            <span className="text-xs text-foreground-muted">{t(key)}</span>
          </button>
        );
      })}
    </div>
  );
}

export function LearningLanguageSelector() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);
  const updateLearningPrefs = useAppStore((s) => s.updateLearningPrefs);

  return (
    <div
      role="radiogroup"
      aria-label={t('settings.explLangTitle')}
      className="grid grid-cols-1 gap-2 sm:grid-cols-3"
    >
      {LANGUAGES.map(({ code, nativeLabel, key }) => {
        const selected = learningLanguage === code;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() =>
              updateLearningPrefs({ learningLanguage: code as LearningLanguage })
            }
            className={cn(
              'flex flex-col rounded-md border px-3.5 py-2.5 text-left transition-colors cursor-pointer',
              selected
                ? 'border-accent-border bg-accent-soft text-foreground'
                : 'border-border bg-surface text-foreground-secondary hover:border-border-strong hover:text-foreground',
            )}
          >
            <span lang={code} className="text-sm font-semibold text-foreground">
              {nativeLabel}
            </span>
            <span className="text-xs text-foreground-muted">{t(key)}</span>
          </button>
        );
      })}
    </div>
  );
}
