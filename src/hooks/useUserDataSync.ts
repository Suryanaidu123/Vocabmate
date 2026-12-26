import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { syncCurrentUserData } from '@/services/sync/userSyncService';

/**
 * Automatically keeps the signed-in user's profile, preferences, lesson progress,
 * daily words, streaks, speaking sessions, and personal sentences consistent
 * between IndexedDB and Supabase.
 */
export function useUserDataSync(): void {
  useEffect(() => {
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        void syncCurrentUserData();
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
        void syncCurrentUserData();
      }
    });

    const handleOnline = () => {
      void syncCurrentUserData();
    };
    window.addEventListener('online', handleOnline);

    const interval = window.setInterval(() => {
      if (navigator.onLine) {
        void syncCurrentUserData();
      }
    }, 30_000);

    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.clearInterval(interval);
    };
  }, []);
}

