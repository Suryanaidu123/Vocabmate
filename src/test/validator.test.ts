import { describe, expect, it } from 'vitest';
import {
  validateTranslationResponse,
  validateVocabularyItem,
} from '@/services/validation/contentValidator';

const VALID_WORD = {
  word: 'Improve',
  phonetic: '/ɪmˈpruːv/',
  partOfSpeech: 'verb',
  simpleDefinition: 'To make something better or become better over time.',
  teMeaning: 'మెరుగుపరచడం',
  hiMeaning: 'सुधारना',
  synonyms: ['enhance', 'develop'],
  antonyms: ['worsen'],
  examples: [
    {
      en: 'I practice daily to improve my English.',
      te: 'నా ఇంగ్లీష్ మెరుగుపరుచుకోవడానికి నేను రోజు ప్రాక్టీస్ చేస్తాను.',
      hi: 'मैं अपनी अंग्रेज़ी सुधारने के लिए रोज़ अभ्यास करता हूँ।',
    },
  ],
};

describe('Content Accuracy Validator', () => {
  it('accepts a valid vocabulary item', () => {
    const out = validateVocabularyItem(VALID_WORD, new Set(['hello']));
    expect(out.valid).toBe(true);
    expect(out.issues).toHaveLength(0);
  });

  it('rejects duplicate words (case-insensitive)', () => {
    const out = validateVocabularyItem(VALID_WORD, new Set(['improve']));
    expect(out.valid).toBe(false);
    expect(out.issues.some((i) => i.includes('Duplicate'))).toBe(true);
  });

  it('rejects unrecognized parts of speech', () => {
    const out = validateVocabularyItem(
      { ...VALID_WORD, partOfSpeech: 'banana' },
      new Set(),
    );
    expect(out.valid).toBe(false);
    expect(out.issues.some((i) => i.includes('part of speech'))).toBe(true);
  });

  it('rejects synonym/antonym overlap conflicts', () => {
    const out = validateVocabularyItem(
      { ...VALID_WORD, synonyms: ['better'], antonyms: ['Better'] },
      new Set(),
    );
    expect(out.valid).toBe(false);
    expect(out.issues.some((i) => i.includes('overlap'))).toBe(true);
  });

  it('validates structured translation responses', () => {
    expect(
      validateTranslationResponse({
        translatedText: 'Good morning',
        alternativeTranslations: ['Hello'],
      }).valid,
    ).toBe(true);

    expect(validateTranslationResponse({ translatedText: '' }).valid).toBe(false);
  });
});

