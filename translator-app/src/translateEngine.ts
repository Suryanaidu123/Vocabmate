import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

export type LangCode = 'en' | 'te' | 'hi';

export interface TranslationEntry {
  id: string;
  input: string;
  sourceLang: LangCode;
  targetLang: LangCode;
  translatedText: string;
  transliteration?: string;
  alternatives?: string[];
  meaning: string;
  partOfSpeech?: string;
  phonetic?: string;
  formalNote?: string;
  howToUse: string[];
  examples: string[];
  synonyms: string[];
  antonyms: string[];
  provider: 'ai' | 'live_api';
  timestamp: number;
}

const HISTORY_KEY = 'translator.history.v1';
const THEME_KEY = 'translator.theme.v1';

export const LANG_LABEL: Record<LangCode, string> = {
  en: 'English',
  te: 'Telugu',
  hi: 'Hindi',
};

export const LANG_NATIVE: Record<LangCode, string> = {
  en: 'English',
  te: 'తెలుగు',
  hi: 'हिन्दी',
};

export const SPEECH_LANG: Record<LangCode, string> = {
  en: 'en-US',
  te: 'te-IN',
  hi: 'hi-IN',
};

export function loadHistory(): TranslationEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveHistory(items: TranslationEntry[]): void {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 120)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedTheme(): 'light' | 'dark' | null {
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage quota errors
  }
}

export function detectScript(text: string): {
  label: string;
  scriptLang: LangCode | null;
} {
  if (/[\u0C00-\u0C7F]/.test(text)) return { label: 'Telugu Script', scriptLang: 'te' };
  if (/[\u0900-\u097F]/.test(text)) return { label: 'Hindi Script', scriptLang: 'hi' };
  if (/[A-Za-z]/.test(text)) return { label: 'English / Romanized', scriptLang: 'en' };
  return { label: 'Auto', scriptLang: null };
}

