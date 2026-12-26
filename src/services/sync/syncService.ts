import { db } from '@/lib/db';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export interface SyncReport {
  synced: number;
  failed: number;
  skippedReason?: string;
}

/**
 * Flushes local outbox records to Supabase safely.
 * Never deletes local unsynced records on failure.
 */
export async function flushSyncOutbox(): Promise<SyncReport> {
  if (!navigator.onLine) {
    return { synced: 0, failed: 0, skippedReason: 'Device is offline.' };
  }
  if (!isSupabaseConfigured || !supabase) {
    return {
      synced: 0,
      failed: 0,
      skippedReason: 'Supabase is not configured yet (.env.local missing). Changes stay safe in IndexedDB.',
    };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return {
      synced: 0,
      failed: 0,
      skippedReason: 'Sign in to synchronize local progress to your account.',
    };
  }

  const pending = await db.syncOutbox.orderBy('createdAt').toArray();
  if (pending.length === 0) {
    return { synced: 0, failed: 0 };
  }

  let synced = 0;
  let failed = 0;

  for (const item of pending) {
    try {
      const { error } = await supabase.from('sync_events').insert({
        user_id: session.user.id,
        entity_type: item.entityType,
        entity_id: item.entityId,
        operation: item.operation,
        payload: item.payload,
        client_created_at: new Date(item.createdAt).toISOString(),
      });

      if (error) {
        failed += 1;
        if (item.id !== undefined) {
          await db.syncOutbox.update(item.id, {
            attempts: item.attempts + 1,
            lastError: error.message,
          });
        }
      } else {
        synced += 1;
        if (item.id !== undefined) {
          await db.syncOutbox.delete(item.id);
        }
      }
    } catch (err) {
      failed += 1;
      if (item.id !== undefined) {
        await db.syncOutbox.update(item.id, {
          attempts: item.attempts + 1,
          lastError: err instanceof Error ? err.message : 'Unknown sync error',
        });
      }
    }
  }

  return { synced, failed };
}

