import { z } from 'zod';

export type ContentProvenance = 'reviewed' | 'ai_generated' | 'user_created';

const VALID_PARTS_OF_SPEECH = new Set([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'pronoun',
  'preposition',
  'conjunction',
  'interjection',
  'phrase',
  'noun / verb',
  'verb / noun',
]);

export const AiVocabularyItemSchema = z.object({
  word: z.string().trim().min(2).max(40),
  phonetic: z.string().trim().min(1).max(60),
  partOfSpeech: z.string().trim().min(2).max(30),
  simpleDefinition: z.string().trim().min(6).max(240),
  teMeaning: z.string().trim().min(1).max(160),
  hiMeaning: z.string().trim().min(1).max(160),
  synonyms: z.array(z.string().trim().min(1)).max(8),
  antonyms: z.array(z.string().trim().min(1)).max(8),
  examples: z
    .array(
      z.object({
        en: z.string().trim().min(5),
        te: z.string().trim().min(1),
        hi: z.string().trim().min(1),
      }),
    )
    .min(1)
    .max(5),
});

export interface ValidationOutcome<T> {
  valid: boolean;
  data?: T;
  issues: string[];
}

export function validateVocabularyItem(
  raw: unknown,
  existingWords: Set<string>,
): ValidationOutcome<z.infer<typeof AiVocabularyItemSchema>> {
  const parsed = AiVocabularyItemSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      valid: false,
      issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }

  const issues: string[] = [];
  const item = parsed.data;
  const lower = item.word.toLowerCase();

  if (existingWords.has(lower)) {
    issues.push(`Duplicate word detected: "${item.word}"`);
  }
  if (!VALID_PARTS_OF_SPEECH.has(item.partOfSpeech.toLowerCase())) {
    issues.push(`Unrecognized part of speech: "${item.partOfSpeech}"`);
  }
  if (
    item.antonyms.some((a) =>
      item.synonyms.some((s) => s.toLowerCase() === a.toLowerCase()),
    )
  ) {
    issues.push(`Conflicting synonym/antonym overlap for "${item.word}"`);
  }

  return issues.length === 0 ? { valid: true, data: item, issues: [] } : { valid: false, issues };
}

export const AiTranslationResponseSchema = z.object({
  translatedText: z.string().trim().min(1),
  normalizedText: z.string().optional(),
  detectedLanguage: z.string().optional(),
  transliterationOutput: z.string().nullable().optional(),
  alternativeTranslations: z.array(z.string()).default([]),
  contextExplanation: z.string().optional(),
  formalNote: z.string().nullable().optional(),
});

export function validateTranslationResponse(raw: unknown) {
  const parsed = AiTranslationResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      valid: false as const,
      issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }
  return { valid: true as const, data: parsed.data, issues: [] };
}

