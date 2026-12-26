import { describe, expect, it } from 'vitest';
import { ROADMAP_LEVELS, TOTAL_ROADMAP_LESSONS, TOTAL_ROADMAP_MODULES } from '@/data/roadmapCurriculum';
import {
  buildProgressionState,
  getOverallRoadmapStats,
  getSkillProgress,
  isExamUnlocked,
  isLessonUnlocked,
  isLevelUnlocked,
  isModuleUnlocked,
} from '@/lib/progression';
import type { LessonProgressRecord } from '@/types/domain';
import type { ExamAttemptRecord } from '@/types/roadmap';

describe('strict sequential CEFR progression engine', () => {
  it('ships complete A1–C2 curriculum with 18 modules and 36 lessons', () => {
    expect(ROADMAP_LEVELS.map((l) => l.code)).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
    expect(TOTAL_ROADMAP_MODULES).toBe(18);
    expect(TOTAL_ROADMAP_LESSONS).toBe(36);
  });

  it('starts with only A1 lesson 1 unlocked and A2–C2 locked', () => {
    const state = buildProgressionState([], []);
    const a1 = ROADMAP_LEVELS[0];

    expect(isLevelUnlocked('A1', state)).toBe(true);
    expect(isLevelUnlocked('A2', state)).toBe(false);
    expect(isLevelUnlocked('C2', state)).toBe(false);
    expect(isLessonUnlocked(a1, 0, 0, state)).toBe(true);
    expect(isLessonUnlocked(a1, 0, 1, state)).toBe(false);
    expect(isModuleUnlocked(a1, 1, state)).toBe(false);
    expect(isExamUnlocked(a1, state)).toBe(false);
  });

  it('unlocks lessons sequentially only after passing >= 70%', () => {
    const failedLesson1: LessonProgressRecord = {
      lessonId: 'a1-l1',
      level: 'A1',
      title: 'Alphabet Sounds & Basic Pronunciation',
      completed: false,
      scorePercent: 50,
      attempts: 1,
      lastStudiedAt: Date.now(),
    };
    const sFail = buildProgressionState([failedLesson1], []);
    const a1 = ROADMAP_LEVELS[0];
    expect(isLessonUnlocked(a1, 0, 1, sFail)).toBe(false);

    const passedLesson1: LessonProgressRecord = {
      ...failedLesson1,
      completed: true,
      scorePercent: 100,
    };
    const sPass = buildProgressionState([passedLesson1], []);
    expect(isLessonUnlocked(a1, 0, 1, sPass)).toBe(true);
    expect(isModuleUnlocked(a1, 1, sPass)).toBe(false);
  });

  it('requires all A1 lessons + exam >= 80% before unlocking A2', () => {
    const a1 = ROADMAP_LEVELS[0];
    const allA1Lessons: LessonProgressRecord[] = a1.modules.flatMap((m) =>
      m.lessons.map((l) => ({
        lessonId: l.id,
        level: 'A1' as const,
        title: l.title,
        completed: true,
        scorePercent: 85,
        attempts: 1,
        lastStudiedAt: Date.now(),
      })),
    );

    const failedExam: ExamAttemptRecord = {
      id: 'ex-fail',
      level: 'A1',
      scorePercent: 60,
      correctCount: 3,
      totalQuestions: 5,
      passed: false,
      weakTopics: ['Prepositions'],
      timestamp: Date.now(),
    };

    const sBeforePass = buildProgressionState(allA1Lessons, [failedExam]);
    expect(isExamUnlocked(a1, sBeforePass)).toBe(true);
    expect(isLevelUnlocked('A2', sBeforePass)).toBe(false);

    const passedExam: ExamAttemptRecord = {
      id: 'ex-pass',
      level: 'A1',
      scorePercent: 80,
      correctCount: 4,
      totalQuestions: 5,
      passed: true,
      weakTopics: [],
      timestamp: Date.now() + 1000,
    };

    const sPassed = buildProgressionState(allA1Lessons, [failedExam, passedExam]);
    expect(isLevelUnlocked('A2', sPassed)).toBe(true);
    expect(isLevelUnlocked('B1', sPassed)).toBe(false);
    expect(getOverallRoadmapStats(sPassed).passedLevels).toBe(1);
    expect(getSkillProgress(sPassed).speaking).toBeGreaterThan(0);
  });
});

