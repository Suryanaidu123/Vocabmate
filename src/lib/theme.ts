import type { ThemePreference } from '@/types/app';

export const COLOR_SCHEME_STORAGE_KEY = 'vocabmate.color-scheme';

export function readStoredTheme(): ThemePreference {
  try {
    const value = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    if (value === 'light' || value === 'dark') {
      return value;
    }
  } catch {
    // Ignore storage access errors (private browsing / blocked site data)
  }
  return 'system';
}

export function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getResolvedTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') {
    return preference;
  }
  return getSystemTheme();
}

export function applyColorSchemeMeta(preference: ThemePreference): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) return;
  meta.content = preference === 'system' ? 'light dark' : preference;
}

export function persistThemePreference(preference: ThemePreference): void {
  try {
    if (preference === 'system') {
      window.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, preference);
    }
  } catch {
    // Theme still applies to <meta> even when storage is unavailable
  }
  applyColorSchemeMeta(preference);
}

/**
 * Two-state quick toggle algorithm:
 * - Target = opposite of the currently rendered scheme.
 * - If target differs from the current OS preference, store it explicitly.
 * - If target matches the current OS preference, remove stored value so it follows OS again.
 */
export function computeToggledTheme(currentPreference: ThemePreference): ThemePreference {
  const rendered = getResolvedTheme(currentPreference);
  const target: 'light' | 'dark' = rendered === 'dark' ? 'light' : 'dark';
  const system = getSystemTheme();
  return target === system ? 'system' : target;
}

