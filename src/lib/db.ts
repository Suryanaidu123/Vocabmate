import Dexie, { type Table } from 'dexie';
import type {
  DailyWordSetRecord,
  DailyWordUserStateRecord,
} from '@/types/dailyWords';
import type {
  DailyActivityRecord,
  DictionaryEntryRecord,
  DownloadPackRecord,
  LessonProgressRecord,
  PracticeAttemptRecord,
  SavedWordRecord,
  SyncOutboxRecord,
  TranslationResultRecord,
  VocabularyCollectionRecord,
  WritingDraftRecord,
} from '@/types/domain';
import type { ExamAttemptRecord } from '@/types/roadmap';

export interface SpeakingTurnRecord {
  id: string;
  role: 'user' | 'coach';
  text: string;
  timestamp: number;
  feedback?: {
    correctedSentence?: string;
    issue?: string;
    why?: string;
    moreNatural?: string;
    tip?: string;
    source: 'local_coach' | 'gemini' | 'openrouter';
  };
}

export interface SpeakingSessionRecord {
  id: string;
  modeId: string;
  modeTitle: string;
  correctionStyle: 'gentle' | 'detailed' | 'conversation_only';
  turns: SpeakingTurnRecord[];
  userResponseCount: number;
  totalUserWords: number;
  startedAt: number;
  updatedAt: number;
}

export interface PersonalSentenceRecord {
  id: string;
  originalSentence: string;
  meaningTe?: string;
  meaningHi?: string;
  situation?: string;
  notes?: string;
  collectionName: string;
  suggestedCorrection?: string;
  suggestionExplanation?: string;
  suggestionSource?: 'local_basic_check' | 'gemini' | 'openrouter';
  acceptedSuggestion?: boolean;
  contentStatus: 'user_created';
  createdAt: number;
  updatedAt: number;
}

export interface VerbUserStateRecord {
  verbId: string;
  favorite: boolean;
  learned: boolean;
  collectionName?: string;
  notes?: string;
  reviewCount: number;
  updatedAt: number;
}

export interface SentenceBuilderHistoryRecord {
  id: string;
  rawInput: string;
  mode: 'single_word' | 'telugu_hindi' | 'incomplete_or_scrambled' | 'english_phrase';
  finalSentence: string;
  notes?: string;
  source: 'reviewed_local' | 'gemini' | 'openrouter';
  timestamp: number;
}

export class VocabMateDB extends Dexie {
  dictionaryHistory!: Table<DictionaryEntryRecord, string>;
  translationHistory!: Table<TranslationResultRecord, string>;
  savedWords!: Table<SavedWordRecord, string>;
  collections!: Table<VocabularyCollectionRecord, string>;
  lessonProgress!: Table<LessonProgressRecord, string>;
  practiceAttempts!: Table<PracticeAttemptRecord, string>;
  writingDrafts!: Table<WritingDraftRecord, string>;
  dailyActivity!: Table<DailyActivityRecord, string>;
  downloadPacks!: Table<DownloadPackRecord, string>;
  syncOutbox!: Table<SyncOutboxRecord, number>;
  examAttempts!: Table<ExamAttemptRecord, string>;
  dailyWordSets!: Table<DailyWordSetRecord, string>;
  dailyWordStates!: Table<DailyWordUserStateRecord, string>;
  speakingSessions!: Table<SpeakingSessionRecord, string>;
  personalSentences!: Table<PersonalSentenceRecord, string>;
  verbStates!: Table<VerbUserStateRecord, string>;
  sentenceHistory!: Table<SentenceBuilderHistoryRecord, string>;

  constructor() {
    super('VocabMateDB');
    this.version(1).stores({
      dictionaryHistory: 'id, normalizedWord, detectedLanguage, timestamp, favorite',
      translationHistory: 'id, sourceLang, targetLang, detectedLanguage, timestamp, favorite',
      savedWords: 'id, normalizedWord, status, stage, dueAt, updatedAt, *collectionIds',
      collections: 'id, name, createdAt',
      lessonProgress: 'lessonId, level, completed, lastStudiedAt',
      practiceAttempts: 'id, topicId, level, exerciseType, timestamp',
      writingDrafts: 'id, promptId, updatedAt',
      dailyActivity: 'date',
      downloadPacks: 'id, category, installedAt',
      syncOutbox: '++id, entityType, entityId, createdAt',
    });
    this.version(2).stores({
      examAttempts: 'id, level, passed, timestamp',
    });
    this.version(3).stores({
      dailyWordSets: 'date, generatedAt',
      dailyWordStates: 'wordId, learned, difficult, favorite, stage, dueAt, updatedAt',
    });
    // Version 4 adds speakingSessions and personalSentences cleanly
    this.version(4).stores({
      speakingSessions: 'id, modeId, updatedAt',
      personalSentences: 'id, collectionName, updatedAt',
    });
    // Version 5 adds verbStates and sentenceHistory for Verb Forms & Sentence Builder
    this.version(5).stores({
      verbStates: 'verbId, favorite, learned, collectionName, updatedAt',
      sentenceHistory: 'id, mode, timestamp',
    });
  }
}

