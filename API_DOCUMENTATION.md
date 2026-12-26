# API Documentation (`API_DOCUMENTATION.md`)

## 1. Public Dictionary API (Client, No Key Required)

- Endpoint: `GET https://api.dictionaryapi.dev/api/v2/entries/en/{word}`
- Used in: `src/services/dictionary/dictionaryService.ts`
- Behavior: Provides live English definitions, IPA phonetics, audio URLs, examples, synonyms, and antonyms. Results are cached in IndexedDB and marked with a verification notice noting that Telugu/Hindi meanings require the backend.

## 2. Supabase Edge Function: `ai-language`

- File: `supabase/functions/ai-language/index.ts`
- Method: `POST`
- Supported `action` values: `translate`, `transliterate`, `writing_feedback`, `explain`
- Request JSON:
  ```json
  {
    "action": "translate",
    "text": "నాకు ఇంగ్లీష్ నేర్చుకోవాలి",
    "sourceLang": "te",
    "targetLang": "en",
    "detectedLanguage": "te"
  }
  ```
- Response JSON:
  ```json
  {
    "normalizedText": "నాకు ఇంగ్లీష్ నేర్చుకోవాలి",
    "detectedLanguage": "te",
    "transliterationOutput": null,
    "translatedText": "I want to learn English",
    "alternativeTranslations": ["I would like to learn English."],
    "contextExplanation": "...",
    "formalNote": null,
    "examples": [{ "en": "...", "te": "...", "hi": "..." }]
  }
  ```
- Safeguards: Input length cap (`2000` chars), action allowlist, best-effort per-isolate rate limit (`30 req/min`), secrets read exclusively from `Deno.env`.
- Note on AI4Bharat IndicXlit / IndicTrans2: Self-hosted inference endpoints can be plugged directly into this Edge Function without changing any frontend code.

