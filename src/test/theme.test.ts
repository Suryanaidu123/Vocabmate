import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  COLOR_SCHEME_STORAGE_KEY,
  applyColorSchemeMeta,
  computeToggledTheme,
  persistThemePreference,
  readStoredTheme,
} from '@/lib/theme';

function mockSystemDark(isDark: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    matches: query === '(prefers-color-scheme: dark)' ? isDark : false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
}

describe('theme utilities', () => {
  beforeEach(() => {
    window.localStorage.clear();
    applyColorSchemeMeta('system');
    vi.restoreAllMocks();
  });

  it('defaults to system when nothing is stored', () => {
    expect(readStoredTheme()).toBe('system');
    expect(
      document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')?.content,
    ).toBe('light dark');
  });

  it('persists explicit light and dark overrides and removes storage on system', () => {
    persistThemePreference('dark');
    expect(window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)).toBe('dark');
    expect(readStoredTheme()).toBe('dark');
    expect(
      document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')?.content,
    ).toBe('dark');

    persistThemePreference('system');
    expect(window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)).toBeNull();
    expect(
      document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')?.content,
    ).toBe('light dark');
  });

  it('follows the 2-state toggle contract: overrides when diverging, reverts when matching OS', () => {
    mockSystemDark(false);
    expect(computeToggledTheme('system')).toBe('dark');
    expect(computeToggledTheme('dark')).toBe('system');

    mockSystemDark(true);
    expect(computeToggledTheme('system')).toBe('light');
    expect(computeToggledTheme('light')).toBe('system');
  });
});

