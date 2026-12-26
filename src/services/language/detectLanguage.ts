import {
  ROMANIZED_HI_LEXICON,
  ROMANIZED_TE_LEXICON,
  VERIFIED_PHRASES,
} from '@/data/starterPhrases';
import type {
  DetectedLanguage,
  InputScript,
  LanguageDetectionResult,
} from '@/types/domain';

const TELUGU_REGEX = /[\u0C00-\u0C7F]/;
const DEVANAGARI_REGEX = /[\u0900-\u097F]/;
const LATIN_REGEX = /[A-Za-z]/;

const TELUGU_ROMAN_MARKERS = new Set([
  'naku',
  'naaku',
  'nenu',
  'meeru',
  'miru',
  'ela',
  'unnaru',
  'undi',
  'nerchukovali',
  'andhamaina',
  'andamaina',
  'manchi',
  'manchidi',
  'pusthakam',
  'pustakam',
  'neeru',
  'neellu',
  'ekkada',
  'emiti',
  'enti',
  'chala',
  'konchem',
  'bagundi',
  'baagundi',
  'dhanyavadalu',
  'kshaminchandi',
  'matladandi',
  'artham',
  'kaledu',
  'samayam',
  'santosham',
  'santhosham',
  'dayachesi',
  'avakasam',
  'gauravam',
  'opika',
]);

const HINDI_ROMAN_MARKERS = new Set([
  'mujhe',
  'main',
  'aap',
  'kaise',
  'kaisa',
  'hain',
  'hai',
  'hoon',
  'seekhni',
  'sikhni',
  'seekhna',
  'sikhna',
  'sundar',
  'soondar',
  'achha',
  'accha',
  'acha',
  'kitab',
  'kitaab',
  'paani',
  'samajh',
  'nahi',
  'aaya',
  'theek',
  'thik',
  'kahan',
  'kaha',
  'kya',
  'naam',
  'aapka',
  'dhanyawad',
  'shukriya',
  'kripya',
  'dheere',
  'boliye',
  'madad',
  'dost',
  'samay',
  'kaam',
  'imaandar',
]);

export function normalizeInput(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').normalize('NFC');
}

export function normalizeRomanToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/[^a-z']/g, '')
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/bh/g, 'b')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/chh/g, 'ch');
}

export function detectScript(text: string): InputScript {
  const hasTe = TELUGU_REGEX.test(text);
  const hasHi = DEVANAGARI_REGEX.test(text);
  const hasLa = LATIN_REGEX.test(text);

  const count = Number(hasTe) + Number(hasHi) + Number(hasLa);
  if (count === 0) return 'unknown';
  if (count > 1) return 'mixed';
  if (hasTe) return 'telugu';
  if (hasHi) return 'devanagari';
  return 'latin';
}

function transliterateFromLexicon(
  input: string,
  lexicon: Record<string, string>,
): { text: string; matchedTokens: number; totalTokens: number } {
  const tokens = input.split(/\s+/);
  let matched = 0;

  // Check normalized lookup map for spelling variations
  const normalizedMap = new Map<string, string>();
  for (const [k, v] of Object.entries(lexicon)) {
    normalizedMap.set(normalizeRomanToken(k), v);
  }

  const out = tokens.map((tok) => {
    const clean = tok.toLowerCase().replace(/[^a-z]/g, '');
    if (!clean) return tok;
    const direct = lexicon[clean];
    if (direct) {
      matched += 1;
      return direct;
    }
    const fuzzy = normalizedMap.get(normalizeRomanToken(clean));
    if (fuzzy) {
      matched += 1;
      return fuzzy;
    }
    return tok;
  });

  return { text: out.join(' '), matchedTokens: matched, totalTokens: tokens.length };
}

