# VocabMate – Ultimate AI English Fluency Platform Report

## 1. Completed Features

### Simplified 6-Item Primary Navigation
- Strictly limited to: **Dashboard** (`/`), **Learning Roadmap** (`/roadmap`), **Speak with AI** (`/speak`), **Translation** (`/translate`), **Practice** (`/practice`), and **My Progress** (`/progress`).
- **Daily 5 Words** (`/daily-words`) remains spotlighted on the Dashboard and accessible as its own route (now including a **Personal Sentences** tab).
- **Settings** (`/settings`) remains behind the header gear icon.
- Mobile bottom bar displays the first 5 primary items, with a dedicated `lg:hidden` **My Progress** shortcut in the top bar so all 6 views stay one tap away on mobile.
- Legacy `/speaking` redirects to `/speak`.

### Complete Speaking Confidence System (`src/features/speak/SpeakPage.tsx`)
- **Conversation Partner**: 13 real-life modes (Beginner Warm-up, Daily Casual Chat, College & Campus, Friends & Family, Shopping & Stores, Travelling & Transport, Asking for Directions, Phone Conversations, Workplace Updates, Job Interview, Group Discussion, Public Speaking, Professional Communication).
- **Feedback Modes**: `gentle`, `detailed`, and `conversation_only`.
- **Voice & Text Support**: Web Speech STT input (`createSpeechRecognizer`) where supported, SpeechSynthesis playback with animated `AudioWaveBars`, and full text fallback.
- **Instant Coaching Feedback**: Displays `You said`, `Suggested correction`, `Why`, `More natural phrasing`, and `Practical tip` — transparently badged as `Offline coach mode` (`local_coach`) when running offline, with optional Supabase `ai-language` invocation when connected.
- **Pronunciation Training**: Minimal pairs (`ship/sheep`, `very/worry`, `sit/seat`, `think/thank`, `RE-cord/re-CORD`, `cat/cut`) with normal & slow (0.7×) playback and TE/HI sound tips shown only when `learningLanguage` matches. Explicitly states that browser audio does not measure phonetic accent accuracy.
- **Speak Without Translating**: 6 think-in-English prompts with a 60-second countdown timer, mic/text input, and session saving.
- **Session History**: Persisted locally in Dexie v4 (`speakingSessions`) with delete support and scenario repeat.

### User-Created Sentences & Words (`src/features/daily-words/DailyWordsPage.tsx`)
- Added **Personal** tab backed by Dexie v4 (`personalSentences`).
- Supports adding entries with collection name, situation, optional TE/HI meanings, search/filter, and delete.
- **Check sentence** uses `runBasicWritingCheck` (`local_basic_check`) and **never overwrites `originalSentence`** — shows `Original → Suggested correction → Explanation` so the user decides whether to mark the suggestion accepted.

### Honest Speaking Confidence Progress (`src/features/progress/ProgressPage.tsx`)
- Added **Speaking Confidence Activity** metrics computed strictly from saved records: Sessions, Responses, Average words per reply, and Personal entries.
- Intentionally avoids any invented overall fluency percentage.

### Secure Bring-Your-Own-Key (BYOK) Vault
- **SQL Migration**: `supabase/migrations/004_fluency_and_byok.sql` creates:
  - `public.user_ai_keys` (AES-256-GCM ciphertext, IV, masked 4-char `key_hint`, `provider`, `model`, `is_default`, `test_status`, `last_tested_at`) with **RLS enabled and direct client privileges revoked** (`REVOKE ALL ... FROM anon, authenticated`).
  - `public.speaking_sessions` and `public.personal_sentences` with owner-only RLS (`auth.uid() = user_id`).
- **Edge Function**: `supabase/functions/ai-key-vault/index.ts` authenticates caller JWT, encrypts/decrypts via Web Crypto AES-256-GCM (`BYOK_ENCRYPTION_KEY`), exposes `status`, `save`, `test`, `set_default`, and `delete`, never returns plaintext/ciphertext, and never logs keys or auth headers.
- **Settings UI**: `src/features/settings/SettingsPage.tsx` provides provider/model selectors, masked password input (wiped from React state before submit), test/default/remove actions, explicit billing notice, and an honest disabled notice when Supabase is not configured locally (never fake-saving keys in `localStorage`).

### Content Validation Layer (`src/services/validation/contentValidator.ts`)
- Zod schemas for AI vocabulary and translation responses (`validateVocabularyItem`, `validateTranslationResponse`), rejecting duplicates, invalid parts of speech, and synonym/antonym overlaps.

## 2. Database Migrations
Run in order in your Supabase project:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_roadmap_progression.sql`
3. `supabase/migrations/003_daily_words.sql`
4. `supabase/migrations/004_fluency_and_byok.sql` *(new)*

Local browser storage uses **Dexie v4** (`speakingSessions` and `personalSentences` added cleanly on top of v1–v3).

## 3. Required External API Configuration
Frontend (`.env.local` — public only):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Supabase Edge Function secrets (`supabase secrets set KEY=VALUE` — NEVER prefix with `VITE_`):
- `GEMINI_API_KEY` (optional app-level Gemini key)
- `OPENROUTER_API_KEY` (optional app-level OpenRouter key)
- `BYOK_ENCRYPTION_KEY` (required for BYOK vault — generate via `openssl rand -base64 32`)

Deploy Edge Functions:
- `supabase functions deploy ai-language`
- `supabase functions deploy ai-key-vault`

## 4. Security Verification Results
- Automated scan over `src/` confirmed zero references to `VITE_GEMINI`, `VITE_OPENROUTER`, `VITE_BYOK`, or `localStorage.setItem` storing API keys.
- Only non-sensitive preferences (`uiLanguage`, `colorScheme`, app prefs, sidebar state) are stored in `localStorage`.
- No fake save path exists when Supabase is unconfigured.

## 5. Pending / External Items
- Live Gemini / OpenRouter responses, cloud sync, and encrypted BYOK vault activation require connecting a live Supabase project and deploying `001`–`004` migrations + Edge Functions with secrets above.
- Interactive Chrome browser smoke-testing could not be automated in this environment because remote debugging (`DevToolsActivePort`) is disabled; please refresh `http://localhost:5173/` manually to inspect visually.
- Production build emits a non-blocking Vite chunk-size warning (~1.38 MB main bundle) — future `React.lazy` route splitting is recommended.

## 6. Test & Build Verification
- `npm run typecheck` (`tsc --noEmit`): **PASS (exit 0)**
- `npm run test` (`vitest run`): **PASS (6 test files, 28/28 tests, exit 0)**
  - `src/test/app.test.tsx` (7 tests) — includes 6-item nav check, zero-TE/HI clean English check across all routes including `/speak`, locked lesson/exam URL guards, winding S-curve roadmap check, Speak with AI tabs & offline coach notice, BYOK honest disabled notice, and TE/HI instant language switching.
  - `src/test/validator.test.ts` (5 tests) — valid item, duplicate check, bad POS, synonym/antonym overlap, translation response schema.
  - `src/test/dailyWords.test.ts` (3 tests), `src/test/language.test.ts` (6 tests), `src/test/progression.test.ts` (4 tests), `src/test/theme.test.ts` (3 tests).
- `npm run build` (`tsc -b && vite build`): **PASS (exit 0)** — Vite 6.4.6 + PWA v2.0.0 precached 7 entries.

