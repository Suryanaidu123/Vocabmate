import { useEffect } from 'react';
import {
  COLOR_SCHEME_STORAGE_KEY,
  readStoredTheme,
  applyColorSchemeMeta,
} from '@/lib/theme';
import { useAppStore } from '@/stores/useAppStore';

export function useThemeSync(): void {
  const theme = useAppStore((s) => s.theme);
  const syncThemeFromStorage = useAppStore((s) => s.syncThemeFromStorage);

  useEffect(() => {
    applyColorSchemeMeta(theme);
  }, [theme]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === COLOR_SCHEME_STORAGE_KEY || event.key === null) {
        syncThemeFromStorage(readStoredTheme());
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [syncThemeFromStorage]);
}

