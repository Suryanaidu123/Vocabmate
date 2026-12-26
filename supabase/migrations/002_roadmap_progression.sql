-- VocabMate Roadmap Progression & Server-Side Sequential Unlock Enforcement
-- Migration 002 (builds on 001_initial_schema.sql without duplicating tables)

-- Authoritative level exam attempts (cannot be bypassed by frontend state)
create table if not exists public.level_exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  level_code text not null check (level_code in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  score_percent integer not null check (score_percent between 0 and 100),
  correct_count integer not null check (correct_count >= 0),
  total_questions integer not null check (total_questions > 0),
  passed boolean not null generated always as (score_percent >= 80) stored,
  weak_topics jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_level_exam_user_level
  on public.level_exam_attempts (user_id, level_code, created_at desc);

-- Authoritative level unlock table (only written by trusted server RPC)
create table if not exists public.user_unlocked_levels (
  user_id uuid not null references auth.users (id) on delete cascade,
  level_code text not null check (level_code in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, level_code)
);

-- Enable strict Row Level Security
alter table public.level_exam_attempts enable row level security;
alter table public.user_unlocked_levels enable row level security;

-- Users can read their own attempts & unlocks; direct client INSERT/UPDATE/DELETE
-- on user_unlocked_levels is blocked so unlocks ONLY happen via validated RPC.
create policy "exam_attempts_read_self" on public.level_exam_attempts
  for select using (auth.uid() = user_id);

create policy "unlocked_levels_read_self" on public.user_unlocked_levels
  for select using (auth.uid() = user_id);

-- Server-side assessment grading & sequential unlock RPC
create or replace function public.record_level_exam_attempt(
  p_level_code text,
  p_correct_count integer,
  p_total_questions integer,
  p_weak_topics jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_levels text[] := array['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  v_idx integer;
  v_prev_level text;
  v_next_level text;
  v_prev_passed boolean;
  v_score integer;
  v_passed boolean;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_idx := array_position(v_levels, p_level_code);
  if v_idx is null then
    raise exception 'Invalid CEFR level code: %', p_level_code;
  end if;

  if p_total_questions <= 0 or p_correct_count < 0 or p_correct_count > p_total_questions then
    raise exception 'Invalid exam score payload';
  end if;

  -- Enforce sequential unlock: previous level must be passed (>= 80%)
  if v_idx > 1 then
    v_prev_level := v_levels[v_idx - 1];
    select exists (
      select 1 from public.level_exam_attempts
      where user_id = v_uid and level_code = v_prev_level and passed = true
    ) into v_prev_passed;

    if not v_prev_passed then
      raise exception 'Previous level (%) must be passed with >= 80%% first', v_prev_level;
    end if;
  end if;

  v_score := round((p_correct_count::numeric / p_total_questions::numeric) * 100)::integer;
  v_passed := v_score >= 80;

  -- Always guarantee A1 exists in unlocked levels
  insert into public.user_unlocked_levels (user_id, level_code)
  values (v_uid, 'A1')
  on conflict do nothing;

  insert into public.level_exam_attempts (
    user_id, level_code, score_percent, correct_count, total_questions, weak_topics
  ) values (
    v_uid, p_level_code, v_score, p_correct_count, p_total_questions, coalesce(p_weak_topics, '[]'::jsonb)
  );

  -- Unlock next sequential level only on pass (>= 80%)
  if v_passed and v_idx < array_length(v_levels, 1) then
    v_next_level := v_levels[v_idx + 1];
    insert into public.user_unlocked_levels (user_id, level_code)
    values (v_uid, v_next_level)
    on conflict do nothing;

    update public.profiles
    set current_level = v_next_level, updated_at = now()
    where id = v_uid;
  end if;

  return jsonb_build_object(
    'level', p_level_code,
    'scorePercent', v_score,
    'passed', v_passed,
    'unlockedNext', case when v_passed then v_next_level else null end
  );
end;
$$;

