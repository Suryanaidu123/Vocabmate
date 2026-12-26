import { ROADMAP_LEVELS } from '@/data/roadmapCurriculum';
import { db } from '@/lib/db';

const LESSON_TITLE_MAP = new Map<string, string>(
  ROADMAP_LEVELS.flatMap((lvl) =>
    lvl.modules.flatMap((mod) => mod.lessons.map((les) => [les.id, les.title])),
  ),
);
import { buildProgressionState, getCurrentLevel } from '@/lib/progression';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAppStore } from '@/stores/useAppStore';

export const ACTIVE_USER_KEY = 'vocabmate.active-user-id';

export interface UserSyncSummary {
  ok: boolean;
  userId?: string;
  pulled: number;
  pushed: number;
  lastSyncedAt: number;
  error?: string;
}

export async function clearLocalUserScopedData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.lessonProgress,
      db.examAttempts,
      db.practiceAttempts,
      db.dailyActivity,
      db.dailyWordStates,
      db.speakingSessions,
      db.personalSentences,
      db.verbStates,
      db.sentenceHistory,
      db.translationHistory,
      db.syncOutbox,
    ],
    async () => {
      await Promise.all([
        db.lessonProgress.clear(),
        db.examAttempts.clear(),
        db.practiceAttempts.clear(),
        db.dailyActivity.clear(),
        db.dailyWordStates.clear(),
        db.speakingSessions.clear(),
        db.personalSentences.clear(),
        db.verbStates.clear(),
        db.sentenceHistory.clear(),
        db.translationHistory.clear(),
        db.syncOutbox.clear(),
      ]);
    },
  );
}

export function getStoredActiveUserId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_USER_KEY);
  } catch {
    return null;
  }
}

export function setStoredActiveUserId(userId: string | null): void {
  try {
    if (!userId) window.localStorage.removeItem(ACTIVE_USER_KEY);
    else window.localStorage.setItem(ACTIVE_USER_KEY, userId);
  } catch {
    // Ignore storage issues
  }
}

/**
 * Authoritative two-way sync scoped strictly to the signed-in Supabase user.
 * - Isolates accounts: clears local tables whenever a different user signs in.
 * - Merges using timestamps so newer progress is never overwritten by stale state.
 * - Never throws or wipes local data on temporary network failure.
 */