export async function speakNative(
  text: string,
  lang: LangCode,
  onDone?: () => void,
): Promise<void> {
  const clean = text.trim();
  if (!clean) {
    onDone?.();
    return;
  }
  if (Capacitor.isNativePlatform()) {
    try {
      await TextToSpeech.stop().catch(() => {});
      await TextToSpeech.speak({
        text: clean,
        lang: SPEECH_LANG[lang],
        rate: 0.94,
        pitch: 1.02,
        volume: 1.0,
      });
      onDone?.();
      return;
    } catch {
      // Fallback to browser synthesis
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = SPEECH_LANG[lang];
    u.rate = 0.94;
    u.onend = () => onDone?.();
    u.onerror = () => onDone?.();
    window.speechSynthesis.speak(u);
    return;
  }
  onDone?.();
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit | undefined,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

interface DictApiEntry {
  phonetic?: string;
  phonetics?: { text?: string }[];
  meanings?: {
    partOfSpeech?: string;
    definitions?: {
      definition?: string;
      example?: string;
      synonyms?: string[];
      antonyms?: string[];
    }[];
    synonyms?: string[];
    antonyms?: string[];
  }[];
}

interface DatamuseWord {
  word: string;
}

interface EnglishEnrichment {
  meaning?: string;
  partOfSpeech?: string;
  phonetic?: string;
  examples: string[];
  synonyms: string[];
  antonyms: string[];
}

function pickBestMeaning(
  meanings: NonNullable<DictApiEntry['meanings']>,
  targetWord: string,
): { meaning?: string; partOfSpeech?: string } {
  const circular = new RegExp(`^(someone|something|one) who is\\s+${targetWord}\\b`, 'i');
  const candidates = meanings.flatMap((m) =>
    (m.definitions ?? [])
      .filter((d) => Boolean(d.definition?.trim()))
      .map((d) => ({
        partOfSpeech: m.partOfSpeech,
        definition: d.definition!.trim(),
        hasExample: Boolean(d.example),
        isCircular: circular.test(d.definition!.trim()),
      })),
  );
  if (candidates.length === 0) return {};

  const preferred =
    candidates.find((c) => !c.isCircular && c.hasExample) ??
    candidates.find((c) => !c.isCircular) ??
    candidates[0];

  return {
    meaning: preferred.definition,
    partOfSpeech: preferred.partOfSpeech,
  };
}

async function fetchEnglishDictionary(word: string): Promise<EnglishEnrichment | null> {
  const cleaned = word.trim().toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '');
  if (!cleaned || !/^[a-z-]+$/.test(cleaned)) return null;

  const [dictResult, synResult, antResult] = await Promise.allSettled([
    fetchWithTimeout(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleaned)}`,
      undefined,
      6500,
    ).then(async (r) => (r.ok ? ((await r.json()) as DictApiEntry[]) : null)),
    fetchWithTimeout(
      `https://api.datamuse.com/words?rel_syn=${encodeURIComponent(cleaned)}&max=6`,
      undefined,
      4500,
    ).then(async (r) => (r.ok ? ((await r.json()) as DatamuseWord[]) : [])),
    fetchWithTimeout(
      `https://api.datamuse.com/words?rel_ant=${encodeURIComponent(cleaned)}&max=6`,
      undefined,
      4500,
    ).then(async (r) => (r.ok ? ((await r.json()) as DatamuseWord[]) : [])),
  ]);

  const first =
    dictResult.status === 'fulfilled' && Array.isArray(dictResult.value)
      ? dictResult.value[0]
      : undefined;

  const synSet = new Set<string>();
  const antSet = new Set<string>();
  const examples: string[] = [];

  let meaning: string | undefined;
  let partOfSpeech: string | undefined;
  let phonetic: string | undefined;

  if (first?.meanings?.length) {
    const picked = pickBestMeaning(first.meanings, cleaned);
    meaning = picked.meaning;
    partOfSpeech = picked.partOfSpeech;
    phonetic =
      first.phonetic || first.phonetics?.find((p) => p.text)?.text || undefined;

    for (const m of first.meanings) {
      for (const s of m.synonyms ?? []) synSet.add(s.toLowerCase());
      for (const a of m.antonyms ?? []) antSet.add(a.toLowerCase());
      for (const d of m.definitions ?? []) {
        if (d.example && examples.length < 3) examples.push(d.example);
        for (const s of d.synonyms ?? []) synSet.add(s.toLowerCase());
        for (const a of d.antonyms ?? []) antSet.add(a.toLowerCase());
      }
    }
  }

  if (synResult.status === 'fulfilled' && Array.isArray(synResult.value)) {
    for (const item of synResult.value) {
      const w = item.word?.trim().toLowerCase();
      if (w && w !== cleaned) synSet.add(w);
    }
  }

  if (antResult.status === 'fulfilled' && Array.isArray(antResult.value)) {
    for (const item of antResult.value) {
      const w = item.word?.trim().toLowerCase();
      if (w && w !== cleaned) antSet.add(w);
    }
  }

  if (!meaning && synSet.size === 0 && antSet.size === 0 && examples.length === 0) {
    return null;
  }

  return {
    meaning,
    partOfSpeech,
    phonetic,
    examples,
    synonyms: Array.from(synSet).slice(0, 6),
    antonyms: Array.from(antSet).slice(0, 6),
  };
}

function buildUsageTips(
  input: string,
  translated: string,
  pos: string | undefined,
  sourceLang: LangCode,
  targetLang: LangCode,
): string[] {
  const tips: string[] = [];
  const wordCount = input.trim().split(/\s+/).length;

  if (pos === 'verb') {
    tips.push('Use as an action word directly after the subject (Pattern: Subject + verb).');
    tips.push('Match the verb form (V1 / V2 / V3 / -ing) to past, present, or future time.');
  } else if (pos === 'adjective') {
    tips.push('Place before a noun (a beautiful place) or after am/is/are (it is beautiful).');
  } else if (pos === 'noun') {
    tips.push('Use "a / an" for one general item and "the" for a specific known item.');
  } else if (pos === 'adverb') {
    tips.push('Use to describe how, when, or how often an action happens.');
  } else if (pos === 'preposition') {
    tips.push('Place before a noun or pronoun to show time, place, or direction.');
  } else if (wordCount === 1) {
    tips.push(`Say a short everyday sentence with "${translated}" to remember how it sounds naturally.`);
  }

  tips.push(
    `${LANG_LABEL[sourceLang]} → ${LANG_LABEL[targetLang]}: use "${translated}" based on context rather than word-for-word order.`,
  );

  return tips.slice(0, 3);
}

interface LiveTranslateResult {
  translatedText: string;
  transliteration?: string;
  sourcePhonetic?: string;
  alternatives: string[];
}

