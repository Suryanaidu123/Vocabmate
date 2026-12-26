import type { CefrLevel } from '@/types/domain';

export type SkillTag = 'speaking' | 'listening' | 'reading' | 'writing';

export interface LocalizedExplanation {
  en: string;
  te: string;
  hi: string;
}

export interface RoadmapExample {
  en: string;
  te: string;
  hi: string;
  note?: string;
}

export interface RoadmapExercise {
  id: string;
  skill: SkillTag;
  type:
    | 'mcq'
    | 'fill_blank'
    | 'word_order'
    | 'grammar_fix'
    | 'translation_te'
    | 'translation_hi'
    | 'vocabulary'
    | 'listening'
    | 'reading';
  topic: string;
  prompt: string;
  audioText?: string;
  passage?: string;
  options?: string[];
  wordsToOrder?: string[];
  correctAnswer: string;
  explanation: LocalizedExplanation;
}

export interface RoadmapLesson {
  id: string;
  level: CefrLevel;
  moduleId: string;
  order: number;
  title: string;
  durationMinutes: number;
  skills: SkillTag[];
  /** 1. Learning objective */
  objective: string;
  /** 2 & 3. Simple English explanation + Telugu/Hindi explanations */
  explanation: LocalizedExplanation;
  /** 4. Examples with TE/HI meanings (shown only when explanation language is TE/HI) */
  examples: RoadmapExample[];
  /** 5. Real-life usage */
  realLifeUsage: string;
  /** 6. Common mistakes */
  commonMistakes: { wrong: string; correct: string; note: string }[];
  /** 7. Guided practice (with hint) */
  guidedPractice: RoadmapExercise;
  /** 8. Independent exercises */
  independentExercises: RoadmapExercise[];
  /** 9. Lesson completion assessment (70% to pass & unlock next) */
  assessment: RoadmapExercise[];
  /** Optional contextual vocabulary taught inside this lesson */
  contextVocabulary: { word: string; meaning: string; te: string; hi: string }[];
  /** Optional speaking prompt integrated into the lesson */
  speakingPrompt?: string;
}

export interface RoadmapModule {
  id: string;
  level: CefrLevel;
  order: number;
  title: string;
  description: string;
  lessons: RoadmapLesson[];
}

export interface RoadmapLevel {
  code: CefrLevel;
  order: number;
  name: string;
  summary: string;
  modules: RoadmapModule[];
  /** Level final examination (80% required to pass & unlock next level) */
  finalExam: RoadmapExercise[];
}

export interface ExamAttemptRecord {
  id: string;
  level: CefrLevel;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  weakTopics: string[];
  timestamp: number;
}

