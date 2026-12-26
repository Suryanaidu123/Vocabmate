import { describe, expect, it } from 'vitest';
import { scheduleNextReview } from '@/lib/srs';
import { runBasicWritingCheck } from '@/lib/writingCheck';
import { findInStarterDictionary } from '@/services/dictionary/dictionaryService';
import { detectLanguageAndTransliterate } from '@/services/language/detectLanguage';
import type { SavedWordRecord } from '@/types/domain';

describe('language detection & starter dictionary', () => {
  it('detects Telugu and Hindi Unicode scripts', () => {
    const te = detectLanguageAndTransliterate('అందమైన');
    expect(te.detectedLanguage).toBe('te');
    expect(te.script).toBe('telugu');

    const hi = detectLanguageAndTransliterate('सुंदर');
    expect(hi.detectedLanguage).toBe('hi');
    expect(hi.script).toBe('devanagari');
  });

  it('detects Romanized Telugu spelling variations and phrases', () => {
    const v1 = detectLanguageAndTransliterate('Andhamaina');
    const v2 = detectLanguageAndTransliterate('andamaina');
    expect(v1.detectedLanguage).toBe('te-Latn');
    expect(v1.transliteration).toBe('అందమైన');
    expect(v2.transliteration).toBe('అందమైన');

    const phrase = detectLanguageAndTransliterate('Naku English nerchukovali');
    expect(phrase.detectedLanguage).toBe('te-Latn');
    expect(phrase.transliteration).toBe('నాకు ఇంగ్లీష్ నేర్చుకోవాలి');
  });

  it('detects Romanized Hindi phrases', () => {
    const phrase = detectLanguageAndTransliterate('Mujhe English seekhni hai');
    expect(phrase.detectedLanguage).toBe('hi-Latn');
    expect(phrase.transliteration).toBe('मुझे अंग्रेज़ी सीखनी है');
  });

  it('finds multi-sense dictionary entries and Romanized aliases', () => {
    const right = findInStarterDictionary('right');
    expect(right).not.toBeNull();
    expect(right?.senses.length).toBe(3);

    const byRomTe = findInStarterDictionary('pusthakam');
    expect(byRomTe?.word).toBe('Book');

    const byRomHi = findInStarterDictionary('sundar');
    expect(byRomHi?.word).toBe('Beautiful');
  });
});

describe('SM-2 spaced repetition scheduler', () => {
  const baseWord: SavedWordRecord = {
    id: 'sw-test',
    word: 'Improve',
    normalizedWord: 'improve',
    collectionIds: ['col-daily'],
    status: 'normal',
    stage: 'new',
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    dueAt: 0,
    createdAt: 0,
    updatedAt: 0,
  };

  it('advances intervals on Good/Easy and resets on Again', () => {
    const now = 1_700_000_000_000;
    const step1 = scheduleNextReview(baseWord, 4, now);
    expect(step1.repetitions).toBe(1);
    expect(step1.intervalDays).toBe(1);
    expect(step1.stage).toBe('learning');

    const step2 = scheduleNextReview(step1, 4, now);
    expect(step2.repetitions).toBe(2);
    expect(step2.intervalDays).toBe(4);
    expect(step2.stage).toBe('review');

    const reset = scheduleNextReview(step2, 1, now);
    expect(reset.repetitions).toBe(0);
    expect(reset.intervalDays).toBe(1);
    expect(reset.stage).toBe('learning');
  });
});

describe('local basic writing check', () => {
  it('separates grammar, spelling, and style feedback without mutating input', () => {
    const feedback = runBasicWritingCheck('teh quick brown fox i went  home');
    expect(feedback.source).toBe('local_basic_check');
    expect(feedback.grammar.length).toBeGreaterThan(0);
    expect(feedback.spelling.some((s) => s.includes('teh'))).toBe(true);
    expect(feedback.style.length).toBeGreaterThan(0);
  });
});

