# VocabMate — Feature Checklist

Status legend: `[x]` implemented locally & tested · `[~]` ready / awaits external keys or device build

## Core Platform & UI
- [x] React 19 + TypeScript strict + Vite 6 + Tailwind CSS v4
- [x] Light / Dark / System theme (`light-dark()`, `<meta name="color-scheme">`, FOUC prevention, cross-tab sync)
- [x] Responsive desktop collapsible sidebar, top bar, mobile bottom bar, swipeable `<dialog>` drawer
- [x] UI language chrome switcher (`en`, `te`, `hi`)
- [x] All 14 main routes + `/admin` + 404 route
- [x] Home Dashboard with real IndexedDB metrics, Word of the Day, onboarding, zero fake stats

## Dictionary & Language Processing
- [x] Smart Multilingual Dictionary (Free Dictionary API + Core Offline Starter Pack)
- [x] Multi-sense meanings, IPA, audio, Telugu/Hindi meanings & explanations, common mistakes, synonyms/antonyms
- [x] Script detection (Telugu Unicode, Devanagari Unicode, Latin, mixed)
- [x] Romanized Telugu & Hindi detection, variation normalization, editable preview, manual override
- [x] 6-direction translator UI (TE↔EN, HI↔EN, TE↔HI), swap, copy, listen, save, offline phrasebook
- [~] Live arbitrary sentence translation & AI explanations (Edge Function implemented; requires deployed `GEMINI_API_KEY` or `OPENAI_API_KEY` / IndicTrans2)

## History, Vocabulary & Spaced Repetition
- [x] 4-tab History (Dictionary, Translation, Learning, Practice) with search, sort, favorites, delete, bulk clear, auto-save toggle
- [x] Saved words & custom collections (6 defaults + create custom)
- [x] Personal notes, Learned/Difficult status
- [x] SM-2 Spaced Repetition review mode (`New`, `Learning`, `Review`, `Mastered`)
- [x] CSV and JSON export (UTF-8 BOM for Telugu/Hindi Excel support)

## Learning, Grammar, Practice & Skills
- [x] CEFR A1–C2 structured curriculum lessons with Telugu explanations, Hindi translations & quizzes
- [x] Grammar module (7 foundational topics, formulas, wrong-vs-correct examples, quizzes)
- [x] Interactive Practice Engine (`QuizRunner`) with Telugu mistake explanations & retry
- [x] Speaking drills (SpeechSynthesis slow/normal, STT honestly labeled, MediaRecorder self-record)
- [x] Real-life Conversation Scenarios (6 everyday & workplace dialogues) & Telugu sound guides
- [x] Listening lessons (slow/normal audio, transcript toggle, vocabulary, quiz)
- [x] Reading passages (story & article, Telugu summary, vocabulary, quiz)
- [x] Writing practice (draft preservation + separated local grammar/spelling/style check)

## Offline, PWA, Backend & Launch
- [x] `vite-plugin-pwa` manifest & Service Worker caching
- [x] IndexedDB (Dexie.js) schema + 6 downloadable content packs + storage estimate
- [x] Local `syncOutbox` queue (never deletes unsynced data on failure)
- [x] Supabase SQL migration (`001_initial_schema.sql`) with normalized tables, indexes, RBAC & strict RLS
- [x] Auth UI (Register, Sign In, Password Reset, Sign Out) wired to Supabase client
- [x] Server-verified Admin CMS route (`/admin`, zero frontend-only bypass)
- [x] Browser Notification permission opt-in toggle
- [x] Complete backup JSON export & confirmed local data reset
- [x] `vercel.json`, `capacitor.config.ts`, `.env.example`, and all 7 documentation guides
- [~] Live Supabase deployment, real device Android APK build, and manual cross-browser QA
