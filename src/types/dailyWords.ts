import type { ReviewStage } from '@/types/domain';

export interface DailyWordPracticeQuestion {
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanationEn: string;
  explanationTe: string;
  explanationHi: string;
}

export interface DailyWordItem {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  simpleDefinition: string;
  teMeaning: string;
  hiMeaning: string;
  synonyms: string[];
  antonyms: string[];
  examples: { en: string; te: string; hi: string }[];
  whereToUse: string[];
  whenToUse: string;
  conversation: { speaker: string; en: string; te: string; hi: string }[];
  collocations: string[];
  commonMistakes: { wrong: string; correct: string; note: string }[];
  practice: DailyWordPracticeQuestion;
  category:
    | 'daily'
    | 'college'
    | 'friends'
    | 'travel'
    | 'workplace'
    | 'interview'
    | 'online';
}

export interface DailyWordSetRecord {
  date: string; // YYYY-MM-DD
  wordIds: string[];
  provider: 'curated_bank' | 'gemini' | 'openrouter';
  status: 'ready' | 'fallback';
  generatedAt: number;
}

export interface DailyWordUserStateRecord {
  wordId: string;
  learned: boolean;
  difficult: boolean;
  favorite: boolean;
  notes: string;
  customSentence: string;
  stage: ReviewStage;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: number;
  lastReviewedAt?: number;
  updatedAt: number;
}

