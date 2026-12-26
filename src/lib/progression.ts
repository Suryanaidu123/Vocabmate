import { ROADMAP_LEVELS } from '@/data/roadmapCurriculum';
import type { CefrLevel, LessonProgressRecord } from '@/types/domain';
import type {
  ExamAttemptRecord,
  RoadmapLesson,
  RoadmapLevel,
  RoadmapModule,
  SkillTag,
} from '@/types/roadmap';

export const LESSON_PASS_THRESHOLD = 70;
export const EXAM_PASS_THRESHOLD = 80;

export interface ProgressionState {
  completedLessonIds: Set<string>;
  passedExamLevels: Set<CefrLevel>;
  bestLessonScores: Map<string, number>;
  bestExamScores: Map<CefrLevel, number>;
}

export function buildProgressionState(
  lessonProgress: LessonProgressRecord[],
  examAttempts: ExamAttemptRecord[],
): ProgressionState {
  const completedLessonIds = new Set<string>();
  const bestLessonScores = new Map<string, number>();

  for (const row of lessonProgress) {
    if (row.scorePercent !== undefined) {
      bestLessonScores.set(
        row.lessonId,
        Math.max(bestLessonScores.get(row.lessonId) ?? 0, row.scorePercent),
      );
    }
    if (row.completed && (row.scorePercent ?? 0) >= LESSON_PASS_THRESHOLD) {
      completedLessonIds.add(row.lessonId);
    }
  }

  const passedExamLevels = new Set<CefrLevel>();
  const bestExamScores = new Map<CefrLevel, number>();

  for (const attempt of examAttempts) {
    bestExamScores.set(
      attempt.level,
      Math.max(bestExamScores.get(attempt.level) ?? 0, attempt.scorePercent),
    );
    if (attempt.passed && attempt.scorePercent >= EXAM_PASS_THRESHOLD) {
      passedExamLevels.add(attempt.level);
    }
  }

  return {
    completedLessonIds,
    passedExamLevels,
    bestLessonScores,
    bestExamScores,
  };
}

export function isLevelUnlocked(
  levelCode: CefrLevel,
  state: ProgressionState,
): boolean {
  const idx = ROADMAP_LEVELS.findIndex((l) => l.code === levelCode);
  if (idx <= 0) return idx === 0; // A1 is always unlocked
  const previous = ROADMAP_LEVELS[idx - 1];
  return state.passedExamLevels.has(previous.code);
}

export function isModuleComplete(
  mod: RoadmapModule,
  state: ProgressionState,
): boolean {
  return mod.lessons.every((lesson) => state.completedLessonIds.has(lesson.id));
}

export function isModuleUnlocked(
  level: RoadmapLevel,
  moduleIndex: number,
  state: ProgressionState,
): boolean {
  if (!isLevelUnlocked(level.code, state)) return false;
  if (moduleIndex === 0) return true;
  const previousModule = level.modules[moduleIndex - 1];
  return isModuleComplete(previousModule, state);
}

export function isLessonUnlocked(
  level: RoadmapLevel,
  moduleIndex: number,
  lessonIndex: number,
  state: ProgressionState,
): boolean {
  if (!isModuleUnlocked(level, moduleIndex, state)) return false;
  if (lessonIndex === 0) return true;
  const prevLesson = level.modules[moduleIndex].lessons[lessonIndex - 1];
  return state.completedLessonIds.has(prevLesson.id);
}

export function isExamUnlocked(
  level: RoadmapLevel,
  state: ProgressionState,
): boolean {
  if (!isLevelUnlocked(level.code, state)) return false;
  return level.modules.every((mod) => isModuleComplete(mod, state));
}

export function findLessonLocation(lessonId: string): {
  level: RoadmapLevel;
  module: RoadmapModule;
  moduleIndex: number;
  lesson: RoadmapLesson;
  lessonIndex: number;
} | null {
  for (const level of ROADMAP_LEVELS) {
    for (let mi = 0; mi < level.modules.length; mi++) {
      const mod = level.modules[mi];
      for (let li = 0; li < mod.lessons.length; li++) {
        if (mod.lessons[li].id === lessonId) {
          return { level, module: mod, moduleIndex: mi, lesson: mod.lessons[li], lessonIndex: li };
        }
      }
    }
  }
  return null;
}

export type NextStep =
  | { kind: 'lesson'; level: RoadmapLevel; module: RoadmapModule; lesson: RoadmapLesson }
  | { kind: 'exam'; level: RoadmapLevel }
  | { kind: 'all_complete' };