async function callGtxTranslate(
  text: string,
  source: LangCode,
  target: LangCode,
): Promise<LiveTranslateResult> {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx` +
    `&sl=${encodeURIComponent(source)}&tl=${encodeURIComponent(target)}` +
    `&dt=t&dt=bd&dt=rm&q=${encodeURIComponent(text)}`;
  const res = await fetchWithTimeout(url, undefined, 9000);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const data = (await res.json()) as unknown[];
  const sentences = Array.isArray(data[0]) ? data[0] : [];

  const chunks: string[] = [];
  let transliteration: string | undefined;
  let sourcePhonetic: string | undefined;

  for (const row of sentences) {
    if (!Array.isArray(row)) continue;
    if (typeof row[0] === 'string' && row[0]) {
      chunks.push(row[0]);
    } else if (row[0] === null && row[1] === null) {
      if (typeof row[2] === 'string' && row[2].trim()) {
        transliteration = row[2].trim();
      }
      if (typeof row[3] === 'string' && row[3].trim()) {
        sourcePhonetic = row[3].trim();
      }
    }
  }

  const translatedText = chunks.join('').trim();
  if (!translatedText) throw new Error('EMPTY');

  // Extract dictionary alternatives from dt=bd block (data[1])
  const altSet = new Set<string>();
  const dictBlock = Array.isArray(data[1]) ? data[1] : [];
  for (const group of dictBlock) {
    if (!Array.isArray(group) || !Array.isArray(group[1])) continue;
    for (const term of group[1]) {
      if (typeof term === 'string') {
        const clean = term.trim();
        if (clean && clean.toLowerCase() !== translatedText.toLowerCase()) {
          altSet.add(clean);
        }
      }
    }
  }

  return {
    translatedText,
    transliteration:
      transliteration && transliteration.toLowerCase() !== translatedText.toLowerCase()
        ? transliteration
        : undefined,
    sourcePhonetic,
    alternatives: Array.from(altSet).slice(0, 6),
  };
}

async function callMyMemoryFallback(
  text: string,
  source: LangCode,
  target: LangCode,
): Promise<LiveTranslateResult> {
  const res = await fetchWithTimeout(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${source}|${target}`,
    undefined,
    10_000,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as {
    responseStatus?: number | string;
    responseData?: { translatedText?: string };
  };
  const status = Number(json.responseStatus ?? 200);
  const translatedText = json.responseData?.translatedText?.trim() ?? '';
  if (
    !translatedText ||
    status >= 400 ||
    /^MYMEMORY WARNING/i.test(translatedText) ||
    /^INVALID LANGUAGE PAIR/i.test(translatedText)
  ) {
    throw new Error('UNAVAILABLE');
  }
  return { translatedText, alternatives: [] };
}

async function translateLive(
  text: string,
  source: LangCode,
  target: LangCode,
): Promise<LiveTranslateResult> {
  try {
    return await callGtxTranslate(text, source, target);
  } catch {
    return await callMyMemoryFallback(text, source, target);
  }
}

/**
 * Real-time translation engine:
 * 1. Auto-uses optional hosted `/api/ai` endpoint (Gemini / OpenRouter) when `VITE_API_BASE_URL` is configured.
 * 2. Uses live real-time neural translation + Free Dictionary API + Datamuse API for accurate
 *    Telugu / Hindi / English translation, transliteration, meaning, examples, synonyms & antonyms.
 *    ZERO secret API keys are ever bundled inside this APK.
 */