export async function syncCurrentUserData(): Promise<UserSyncSummary> {
  const now = Date.now();
  if (!isSupabaseConfigured || !supabase || !navigator.onLine) {
    return {
      ok: false,
      pulled: 0,
      pushed: 0,
      lastSyncedAt: now,
      error: !navigator.onLine ? 'Offline — changes kept locally.' : 'Supabase not configured.',
    };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) {
    return { ok: false, pulled: 0, pushed: 0, lastSyncedAt: now, error: 'Not signed in.' };
  }

  const previousOwner = getStoredActiveUserId();
  if (previousOwner && previousOwner !== user.id) {
    // Prevent leaking another account's local progress or saved items
    await clearLocalUserScopedData();
  }
  setStoredActiveUserId(user.id);

  let pulled = 0;
  let pushed = 0;
  const errors: string[] = [];

  try {
    const store = useAppStore.getState();

    // 1. Profile & Preferences
    const [localLessons, localExams] = await Promise.all([
      db.lessonProgress.toArray(),
      db.examAttempts.toArray(),
    ]);
    const currentLvl = getCurrentLevel(buildProgressionState(localLessons, localExams)).code;
    const displayName =
      (user.user_metadata?.full_name as string | undefined)?.trim() ||
      user.email?.split('@')[0] ||
      'Learner';

    const { data: remoteProfile } = await supabase
      .from('profiles')
      .select('display_name, preferred_language, current_level, daily_goal_minutes')
      .eq('id', user.id)
      .maybeSingle();

    if (!remoteProfile) {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        display_name: displayName,
        preferred_language: store.learningLanguage,
        current_level: currentLvl,
        daily_goal_minutes: store.dailyGoalMinutes,
        updated_at: new Date(now).toISOString(),
      });
      if (error) errors.push(`profiles: ${error.message}`);
      else pushed += 1;
    } else {
      pulled += 1;
      store.updateLearningPrefs({
        dailyGoalMinutes: remoteProfile.daily_goal_minutes ?? store.dailyGoalMinutes,
      });
      await supabase
        .from('profiles')
        .update({
          display_name: remoteProfile.display_name || displayName,
          current_level: currentLvl,
          updated_at: new Date(now).toISOString(),
        })
        .eq('id', user.id);
    }

    const { error: prefErr } = await supabase.from('user_preferences').upsert({
      user_id: user.id,
      theme: store.theme,
      auto_save_history: store.autoSaveHistory,
      updated_at: new Date(now).toISOString(),
    });
    if (prefErr) errors.push(`user_preferences: ${prefErr.message}`);
    else pushed += 1;

    // 2. Lesson Progress (merge by highest completion / newest last_studied_at)
    const { data: remoteLessons, error: rlErr } = await supabase
      .from('lesson_progress')
      .select('lesson_id, level, completed, score_percent, attempts, last_studied_at')
      .eq('user_id', user.id);
    if (!rlErr && remoteLessons) {
      const localMap = new Map(localLessons.map((l) => [l.lessonId, l]));
      const remoteMap = new Map(remoteLessons.map((r) => [r.lesson_id, r]));

      for (const r of remoteLessons) {
        const local = localMap.get(r.lesson_id);
        const rTs = Date.parse(r.last_studied_at) || 0;
        if (!local || (r.completed && !local.completed) || rTs > local.lastStudiedAt) {
          await db.lessonProgress.put({
            lessonId: r.lesson_id,
            level: r.level as typeof localLessons[number]['level'],
            title: local?.title ?? LESSON_TITLE_MAP.get(r.lesson_id) ?? r.lesson_id,
            completed: r.completed,
            scorePercent: r.score_percent ?? local?.scorePercent,
            attempts: Math.max(r.attempts ?? 0, local?.attempts ?? 0),
            lastStudiedAt: Math.max(rTs, local?.lastStudiedAt ?? 0),
          });
          pulled += 1;
        }
      }

      for (const l of localLessons) {
        const remote = remoteMap.get(l.lessonId);
        const rTs = remote ? Date.parse(remote.last_studied_at) || 0 : 0;
        if (!remote || (l.completed && !remote.completed) || l.lastStudiedAt > rTs) {
          const { error } = await supabase.from('lesson_progress').upsert({
            user_id: user.id,
            lesson_id: l.lessonId,
            level: l.level,
            completed: l.completed,
            score_percent: l.scorePercent ?? null,
            attempts: l.attempts,
            last_studied_at: new Date(l.lastStudiedAt).toISOString(),
          });
          if (!error) pushed += 1;
        }
      }
    }

    // 3. Daily Word Progress (merge by updatedAt)
    const localWords = await db.dailyWordStates.toArray();
    const { data: remoteWords, error: rwErr } = await supabase
      .from('user_daily_word_progress')
      .select('*')
      .eq('user_id', user.id);
    if (!rwErr && remoteWords) {
      const lMap = new Map(localWords.map((w) => [w.wordId, w]));
      const rMap = new Map(remoteWords.map((r) => [r.word_key, r]));

      for (const r of remoteWords) {
        const l = lMap.get(r.word_key);
        const rTs = Date.parse(r.updated_at) || 0;
        if (!l || rTs > l.updatedAt) {
          await db.dailyWordStates.put({
            wordId: r.word_key,
            learned: Boolean(r.learned),
            difficult: Boolean(r.difficult),
            favorite: Boolean(r.favorite),
            notes: r.notes ?? '',
            customSentence: r.custom_sentence ?? '',
            stage: r.stage ?? 'new',
            repetitions: r.repetitions ?? 0,
            intervalDays: r.interval_days ?? 0,
            easeFactor: Number(r.ease_factor ?? 2.5),
            dueAt: Date.parse(r.due_at) || now,
            lastReviewedAt: r.last_reviewed_at ? Date.parse(r.last_reviewed_at) : undefined,
            updatedAt: rTs || now,
          });
          pulled += 1;
        }
      }

      for (const l of localWords) {
        const r = rMap.get(l.wordId);
        const rTs = r ? Date.parse(r.updated_at) || 0 : 0;
        if (!r || l.updatedAt > rTs) {
          const { error } = await supabase.from('user_daily_word_progress').upsert({
            user_id: user.id,
            word_key: l.wordId,
            learned: l.learned,
            difficult: l.difficult,
            favorite: l.favorite,
            notes: l.notes ?? '',
            custom_sentence: l.customSentence ?? '',
            stage: l.stage,
            repetitions: l.repetitions,
            interval_days: l.intervalDays,
            ease_factor: l.easeFactor,
            due_at: new Date(l.dueAt).toISOString(),
            last_reviewed_at: l.lastReviewedAt ? new Date(l.lastReviewedAt).toISOString() : null,
            updated_at: new Date(l.updatedAt).toISOString(),
          });
          if (!error) pushed += 1;
        }
      }
    }

    // 4. Daily Activity (keep max per counter so streak & totals are never lost)
    const localActs = await db.dailyActivity.toArray();
    const { data: remoteActs, error: raErr } = await supabase
      .from('daily_activity')
      .select('*')
      .eq('user_id', user.id);
    if (!raErr && remoteActs) {
      const lMap = new Map(localActs.map((a) => [a.date, a]));
      for (const r of remoteActs) {
        const l = lMap.get(r.activity_date);
        const merged = {
          date: r.activity_date,
          lessonsCompleted: Math.max(r.lessons_completed ?? 0, l?.lessonsCompleted ?? 0),
          wordsSaved: Math.max(r.words_saved ?? 0, l?.wordsSaved ?? 0),
          wordsReviewed: Math.max(r.words_reviewed ?? 0, l?.wordsReviewed ?? 0),
          practiceCount: Math.max(r.practice_count ?? 0, l?.practiceCount ?? 0),
          searchesCount: Math.max(r.searches_count ?? 0, l?.searchesCount ?? 0),
          translationsCount: Math.max(r.translations_count ?? 0, l?.translationsCount ?? 0),
          speakingCount: l?.speakingCount ?? 0,
          writingCount: l?.writingCount ?? 0,
          minutesSpent: Math.max(r.minutes_spent ?? 0, l?.minutesSpent ?? 0),
        };
        await db.dailyActivity.put(merged);
        pulled += 1;
      }

      for (const l of localActs) {
        const { error } = await supabase.from('daily_activity').upsert({
          user_id: user.id,
          activity_date: l.date,
          lessons_completed: l.lessonsCompleted,
          words_saved: l.wordsSaved,
          words_reviewed: l.wordsReviewed,
          practice_count: l.practiceCount,
          searches_count: l.searchesCount,
          translations_count: l.translationsCount,
          minutes_spent: l.minutesSpent,
        });
        if (!error) pushed += 1;
      }
    }

    // 5. Speaking Sessions (merge by updatedAt)
    const localSessions = await db.speakingSessions.toArray();
    const { data: remoteSessions, error: rsErr } = await supabase
      .from('speaking_sessions')
      .select('*')
      .eq('user_id', user.id);
    if (!rsErr && remoteSessions) {
      const lMap = new Map(localSessions.map((s) => [s.id, s]));
      const rMap = new Map(remoteSessions.map((r) => [r.id, r]));

      for (const r of remoteSessions) {
        const l = lMap.get(r.id);
        const rTs = Date.parse(r.updated_at) || 0;
        if (!l || rTs > l.updatedAt) {
          await db.speakingSessions.put({
            id: r.id,
            modeId: r.mode_id,
            modeTitle: r.mode_title,
            correctionStyle: r.correction_style,
            turns: Array.isArray(r.turns) ? r.turns : [],
            userResponseCount: r.user_response_count ?? 0,
            totalUserWords: r.total_user_words ?? 0,
            startedAt: Date.parse(r.started_at) || rTs,
            updatedAt: rTs || now,
          });
          pulled += 1;
        }
      }

      for (const l of localSessions) {
        const r = rMap.get(l.id);
        const rTs = r ? Date.parse(r.updated_at) || 0 : 0;
        if (!r || l.updatedAt > rTs) {
          const { error } = await supabase.from('speaking_sessions').upsert({
            id: l.id,
            user_id: user.id,
            mode_id: l.modeId,
            mode_title: l.modeTitle,
            correction_style: l.correctionStyle,
            turns: l.turns,
            user_response_count: l.userResponseCount,
            total_user_words: l.totalUserWords,
            started_at: new Date(l.startedAt).toISOString(),
            updated_at: new Date(l.updatedAt).toISOString(),
          });
          if (!error) pushed += 1;
        }
      }
    }

    // 6. Personal Sentences (merge by updatedAt)
    const localSentences = await db.personalSentences.toArray();
    const { data: remoteSentences, error: rsnErr } = await supabase
      .from('personal_sentences')
      .select('*')
      .eq('user_id', user.id);
    if (!rsnErr && remoteSentences) {
      const lMap = new Map(localSentences.map((s) => [s.id, s]));
      const rMap = new Map(remoteSentences.map((r) => [r.id, r]));

      for (const r of remoteSentences) {
        const l = lMap.get(r.id);
        const rTs = Date.parse(r.updated_at) || 0;
        if (!l || rTs > l.updatedAt) {
          await db.personalSentences.put({
            id: r.id,
            originalSentence: r.original_sentence,
            meaningTe: r.meaning_te ?? undefined,
            meaningHi: r.meaning_hi ?? undefined,
            situation: r.situation ?? undefined,
            notes: r.notes ?? undefined,
            collectionName: r.collection_name ?? 'Personal Sentences',
            suggestedCorrection: r.suggested_correction ?? undefined,
            suggestionExplanation: r.suggestion_explanation ?? undefined,
            suggestionSource: r.suggestion_source ?? undefined,
            acceptedSuggestion: Boolean(r.accepted_suggestion),
            contentStatus: 'user_created',
            createdAt: Date.parse(r.created_at) || rTs,
            updatedAt: rTs || now,
          });
          pulled += 1;
        }
      }

      for (const l of localSentences) {
        const r = rMap.get(l.id);
        const rTs = r ? Date.parse(r.updated_at) || 0 : 0;
        if (!r || l.updatedAt > rTs) {
          const { error } = await supabase.from('personal_sentences').upsert({
            id: l.id,
            user_id: user.id,
            original_sentence: l.originalSentence,
            meaning_te: l.meaningTe ?? null,
            meaning_hi: l.meaningHi ?? null,
            situation: l.situation ?? null,
            notes: l.notes ?? null,
            collection_name: l.collectionName,
            suggested_correction: l.suggestedCorrection ?? null,
            suggestion_explanation: l.suggestionExplanation ?? null,
            suggestion_source: l.suggestionSource ?? null,
            accepted_suggestion: Boolean(l.acceptedSuggestion),
            content_status: 'user_created',
            created_at: new Date(l.createdAt).toISOString(),
            updated_at: new Date(l.updatedAt).toISOString(),
          });
          if (!error) pushed += 1;
        }
      }
    }

    return {
      ok: errors.length === 0,
      userId: user.id,
      pulled,
      pushed,
      lastSyncedAt: Date.now(),
      error: errors.length > 0 ? errors.join('; ') : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      userId: user.id,
      pulled,
      pushed,
      lastSyncedAt: Date.now(),
      error: err instanceof Error ? err.message : 'Sync failed',
    };
  }
}

export async function handleCleanSignOut(): Promise<void> {
  if (supabase) {
    // Best-effort final sync before clearing local account copy
    await syncCurrentUserData();
    await supabase.auth.signOut();
  }
  await clearLocalUserScopedData();
  setStoredActiveUserId(null);
}
