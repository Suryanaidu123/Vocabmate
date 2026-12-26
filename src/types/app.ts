import type { LucideIcon } from 'lucide-react';

export type ThemePreference = 'system' | 'light' | 'dark';

export type UiLanguage = 'en' | 'te' | 'hi';

export type LearningLanguage = 'en' | 'te' | 'hi';

export type NavGroupId = 'main' | 'learning' | 'skills' | 'myLearning' | 'account';

export interface NavItemConfig {
  id: string;
  path: string;
  group: NavGroupId;
  icon: LucideIcon;
  labelKey: string;
  showInBottomNav?: boolean;
}

export interface NavGroupConfig {
  id: NavGroupId;
  labelKey: string;
}
