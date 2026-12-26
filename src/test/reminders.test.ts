import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_REMINDERS,
  formatTime12,
  loadReminderSettings,
  parseTime24,
  saveReminderSettingsLocal,
  to24Hour,
} from '@/services/notifications/reminderService';

describe('Reminder & Notification Preferences', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('converts 12-hour AM/PM times accurately to 24-hour HH:MM', () => {
    expect(to24Hour(9, 0, 'PM')).toBe('21:00');
    expect(to24Hour(12, 30, 'AM')).toBe('00:30');
    expect(to24Hour(12, 0, 'PM')).toBe('12:00');
    expect(to24Hour(8, 5, 'AM')).toBe('08:05');

    expect(formatTime12('21:00')).toBe('9:00 PM');
    expect(formatTime12('00:30')).toBe('12:30 AM');
    expect(parseTime24('08:15')).toEqual({ hour: 8, minute: 15 });
  });

  it('persists and restores custom reminder settings safely', () => {
    expect(loadReminderSettings().dailyWordsEnabled).toBe(true);
    saveReminderSettingsLocal({
      ...DEFAULT_REMINDERS,
      learningReminderEnabled: true,
      learningReminderTime: '21:00',
      reminderDays: [2, 3, 4, 5, 6],
      reminderType: 'speaking',
    });
    const restored = loadReminderSettings();
    expect(restored.learningReminderEnabled).toBe(true);
    expect(restored.learningReminderTime).toBe('21:00');
    expect(restored.reminderDays).toEqual([2, 3, 4, 5, 6]);
    expect(restored.reminderType).toBe('speaking');
  });
});

