# VocabMate

A complete, offline-first multilingual English learning platform designed for Telugu and Hindi speakers. Built as an installable Progressive Web App (PWA) ready for Vercel + Supabase deployment and future Capacitor Android packaging.

## Key Capabilities

- **Home Dashboard:** Real local metrics (streak, lessons completed, saved/mastered words, due reviews), deterministic Word of the Day, onboarding goal setup, and recent searches/translations.
- **Smart Multilingual Dictionary:** Live English lookups via Free Dictionary API + verified Core Offline Starter Pack supporting English, Telugu Unicode, Hindi Unicode, Romanized Telugu (`andhamaina`, `manchi`, `pusthakam`), and Romanized Hindi (`sundar`, `achha`, `kitab`). Multi-sense meanings, IPA, audio, examples, common mistakes, synonyms/antonyms, save/copy/share.
- **Multilingual Translator (6 Directions):** TE↔EN, HI↔EN, TE↔HI with automatic script/language detection, spelling-variation normalization, editable transliteration preview, verified offline phrasebook, and replaceable Supabase Edge Function (`ai-language`) backend.
- **Complete Learning Curriculum & Grammar:** CEFR A1–C2 structured lessons and dedicated grammar library with Telugu explanations, Hindi translations, formulas, wrong-vs-correct fixes, and scored quizzes.
- **Practice Engine:** Interactive runner supporting MCQ, fill-in-the-blank, synonyms, antonyms, sentence word arrangement, grammar correction, translation, part of speech, missing word, daily challenge, and Telugu mistake explanations.
- **Speaking, Listening, Reading, Writing & Conversations:** Browser Speech Synthesis (slow/normal), Speech Recognition (honestly distinguished from phonetic grading), self-recording playback, 6 real-life conversation scenarios, Telugu sound guides, graded reading passages, and writing drafts with separate local grammar/spelling/style checks.
- **History & Personal Vocabulary:** Persistent IndexedDB history across 4 tabs (search, filter, sort, favorites, delete, auto-save toggle, CSV/JSON export), custom vocabulary collections, notes, and SM-2 spaced repetition review.
- **Offline Engine & PWA:** `vite-plugin-pwa` Service Worker, downloadable content packs with storage quota readout, and safe `syncOutbox` queue.
- **Supabase Backend & Admin CMS:** Full normalized PostgreSQL migration (`supabase/migrations/001_initial_schema.sql`), strict RLS, Edge Function (`supabase/functions/ai-language/index.ts`), Auth UI (sign up / sign in / password reset), and server-verified RBAC `/admin` route.

## Documentation

- [ENV_SETUP.md](./ENV_SETUP.md) — Environment variables & Edge Function secrets
- [DATABASE_SETUP.md](./DATABASE_SETUP.md) — Supabase schema, RLS, admin role, backups
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) — Dictionary API & `ai-language` Edge Function
- [OFFLINE_GUIDE.md](./OFFLINE_GUIDE.md) — Service Worker, IndexedDB, packs, sync behavior
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Vercel, Supabase, and Capacitor Android instructions
- [TESTING.md](./TESTING.md) — Automated tests & manual QA checklist
- [DEVELOPMENT_STATUS.md](./DEVELOPMENT_STATUS.md) — Live phase status & remaining external integrations
- [FEATURE_CHECKLIST.md](./FEATURE_CHECKLIST.md) — Feature-by-feature honest checklist

## Quick Start

```bash
npm install
npm run dev
npm run typecheck
npm run test
npm run build
```
