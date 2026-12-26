import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Settings, ShieldCheck } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { db } from '@/lib/db';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAppStore } from '@/stores/useAppStore';

export function ProfilePage() {
  const { t } = useTranslation();
  const currentLevel = useAppStore((s) => s.currentLevel);
  const dailyGoalMinutes = useAppStore((s) => s.dailyGoalMinutes);
  const uiLanguage = useAppStore((s) => s.uiLanguage);
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const savedCount = useLiveQuery(() => db.savedWords.count(), []) ?? 0;
  const completedCount =
    useLiveQuery(
      () => db.lessonProgress.filter((l) => l.completed).count(),
      [],
    ) ?? 0;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user?.email ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthMsg(null);
    if (authMode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setAuthMsg(error ? error.message : t('profile.connected'));
    } else if (authMode === 'signup') {
      const { error } = await supabase.auth.signUp({ email, password });
      setAuthMsg(error ? error.message : t('profile.createAccount'));
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      setAuthMsg(error ? error.message : t('profile.sendResetLink'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('profile.title')}
        description={t('profile.subtitle')}
        actions={
          <>
            <Link
              to="/settings"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-muted"
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              {t('profile.manageSettings')}
            </Link>
            <Link
              to="/admin"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-muted"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {t('profile.openAdmin')}
            </Link>
          </>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{t('profile.preferencesSummary')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs text-foreground-muted">{t('common.level')}</p>
            <p className="mt-0.5 font-semibold text-foreground">{currentLevel}</p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted">{t('dashboard.dailyGoal')}</p>
            <p className="mt-0.5 font-semibold text-foreground">
              {dailyGoalMinutes} {t('common.min')}
            </p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted">{t('app.interfaceLanguage')}</p>
            <p className="mt-0.5 font-semibold text-foreground uppercase">{uiLanguage}</p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted">{t('settings.learningLangTitle')}</p>
            <p className="mt-0.5 font-semibold text-foreground uppercase">{learningLanguage}</p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted">{t('dashboard.lessonsDone')}</p>
            <p className="mt-0.5 font-semibold text-foreground">{completedCount}</p>
          </div>
          <div>
            <p className="text-xs text-foreground-muted">{t('dashboard.wordsSaved')}</p>
            <p className="mt-0.5 font-semibold text-foreground">{savedCount}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{t('profile.accountStatus')}</CardTitle>
            <Badge variant={isSupabaseConfigured ? 'success' : 'neutral'}>
              {isSupabaseConfigured ? t('profile.connected') : t('profile.guestMode')}
            </Badge>
          </div>
          {!isSupabaseConfigured ? (
            <CardDescription>{t('profile.supabaseHint')}</CardDescription>
          ) : null}
        </CardHeader>
        <CardContent>
          {isSupabaseConfigured ? (
            userEmail ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-foreground">
                  {t('profile.signedInAs', { email: userEmail })}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void supabase?.auth.signOut()}
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('profile.signOut')}
                </Button>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleAuthSubmit(e)}
                className="max-w-md space-y-3"
              >
                <div className="flex flex-wrap gap-1.5">
                  {(['signin', 'signup', 'reset'] as const).map((mode) => (
                    <Button
                      key={mode}
                      type="button"
                      size="sm"
                      variant={authMode === mode ? 'primary' : 'outline'}
                      onClick={() => setAuthMode(mode)}
                    >
                      {mode === 'signin'
                        ? t('profile.signIn')
                        : mode === 'signup'
                          ? t('profile.register')
                          : t('profile.resetPassword')}
                    </Button>
                  ))}
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('profile.emailPlaceholder')}
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                />
                {authMode !== 'reset' ? (
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('profile.passwordPlaceholder')}
                    className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
                  />
                ) : null}
                <Button type="submit">
                  {authMode === 'signin'
                    ? t('profile.signIn')
                    : authMode === 'signup'
                      ? t('profile.createAccount')
                      : t('profile.sendResetLink')}
                </Button>
                {authMsg ? (
                  <p className="text-xs text-foreground-secondary">{authMsg}</p>
                ) : null}
              </form>
            )
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