export function detectLanguageAndTransliterate(
  rawInput: string,
  manualHint?: DetectedLanguage,
): LanguageDetectionResult {
  const normalizedInput = normalizeInput(rawInput);
  if (!normalizedInput) {
    return {
      originalInput: rawInput,
      normalizedInput: '',
      detectedLanguage: 'unknown',
      script: 'unknown',
      confidence: 0,
      transliterationCandidates: [],
      isAmbiguous: false,
      note: 'Enter text to detect language and script.',
    };
  }

  const script = detectScript(normalizedInput);

  if (script === 'telugu') {
    return {
      originalInput: rawInput,
      normalizedInput,
      detectedLanguage: 'te',
      script,
      confidence: 0.99,
      transliteration: normalizedInput,
      transliterationCandidates: [normalizedInput],
      isAmbiguous: false,
      note: 'Telugu Unicode script detected.',
    };
  }

  if (script === 'devanagari') {
    return {
      originalInput: rawInput,
      normalizedInput,
      detectedLanguage: 'hi',
      script,
      confidence: 0.99,
      transliteration: normalizedInput,
      transliterationCandidates: [normalizedInput],
      isAmbiguous: false,
      note: 'Devanagari (Hindi) Unicode script detected.',
    };
  }

  if (script === 'mixed') {
    return {
      originalInput: rawInput,
      normalizedInput,
      detectedLanguage: 'mixed',
      script,
      confidence: 0.85,
      transliteration: normalizedInput,
      transliterationCandidates: [normalizedInput],
      isAmbiguous: true,
      note: 'Mixed scripts detected. Select the primary source language if needed.',
    };
  }

  // Latin input: distinguish English vs Romanized Telugu vs Romanized Hindi
  const lower = normalizedInput.toLowerCase();

  // Exact verified phrase match first
  const tePhrase = VERIFIED_PHRASES.find((p) =>
    p.romanizedTe.some((r) => normalizeRomanToken(r) === normalizeRomanToken(lower)),
  );
  if (tePhrase) {
    return {
      originalInput: rawInput,
      normalizedInput,
      detectedLanguage: 'te-Latn',
      script,
      confidence: 0.95,
      transliteration: tePhrase.te,
      transliterationCandidates: [tePhrase.te],
      isAmbiguous: false,
      note: 'Romanized Telugu phrase recognized via offline lexicon.',
    };
  }

  const hiPhrase = VERIFIED_PHRASES.find((p) =>
    p.romanizedHi.some((r) => normalizeRomanToken(r) === normalizeRomanToken(lower)),
  );
  if (hiPhrase) {
    return {
      originalInput: rawInput,
      normalizedInput,
      detectedLanguage: 'hi-Latn',
      script,
      confidence: 0.95,
      transliteration: hiPhrase.hi,
      transliterationCandidates: [hiPhrase.hi],
      isAmbiguous: false,
      note: 'Romanized Hindi phrase recognized via offline lexicon.',
    };
  }

  const words = lower.split(/\s+/).map((w) => w.replace(/[^a-z]/g, '')).filter(Boolean);
  let teScore = 0;
  let hiScore = 0;

  const teNormSet = new Set(Array.from(TELUGU_ROMAN_MARKERS).map(normalizeRomanToken));
  const hiNormSet = new Set(Array.from(HINDI_ROMAN_MARKERS).map(normalizeRomanToken));

  for (const w of words) {
    const nw = normalizeRomanToken(w);
    if (TELUGU_ROMAN_MARKERS.has(w) || teNormSet.has(nw)) teScore += 1;
    if (HINDI_ROMAN_MARKERS.has(w) || hiNormSet.has(nw)) hiScore += 1;
  }

  if (manualHint === 'te-Latn' || (teScore > 0 && teScore > hiScore)) {
    const converted = transliterateFromLexicon(normalizedInput, ROMANIZED_TE_LEXICON);
    const hasMixedEnglish = converted.matchedTokens < converted.totalTokens;
    return {
      originalInput: rawInput,
      normalizedInput,
      detectedLanguage: 'te-Latn',
      script,
      confidence: Math.min(0.92, 0.55 + teScore * 0.15),
      transliteration: converted.text,
      transliterationCandidates: [converted.text],
      isAmbiguous: hasMixedEnglish,
      note: hasMixedEnglish
        ? 'Partial Romanized Telugu conversion (offline lexicon). You can edit the Telugu text or connect AI4Bharat IndicXlit in Phase 3+.'
        : 'Romanized Telugu converted via offline lexicon. Edit if spelling differs.',
    };
  }

  if (manualHint === 'hi-Latn' || (hiScore > 0 && hiScore > teScore)) {
    const converted = transliterateFromLexicon(normalizedInput, ROMANIZED_HI_LEXICON);
    const hasMixedEnglish = converted.matchedTokens < converted.totalTokens;
    return {
      originalInput: rawInput,
      normalizedInput,
      detectedLanguage: 'hi-Latn',
      script,
      confidence: Math.min(0.92, 0.55 + hiScore * 0.15),
      transliteration: converted.text,
      transliterationCandidates: [converted.text],
      isAmbiguous: hasMixedEnglish,
      note: hasMixedEnglish
        ? 'Partial Romanized Hindi conversion (offline lexicon). You can edit the Hindi text or connect AI4Bharat IndicXlit.'
        : 'Romanized Hindi converted via offline lexicon. Edit if spelling differs.',
    };
  }

  // Tie between TE and HI (e.g. "samay" / "pani" / "namaskaram")
  if (teScore > 0 && teScore === hiScore) {
    const teCand = transliterateFromLexicon(normalizedInput, ROMANIZED_TE_LEXICON).text;
    const hiCand = transliterateFromLexicon(normalizedInput, ROMANIZED_HI_LEXICON).text;
    return {
      originalInput: rawInput,
      normalizedInput,
      detectedLanguage: 'te-Latn',
      script,
      confidence: 0.5,
      transliteration: teCand,
      transliterationCandidates: [teCand, hiCand].filter((v, i, a) => a.indexOf(v) === i),
      isAmbiguous: true,
      note: 'Ambiguous Romanized input (could be Telugu or Hindi). Please confirm the source language.',
    };
  }

  return {
    originalInput: rawInput,
    normalizedInput,
    detectedLanguage: manualHint ?? 'en',
    script,
    confidence: 0.78,
    transliterationCandidates: [],
    isAmbiguous: false,
    note: 'English (Latin script) detected. If this is Romanized Telugu or Hindi, select the language manually.',
  };
}

