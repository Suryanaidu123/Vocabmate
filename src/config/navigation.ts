import {
  Languages,
  LayoutDashboard,
  LineChart,
  Map,
  MessageSquareHeart,
  Settings,
  Target,
} from 'lucide-react';
import type { NavItemConfig } from '@/types/app';

/**
 * Strictly 7 clean primary navigation items:
 * Dashboard, Learning Roadmap, Speak with AI, Translation, Practice, My Progress, Settings.
 * Verb Forms, Modal Verbs, Sentence Builder, and Daily Words live cleanly inside Learning Roadmap.
 */
export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    path: '/',
    group: 'main',
    icon: LayoutDashboard,
    labelKey: 'nav.dashboard',
    showInBottomNav: true,
  },
  {
    id: 'roadmap',
    path: '/roadmap',
    group: 'main',
    icon: Map,
    labelKey: 'nav.roadmap',
    showInBottomNav: true,
  },
  {
    id: 'speak',
    path: '/speak',
    group: 'main',
    icon: MessageSquareHeart,
    labelKey: 'nav.speak',
    showInBottomNav: true,
  },
  {
    id: 'translate',
    path: '/translate',
    group: 'main',
    icon: Languages,
    labelKey: 'nav.translation',
    showInBottomNav: true,
  },
  {
    id: 'practice',
    path: '/practice',
    group: 'main',
    icon: Target,
    labelKey: 'nav.practice',
    showInBottomNav: true,
  },
  {
    id: 'progress',
    path: '/progress',
    group: 'main',
    icon: LineChart,
    labelKey: 'nav.progress',
    showInBottomNav: false,
  },
  {
    id: 'settings',
    path: '/settings',
    group: 'main',
    icon: Settings,
    labelKey: 'app.settings',
    showInBottomNav: false,
  },
];

export const BOTTOM_NAV_ITEMS = NAV_ITEMS.filter((item) => item.showInBottomNav);
export const NAV_GROUPS = [{ id: 'main' as const, labelKey: 'nav.menu' }];
