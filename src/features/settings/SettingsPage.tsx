import { useEffect, useState } from 'react';
import { Bell, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LanguagePreferenceSelector,
  LearningLanguageSelector,
} from '@/components/ui/language-selector';
import { PageHeader } from '@/components/ui/page-header';
import { ThemePreferenceSelector } from '@/components/ui/theme-control';
import { db } from '@/lib/db';
import { exportAsJson } from '@/lib/export';
import {
  getAvailableEnglishVoices,
  getPreferredVoiceName,
  setPreferredVoiceName,
  speakText,
} from '@/lib/speech';
import {
  callLocalAiTranslate,
  fetchLocalAiStatus,
  type LocalAiStatus,
} from '@/services/ai/localAiClient';
import {
  applyReminderSchedules,
  formatTime12,
  getNotificationPermissionStatus,
  loadReminderSettings,
  parseTime24,
  sendTestNotification,
  to24Hour,
  type ReminderSettings,
} from '@/services/notifications/reminderService';
import { useAppStore } from '@/stores/useAppStore';

export function SettingsPage() {
  const { t } = useTranslation();
  const dailyGoalMinutes = useAppStore((s) => s.dailyGoalMinutes);
  const updateLearningPrefs = useAppStore((s) => s.updateLearningPrefs);

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>(() => getPreferredVoiceName());
  const [envAiStatus, setEnvAiStatus] = useState<LocalAiStatus | null>(null);
  const [envTestMsg, setEnvTestMsg] = useState<string | null>(null);
  const [envTesting, setEnvTesting] = useState(false);

  // Daily 5 Words & Custom Daily Reminder state
  const [reminders, setReminders] = useState<ReminderSettings>(() => loadReminderSettings());
  const [permStatus, setPermStatus] = useState<'granted' | 'denied' | 'prompt' | 'unsupported'>('prompt');
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [savingNotif, setSavingNotif] = useState(false);

  useEffect(() => {
    void getNotificationPermissionStatus().then(setPermStatus);
  }, []);

  const parsedLearn = parseTime24(reminders.learningReminderTime);
  const learnHour12 = parsedLearn.hour % 12 === 0 ? 12 : parsedLearn.hour % 12;
  const learnPeriod: 'AM' | 'PM' = parsedLearn.hour >= 12 ? 'PM' : 'AM';

  const handleSaveReminders = async () => {
    setSavingNotif(true);
    setNotifFeedback(null);
    const out = await applyReminderSchedules(reminders);
    setSavingNotif(false);
    setNotifFeedback(out.message);
    void getNotificationPermissionStatus().then(setPermStatus);
  };

  const toggleDay = (day: number) => {
    setReminders((prev) => {
      const has = prev.reminderDays.includes(day);
      const next = has ? prev.reminderDays.filter((d) => d !== day) : [...prev.reminderDays, day].sort();
      return { ...prev, reminderDays: next };
    });
  };

  useEffect(() => {
    void fetchLocalAiStatus().then(setEnvAiStatus);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const refresh = () => setVoices(getAvailableEnglishVoices());
    refresh();
    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', refresh);
  }, []);

  const handleTestEnvAi = async () => {
    setEnvTesting(true);
    setEnvTestMsg(null);
    const res = await callLocalAiTranslate({
      text: 'Hello, how are you?',
      sourceLang: 'en',
      targetLang: 'te',
    });
    setEnvTesting(false);
    setEnvTestMsg(
      res
        ? `Working! Responded via ${res.provider.toUpperCase()}: "${res.translatedText}"`
        : 'No working key responded. Check GEMINI_API_KEY / OPENROUTER_API_KEY in .env and click Test again.',
    );
    void fetchLocalAiStatus().then(setEnvAiStatus);
  };

  const handleExport = async () => {
    exportAsJson(
      {
        exportedAt: new Date().toISOString(),
        lessonProgress: await db.lessonProgress.toArray(),
        examAttempts: await db.examAttempts.toArray(),
        practiceAttempts: await db.practiceAttempts.toArray(),
        speakingSessions: await db.speakingSessions.toArray(),
        personalSentences: await db.personalSentences.toArray(),
        dailyActivity: await db.dailyActivity.toArray(),
      },
      'vocabmate-progress-backup.json',
    );
  };

  const handleReset = async () => {
    if (!window.confirm(t('settings.resetConfirm'))) return;
    await db.lessonProgress.clear();
    await db.examAttempts.clear();
    await db.practiceAttempts.clear();
    await db.speakingSessions.clear();
    await db.personalSentences.clear();
    await db.dailyActivity.clear();
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t('settings.title')} description={t('settings.subtitle')} />

      <Card>
        <CardHeader>
          <CardTitle>{t('settings.uiLangTitle')}</CardTitle>
          <CardDescription>{t('settings.uiLangDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <LanguagePreferenceSelector />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('settings.explLangTitle')}</CardTitle>
          <CardDescription>{t('settings.explLangDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <LearningLanguageSelector />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Voice &amp; Audio Clarity</CardTitle>
          <CardDescription>
            Automatically selects the clearest natural female English voice available in your browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Preferred English voice"
            value={selectedVoice}
            onChange={(e) => {
              setSelectedVoice(e.target.value);
              setPreferredVoiceName(e.target.value);
            }}
            className="h-10 w-full min-w-0 flex-1 rounded-md border border-border-strong bg-background px-3 text-sm text-foreground sm:w-auto sm:min-w-[16rem]"
          >
            <option value="">Auto (best natural female voice)</option>
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              speakText(
                'Hello! Welcome to VocabMate. Let us practice clear, natural English together.',
                'en-US',
                0.94,
              )
            }
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Test Voice
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('settings.themeTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ThemePreferenceSelector />
        </CardContent>
      </Card>

      {/* Daily 5 Words Notifications & Custom Learning Reminders */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
              <CardTitle>Daily Notifications &amp; Reminders</CardTitle>
            </div>
            <Badge
              variant={
                permStatus === 'granted'
                  ? 'success'
                  : permStatus === 'denied'
                    ? 'danger'
                    : 'neutral'
              }
            >
              Permission: {permStatus}
            </Badge>
          </div>
          <CardDescription>
            Receive a notification when your Daily 5 Words are ready and schedule a custom daily study reminder. Changing a time replaces the old schedule to prevent duplicates.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          {/* 1. Daily 5 Words toggle & time */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="font-semibold text-foreground">Daily 5 Words Notification</p>
              <p className="text-xs text-foreground-muted">
                Tap opens Daily 5 Words directly · Scheduled for {formatTime12(reminders.dailyWordsTime)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                aria-label="Daily 5 Words notification time"
                value={reminders.dailyWordsTime}
                onChange={(e) =>
                  setReminders((r) => ({ ...r, dailyWordsTime: e.target.value || '08:00' }))
                }
                className="h-9 rounded-md border border-border-strong bg-background px-2.5 text-xs text-foreground"
              />
              <Button
                size="sm"
                variant={reminders.dailyWordsEnabled ? 'primary' : 'outline'}
                onClick={() =>
                  setReminders((r) => ({ ...r, dailyWordsEnabled: !r.dailyWordsEnabled }))
                }
              >
                {reminders.dailyWordsEnabled ? 'On' : 'Off'}
              </Button>
            </div>
          </div>

          {/* 2. Custom Daily English Learning Reminder */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-foreground">Custom Daily Learning Reminder</p>
                <p className="text-xs text-foreground-muted">
                  “Time to improve your English!” · {formatTime12(reminders.learningReminderTime)}
                </p>
              </div>
              <Button
                size="sm"
                variant={reminders.learningReminderEnabled ? 'primary' : 'outline'}
                onClick={() =>
                  setReminders((r) => ({
                    ...r,
                    learningReminderEnabled: !r.learningReminderEnabled,
                  }))
                }
              >
                {reminders.learningReminderEnabled ? 'On' : 'Off'}
              </Button>
            </div>

            {/* AM / PM Time Picker */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Reminder hour"
                value={learnHour12}
                onChange={(e) =>
                  setReminders((r) => ({
                    ...r,
                    learningReminderTime: to24Hour(Number(e.target.value), parsedLearn.minute, learnPeriod),
                  }))
                }
                className="h-9 rounded-md border border-border-strong bg-background px-2.5 text-xs text-foreground"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
              <span className="font-bold text-foreground-muted">:</span>
              <select
                aria-label="Reminder minute"
                value={parsedLearn.minute}
                onChange={(e) =>
                  setReminders((r) => ({
                    ...r,
                    learningReminderTime: to24Hour(learnHour12, Number(e.target.value), learnPeriod),
                  }))
                }
                className="h-9 rounded-md border border-border-strong bg-background px-2.5 text-xs text-foreground"
              >
                {[0, 5, 10, 15, 20, 30, 45].map((m) => (
                  <option key={m} value={m}>{String(m).padStart(2, '0')}</option>
                ))}
              </select>
              <div className="flex rounded-md border border-border-strong p-0.5">
                {(['AM', 'PM'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() =>
                      setReminders((r) => ({
                        ...r,
                        learningReminderTime: to24Hour(learnHour12, parsedLearn.minute, p),
                      }))
                    }
                    className={`rounded px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      learnPeriod === p ? 'bg-primary text-primary-foreground' : 'text-foreground-muted'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <select
                aria-label="Reminder type"
                value={reminders.reminderType}
                onChange={(e) =>
                  setReminders((r) => ({
                    ...r,
                    reminderType: e.target.value as ReminderSettings['reminderType'],
                  }))
                }
                className="h-9 rounded-md border border-border-strong bg-background px-2.5 text-xs text-foreground"
              >
                <option value="learning">General learning</option>
                <option value="speaking">Speak with AI</option>
                <option value="vocabulary">Daily vocabulary</option>
              </select>
            </div>

            {/* Repeat days selector */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  [1, 'Sun'],
                  [2, 'Mon'],
                  [3, 'Tue'],
                  [4, 'Wed'],
                  [5, 'Thu'],
                  [6, 'Fri'],
                  [7, 'Sat'],
                ] as const
              ).map(([d, label]) => {
                const active = reminders.reminderDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    className={`h-8 min-w-[2.6rem] rounded-md border px-2 text-xs font-semibold cursor-pointer ${
                      active
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border bg-surface text-foreground-muted'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button size="sm" disabled={savingNotif} onClick={() => void handleSaveReminders()}>
              {savingNotif ? 'Saving...' : 'Save Reminders'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void sendTestNotification().then((res) => {
                  setNotifFeedback(res.message);
                  void getNotificationPermissionStatus().then(setPermStatus);
                });
              }}
            >
              Send Test Notification
            </Button>
          </div>
          {notifFeedback ? (
            <p className="text-xs font-medium text-foreground-secondary">{notifFeedback}</p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('settings.goalTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {[10, 15, 20, 30, 45, 60].map((m) => (
            <Button
              key={m}
              size="sm"
              variant={dailyGoalMinutes === m ? 'primary' : 'outline'}
              onClick={() => updateLearningPrefs({ dailyGoalMinutes: m })}
            >
              {m} {t('common.min')}
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Direct .env AI Status */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>AI Keys (.env Setup)</CardTitle>
            <Badge
              variant={envAiStatus?.gemini || envAiStatus?.openrouter ? 'success' : 'neutral'}
            >
              {envAiStatus?.gemini || envAiStatus?.openrouter ? 'Live AI Ready' : 'Waiting for .env keys'}
            </Badge>
          </div>
          <CardDescription>
            Reads <code>GEMINI_API_KEY</code> and <code>OPENROUTER_API_KEY</code> from your root{' '}
            <code>.env</code> file strictly on the server (<code>/api/ai</code>). Keys are never exposed to the browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex flex-wrap gap-2">
            <Badge variant={envAiStatus?.gemini ? 'success' : 'neutral'}>
              Gemini: {envAiStatus?.gemini ? `Detected (${envAiStatus.geminiModel})` : 'Not set'}
            </Badge>
            <Badge variant={envAiStatus?.openrouter ? 'success' : 'neutral'}>
              OpenRouter: {envAiStatus?.openrouter ? `Detected (${envAiStatus.openRouterModel})` : 'Not set'}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" disabled={envTesting} onClick={() => void handleTestEnvAi()}>
              {envTesting ? 'Testing...' : 'Test AI Connection'}
            </Button>
            {envTestMsg ? (
              <span className="text-xs font-medium text-foreground-secondary">{envTestMsg}</span>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('settings.dataTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => void handleExport()}>
            {t('settings.exportJson')}
          </Button>
          <Button size="sm" variant="danger" onClick={() => void handleReset()}>
            {t('settings.resetProgress')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
