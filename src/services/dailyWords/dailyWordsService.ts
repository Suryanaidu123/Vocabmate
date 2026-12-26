import { DAILY_WORDS_BANK } from '@/data/dailyWordsBank';
import { db, enqueueSync, getTodayKey, recordActivity } from '@/lib/db';
import type {
  DailyWordItem,
  DailyWordSetRecord,
  DailyWordUserStateRecord,
} from '@/types/dailyWords';
import type { ReviewStage } from '@/types/domain';

const WORDS_PER_DAY = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

export function getWordById(id: string): DailyWordItem | undefined {
  return DAILY_WORDS_BANK.find((w) => w.id === id);
}

/**
 * Returns today's persistent 5-word set, guaranteeing no duplicates with
 * previously delivered days while unused words remain in the bank.
 */
export async function ensureDailyWordSet(
  dateKey = getTodayKey(),
): Promise<DailyWordSetRecord> {
  const existing = await db.dailyWordSets.get(dateKey);
  if (existing && existing.wordIds.length === WORDS_PER_DAY) {
    return existing;
  }

  const allSets = await db.dailyWordSets.toArray();
  const usedIds = new Set(allSets.flatMap((s) => s.wordIds));

  // Prefer words never delivered on previous days
  const unused = DAILY_WORDS_BANK.filter((w) => !usedIds.has(w.id));
  const pool =
    unused.length >= WORDS_PER_DAY
      ? unused
      : [
          ...unused,
          ...DAILY_WORDS_BANK.filter((w) => usedIds.has(w.id)),
        ];

  const chosen = pool.slice(0, WORDS_PER_DAY).map((w) => w.id);
  const record: DailyWordSetRecord = {
    date: dateKey,
    wordIds: chosen,
    provider: 'curated_bank',
    status: 'ready',
    generatedAt: Date.now(),
  };

  await db.dailyWordSets.put(record);
  return record;
}

export function createDefaultWordState(wordId: string): DailyWordUserStateRecord {
  const now = Date.now();
  return {
    wordId,
    learned: false,
    difficult: false,
    favorite: false,
    notes: '',
    customSentence: '',
    stage: 'new',
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: now,
    updatedAt: now,
  };
}

export async function updateDailyWordState(
  wordId: string,
  patch: Partial<Omit<DailyWordUserStateRecord, 'wordId'>>,
): Promise<DailyWordUserStateRecord> {
  const existing = (await db.dailyWordStates.get(wordId)) ?? createDefaultWordState(wordId);
  const updated: DailyWordUserStateRecord = {
    ...existing,
    ...patch,
    updatedAt: Date.now(),
  };
  await db.dailyWordStates.put(updated);

  if (patch.learned === true && !existing.learned) {
    await recordActivity({ wordsSaved: 1 });
  }
  await enqueueSync({
    entityType: 'saved_word',
    entityId: wordId,
    operation: 'upsert',
    payload: updated,
  });
  return updated;
}

export async function reviewDailyWord(
  wordId: string,
  quality: 1 | 3 | 4 | 5,
): Promise<DailyWordUserStateRecord> {
  const existing = (await db.dailyWordStates.get(wordId)) ?? createDefaultWordState(wordId);
  const now = Date.now();

  let repetitions = existing.repetitions;
  let intervalDays = existing.intervalDays;
  let easeFactor = existing.easeFactor;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = quality === 5 ? 6 : 4;
    else intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2)),
  );

  let stage: ReviewStage = 'learning';
  if (repetitions === 0) stage = 'learning';
  else if (repetitions >= 4 && intervalDays >= 21) stage = 'mastered';
  else if (repetitions >= 2) stage = 'review';

  const updated = await updateDailyWordState(wordId, {
    repetitions,
    intervalDays,
    easeFactor,
    stage,
    learned: stage === 'mastered' ? true : existing.learned,
    lastReviewedAt: now,
    dueAt: now + intervalDays * DAY_MS,
  });

  await recordActivity({ wordsReviewed: 1 });
  return updated;
}

