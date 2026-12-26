-- VocabMate Migration 004: Speaking Sessions, Personal Sentences & Encrypted BYOK Vault
-- Security:
--   1. public.user_ai_keys stores ONLY AES-256-GCM ciphertext + IV + masked 4-char hint.
--   2. Direct client access to public.user_ai_keys is DENIED via RLS (no public policies).
--      All operations go through the authenticated Edge Function `ai-key-vault` (service role).
--   3. speaking_sessions and personal_sentences enforce strict auth.uid() = user_id RLS.

create table if not exists public.user_ai_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('gemini', 'openrouter')),
  model text not null,
  ciphertext_b64 text not null,
  iv_b64 text not null,
  key_hint text not null,
  is_default boolean not null default false,
  test_status text not null default 'untested' check (test_status in ('untested', 'ok', 'failed')),
  last_tested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

alter table public.user_ai_keys enable row level security;

-- Intentionally NO select/insert/update/delete policies for anon or authenticated roles.
-- Revoke direct table privileges from client roles as defense-in-depth.
revoke all on table public.user_ai_keys from anon, authenticated;

create table if not exists public.speaking_sessions (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  mode_id text not null,
  mode_title text not null,
  correction_style text not null check (correction_style in ('gentle', 'detailed', 'conversation_only')),
  turns jsonb not null default '[]'::jsonb,
  user_response_count integer not null default 0 check (user_response_count >= 0),
  total_user_words integer not null default 0 check (total_user_words >= 0),
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_speaking_sessions_user_updated
  on public.speaking_sessions (user_id, updated_at desc);

alter table public.speaking_sessions enable row level security;

create policy "speaking_sessions_owner_all"
  on public.speaking_sessions
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.personal_sentences (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  original_sentence text not null,
  meaning_te text,
  meaning_hi text,
  situation text,
  notes text,
  collection_name text not null default 'Personal Sentences',
  suggested_correction text,
  suggestion_explanation text,
  suggestion_source text check (suggestion_source in ('local_basic_check', 'gemini', 'openrouter')),
  accepted_suggestion boolean not null default false,
  content_status text not null default 'user_created' check (content_status = 'user_created'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_personal_sentences_user_updated
  on public.personal_sentences (user_id, updated_at desc);

alter table public.personal_sentences enable row level security;

create policy "personal_sentences_owner_all"
  on public.personal_sentences
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

