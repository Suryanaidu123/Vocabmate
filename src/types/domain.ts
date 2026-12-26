export type LangCode = 'en' | 'te' | 'hi';
export type InputScript = 'latin' | 'telugu' | 'devanagari' | 'mixed' | 'unknown';
export type DetectedLanguage =
  | 'en'
  | 'te'
  | 'hi'
  | 'te-Latn'
  | 'hi-Latn'
  | 'mixed'
  | 'unknown';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type ReviewStage = 'new' | 'learning' | 'review' | 'mastered';

export interface DictionaryExample {
  en: string;
  te?: string;
  hi?: string;
}

export interface DictionarySense {
  partOfSpeech: string;
  definition: string;
  teMeaning?: string;
  hiMeaning?: string;
  teExplanation?: string;
  examples: DictionaryExample[];
  synonyms: string[];
  antonyms: string[];
  formalNote?: string;
}

export interface DictionaryEntryRecord {
  id: string;
  word: string;
  normalizedWord: string;
  detectedLanguage: DetectedLanguage;
  phonetic?: string;
  audioUrl?: string;
  teMeaning?: string;
  hiMeaning?: string;
  teExplanation?: string;
  usageNote?: string;
  commonMistake?: string;
  relatedWords?: string[];
  formalInformal?: string;
  difficulty?: CefrLevel;
  romanizedTeAliases?: string[];
  romanizedHiAliases?: string[];
  senses: DictionarySense[];
  source: 'starter_pack' | 'free_dictionary_api' | 'supabase_backend';
  needsVerification: boolean;
  verifiedNotice?: string;
  timestamp: number;
  favorite?: boolean;
}

export interface TranslationResultRecord {
  id: string;
  originalInput: string;
  detectedLanguage: DetectedLanguage;
  sourceScript: InputScript;
  sourceLang: LangCode;
  targetLang: LangCode;
  romanizedInput?: string;
  normalizedText: string;
  transliterationOutput?: string;
  translatedText: string;
  pronunciation?: string;
  alternativeTranslations: string[];
  contextExplanation?: string;
  examples: DictionaryExample[];
  formalNote?: string;
  provider: 'starter_pack' | 'cache' | 'edge_function';
  status: 'success' | 'partial';
  timestamp: number;
  favorite?: boolean;
}

export interface SavedWordRecord {
  id: string;
  word: string;
  normalizedWord: string;
  teMeaning?: string;
  hiMeaning?: string;
  definition?: string;
  phonetic?: string;
  partOfSpeech?: string;
  notes?: string;
  customExample?: string;
  collectionIds: string[];
  status: 'normal' | 'learned' | 'difficult';
  stage: ReviewStage;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: number;
  lastReviewedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface VocabularyCollectionRecord {
  id: string;
  name: string;
  description?: string;
  isDefault?: boolean;
  createdAt: number;
}

export interface LessonProgressRecord {
  lessonId: string;
  level: CefrLevel | 'GRAMMAR' | 'READING' | 'LISTENING' | 'CONVERSATION';
  title: string;
  completed: boolean;
  scorePercent?: number;
  attempts: number;
  lastStudiedAt: number;
}

export interface PracticeAttemptRecord {
  id: string;
  topicId: string;
  topicTitle: string;
  level: CefrLevel | 'MIXED' | 'VOCAB' | 'GRAMMAR';
  exerciseType: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePercent: number;
  durationSec: number;
  timestamp: number;
  mistakes: {
    question: string;
    userAnswer: string;
    correctAnswer: string;
    teExplanation: string;
  }[];
}

export interface WritingDraftRecord {
  id: string;
  promptId: string;
  promptTitle: string;
  originalText: string;
  updatedAt: number;
  wordCount: number;
  feedback?: {
    grammar: string[];
    spelling: string[];
    style: string[];
    source: 'local_basic_check' | 'edge_function_ai';
  };
}

export interface DailyActivityRecord {
  date: string; // YYYY-MM-DD
  lessonsCompleted: number;
  wordsSaved: number;
  wordsReviewed: number;
  practiceCount: number;
  searchesCount: number;
  translationsCount: number;
  speakingCount: number;
  writingCount: number;
  minutesSpent: number;
}

export interface DownloadPackRecord {
  id: string;
  title: string;
  category: 'dictionary' | 'curriculum' | 'grammar' | 'reading' | 'conversations' | 'practice';
  sizeBytes: number;
  itemCount: number;
  version: string;
  installedAt: number;
  payloadJson: string;
}

export interface SyncOutboxRecord {
  id?: number;
  entityType:
    | 'saved_word'
    | 'collection'
    | 'dictionary_history'
    | 'translation_history'
    | 'lesson_progress'
    | 'practice_attempt'
    | 'writing_draft';
  entityId: string;
  operation: 'upsert' | 'delete';
  payload: unknown;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

export interface LanguageDetectionResult {
  originalInput: string;
  normalizedInput: string;
  detectedLanguage: DetectedLanguage;
  script: InputScript;
  confidence: number; // 0..1
  transliteration?: string;
  transliterationCandidates: string[];
  isAmbiguous: boolean;
  note: string;
}

export interface LearningLesson {
  id: string;
  level: CefrLevel;
  order: number;
  title: string;
  teTitle: string;
  intro: string;
  teExplanation: string;
  enExplanation: string;
  examples: { en: string; te: string; hi: string }[];
  quiz: QuizQuestion[];
}

export interface GrammarTopic {
  id: string;
  title: string;
  teTitle: string;
  category: string;
  teExplanation: string;
  enDefinition: string;
  formula: string;
  examples: { en: string; te: string; hi: string }[];
  wrongVsCorrect: { wrong: string; correct: string; teNote: string }[];
  quiz: QuizQuestion[];
}

export interface QuizQuestion {
  id: string;
  type:
    | 'mcq'
    | 'fill_blank'
    | 'synonym'
    | 'antonym'
    | 'arrange'
    | 'grammar_fix'
    | 'translation'
    | 'part_of_speech'
    | 'missing_word'
    | 'match';
  difficulty: CefrLevel;
  topic: string;
  prompt: string;
  teHint?: string;
  options?: string[];
  wordsToArrange?: string[];
  correctAnswer: string;
  teExplanation: string;
  enExplanation: string;
}

export interface ConversationScenario {
  id: string;
  title: string;
  teTitle: string;
  level: CefrLevel;
  context: string;
  teContext: string;
  vocabulary: { en: string; te: string; hi: string }[];
  turns: {
    speaker: string;
    en: string;
    te: string;
    hi: string;
    pronunciation?: string;
    alternatives?: string[];
  }[];
}

export interface ReadingPassage {
  id: string;
  title: string;
  teTitle: string;
  level: CefrLevel;
  kind: 'story' | 'dialogue' | 'article';
  body: string[];
  teSummary: string;
  vocabulary: { en: string; te: string; hi: string }[];
  quiz: QuizQuestion[];
}

export interface ListeningLesson {
  id: string;
  title: string;
  teTitle: string;
  level: CefrLevel;
  transcript: string;
  teExplanation: string;
  vocabulary: { en: string; te: string; hi: string }[];
  quiz: QuizQuestion[];
}

