import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/lib/db';
import {
  clearLocalUserScopedData,
  getStoredActiveUserId,
  setStoredActiveUserId,
} from '@/services/sync/userSyncService';

describe('User Data Isolation & Consistency', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await clearLocalUserScopedData();
  });

  it('tracks and clears the active account owner safely', () => {
    expect(getStoredActiveUserId()).toBeNull();
    setStoredActiveUserId('user-a-123');
    expect(getStoredActiveUserId()).toBe('user-a-123');
    setStoredActiveUserId(null);
    expect(getStoredActiveUserId()).toBeNull();
  });

  it('clears all user-scoped IndexedDB tables without leaving stale cross-account records', async () => {
    await db.lessonProgress.put({
      lessonId: 'a1-l1',
      level: 'A1',
      title: 'Alphabet',
      completed: true,
      scorePercent: 100,
      attempts: 1,
      lastStudiedAt: Date.now(),
    });
    await db.speakingSessions.put({
      id: 'spk-1',
      modeId: 'daily',
      modeTitle: 'Daily Life',
      correctionStyle: 'gentle',
      turns: [],
      userResponseCount: 1,
      totalUserWords: 5,
      startedAt: Date.now(),
      updatedAt: Date.now(),
    });
    await db.personalSentences.put({
      id: 'ps-1',
      originalSentence: 'I practice English every day.',
      collectionName: 'Daily',
      contentStatus: 'user_created',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    expect(await db.lessonProgress.count()).toBe(1);
    expect(await db.speakingSessions.count()).toBe(1);
    expect(await db.personalSentences.count()).toBe(1);

    await clearLocalUserScopedData();

    expect(await db.lessonProgress.count()).toBe(0);
    expect(await db.speakingSessions.count()).toBe(0);
    expect(await db.personalSentences.count()).toBe(0);
  });
});

