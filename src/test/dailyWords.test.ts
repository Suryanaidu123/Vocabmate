import { beforeEach, describe, expect, it } from 'vitest';
import { DAILY_WORDS_BANK } from '@/data/dailyWordsBank';
import { db } from '@/lib/db';
import {
  ensureDailyWordSet,
  reviewDailyWord,
  updateDailyWordState,
} from '@/services/dailyWords/dailyWordsService';

describe('Daily 5 Words service & bank', () => {
  beforeEach(async () => {
    await db.dailyWordSets.clear();
    await db.dailyWordStates.clear();
  });

  it('ships complete 16-field practical everyday words (no duplicates)', () => {
    const ids = new Set(DAILY_WORDS_BANK.map((w) => w.id));
    expect(ids.size).toBe(DAILY_WORDS_BANK.length);
    expect(DAILY_WORDS_BANK.length).toBeGreaterThanOrEqual(15);

    for (const w of DAILY_WORDS_BANK) {
      expect(w.simpleDefinition.length).toBeGreaterThan(5);
      expect(w.teMeaning.length).toBeGreaterThan(1);
      expect(w.hiMeaning.length).toBeGreaterThan(1);
      expect(w.whereToUse.length).toBeGreaterThan(0);
      expect(w.conversation.length).toBeGreaterThanOrEqual(2);
      expect(w.practice.options.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('generates 5 unique words per day and avoids repeating previous day words', async () => {
    const day1 = await ensureDailyWordSet('2026-12-25');
    const day2 = await ensureDailyWordSet('2026-12-26');
    const day3 = await ensureDailyWordSet('2026-12-27');

    expect(day1.wordIds).toHaveLength(5);
    expect(day2.wordIds).toHaveLength(5);
    expect(day3.wordIds).toHaveLength(5);

    const allCombined = [...day1.wordIds, ...day2.wordIds, ...day3.wordIds];
    expect(new Set(allCombined).size).toBe(15);

    // Calling again on same date returns exact same set
    const day2Again = await ensureDailyWordSet('2026-12-26');
    expect(day2Again.wordIds).toEqual(day2.wordIds);
  });

  it('persists learned/favorite state and advances SM-2 revision intervals', async () => {
    await updateDailyWordState('dw-improve', {
      learned: true,
      favorite: true,
      notes: 'Use in interview intro',
    });
    const st = await db.dailyWordStates.get('dw-improve');
    expect(st?.learned).toBe(true);
    expect(st?.favorite).toBe(true);
    expect(st?.notes).toBe('Use in interview intro');

    const rev1 = await reviewDailyWord('dw-improve', 4);
    expect(rev1.repetitions).toBe(1);
    expect(rev1.intervalDays).toBe(1);
    expect(rev1.stage).toBe('learning');

    const rev2 = await reviewDailyWord('dw-improve', 4);
    expect(rev2.repetitions).toBe(2);
    expect(rev2.intervalDays).toBe(4);
    expect(rev2.stage).toBe('review');
  });
});

