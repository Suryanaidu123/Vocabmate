# Deployment Guide (`DEPLOYMENT.md`)

## Frontend (Vercel)

1. Push this repository to GitHub/GitLab.
2. Import the project into Vercel.
3. Configure build settings:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add frontend environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) if using cloud sync.
5. `vercel.json` is already included with SPA rewrites and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

## Backend (Supabase)

1. Create a Supabase project.
2. Apply `supabase/migrations/001_initial_schema.sql` (see `DATABASE_SETUP.md`).
3. Set secrets (`GEMINI_API_KEY` or `OPENAI_API_KEY`) and deploy `supabase/functions/ai-language`.
4. Add your production Vercel URL to **Authentication → URL Configuration → Redirect URLs**.

## Android Packaging (Capacitor)

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Build and sign the APK/AAB inside Android Studio.

