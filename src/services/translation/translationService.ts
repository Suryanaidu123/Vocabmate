import { STARTER_DICTIONARY } from '@/data/starterDictionary';
import { VERIFIED_PHRASES } from '@/data/starterPhrases';
import { db, enqueueSync, recordActivity } from '@/lib/db';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { callLocalAiTranslate } from '@/services/ai/localAiClient';
import {
  detectLanguageAndTransliterate,
  normalizeInput,
  normalizeRomanToken,
} from '@/services/language/detectLanguage';
import type {
  DetectedLanguage,
  LangCode,
  TranslationResultRecord,
} from '@/types/domain';

export interface TranslateRequest {
  text: string;
  sourceLang: LangCode;
  targetLang: LangCode;
  manualDetectedLang?: DetectedLanguage;
  editedUnicodeInput?: string;
  saveHistory?: boolean;
}

export interface TranslateResponse {
  result?: TranslationResultRecord;
  error?: string;
  needsBackendSetup?: boolean;
}

function matchVerifiedOfflinePhrase(
  input: string,
  sourceLang: LangCode,
  targetLang: LangCode,
): TranslationResultRecord | null {
  const lower = normalizeInput(input).toLowerCase();
  const norm = normalizeRomanToken(lower);
  const detection = detectLanguageAndTransliterate(input);

  for (const phrase of VERIFIED_PHRASES) {
    const matchesEn = phrase.en.toLowerCase() === lower;
    const matchesTe = phrase.te === input.trim();
    const matchesHi = phrase.hi === input.trim();
    const matchesRomTe = phrase.romanizedTe.some(
      (r) => r.toLowerCase() === lower || normalizeRomanToken(r) === norm,
    );
    const matchesRomHi = phrase.romanizedHi.some(
      (r) => r.toLowerCase() === lower || normalizeRomanToken(r) === norm,
    );

    if (matchesEn || matchesTe || matchesHi || matchesRomTe || matchesRomHi) {
      const effectiveSource: LangCode = matchesTe || matchesRomTe
        ? 'te'
        : matchesHi || matchesRomHi
          ? 'hi'
          : matchesEn
            ? 'en'
            : sourceLang;

      return {
        id: `tr-${Date.now()}-${phrase.id}-${targetLang}`,
        originalInput: input,
        detectedLanguage: detection.detectedLanguage,
        sourceScript: detection.script,
        sourceLang: effectiveSource,
        targetLang,
        romanizedInput:
          detection.detectedLanguage === 'te-Latn' ||
          detection.detectedLanguage === 'hi-Latn'
            ? input
            : undefined,
        normalizedText: phrase[effectiveSource],
        transliterationOutput:
          detection.detectedLanguage === 'te-Latn'
            ? phrase.te
            : detection.detectedLanguage === 'hi-Latn'
              ? phrase.hi
              : undefined,
        translatedText: phrase[targetLang],
        alternativeTranslations: [],
        contextExplanation: phrase.context,
        examples: [{ en: phrase.en, te: phrase.te, hi: phrase.hi }],
        formalNote: phrase.formalNote,
        provider: 'starter_pack',
        status: 'success',
        timestamp: Date.now(),
      };
    }
  }

  // Also check single-word matches in verified starter dictionary
  for (const entry of STARTER_DICTIONARY) {
    const matchesEn = entry.normalizedWord === lower;
    const matchesTe = entry.teMeaning?.split('/')[0]?.trim() === input.trim();
    const matchesHi = entry.hiMeaning?.split('/')[0]?.trim() === input.trim();
    const matchesRomTe = entry.romanizedTeAliases?.some(
      (a) => a.toLowerCase() === lower || normalizeRomanToken(a) === norm,
    );
    const matchesRomHi = entry.romanizedHiAliases?.some(
      (a) => a.toLowerCase() === lower || normalizeRomanToken(a) === norm,
    );

    if (matchesEn || matchesTe || matchesHi || matchesRomTe || matchesRomHi) {
      const teText = entry.teMeaning ?? entry.word;
      const hiText = entry.hiMeaning ?? entry.word;
      const targetText =
        targetLang === 'en' ? entry.word : targetLang === 'te' ? teText : hiText;

      return {
        id: `tr-${Date.now()}-${entry.normalizedWord}-${targetLang}`,
        originalInput: input,
        detectedLanguage: detection.detectedLanguage,
        sourceScript: detection.script,
        sourceLang,
        targetLang,
        romanizedInput: matchesRomTe || matchesRomHi ? input : undefined,
        normalizedText: matchesRomTe ? teText : matchesRomHi ? hiText : input,
        transliterationOutput: matchesRomTe ? teText : matchesRomHi ? hiText : undefined,
        translatedText: targetText,
        pronunciation: entry.phonetic,
        alternativeTranslations: [],
        contextExplanation: entry.teExplanation,
        examples: entry.senses.flatMap((s) => s.examples).slice(0, 2),
        formalNote: entry.formalInformal,
        provider: 'starter_pack',
        status: 'success',
        timestamp: Date.now(),
      };
    }
  }

  return null;
}

