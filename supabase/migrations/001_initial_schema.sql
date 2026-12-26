-- VocabMate Initial Normalized PostgreSQL Schema + Strict RLS
-- Apply via Supabase SQL Editor or `supabase db push`

create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. USER, PREFERENCES, AND ROLES (RBAC)
-- =============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  preferred_language text not null default 'te' check (preferred_language in ('en', 'te', 'hi')),
  current_level text not null default 'A1' check (current_level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  daily_goal_minutes integer not null default 15 check (daily_goal_minutes between 5 and 240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  auto_save_history boolean not null default true,
  notifications_enabled boolean not null default false,
  reminder_time text,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('learner', 'editor', 'admin')),
  assigned_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Helper for server-side RLS admin verification
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = uid and role = 'admin'
  );
$$;

-- =============================================================================
-- 2. DICTIONARY (PUBLIC PUBLISHED ENTRIES)
-- =============================================================================

create table if not exists public.dictionary_entries (
  id uuid primary key default gen_random_uuid(),
  word text not null,
  normalized_word text not null unique,
  phonetic text,
  audio_url text,
  difficulty text check (difficulty in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  usage_note text,
  common_mistake text,
  formal_informal text,
  source text not null default 'curated',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dictionary_definitions (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.dictionary_entries (id) on delete cascade,
  part_of_speech text not null,
  definition text not null,
  sort_order integer not null default 0
);

create table if not exists public.word_translations (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.dictionary_entries (id) on delete cascade,
  lang_code text not null check (lang_code in ('te', 'hi')),
  meaning text not null,
  explanation text,
  romanized_aliases text[] not null default '{}',
  unique (entry_id, lang_code)
);

create table if not exists public.word_examples (
  id uuid primary key default gen_random_uuid(),
  definition_id uuid not null references public.dictionary_definitions (id) on delete cascade,
  en_text text not null,
  te_text text,
  hi_text text
);

create table if not exists public.word_relations (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.dictionary_entries (id) on delete cascade,
  relation_type text not null check (relation_type in ('synonym', 'antonym', 'related')),
  related_word text not null
);

create index if not exists idx_dictionary_normalized on public.dictionary_entries (normalized_word);
create index if not exists idx_word_translations_entry on public.word_translations (entry_id);

-- =============================================================================
-- 3. PRIVATE USER HISTORY & SAVED VOCABULARY
-- =============================================================================

create table if not exists public.translation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  original_input text not null,
  detected_language text not null,
  source_script text not null,
  source_lang text not null check (source_lang in ('en', 'te', 'hi')),
  target_lang text not null check (target_lang in ('en', 'te', 'hi')),
  romanized_input text,
  normalized_text text not null,
  transliteration_output text,
  translated_text text not null,
  context_explanation text,
  alternative_translations jsonb not null default '[]'::jsonb,
  examples jsonb not null default '[]'::jsonb,
  provider text not null,
  status text not null default 'success',
  is_favorite boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_translation_history_user_time on public.translation_history (user_id, created_at desc);

create table if not exists public.vocabulary_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.saved_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  word text not null,
  normalized_word text not null,
  te_meaning text,
  hi_meaning text,
  definition text,
  phonetic text,
  part_of_speech text,
  notes text,
  custom_example text,
  status text not null default 'normal' check (status in ('normal', 'learned', 'difficult')),
  stage text not null default 'new' check (stage in ('new', 'learning', 'review', 'mastered')),
  repetitions integer not null default 0,
  interval_days integer not null default 0,
  ease_factor numeric(4,2) not null default 2.50,
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, normalized_word)
);

create table if not exists public.collection_words (
  collection_id uuid not null references public.vocabulary_collections (id) on delete cascade,
  saved_word_id uuid not null references public.saved_words (id) on delete cascade,
  primary key (collection_id, saved_word_id)
);

-- =============================================================================
-- 4. CURRICULUM, PRACTICE, PROGRESS, CONVERSATIONS, PACKS & SYNC
-- =============================================================================

