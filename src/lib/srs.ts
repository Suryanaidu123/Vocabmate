import type { ReviewStage, SavedWordRecord } from '@/types/domain';

export type ReviewQuality = 1 | 3 | 4 | 5; // Again | Hard | Good | Easy

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * SM-2 inspired spaced repetition scheduler.
 * Maps review results into New, Learning, Review, and Mastered stages.
 */
export function scheduleNextReview(
  word: SavedWordRecord,
  quality: ReviewQuality,
  now = Date.now(),
): SavedWordRecord {
  let repetitions = word.repetitions;
  let intervalDays = word.intervalDays;
  let easeFactor = word.easeFactor;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = quality === 5 ? 6 : 4;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number(
      (
        easeFactor +
        (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
      ).toFixed(2),
    ),
  );

  let stage: ReviewStage = 'learning';
  if (repetitions === 0) {
    stage = 'learning';
  } else if (repetitions >= 4 && intervalDays >= 21) {
    stage = 'mastered';
  } else if (repetitions >= 2) {
    stage = 'review';
  }

  return {
    ...word,
    repetitions,
    intervalDays,
    easeFactor,
    stage,
    status: stage === 'mastered' ? 'learned' : word.status,
    lastReviewedAt: now,
    dueAt: now + intervalDays * DAY_MS,
    updatedAt: now,
  };
}

export function isDueForReview(word: SavedWordRecord, now = Date.now()): boolean {
  return word.dueAt <= now;
}