export async function performTranslation(
  rawInput: string,
  sourceLang: LangCode,
  targetLang: LangCode,
): Promise<{ entry?: TranslationEntry; effectiveSource?: LangCode; error?: string }> {
  const input = rawInput.trim();
  if (!input) return { error: 'Please type a word or sentence to translate.' };

  // Auto-align source script if user pastes Telugu or Hindi Unicode directly
  const script = detectScript(input);
  let effectiveSource = sourceLang;
  if (script.scriptLang === 'te' || script.scriptLang === 'hi') {
    if (sourceLang !== script.scriptLang && targetLang !== script.scriptLang) {
      effectiveSource = script.scriptLang;
    }
  }

  if (effectiveSource === targetLang) {
    return { error: 'Source and target languages are the same. Tap the swap button to switch.' };
  }

  const isSingleToken = input.split(/\s+/).length === 1;

  // 1. Optional hosted Gemini/OpenRouter endpoint (no API key inside APK)
  const apiBase =
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
  if (apiBase) {
    try {
      const res = await fetchWithTimeout(
        `${apiBase}/api/ai`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'translate',
            text: input,
            sourceLang: effectiveSource,
            targetLang,
          }),
        },
        16_000,
      );
      if (res.ok) {
        const json = (await res.json()) as {
          status?: string;
          data?: {
            translatedText?: string;
            contextExplanation?: string;
            alternativeTranslations?: string[];
            formalNote?: string | null;
          };
        };
        if (json.status === 'success' && json.data?.translatedText) {
          const translated = json.data.translatedText.trim();
          const dictWord =
            effectiveSource === 'en' ? input : targetLang === 'en' ? translated : '';
          const dict = dictWord ? await fetchEnglishDictionary(dictWord) : null;
          return {
            effectiveSource,
            entry: {
              id: `tr-${Date.now()}`,
              input,
              sourceLang: effectiveSource,
              targetLang,
              translatedText: translated,
              alternatives: json.data.alternativeTranslations ?? [],
              meaning:
                dict?.meaning ||
                json.data.contextExplanation ||
                `${LANG_LABEL[targetLang]} contextual meaning of "${input}".`,
              partOfSpeech: dict?.partOfSpeech,
              phonetic: dict?.phonetic,
              formalNote: json.data.formalNote ?? undefined,
              howToUse: buildUsageTips(
                input,
                translated,
                dict?.partOfSpeech,
                effectiveSource,
                targetLang,
              ),
              examples: dict?.examples ?? [],
              synonyms: dict?.synonyms ?? [],
              antonyms: dict?.antonyms ?? [],
              provider: 'ai',
              timestamp: Date.now(),
            },
          };
        }
      }
    } catch {
      // Gracefully fall back to live open translation
    }
  }

  // 2. Real-time translation + English dictionary & Datamuse enrichment
  try {
    const trPromise = translateLive(input, effectiveSource, targetLang);
    const bridgePromise =
      isSingleToken && effectiveSource !== 'en' && targetLang !== 'en'
        ? translateLive(input, effectiveSource, 'en').catch(() => null)
        : Promise.resolve(null);

    const [tr, bridge] = await Promise.all([trPromise, bridgePromise]);

    const englishLookupWord =
      effectiveSource === 'en'
        ? input
        : targetLang === 'en'
          ? tr.translatedText
          : bridge?.translatedText ?? '';

    const dict = englishLookupWord ? await fetchEnglishDictionary(englishLookupWord) : null;

    const meaningFallback =
      bridge?.translatedText && effectiveSource !== 'en' && targetLang !== 'en'
        ? `English meaning: "${bridge.translatedText}".`
        : `${LANG_LABEL[targetLang]} translation of "${input}".`;

    const phonetic =
      dict?.phonetic ||
      (effectiveSource === 'en' && tr.sourcePhonetic ? `/${tr.sourcePhonetic}/` : undefined);

    return {
      effectiveSource,
      entry: {
        id: `tr-${Date.now()}`,
        input,
        sourceLang: effectiveSource,
        targetLang,
        translatedText: tr.translatedText,
        transliteration: targetLang !== 'en' ? tr.transliteration : undefined,
        alternatives: tr.alternatives.length > 0 ? tr.alternatives : undefined,
        meaning: dict?.meaning ?? meaningFallback,
        partOfSpeech: dict?.partOfSpeech,
        phonetic,
        howToUse: buildUsageTips(
          input,
          tr.translatedText,
          dict?.partOfSpeech,
          effectiveSource,
          targetLang,
        ),
        examples: dict?.examples ?? [],
        synonyms: dict?.synonyms ?? [],
        antonyms: dict?.antonyms ?? [],
        provider: 'live_api',
        timestamp: Date.now(),
      },
    };
  } catch (err) {
    if (err instanceof Error && (err.message === 'UNAVAILABLE' || err.message === 'EMPTY')) {
      return {
        error:
          'Could not get a clean translation right now. Try a simpler word or phrase, or try again shortly.',
      };
    }
    return {
      error:
        'You appear to be offline or the connection timed out. Previous translations remain saved below.',
    };
  }
}
