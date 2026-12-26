import { STARTER_DICTIONARY } from '@/data/starterDictionary';
import { db, enqueueSync, recordActivity } from '@/lib/db';
import {
  detectLanguageAndTransliterate,
  normalizeInput,
  normalizeRomanToken,
} from '@/services/language/detectLanguage';
import type {
  DetectedLanguage,
  DictionaryEntryRecord,
  DictionarySense,
} from '@/types/domain';

const FREE_DICTIONARY_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en';

interface FreeDictionaryApiResponseItem {
  word: string;
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings?: {
    partOfSpeech: string;
    definitions: {
      definition: string;
      example?: string;
      synonyms?: string[];
      antonyms?: string[];
    }[];
    synonyms?: string[];
    antonyms?: string[];
  }[];
}

export function findInStarterDictionary(rawQuery: string): DictionaryEntryRecord | null {
  const q = normalizeInput(rawQuery).toLowerCase();
  if (!q) return null;
  const normQ = normalizeRomanToken(q);

  for (const entry of STARTER_DICTIONARY) {
    if (entry.normalizedWord === q) return entry;
    if (entry.teMeaning?.toLowerCase().includes(q)) return entry;
    if (entry.hiMeaning?.toLowerCase().includes(q)) return entry;
    if (
      entry.romanizedTeAliases?.some(
        (alias) => alias.toLowerCase() === q || normalizeRomanToken(alias) === normQ,
      )
    ) {
      return entry;
    }
    if (
      entry.romanizedHiAliases?.some(
        (alias) => alias.toLowerCase() === q || normalizeRomanToken(alias) === normQ,
      )
    ) {
      return entry;
    }
  }
  return null;
}

export function getDictionarySuggestions(rawQuery: string, limit = 6): DictionaryEntryRecord[] {
  const q = normalizeInput(rawQuery).toLowerCase();
  if (!q) return STARTER_DICTIONARY.slice(0, limit);
  const normQ = normalizeRomanToken(q);

  return STARTER_DICTIONARY.filter((entry) => {
    if (entry.normalizedWord.includes(q)) return true;
    if (entry.teMeaning?.toLowerCase().includes(q)) return true;
    if (entry.hiMeaning?.toLowerCase().includes(q)) return true;
    if (
      entry.romanizedTeAliases?.some(
        (a) => a.toLowerCase().includes(q) || normalizeRomanToken(a).includes(normQ),
      )
    ) {
      return true;
    }
    if (
      entry.romanizedHiAliases?.some(
        (a) => a.toLowerCase().includes(q) || normalizeRomanToken(a).includes(normQ),
      )
    ) {
      return true;
    }
    return false;
  }).slice(0, limit);
}

export interface LookupResult {
  entry?: DictionaryEntryRecord;
  error?: string;
  offlineFallbackUsed?: boolean;
  detectedLanguage: DetectedLanguage;
  transliteration?: string;
}

