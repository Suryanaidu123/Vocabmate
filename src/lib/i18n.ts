import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@/locales/en/translation.json';
import hi from '@/locales/hi/translation.json';
import te from '@/locales/te/translation.json';
import type { UiLanguage } from '@/types/app';

export const UI_LANGUAGE_STORAGE_KEY = 'vocabmate.ui-language';

export function readStoredUiLanguage(): UiLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const value = window.localStorage.getItem(UI_LANGUAGE_STORAGE_KEY);
    if (value === 'en' || value === 'te' || value === 'hi') {
      return value;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

const initialLanguage = readStoredUiLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    te: { translation: te },
    hi: { translation: hi },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
  returnEmptyString: false,
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLanguage;
}

export function changeUiLanguage(lang: UiLanguage): void {
  try {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
  void i18n.changeLanguage(lang);
}

export default i18n;

