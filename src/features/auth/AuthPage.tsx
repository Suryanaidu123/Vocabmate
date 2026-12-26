import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, LogOut, RefreshCw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/layout/brand-logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  handleCleanSignOut,
  syncCurrentUserData,
} from '@/services/sync/userSyncService';

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [syncText, setSyncText] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      setUserEmail(u?.email ?? null);
      setUserName((u?.user_metadata?.full_name as string | undefined) ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user;
      setUserEmail(u?.email ?? null);
      setUserName((u?.user_metadata?.full_name as string | undefined) ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage(null);

    if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth`,
      });
      setBusy(false);
      setMessage(
        error
          ? { kind: 'error', text: error.message }
          : { kind: 'ok', text: 'Password reset link sent. Please check your Gmail inbox.' },
      );
      return;
    }

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() || undefined },
        },
      });
      setBusy(false);
      if (error) {
        setMessage({ kind: 'error', text: error.message });
      } else if (data.session) {
        await syncCurrentUserData();
        navigate('/');
      } else {
        setMessage({
          kind: 'ok',
          text: 'Account created! Open the confirmation link sent to your email to finish signing in.',
        });
      }
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (error) {
      setMessage({ kind: 'error', text: error.message });
    } else {
      await syncCurrentUserData();
      navigate('/');
    }
  };

  return (
    <div className="flex min-h-[76dvh] flex-col items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md space-y-6 rounded-2xl border border-border-strong bg-surface p-7 shadow-sm sm:p-9"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandLogo />
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold text-foreground">
              {userEmail
                ? 'You are signed in'
                : mode === 'signin'
                  ? 'Sign in to VocabMate'
                  : mode === 'signup'
                    ? 'Create your account'
                    : 'Reset password'}
            </h1>
            <p className="text-sm text-foreground-secondary">
              {userEmail
                ? 'Your learning progress is linked to your Supabase account.'
                : mode === 'forgot'
                  ? 'Enter your Gmail / email address to receive a reset link.'
                  : 'Use your Gmail (or any email) and password.'}
            </p>
          </div>
        </div>

        {userEmail ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success-soft p-4">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div className="min-w-0">
                {userName ? (
                  <p className="truncate text-sm font-semibold text-foreground">{userName}</p>
                ) : null}
                <p className="truncate text-xs text-foreground-secondary">{userEmail}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button onClick={() => navigate('/')}>Go to Dashboard</Button>
              <Button
                variant="outline"
                disabled={syncing}
                onClick={() => {
                  setSyncing(true);
                  setSyncText(null);
                  void syncCurrentUserData().then((res) => {
                    setSyncing(false);
                    setSyncText(
                      res.ok
                        ? `Synced (${res.pushed} pushed · ${res.pulled} pulled).`
                        : res.error ?? 'Sync incomplete — local data kept safe.',
                    );
                  });
                }}
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {syncing ? 'Syncing...' : 'Sync Account Data Now'}
              </Button>
              {syncText ? (
                <p className="text-center text-xs text-foreground-secondary">{syncText}</p>
              ) : null}
              <Button
                variant="outline"
                onClick={() => {
                  void handleCleanSignOut().then(() => {
                    setSyncText(null);
                    setUserEmail(null);
                    setUserName(null);
                  });
                }}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-center">
              <Badge variant={isSupabaseConfigured ? 'success' : 'warning'}>
                {isSupabaseConfigured ? 'Supabase connected' : 'Supabase not configured'}
              </Badge>
            </div>

            {/* Sign in / Sign up tabs */}
            {mode !== 'forgot' ? (
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-muted p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setMessage(null);
                  }}
                  className={`rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-surface text-foreground shadow-xs'
                      : 'text-foreground-muted hover:text-foreground'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setMessage(null);
                  }}
                  className={`rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-surface text-foreground shadow-xs'
                      : 'text-foreground-muted hover:text-foreground'
                  }`}
                >
                  Sign up
                </button>
              </div>
            ) : null}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
              {mode === 'signup' ? (
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-foreground-secondary">Full name</span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="h-11 w-full rounded-lg border border-border-strong bg-background px-3.5 text-sm text-foreground"
                  />
                </label>
              ) : null}

              <label className="block space-y-1">
                <span className="text-xs font-medium text-foreground-secondary">
                  Gmail / Email address
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="h-11 w-full rounded-lg border border-border-strong bg-background px-3.5 text-sm text-foreground"
                />
              </label>

              {mode !== 'forgot' ? (
                <label className="block space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground-secondary">Password</span>
                    {mode === 'signin' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setMessage(null);
                        }}
                        className="text-xs font-medium text-primary hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    ) : null}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="h-11 w-full rounded-lg border border-border-strong bg-background ps-3.5 pe-11 text-sm text-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 end-2.5 -translate-y-1/2 rounded p-1 text-foreground-muted hover:text-foreground cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </label>
              ) : null}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={busy || !isSupabaseConfigured}
              >
                {busy
                  ? 'Please wait...'
                  : mode === 'signin'
                    ? 'Sign in'
                    : mode === 'signup'
                      ? 'Create account'
                      : 'Send reset link'}
              </Button>
            </form>

            {mode === 'forgot' ? (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setMessage(null);
                  }}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  Back to Sign in
                </button>
              </div>
            ) : null}

            {message ? (
              <p
                className={`rounded-lg px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
                  message.kind === 'ok'
                    ? 'bg-success-soft text-success'
                    : 'bg-danger-soft text-danger'
                }`}
              >
                {message.text}
              </p>
            ) : null}
          </div>
        )}

        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-center font-mono text-[10.5px] uppercase tracking-wider text-foreground-muted">
            More Sections
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs font-medium">
            {[
              { label: 'Daily 5 Words', to: '/daily-words' },
              { label: 'Translation', to: '/translate' },
              { label: 'Sentence Builder', to: '/sentences' },
              { label: 'Verb Forms', to: '/verbs' },
              { label: 'My Progress', to: '/progress' },
              { label: 'Settings & Alerts', to: '/settings' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-center text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="pt-2 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-muted hover:text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Dashboard
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
