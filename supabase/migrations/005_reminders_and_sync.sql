-- VocabMate Migration 005: Cross-Device Reminder & Notification Preferences
-- Keeps Daily 5 Words notifications and Custom Daily Learning Reminders consistent
-- between the Website and the Android APK using the same Supabase `user_preferences` table.

alter table public.user_preferences
  add column if not exists daily_words_notif_enabled boolean not null default true,
  add column if not exists daily_words_notif_time text not null default '08:00',
  add column if not exists reminder_days integer[] not null default array[1,2,3,4,5,6,7],
  add column if not exists reminder_type text not null default 'learning',
  add column if not exists reminder_timezone text not null default 'Asia/Kolkata';

