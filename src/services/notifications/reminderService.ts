import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export const REMINDER_STORAGE_KEY = 'vocabmate.reminders.v1';

export interface ReminderSettings {
  dailyWordsEnabled: boolean;
  dailyWordsTime: string; // "HH:MM" 24-hour format
  learningReminderEnabled: boolean;
  learningReminderTime: string; // "HH:MM" 24-hour format
  reminderDays: number[]; // 1=Sun .. 7=Sat (Capacitor weekday convention)
  reminderType: 'learning' | 'speaking' | 'vocabulary';
  updatedAt: number;
}

export const DEFAULT_REMINDERS: ReminderSettings = {
  dailyWordsEnabled: true,
  dailyWordsTime: '08:00',
  learningReminderEnabled: false,
  learningReminderTime: '21:00',
  reminderDays: [1, 2, 3, 4, 5, 6, 7],
  reminderType: 'learning',
  updatedAt: 0,
};

const DAILY_WORDS_NOTIF_ID = 1001;
const LEARNING_REMINDER_BASE_ID = 2000; // 2001..2007 per weekday
const ALL_MANAGED_IDS = [
  DAILY_WORDS_NOTIF_ID,
  2001,
  2002,
  2003,
  2004,
  2005,
  2006,
  2007,
];

export function loadReminderSettings(): ReminderSettings {
  try {
    const raw = window.localStorage.getItem(REMINDER_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_REMINDERS };
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    return {
      dailyWordsEnabled: parsed.dailyWordsEnabled ?? DEFAULT_REMINDERS.dailyWordsEnabled,
      dailyWordsTime: parsed.dailyWordsTime ?? DEFAULT_REMINDERS.dailyWordsTime,
      learningReminderEnabled:
        parsed.learningReminderEnabled ?? DEFAULT_REMINDERS.learningReminderEnabled,
      learningReminderTime:
        parsed.learningReminderTime ?? DEFAULT_REMINDERS.learningReminderTime,
      reminderDays:
        Array.isArray(parsed.reminderDays) && parsed.reminderDays.length > 0
          ? parsed.reminderDays
          : DEFAULT_REMINDERS.reminderDays,
      reminderType: parsed.reminderType ?? DEFAULT_REMINDERS.reminderType,
      updatedAt: parsed.updatedAt ?? 0,
    };
  } catch {
    return { ...DEFAULT_REMINDERS };
  }
}

export function saveReminderSettingsLocal(settings: ReminderSettings): void {
  try {
    window.localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage issues
  }
}

export function parseTime24(time: string): { hour: number; minute: number } {
  const [hStr, mStr] = (time || '08:00').split(':');
  const hour = Math.max(0, Math.min(23, Number(hStr) || 0));
  const minute = Math.max(0, Math.min(59, Number(mStr) || 0));
  return { hour, minute };
}