export const db = new VocabMateDB();

export const DEFAULT_COLLECTIONS: Omit<VocabularyCollectionRecord, 'createdAt'>[] = [
  { id: 'col-daily', name: 'Daily English', description: 'Everyday words for speaking and reading', isDefault: true },
  { id: 'col-college', name: 'College Vocabulary', description: 'Academic and classroom terms', isDefault: true },
  { id: 'col-interview', name: 'Interview Words', description: 'Professional words for job interviews', isDefault: true },
  { id: 'col-difficult', name: 'Difficult Words', description: 'Challenging words that need extra review', isDefault: true },
  { id: 'col-verbs', name: 'Common Verbs', description: 'High-frequency action words', isDefault: true },
  { id: 'col-advanced', name: 'Advanced Vocabulary', description: 'Upper-intermediate and advanced terms', isDefault: true },
];

export async function ensureDefaultCollections(): Promise<void> {
  const existingCount = await db.collections.count();
  if (existingCount > 0) return;
  const now = Date.now();
  await db.collections.bulkPut(
    DEFAULT_COLLECTIONS.map((col, idx) => ({ ...col, createdAt: now + idx })),
  );
}

export function getTodayKey(offsetDays = 0): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function recordActivity(
  patch: Partial<Omit<DailyActivityRecord, 'date'>>,
): Promise<void> {
  const date = getTodayKey();
  await db.transaction('rw', db.dailyActivity, async () => {
    const existing = await db.dailyActivity.get(date);
    if (!existing) {
      await db.dailyActivity.put({
        date,
        lessonsCompleted: patch.lessonsCompleted ?? 0,
        wordsSaved: patch.wordsSaved ?? 0,
        wordsReviewed: patch.wordsReviewed ?? 0,
        practiceCount: patch.practiceCount ?? 0,
        searchesCount: patch.searchesCount ?? 0,
        translationsCount: patch.translationsCount ?? 0,
        speakingCount: patch.speakingCount ?? 0,
        writingCount: patch.writingCount ?? 0,
        minutesSpent: patch.minutesSpent ?? 0,
      });
      return;
    }

    await db.dailyActivity.put({
      ...existing,
      lessonsCompleted: existing.lessonsCompleted + (patch.lessonsCompleted ?? 0),
      wordsSaved: existing.wordsSaved + (patch.wordsSaved ?? 0),
      wordsReviewed: existing.wordsReviewed + (patch.wordsReviewed ?? 0),
      practiceCount: existing.practiceCount + (patch.practiceCount ?? 0),
      searchesCount: existing.searchesCount + (patch.searchesCount ?? 0),
      translationsCount: existing.translationsCount + (patch.translationsCount ?? 0),
      speakingCount: existing.speakingCount + (patch.speakingCount ?? 0),
      writingCount: existing.writingCount + (patch.writingCount ?? 0),
      minutesSpent: existing.minutesSpent + (patch.minutesSpent ?? 0),
    });
  });
}

export async function enqueueSync(
  entry: Omit<SyncOutboxRecord, 'id' | 'createdAt' | 'attempts'>,
): Promise<void> {
  await db.syncOutbox.add({
    ...entry,
    createdAt: Date.now(),
    attempts: 0,
  });
}

export function computeStreak(activities: DailyActivityRecord[]): number {
  const activeDates = new Set(
    activities
      .filter(
        (a) =>
          a.lessonsCompleted +
            a.wordsSaved +
            a.wordsReviewed +
            a.practiceCount +
            a.searchesCount +
            a.translationsCount +
            a.speakingCount +
            a.writingCount >
          0,
      )
      .map((a) => a.date),
  );

  if (activeDates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  const fmt = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

  if (!activeDates.has(fmt(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDates.has(fmt(cursor))) return 0;
  }

  while (activeDates.has(fmt(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
