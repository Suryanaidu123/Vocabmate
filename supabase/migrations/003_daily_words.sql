-- VocabMate Daily 5 Words & AI Generation Logging
-- Migration 003 (reuses existing schema & auth without duplicating tables)

-- Global consistent daily 5-word set per calendar date
create table if not exists public.daily_word_sets (
  word_date date primary key,
  words jsonb not null,
  provider text not null check (provider in ('curated_bank', 'gemini', 'openrouter')),
  generation_status text not null default 'ready' check (generation_status in ('ready', 'fallback')),
  created_at timestamptz not null default now()
);

-- Per-user learning status, notes, custom sentences, and SM-2 revision state
create table if not exists public.user_daily_word_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_key text not null,
  learned boolean not null default false,
  difficult boolean not null default false,
  favorite boolean not null default false,
  notes text not null default '',
  custom_sentence text not null default '',
  stage text not null default 'new' check (stage in ('new', 'learning', 'review', 'mastered')),
  repetitions integer not null default 0,
  interval_days integer not null default 0,
  ease_factor numeric(4,2) not null default 2.50,
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, word_key)
);

-- AI provider audit log (no secrets or raw auth tokens ever stored)
create table if not exists public.ai_generation_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  action text not null,
  provider text not null,
  status text not null check (status in ('success', 'fallback', 'error')),
  created_at timestamptz not null default now()
);

alter table public.daily_word_sets enable row level security;
alter table public.user_daily_word_progress enable row level security;
alter table public.ai_generation_logs enable row level security;

create policy "daily_word_sets_read_all" on public.daily_word_sets
  for select using (true);
create policy "daily_word_sets_admin_write" on public.daily_word_sets
  for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "user_daily_word_progress_self" on public.user_daily_word_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "ai_logs_admin_read" on public.ai_generation_logs
  for select using (public.is_admin(auth.uid()));