export function formatTime12(time24: string): string {
  const { hour, minute } = parseTime24(time24);
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${period}`;
}

export function to24Hour(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h = hour12 % 12;
  if (period === 'PM') h += 12;
  return `${String(h).padStart(2, '0')}:${String(Math.max(0, Math.min(59, minute))).padStart(2, '0')}`;
}

export async function getNotificationPermissionStatus(): Promise<
  'granted' | 'denied' | 'prompt' | 'unsupported'
> {
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await LocalNotifications.checkPermissions();
      return status.display === 'granted'
        ? 'granted'
        : status.display === 'denied'
          ? 'denied'
          : 'prompt';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission === 'default' ? 'prompt' : Notification.permission;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted';
    } catch {
      return false;
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  try {
    const res = await Notification.requestPermission();
    return res === 'granted';
  } catch {
    return false;
  }
}

export async function syncRemindersToSupabase(settings: ReminderSettings): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !navigator.onLine) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return;

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  // Update base column always, and extended columns if migration 005 has been applied
  await supabase.from('user_preferences').upsert({
    user_id: session.user.id,
    notifications_enabled: settings.dailyWordsEnabled || settings.learningReminderEnabled,
    reminder_time: settings.learningReminderTime,
    updated_at: new Date(settings.updatedAt || Date.now()).toISOString(),
  });

  // Best-effort extended columns (silently skipped if migration 005 isn't applied yet)
  await supabase
    .from('user_preferences')
    .update({
      daily_words_notif_enabled: settings.dailyWordsEnabled,
      daily_words_notif_time: settings.dailyWordsTime,
      reminder_days: settings.reminderDays,
      reminder_type: settings.reminderType,
      reminder_timezone: tz,
    })
    .eq('user_id', session.user.id);
}

/**
 * Cancels previous managed notifications before scheduling fresh ones
 * so duplicate notifications can never pile up after time changes.
 */
export async function applyReminderSchedules(
  settings: ReminderSettings,
): Promise<{ scheduled: number; message: string }> {
  const stamped: ReminderSettings = { ...settings, updatedAt: Date.now() };
  saveReminderSettingsLocal(stamped);
  void syncRemindersToSupabase(stamped);

  if (!Capacitor.isNativePlatform()) {
    return {
      scheduled: 0,
      message:
        'Preferences saved & synced. Closed-app daily scheduled notifications run automatically on the Android APK.',
    };
  }

  const permitted = await requestNotificationPermission();
  if (!permitted) {
    return {
      scheduled: 0,
      message: 'Notification permission is denied. Enable notifications for VocabMate in Android Settings.',
    };
  }

  await LocalNotifications.cancel({
    notifications: ALL_MANAGED_IDS.map((id) => ({ id })),
  });

  // Ensure a high-importance Android notification channel exists
  try {
    await LocalNotifications.createChannel({
      id: 'vocabmate-reminders',
      name: 'VocabMate Daily Reminders',
      description: 'Daily 5 Words alerts and custom English study reminders.',
      importance: 4,
      vibration: true,
    });
  } catch {
    // Channel may already exist or not apply on older platforms
  }

  const toSchedule: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = [];

  if (stamped.dailyWordsEnabled) {
    const { hour, minute } = parseTime24(stamped.dailyWordsTime);
    toSchedule.push({
      id: DAILY_WORDS_NOTIF_ID,
      title: 'Your Daily 5 Words are ready!',
      body: 'Learn 5 new practical English words today with examples and audio.',
      channelId: 'vocabmate-reminders',
      schedule: {
        on: { hour, minute },
        repeats: true,
        allowWhileIdle: true,
      },
      extra: { route: '/daily-words', kind: 'daily_words' },
    });
  }

  if (stamped.learningReminderEnabled && stamped.reminderDays.length > 0) {
    const { hour, minute } = parseTime24(stamped.learningReminderTime);
    const bodyText =
      stamped.reminderType === 'speaking'
        ? 'Time to speak! Practice a quick 2-minute conversation in Speak with AI.'
        : stamped.reminderType === 'vocabulary'
          ? 'Keep your streak strong! Revise your saved words and today’s vocabulary.'
          : 'Time to improve your English! Continue your VocabMate learning.';
    const route =
      stamped.reminderType === 'speaking'
        ? '/speak'
        : stamped.reminderType === 'vocabulary'
          ? '/daily-words'
          : '/roadmap';

    for (const weekday of stamped.reminderDays) {
      toSchedule.push({
        id: LEARNING_REMINDER_BASE_ID + weekday,
        title: 'Daily English Reminder',
        body: bodyText,
        channelId: 'vocabmate-reminders',
        schedule: {
          on: { weekday, hour, minute },
          repeats: true,
          allowWhileIdle: true,
        },
        extra: { route, kind: 'daily_reminder' },
      });
    }
  }

  if (toSchedule.length > 0) {
    await LocalNotifications.schedule({ notifications: toSchedule });
  }

  return {
    scheduled: toSchedule.length,
    message:
      toSchedule.length > 0
        ? `Scheduled ${toSchedule.length} recurring Android notification(s).`
        : 'All recurring reminders cancelled.',
  };
}

export async function sendTestNotification(): Promise<{ ok: boolean; message: string }> {
  if (Capacitor.isNativePlatform()) {
    const granted = await requestNotificationPermission();
    if (!granted) {
      return { ok: false, message: 'Permission denied in Android Settings.' };
    }
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 9999,
          title: 'Your Daily 5 Words are ready!',
          body: 'Test notification — tap to open Daily 5 Words in VocabMate.',
          channelId: 'vocabmate-reminders',
          schedule: { at: new Date(Date.now() + 2000) },
          extra: { route: '/daily-words', kind: 'test' },
        },
      ],
    });
    return { ok: true, message: 'Test notification scheduled — arriving in ~2 seconds.' };
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, message: 'Notifications are not supported in this browser.' };
  }
  const granted = await requestNotificationPermission();
  if (!granted) {
    return { ok: false, message: 'Browser notification permission denied.' };
  }
  new Notification('Your Daily 5 Words are ready!', {
    body: 'Test notification from VocabMate — tap to practice today’s 5 words.',
  });
  return { ok: true, message: 'Test browser notification sent!' };
}

