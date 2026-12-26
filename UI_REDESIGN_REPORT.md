# VocabMate — UI/UX Redesign & Multilingual Interface Report

Date: 2026-12-26

## 1. Problems Found in the Audit

1. **Hardcoded Telugu & Hindi text leaking into the English interface:**
   - `BrandLogo` displayed hardcoded `TE · HI → EN`.
   - `LearnPage`, `ListeningPage`, `ReadingPage`, `WritingPage`, `SpeakingPage`, `QuizRunner`, `DictionaryPage`, and `HomePage` rendered Telugu titles, hints, explanations, summaries, and Hindi lines unconditionally—even when English was selected.
2. **No centralized i18n architecture:**
   - Only navigation labels used partial inline objects; headings, buttons, forms, errors, badges, and empty states were hardcoded in English or mixed with Telugu.
   - Website interface language, learning content explanation language, and translator source/target languages were coupled instead of independent.
3. **Visual clutter & inconsistent hierarchy:**
   - Overly bright indigo/cyan palette, oversized headings (`text-3xl`), excessive nested cards/borders, and ungrouped or cramped navigation (Grammar was buried inside `LearnPage`, Profile was merged into `SettingsPage`, no dedicated Vocabulary browser).
4. **Typography mismatch:**
   - Primary English font was `Plus Jakarta Sans` rather than `Inter`.

## 2. Changes Made

### A. Centralized i18next Architecture & Language Separation
- Installed `i18next` and `react-i18next`.
- Created complete translation resources:
  - `src/locales/en/translation.json` (default)
  - `src/locales/te/translation.json` (full Telugu UI)
  - `src/locales/hi/translation.json` (full Hindi UI)
- Implemented `src/lib/i18n.ts` with `localStorage` persistence (`vocabmate.ui-language`), instant reload-free switching, `fallbackLng: 'en'`, `returnEmptyString: false`, and `<html lang>` synchronization.
- Strictly separated three independent language settings:
  1. **Website Interface Language** (`uiLanguage`, default `'en'`, controllable from the TopBar quick switcher and Settings).
  2. **Learning Content Language** (`learningLanguage`, default `'en'`, controllable in Settings; determines whether English-only, Telugu, or Hindi explanations/hints/summaries appear inside lessons, dictionary, grammar, vocabulary, reading, listening, speaking, writing, and quizzes).
  3. **Translation Source & Target Languages** (`sourceLang` / `targetLang` inside Translator; typing Telugu/Hindi never changes the website interface language).

### B. New Calm Educational SaaS Design System (`src/styles/index.css`)
- **Primary (Deep Navy):** `#243B64` (soft `#EEF2F7`, border `#CDD6E5`)
- **Secondary / Accent (Soft Teal):** `#2A9D8F` (soft `#EBF6F5`, border `#BCE0DC`)
- **Background:** `#F7F8FA` · **Surface:** `#FFFFFF` · **Muted Surface:** `#F1F3F6`
- **Main Text:** `#202938` · **Secondary Text:** `#4B5565` / `#687385`
- **Borders:** `#E5E8EF` (hairline 1px flat surfaces, zero random shadows or gradients)
- **Success:** `#23865B` · **Error:** `#D9534F`
- **Dark Theme:** Full matching slate-navy dark tokens driven natively via CSS `light-dark()` + `<meta name="color-scheme">`.
- **Typography:** Loaded **Inter**, **Noto Sans Telugu**, and **Noto Sans Devanagari** via Google Fonts with generous `:lang(te)` / `:lang(hi)` line height (`1.72`).

### C. Redesigned Navigation & Dedicated Routes
Organized into 5 calm logical groups (`src/config/navigation.ts`):
- **Main:** Dashboard (`/`), Dictionary (`/dictionary`), Translator (`/translate`)
- **Learning:** Learning Roadmap (`/learn`), Grammar (`/grammar` — **new dedicated page**), Vocabulary (`/vocabulary` — **new dedicated page**), Practice (`/practice`)
- **Skills:** Speaking (`/speaking`), Listening (`/listening`), Reading (`/reading`), Writing (`/writing`)
- **My Learning:** Saved Words (`/saved`), History (`/history`), Downloads (`/downloads`), Progress (`/progress`)
- **Account:** Profile (`/profile` — **new dedicated page**), Settings (`/settings`)
- Added an instant **Interface Language dropdown (`EN` / `తెలుగు` / `हिन्दी`)** to `TopBar` for desktop and mobile.

## 3. Components & Pages Redesigned

- Layout: `BrandLogo`, `NavList`, `Sidebar`, `TopBar`, `BottomNav`, `MobileDrawer`, `AppShell`
- UI Primitives: `Badge`, `Card`, `PageHeader`, `ThemeQuickToggle`, `ThemePreferenceSelector`, `LanguagePreferenceSelector`, `LearningLanguageSelector`
- Core & Feature Pages: `HomePage` (focused dashboard: welcome, quick access, continue learning, daily goal progress bar, word of the day, recent activity, compact progress strip), `DictionaryPage`, `TranslatePage`, `LearnPage`, `GrammarPage`, `VocabularyPage`, `PracticePage`, `QuizRunner`, `SpeakingPage`, `ListeningPage`, `ReadingPage`, `WritingPage`, `SavedWordsPage`, `HistoryPage`, `DownloadsPage`, `ProgressPage`, `ProfilePage`, `SettingsPage`, `AdminPage`, `NotFoundPage`.

## 4. Preserved Functionality

All existing features remain intact: Free Dictionary API + offline starter dictionary, 6-direction translator + Romanized TE/HI detection & editable transliteration, Dexie.js IndexedDB persistence, search/translation/learning/practice history, SM-2 spaced repetition, custom collections, CSV/JSON export, offline packs & sync outbox, A1–C2 curriculum, Speech Synthesis/STT/MediaRecorder, Supabase migration/RLS/Edge Function, and server-verified `/admin` RBAC.

## 5. Testing Results

Verified after redesign:
- Automated test suite checks English DOM cleanliness across **all 17 routes** (zero Telugu/Devanagari characters in `<main>` when interface and learning languages are English).
- Verified instant Telugu & Hindi switching + `localStorage` persistence.
- Verified typing Telugu in Translator leaves website interface language in English.
- Verified grouped navigation, `aria-current="page"`, dark theme toggle, sidebar collapse, and Admin RBAC restriction.
- Verified TypeScript strict check (`npm run typecheck`) and production build + PWA generation (`npm run build`).

## 6. Remaining Notes

- The small top-bar language dropdown intentionally displays native script labels (`తెలుగు`, `हिन्दी`) so Telugu/Hindi speakers can always recognize and switch their language from an English UI.
- Real-device visual checks in Android Chrome and desktop browsers are recommended once deployed to Vercel (automated browser attach was unavailable due to Chrome remote debugging being disabled locally).
- Dynamic starter content (word definitions, lesson prose) is curated in English with optional Telugu/Hindi explanations; Hindi prose explanations for every grammar/lesson rule can be expanded further in `src/data/*` as content grows.

