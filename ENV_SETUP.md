# Environment Setup Guide (`ENV_SETUP.md`)

VocabMate runs in **full local/offline Guest Mode** even without any `.env.local` file. Add environment variables only when enabling Supabase authentication, cloud sync, or live server-side AI translation.

## 1. Local Frontend Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_APP_NAME=VocabMate
VITE_APP_ENV=development
```

> **Security rule:** Never place `OPENAI_API_KEY`, `GEMINI_API_KEY`, `AI4BHARAT_API_KEY`, or Supabase `service_role` keys inside any `VITE_*` variable.

## 2. Server-Side Edge Function Secrets

Configure private keys only inside Supabase:

```bash
supabase secrets set GEMINI_API_KEY=your-key
# or
supabase secrets set OPENAI_API_KEY=your-key
```

Redeploy the Edge Function after updating secrets:

```bash
supabase functions deploy ai-language
```

