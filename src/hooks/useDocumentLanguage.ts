import { useEffect } from 'react';
import { useAppStore } from '@/stores/useAppStore';

export function useDocumentLanguage(): void {
  const uiLanguage = useAppStore((s) => s.uiLanguage);

  useEffect(() => {
    document.documentElement.lang = uiLanguage;
  }, [uiLanguage]);
}

