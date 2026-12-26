import { LEVEL_A1, LEVEL_A2 } from '@/data/roadmapA1A2';
import { LEVEL_B1, LEVEL_B2 } from '@/data/roadmapB1B2';
import { LEVEL_C1, LEVEL_C2 } from '@/data/roadmapC1C2';
import type { RoadmapLevel } from '@/types/roadmap';

export const ROADMAP_LEVELS: RoadmapLevel[] = [
  LEVEL_A1,
  LEVEL_A2,
  LEVEL_B1,
  LEVEL_B2,
  LEVEL_C1,
  LEVEL_C2,
];

export const TOTAL_ROADMAP_LESSONS = ROADMAP_LEVELS.reduce(
  (sum, lvl) => sum + lvl.modules.reduce((ms, m) => ms + m.lessons.length, 0),
  0,
);

export const TOTAL_ROADMAP_MODULES = ROADMAP_LEVELS.reduce(
  (sum, lvl) => sum + lvl.modules.length,
  0,
);

