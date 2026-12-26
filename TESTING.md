# Testing Guide (`TESTING.md`)

## Running Automated Tests

```bash
npm run typecheck   # Strict TypeScript checking
npm run test        # Vitest + React Testing Library suite
npm run build       # Production Vite build + PWA service worker generation
```

## Automated Test Coverage

- `src/test/theme.test.ts` — `<meta name="color-scheme">` syncing, `localStorage` persistence, and 2-state toggle algorithm.
- `src/test/language.test.ts` — Script detection (Telugu Unicode, Hindi Unicode, Latin, mixed), Romanized Telugu/Hindi normalization (`andhamaina`/`andamaina`, `naku english nerchukovali`, `mujhe english seekhni hai`), starter dictionary multi-sense lookup (`right`), SM-2 spaced repetition scheduling, and local writing check.
- `src/test/app.test.tsx` — Home dashboard rendering with zero fake stats, navigation across real pages with `aria-current="page"`, Settings theme & Telugu UI switcher, sidebar collapse toggle, Admin RBAC restriction when unconfigured, and 404 route.

## Manual Verification Checklist (Before Production Launch)

- [ ] Install PWA on Desktop Chrome and Android Chrome.
- [ ] Disconnect network (DevTools → Offline) and verify shell, downloaded packs, starter dictionary, curriculum, history, and spaced repetition still work.
- [ ] Connect Supabase project, apply `001_initial_schema.sql`, and verify RLS blocks cross-user reads and non-admin writes.
- [ ] Deploy `ai-language` Edge Function with Gemini/OpenAI secret and test all 6 translation directions.
- [ ] Test Speech Synthesis / Speech Recognition permissions on Android Chrome and Desktop Chrome.
- [ ] Verify accessibility with keyboard navigation (`Tab`, `Shift+Tab`, `Escape` in mobile drawer) and contrast in both Light and Dark themes.
