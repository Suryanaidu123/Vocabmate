# Offline Guide (`OFFLINE_GUIDE.md`)

## How Offline Mode Works

1. **Service Worker (`vite-plugin-pwa`):** Precaches app shell JS, CSS, HTML, and SVG assets. Caches Free Dictionary API responses and Google Fonts with `CacheFirst`.
2. **IndexedDB via Dexie.js (`src/lib/db.ts`):** Persists:
   - Dictionary history & cached API results
   - Translation history
   - Saved words, custom collections, notes, and SM-2 spaced repetition schedule
   - Lesson progress & practice attempts
   - Writing drafts (original text always preserved)
   - Daily activity & streaks
   - Downloadable content packs (`downloadPacks`)
   - Pending cloud sync queue (`syncOutbox`)
3. **Sync Safety:** Unsynced items stay in `syncOutbox` until Supabase confirms insertion. Failed syncs increment `attempts` and store `lastError` without deleting local data.

## What Works Offline Right Now

- Full app navigation, light/dark theme, and UI language switching
- Core Multilingual Starter Dictionary (English, Telugu, Hindi, Romanized input)
- Previously looked-up Free Dictionary API words
- Verified offline phrasebook translations
- All A1–C2 curriculum lessons, Grammar module, Reading passages, Listening lessons (using browser speech synthesis where voices exist), Speaking drills, Writing drafts with basic rule check, and Conversations
- Saved words, custom collections, spaced repetition review, history, and progress analytics
- CSV/JSON exports

## What Requires Internet (and/or Configured Backend)

- Fresh lookups of brand-new English words via Free Dictionary API
- Live AI/IndicTrans2 translations of arbitrary sentences (requires deployed `ai-language` Edge Function)
- Supabase account authentication and cross-device sync

