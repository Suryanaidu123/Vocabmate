# Database Setup Guide (`DATABASE_SETUP.md`)

Schema location: `supabase/migrations/001_initial_schema.sql`

## Tables Overview

- **Identity & RBAC:** `profiles`, `user_preferences`, `user_roles` (`public.is_admin(uid)` helper)
- **Public Dictionary:** `dictionary_entries`, `dictionary_definitions`, `word_translations`, `word_examples`, `word_relations`
- **Private User Data:** `translation_history`, `vocabulary_collections`, `saved_words`, `collection_words`
- **Learning & Practice:** `learning_levels`, `lessons`, `lesson_progress`, `user_attempts`, `daily_activity`
- **Offline & Sync:** `download_packs`, `sync_events`
- **Moderation:** `content_reports`

## Applying Migrations

Using Supabase CLI:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Or paste `supabase/migrations/001_initial_schema.sql` into the **Supabase SQL Editor** and execute it.

## Granting Admin Role (Server-Side Only)

```sql
insert into public.user_roles (user_id, role)
values ('<auth-user-uuid>', 'admin')
on conflict do nothing;
```

## Backup & Recovery

- Enable **Daily Backups / PITR** in Supabase Project Settings.
- Users can also export a complete JSON backup directly from **Profile & Settings → Data Portability**.