export function getNextStep(state: ProgressionState): NextStep {
  for (const level of ROADMAP_LEVELS) {
    if (!isLevelUnlocked(level.code, state)) continue;
    for (const mod of level.modules) {
      for (const lesson of mod.lessons) {
        if (!state.completedLessonIds.has(lesson.id)) {
          return { kind: 'lesson', level, module: mod, lesson };
        }
      }
    }
    if (!state.passedExamLevels.has(level.code)) {
      return { kind: 'exam', level };
    }
  }
  return { kind: 'all_complete' };
}

export function getCurrentLevel(state: ProgressionState): RoadmapLevel {
  const next = getNextStep(state);
  if (next.kind === 'all_complete') {
    return ROADMAP_LEVELS[ROADMAP_LEVELS.length - 1];
  }
  return next.level;
}

export function getLevelStats(level: RoadmapLevel, state: ProgressionState) {
  const totalLessons = level.modules.reduce((sum, m) => sum + m.lessons.length, 0);
  const completedLessons = level.modules.reduce(
    (sum, m) => sum + m.lessons.filter((l) => state.completedLessonIds.has(l.id)).length,
    0,
  );
  const totalModules = level.modules.length;
  const completedModules = level.modules.filter((m) => isModuleComplete(m, state)).length;
  const examUnlocked = isExamUnlocked(level, state);
  const examPassed = state.passedExamLevels.has(level.code);
  const bestExamScore = state.bestExamScores.get(level.code);
  const percentComplete =
    totalLessons === 0
      ? 0
      : Math.round(
          ((completedLessons + (examPassed ? 1 : 0)) / (totalLessons + 1)) * 100,
        );

  return {
    totalLessons,
    completedLessons,
    totalModules,
    completedModules,
    examUnlocked,
    examPassed,
    bestExamScore,
    percentComplete,
  };
}

export function getOverallRoadmapStats(state: ProgressionState) {
  const totalLessons = ROADMAP_LEVELS.reduce(
    (s, l) => s + l.modules.reduce((ms, m) => ms + m.lessons.length, 0),
    0,
  );
  const totalModules = ROADMAP_LEVELS.reduce((s, l) => s + l.modules.length, 0);
  const completedLessons = state.completedLessonIds.size;
  const completedModules = ROADMAP_LEVELS.reduce(
    (s, l) => s + l.modules.filter((m) => isModuleComplete(m, state)).length,
    0,
  );
  const percentComplete =
    totalLessons === 0
      ? 0
      : Math.round(
          ((completedLessons + state.passedExamLevels.size) /
            (totalLessons + ROADMAP_LEVELS.length)) *
            100,
        );

  return {
    totalLessons,
    completedLessons,
    totalModules,
    completedModules,
    passedLevels: state.passedExamLevels.size,
    totalLevels: ROADMAP_LEVELS.length,
    percentComplete,
  };
}

export function getSkillProgress(state: ProgressionState): Record<SkillTag, number> {
  const totals: Record<SkillTag, number> = {
    speaking: 0,
    listening: 0,
    reading: 0,
    writing: 0,
  };
  const done: Record<SkillTag, number> = {
    speaking: 0,
    listening: 0,
    reading: 0,
    writing: 0,
  };

  for (const level of ROADMAP_LEVELS) {
    for (const mod of level.modules) {
      for (const lesson of mod.lessons) {
        for (const skill of lesson.skills) {
          totals[skill] += 1;
          if (state.completedLessonIds.has(lesson.id)) {
            done[skill] += 1;
          }
        }
      }
    }
  }

  return {
    speaking: totals.speaking ? Math.round((done.speaking / totals.speaking) * 100) : 0,
    listening: totals.listening ? Math.round((done.listening / totals.listening) * 100) : 0,
    reading: totals.reading ? Math.round((done.reading / totals.reading) * 100) : 0,
    writing: totals.writing ? Math.round((done.writing / totals.writing) * 100) : 0,
  };
}

export function getUnlockedExercises(state: ProgressionState) {
  return ROADMAP_LEVELS.filter((level) => isLevelUnlocked(level.code, state)).flatMap(
    (level) =>
      level.modules.flatMap((mod) =>
        mod.lessons.flatMap((lesson) => [
          ...lesson.independentExercises,
          ...lesson.assessment,
        ]),
      ),
  );
}

