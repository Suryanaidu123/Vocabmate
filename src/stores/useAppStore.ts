import { create } from 'zustand';
import { changeUiLanguage, readStoredUiLanguage } from '@/lib/i18n';
import {
  applyColorSchemeMeta,
  persistThemePreference,
  readStoredTheme,
} from '@/lib/theme';
import type { LearningLanguage, ThemePreference, UiLanguage } from '@/types/app';
import type { CefrLevel } from '@/types/domain';

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'vocabmate.sidebar-collapsed';
const PREFS_STORAGE_KEY = 'vocabmate.learning-prefs';

interface LearningPrefs {
  /** Independent from website interface language! Controls lesson/dictionary explanations. */
  learningLanguage: LearningLanguage;
  dailyGoalMinutes: number;
  currentLevel: CefrLevel;
  autoSaveHistory: boolean;
  notificationsEnabled: boolean;
}

const DEFAULT_LEARNING_PREFS: LearningPrefs = {
  learningLanguage: 'en',
  dailyGoalMinutes: 15,
  currentLevel: 'A1',
  autoSaveHistory: true,
  notificationsEnabled: false,
};

function readStoredLearningPrefs(): LearningPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_LEARNING_PREFS;
    const parsed = JSON.parse(raw) as Partial<LearningPrefs>;
    return {
      learningLanguage:
        parsed.learningLanguage === 'en' ||
        parsed.learningLanguage === 'te' ||
        parsed.learningLanguage === 'hi'
          ? parsed.learningLanguage
          : DEFAULT_LEARNING_PREFS.learningLanguage,
      dailyGoalMinutes:
        typeof parsed.dailyGoalMinutes === 'number' &&
        parsed.dailyGoalMinutes >= 5 &&
        parsed.dailyGoalMinutes <= 240
          ? parsed.dailyGoalMinutes
          : DEFAULT_LEARNING_PREFS.dailyGoalMinutes,
      currentLevel: parsed.currentLevel ?? DEFAULT_LEARNING_PREFS.currentLevel,
      autoSaveHistory:
        typeof parsed.autoSaveHistory === 'boolean'
          ? parsed.autoSaveHistory
          : DEFAULT_LEARNING_PREFS.autoSaveHistory,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean'
          ? parsed.notificationsEnabled
          : DEFAULT_LEARNING_PREFS.notificationsEnabled,
    };
  } catch {
    return DEFAULT_LEARNING_PREFS;
  }
}

function saveLearningPrefs(prefs: LearningPrefs): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage access errors
  }
}

function readStoredSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

interface AppState extends LearningPrefs {
  theme: ThemePreference;
  uiLanguage: UiLanguage;
  sidebarCollapsed: boolean;
  setTheme: (theme: ThemePreference) => void;
  syncThemeFromStorage: (theme: ThemePreference) => void;
  setUiLanguage: (language: UiLanguage) => void;
  toggleSidebarCollapsed: () => void;
  updateLearningPrefs: (patch: Partial<LearningPrefs>) => void;
}

const initialPrefs =
  typeof window !== 'undefined' ? readStoredLearningPrefs() : DEFAULT_LEARNING_PREFS;

export const useAppStore = create<AppState>((set) => ({
  theme: typeof window !== 'undefined' ? readStoredTheme() : 'system',
  uiLanguage: typeof window !== 'undefined' ? readStoredUiLanguage() : 'en',
  sidebarCollapsed:
    typeof window !== 'undefined' ? readStoredSidebarCollapsed() : false,
  ...initialPrefs,

  setTheme: (theme) => {
    persistThemePreference(theme);
    set({ theme });
  },

  syncThemeFromStorage: (theme) => {
    applyColorSchemeMeta(theme);
    set({ theme });
  },

  setUiLanguage: (uiLanguage) => {
    changeUiLanguage(uiLanguage);
    set({ uiLanguage });
  },

  toggleSidebarCollapsed: () =>
    set((state) => {
      const next = !state.sidebarCollapsed;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return { sidebarCollapsed: next };
    }),

  updateLearningPrefs: (patch) =>
    set((state) => {
      const nextPrefs: LearningPrefs = {
        learningLanguage: patch.learningLanguage ?? state.learningLanguage,
        dailyGoalMinutes: patch.dailyGoalMinutes ?? state.dailyGoalMinutes,
        currentLevel: patch.currentLevel ?? state.currentLevel,
        autoSaveHistory: patch.autoSaveHistory ?? state.autoSaveHistory,
        notificationsEnabled:
          patch.notificationsEnabled ?? state.notificationsEnabled,
      };
      saveLearningPrefs(nextPrefs);
      return nextPrefs;
    }),
}));
