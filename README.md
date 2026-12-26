<p align="center">
  <img src="public/app-icon.png" width="96" height="96" alt="VocabMate Logo" />
</p>

<h1 align="center">VocabMate</h1>

<p align="center">
  <strong>Structured English learning platform &amp; Android app for Telugu and Hindi speakers.</strong><br/>
  CEFR A1–C2 Roadmap · AI Speaking Studio · Daily 5 Words · Sentence Builder · Verb Forms · 6-Way Translation
</p>

<p align="center">
  <a href="https://github.com/Suryanaidu123/Vocabmate/raw/main/releases/VocabMate-debug.apk">
    <img src="https://img.shields.io/badge/Download-VocabMate%20APK%20(v1.1)-0284C7?style=for-the-badge&logo=android&logoColor=white" alt="Download VocabMate Android APK" />
  </a>
  &nbsp;
  <a href="https://github.com/Suryanaidu123/Vocabmate/raw/main/releases/Translator-debug.apk">
    <img src="https://img.shields.io/badge/Download-Translator%20APK%20(v1.0)-0F766E?style=for-the-badge&logo=android&logoColor=white" alt="Download Translator Android APK" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/Suryanaidu123/Vocabmate/raw/main/releases/VocabMate-debug.apk"><strong>Direct Download: VocabMate-debug.apk</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Suryanaidu123/Vocabmate/raw/main/releases/Translator-debug.apk"><strong>Direct Download: Translator-debug.apk</strong></a>
</p>

---

## Standalone Translator APK (No Sign-In)

<p>
  <img src="public/translator-icon.png" width="64" height="64" align="left" alt="Translator App Logo" />
  <strong>Translator</strong> is a separate lightweight Android APK built purely for fast, real-time <strong>English · తెలుగు · हिन्दी</strong> translation with <strong>no login or sign-up</strong>.<br/>
  Lives inside <code>translator-app/</code> without affecting the main VocabMate website or APK.
</p>
<br clear="left"/>

- **Instant results**: natural translation, target-script transliteration, pronunciation/IPA, part of speech, meaning, practical usage tips, example sentences, synonyms, and antonyms (tap any chip to translate it!).
- **Native Android voice & share**: listen to both input and output via Android TTS, copy with one tap, or share the full breakdown.
- **Persistent history**: every translation stays saved automatically on your device with instant search, tap-to-reuse, single delete, and clear all.
- **Real-time & secure**: works out of the box using live open translation + Free Dictionary API + Datamuse API, and optionally connects to a hosted `/api/ai` endpoint via `VITE_API_BASE_URL` — zero secret API keys are bundled in the APK.
- **Download**: [**`Translator-debug.apk`**](https://github.com/Suryanaidu123/Vocabmate/raw/main/releases/Translator-debug.apk) (or rebuild from `translator-app/` with `npm run build && npx cap sync android && cd android && .\gradlew.bat assembleDebug`).

---

## Core Features

| Feature | What It Does |
| :--- | :--- |
| **A1–C2 Learning Roadmap** | Winding sequential progression across 6 CEFR levels, 36 structured lessons (70% pass), and 6 Final Exams (80% required to unlock the next level). |
| **Speak with AI** | Live voice/text conversation studio with editable transcript, gentle/detailed/conversation-only feedback, and transparent performance reports. |
| **Daily 5 Words** | Five practical everyday English words every day with pronunciation, TE/HI meanings, real conversations, mistakes, quiz, history, and SM-2 revision. |
| **Sentence Builder** | Turn single words, Telugu/Hindi sentences (SOV → SVO), incomplete drafts, or scrambled tiles into natural English with 12 core structures and Word Order Lab. |
| **Verb Forms (V1–V5)** | 30 reviewed high-frequency regular & irregular verbs with all five forms, grammar context matrix, spelling rules, flashcards, and quiz. |
| **Modal Verbs** | Complete guide to all 12 modals (`Can` to `Ought to`) with politeness guides and key comparisons (`Can vs Could`, `Should vs Must`, etc.). |
| **6-Direction Translation** | Natural translation across English, Telugu, and Hindi — supports native scripts, Romanized Telugu/Hindi, and mixed input. |
| **Android Notifications** | Floating pill bottom bar (**Home · Learn · Speak · Practice · Profile**), Daily 5 Words alerts, custom AM/PM reminders, back button, and deep links. |
| **Cross-Device Sync** | Same Supabase backend for Web and Android with email/password auth, strict account isolation, and IndexedDB offline support. |

---

## Tech Stack

- **Frontend**: React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, Framer Motion, Zustand, TanStack Query, i18next (`EN`, `TE`, `HI`)
- **Offline Storage**: IndexedDB via Dexie.js + `vite-plugin-pwa`
- **Backend & Auth**: Supabase (PostgreSQL + RLS + Email/Password Auth)
- **AI Engine**: Server-side `/api/ai` proxy supporting **Google Gemini** (`gemini-3-flash-preview`) with **OpenRouter** free-tier fallback (keys never exposed in browser code)
- **Mobile**: Capacitor 9 (Android APK)

---

## Quick Start (Local Web)

```bash
git clone https://github.com/Suryanaidu123/Vocabmate.git
cd Vocabmate
npm install
cp .env.example .env
# Add your Supabase & AI keys inside .env
npm run dev
```

Open **`http://localhost:5173/`** in your browser.

### Environment Variables (`.env`)

| Variable | Purpose | Scope |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Supabase project URL | Public (frontend) |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key | Public (frontend) |
| `AI_PROVIDER` | `auto` \| `gemini` \| `openrouter` | Server-side only |
| `GEMINI_API_KEY` | Google Gemini API key | Server-side only |
| `OPENROUTER_API_KEY` | OpenRouter API key (fallback) | Server-side only |

> Never commit `.env` or prefix AI API keys with `VITE_`.

---

## Android APK Installation

1. Download [**`VocabMate-debug.apk`**](https://github.com/Suryanaidu123/Vocabmate/raw/main/releases/VocabMate-debug.apk) on your Android phone.
2. Tap the file and allow **Install unknown apps** if prompted.
3. Sign in with the same email & password used on the website — your progress syncs automatically.

### Rebuild APK from Source

```powershell
npm run build
npx cap sync android
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd android
.\gradlew.bat assembleDebug
```

---

## Database Setup (Supabase)

Run these migrations in order inside your Supabase **SQL Editor**:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_roadmap_progression.sql`
3. `supabase/migrations/003_daily_words.sql`
4. `supabase/migrations/004_fluency_and_byok.sql`
5. `supabase/migrations/005_reminders_and_sync.sql`

---

## Verification Scripts

```bash
npm run typecheck   # Strict TypeScript check
npm run test        # Vitest unit & integration suite (45 tests)
npm run build       # Production Vite + PWA bundle
```