create table if not exists public.learning_levels (
  code text primary key check (code in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  title text not null,
  te_title text not null,
  sort_order integer not null unique
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  level_code text not null references public.learning_levels (code) on delete restrict,
  slug text not null unique,
  title text not null,
  te_title text not null,
  intro text not null,
  te_explanation text not null,
  en_explanation text not null,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null,
  level text not null,
  completed boolean not null default false,
  score_percent integer check (score_percent between 0 and 100),
  attempts integer not null default 0,
  last_studied_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.user_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id text not null,
  exercise_type text not null,
  level text not null,
  total_questions integer not null check (total_questions >= 0),
  correct_answers integer not null check (correct_answers >= 0),
  score_percent integer not null check (score_percent between 0 and 100),
  duration_sec integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  activity_date date not null,
  lessons_completed integer not null default 0,
  words_saved integer not null default 0,
  words_reviewed integer not null default 0,
  practice_count integer not null default 0,
  searches_count integer not null default 0,
  translations_count integer not null default 0,
  minutes_spent integer not null default 0,
  primary key (user_id, activity_date)
);

create table if not exists public.download_packs (
  id text primary key,
  title text not null,
  category text not null,
  version text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  storage_path text,
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.sync_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null,
  entity_id text not null,
  operation text not null check (operation in ('upsert', 'delete')),
  payload jsonb not null,
  client_created_at timestamptz not null,
  received_at timestamptz not null default now()
);

create index if not exists idx_sync_events_user on public.sync_events (user_id, received_at desc);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users (id) on delete set null,
  entity_type text not null,
  entity_id text not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_roles enable row level security;
alter table public.dictionary_entries enable row level security;
alter table public.dictionary_definitions enable row level security;
alter table public.word_translations enable row level security;
alter table public.word_examples enable row level security;
alter table public.word_relations enable row level security;
alter table public.translation_history enable row level security;
alter table public.vocabulary_collections enable row level security;
alter table public.saved_words enable row level security;
alter table public.collection_words enable row level security;
alter table public.learning_levels enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.user_attempts enable row level security;
alter table public.daily_activity enable row level security;
alter table public.download_packs enable row level security;
alter table public.sync_events enable row level security;
alter table public.content_reports enable row level security;

-- Private ownership policies
create policy "profiles_self" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "prefs_self" on public.user_preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "roles_read_self" on public.user_roles for select using (auth.uid() = user_id or public.is_admin(auth.uid()));
create policy "roles_admin_write" on public.user_roles for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "tr_hist_self" on public.translation_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "vocab_col_self" on public.vocabulary_collections for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "saved_words_self" on public.saved_words for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "collection_words_self" on public.collection_words for all
  using (exists (select 1 from public.vocabulary_collections c where c.id = collection_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.vocabulary_collections c where c.id = collection_id and c.user_id = auth.uid()));
create policy "lesson_progress_self" on public.lesson_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "attempts_self" on public.user_attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "daily_activity_self" on public.daily_activity for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "sync_events_self" on public.sync_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Public published content policies + admin write policies
create policy "dict_read_published" on public.dictionary_entries for select using (is_published = true or public.is_admin(auth.uid()));
create policy "dict_admin_write" on public.dictionary_entries for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "dict_def_read" on public.dictionary_definitions for select using (
  exists (select 1 from public.dictionary_entries e where e.id = entry_id and (e.is_published = true or public.is_admin(auth.uid())))
);
create policy "dict_def_admin" on public.dictionary_definitions for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "word_tr_read" on public.word_translations for select using (
  exists (select 1 from public.dictionary_entries e where e.id = entry_id and (e.is_published = true or public.is_admin(auth.uid())))
);
create policy "word_tr_admin" on public.word_translations for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "word_ex_read" on public.word_examples for select using (true);
create policy "word_ex_admin" on public.word_examples for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "word_rel_read" on public.word_relations for select using (true);
create policy "word_rel_admin" on public.word_relations for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "levels_read_all" on public.learning_levels for select using (true);
create policy "levels_admin" on public.learning_levels for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "lessons_read_published" on public.lessons for select using (is_published = true or public.is_admin(auth.uid()));
create policy "lessons_admin_write" on public.lessons for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "packs_read_published" on public.download_packs for select using (is_published = true or public.is_admin(auth.uid()));
create policy "packs_admin_write" on public.download_packs for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create policy "reports_insert_auth" on public.content_reports for insert with check (auth.uid() = reporter_id);
create policy "reports_read_own_or_admin" on public.content_reports for select using (auth.uid() = reporter_id or public.is_admin(auth.uid()));
create policy "reports_admin_update" on public.content_reports for update using (public.is_admin(auth.uid()));