export async function lookupWord(
  rawQuery: string,
  options: { saveHistory?: boolean; manualLang?: DetectedLanguage } = {},
): Promise<LookupResult> {
  const query = normalizeInput(rawQuery);
  if (!query) {
    return { error: 'Please enter a word to search.', detectedLanguage: 'unknown' };
  }

  const detection = detectLanguageAndTransliterate(query, options.manualLang);

  // 1. Check verified Core Offline Starter Pack first (supports EN, TE, HI, Romanized!)
  const starterMatch = findInStarterDictionary(query);
  if (starterMatch) {
    const record: DictionaryEntryRecord = {
      ...starterMatch,
      id: `dict-${starterMatch.normalizedWord}`,
      detectedLanguage: detection.detectedLanguage,
      timestamp: Date.now(),
    };
    if (options.saveHistory !== false) {
      await db.dictionaryHistory.put(record);
      await recordActivity({ searchesCount: 1 });
      await enqueueSync({
        entityType: 'dictionary_history',
        entityId: record.id,
        operation: 'upsert',
        payload: record,
      });
    }
    return {
      entry: record,
      detectedLanguage: detection.detectedLanguage,
      transliteration: detection.transliteration,
    };
  }

  // 2. Check previously cached history in IndexedDB (instant offline reuse!)
  const normKey = query.toLowerCase();
  const cached = await db.dictionaryHistory
    .where('normalizedWord')
    .equals(normKey)
    .first();
  if (cached) {
    return {
      entry: cached,
      offlineFallbackUsed: !navigator.onLine,
      detectedLanguage: detection.detectedLanguage,
      transliteration: detection.transliteration,
    };
  }

  // 3. For English words when online, call the real Free Dictionary API (no key required)
  if (detection.detectedLanguage === 'en' && navigator.onLine) {
    try {
      const response = await fetch(
        `${FREE_DICTIONARY_URL}/${encodeURIComponent(normKey)}`,
      );
      if (!response.ok) {
        if (response.status === 404) {
          return {
            error: `No verified English dictionary entry was found for "${query}". Check spelling or try another word.`,
            detectedLanguage: detection.detectedLanguage,
            transliteration: detection.transliteration,
          };
        }
        return {
          error: `Dictionary service returned HTTP ${response.status}. Please try again later.`,
          detectedLanguage: detection.detectedLanguage,
        };
      }

      const data = (await response.json()) as FreeDictionaryApiResponseItem[];
      const first = data[0];
      if (!first || !first.meanings?.length) {
        return {
          error: `No definitions were returned for "${query}".`,
          detectedLanguage: detection.detectedLanguage,
        };
      }

      const phonetic =
        first.phonetic || first.phonetics?.find((p) => p.text)?.text || undefined;
      const audioUrl =
        first.phonetics?.find((p) => p.audio && p.audio.length > 0)?.audio || undefined;

      const senses: DictionarySense[] = first.meanings.flatMap((meaning) => {
        const groupSynonyms = meaning.synonyms ?? [];
        const groupAntonyms = meaning.antonyms ?? [];
        return meaning.definitions.slice(0, 3).map((def) => ({
          partOfSpeech: meaning.partOfSpeech,
          definition: def.definition,
          examples: def.example ? [{ en: def.example }] : [],
          synonyms: Array.from(
            new Set([...(def.synonyms ?? []), ...groupSynonyms]),
          ).slice(0, 8),
          antonyms: Array.from(
            new Set([...(def.antonyms ?? []), ...groupAntonyms]),
          ).slice(0, 8),
        }));
      });

      const entry: DictionaryEntryRecord = {
        id: `dict-${first.word.toLowerCase()}`,
        word: first.word,
        normalizedWord: first.word.toLowerCase(),
        detectedLanguage: 'en',
        phonetic,
        audioUrl,
        senses,
        source: 'free_dictionary_api',
        needsVerification: true,
        verifiedNotice:
          'English definitions, IPA, and audio are live from Free Dictionary API. Telugu/Hindi meanings and usage explanations require the configured Supabase translation/AI backend.',
        timestamp: Date.now(),
      };

      if (options.saveHistory !== false) {
        await db.dictionaryHistory.put(entry);
        await recordActivity({ searchesCount: 1 });
        await enqueueSync({
          entityType: 'dictionary_history',
          entityId: entry.id,
          operation: 'upsert',
          payload: entry,
        });
      }

      return { entry, detectedLanguage: 'en' };
    } catch {
      return {
        error:
          'Could not reach the live dictionary API right now. Previously searched words and the Core Offline Starter Pack remain available offline.',
        detectedLanguage: detection.detectedLanguage,
        transliteration: detection.transliteration,
      };
    }
  }

  if (!navigator.onLine) {
    return {
      error: `"${query}" is not yet in your offline cache or Core Starter Pack. Connect to the internet to look up new words.`,
      detectedLanguage: detection.detectedLanguage,
      transliteration: detection.transliteration,
    };
  }

  return {
    error: `Live Telugu/Hindi/Romanized dictionary lookup for "${query}" requires the Supabase Edge Function (ai-language). Meanwhile, search any word in the Core Offline Starter Pack or an English word via Free Dictionary API.`,
    detectedLanguage: detection.detectedLanguage,
    transliteration: detection.transliteration,
  };
}