export async function translateText(req: TranslateRequest): Promise<TranslateResponse> {
  const input = normalizeInput(req.text);
  if (!input) {
    return { error: 'Please enter text to translate.' };
  }
  if (req.sourceLang === req.targetLang) {
    return { error: 'Please choose two different languages for translation.' };
  }

  const effectiveInput = req.editedUnicodeInput?.trim() || input;
  const detection = detectLanguageAndTransliterate(input, req.manualDetectedLang);

  // 1. Check verified offline phrasebook & starter dictionary
  const starterMatch = matchVerifiedOfflinePhrase(
    input,
    req.sourceLang,
    req.targetLang,
  );
  if (starterMatch) {
    if (req.saveHistory !== false) {
      await db.translationHistory.put(starterMatch);
      await recordActivity({ translationsCount: 1 });
      await enqueueSync({
        entityType: 'translation_history',
        entityId: starterMatch.id,
        operation: 'upsert',
        payload: starterMatch,
      });
    }
    return { result: starterMatch };
  }

  // 2. Check cached identical translation in IndexedDB
  const cached = await db.translationHistory
    .filter(
      (item) =>
        item.originalInput.toLowerCase() === input.toLowerCase() &&
        item.sourceLang === req.sourceLang &&
        item.targetLang === req.targetLang,
    )
    .first();
  if (cached) {
    return { result: { ...cached, provider: 'cache' } };
  }

  // 3. Call local server-side /api/ai proxy (reads GEMINI_API_KEY / OPENROUTER_API_KEY from .env securely)
  if (navigator.onLine) {
    const localAi = await callLocalAiTranslate({
      text: effectiveInput,
      sourceLang: req.sourceLang,
      targetLang: req.targetLang,
    });
    if (localAi) {
      const record: TranslationResultRecord = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        originalInput: input,
        detectedLanguage: (localAi.detectedLanguage as DetectedLanguage) ?? detection.detectedLanguage,
        sourceScript: detection.script,
        sourceLang: req.sourceLang,
        targetLang: req.targetLang,
        romanizedInput:
          detection.detectedLanguage === 'te-Latn' ||
          detection.detectedLanguage === 'hi-Latn'
            ? input
            : undefined,
        normalizedText: localAi.normalizedText ?? effectiveInput,
        transliterationOutput: detection.transliteration,
        translatedText: localAi.translatedText,
        alternativeTranslations: localAi.alternativeTranslations,
        contextExplanation: localAi.contextExplanation,
        examples: [],
        formalNote: localAi.formalNote,
        provider: 'edge_function',
        status: 'success',
        timestamp: Date.now(),
      };
      if (req.saveHistory !== false) {
        await db.translationHistory.put(record);
        await recordActivity({ translationsCount: 1 });
      }
      return { result: record };
    }
  }

  // 4. Call Supabase Edge Function (server-side AI4Bharat / Gemini / OpenAI) if configured
  if (isSupabaseConfigured && supabase && navigator.onLine) {
    try {
      const { data, error } = await supabase.functions.invoke('ai-language', {
        body: {
          action: 'translate',
          text: effectiveInput,
          originalInput: input,
          sourceLang: req.sourceLang,
          targetLang: req.targetLang,
          detectedLanguage: detection.detectedLanguage,
        },
      });

      if (error) {
        return {
          error: `Translation backend error: ${error.message}. No fabricated result was displayed.`,
        };
      }

      if (!data?.translatedText) {
        return {
          error: 'The translation provider returned an empty response.',
        };
      }

      const record: TranslationResultRecord = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        originalInput: input,
        detectedLanguage: data.detectedLanguage ?? detection.detectedLanguage,
        sourceScript: detection.script,
        sourceLang: req.sourceLang,
        targetLang: req.targetLang,
        romanizedInput:
          detection.detectedLanguage === 'te-Latn' ||
          detection.detectedLanguage === 'hi-Latn'
            ? input
            : undefined,
        normalizedText: data.normalizedText ?? effectiveInput,
        transliterationOutput: data.transliterationOutput ?? detection.transliteration,
        translatedText: data.translatedText,
        pronunciation: data.pronunciation,
        alternativeTranslations: data.alternativeTranslations ?? [],
        contextExplanation: data.contextExplanation,
        examples: data.examples ?? [],
        formalNote: data.formalNote,
        provider: 'edge_function',
        status: 'success',
        timestamp: Date.now(),
      };

      if (req.saveHistory !== false) {
        await db.translationHistory.put(record);
        await recordActivity({ translationsCount: 1 });
        await enqueueSync({
          entityType: 'translation_history',
          entityId: record.id,
          operation: 'upsert',
          payload: record,
        });
      }

      return { result: record };
    } catch {
      return {
        error: 'Network failure while contacting the translation Edge Function.',
      };
    }
  }

  // Honest message: never fabricate translations
  if (!navigator.onLine) {
    return {
      error:
        'You are offline. Verified starter phrases and your saved translation history remain available, but new translations require an internet connection and configured backend.',
    };
  }

  return {
    needsBackendSetup: true,
    error:
      'Live translation for arbitrary sentences requires deploying the Supabase Edge Function (ai-language) with your AI / IndicTrans2 provider key. No fake translation was generated. Try verified starter phrases (e.g., "naku english nerchukovali", "mujhe english seekhni hai", "how are you?", "andhamaina").',
  };
}

