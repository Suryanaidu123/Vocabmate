import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  Copy,
  History,
  Loader2,
  Moon,
  Search,
  Share2,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  LANG_LABEL,
  LANG_NATIVE,
  detectScript,
  loadHistory,
  loadSavedTheme,
  performTranslation,
  saveHistory,
  saveTheme,
  speakNative,
  type LangCode,
  type TranslationEntry,
} from './translateEngine';

const SPRING = { type: 'spring' as const, stiffness: 460, damping: 32 };
const STARTERS = ['Improve', 'Beautiful', 'Grateful', 'Thank you'];

function getInitialTheme(): 'light' | 'dark' {
  const saved = loadSavedTheme();
  if (saved) return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [sourceLang, setSourceLang] = useState<LangCode>('en');
  const [targetLang, setTargetLang] = useState<LangCode>('te');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranslationEntry | null>(null);
  const [history, setHistory] = useState<TranslationEntry[]>(() => loadHistory());
  const [historyQuery, setHistoryQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [swapAngle, setSwapAngle] = useState(0);
  const [copied, setCopied] = useState(false);
  const [speakingSlot, setSpeakingSlot] = useState<string | null>(null);

  // Apply theme class & sync native Android status bar
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#071415' : '#0F766E');

    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light }).catch(
        () => {},
      );
      void StatusBar.setBackgroundColor({
        color: theme === 'dark' ? '#071415' : '#F2FBF9',
      }).catch(() => {});
    }
  }, [theme]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    void SplashScreen.hide().catch(() => {});
    const sub = CapApp.addListener('backButton', () => {
      void CapApp.exitApp();
    });
    return () => {
      void sub.then((h) => h.remove());
    };
  }, []);

  const scriptInfo = useMemo(() => detectScript(input), [input]);
  const romanizedHint =
    Boolean(input.trim()) &&
    (sourceLang === 'te' || sourceLang === 'hi') &&
    scriptInfo.scriptLang === 'en';

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (h) =>
        h.input.toLowerCase().includes(q) ||
        h.translatedText.toLowerCase().includes(q) ||
        h.meaning.toLowerCase().includes(q),
    );
  }, [history, historyQuery]);

  const handleSwap = () => {
    setSwapAngle((a) => a + 180);
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setError(null);
    if (result) {
      setInput(result.translatedText);
      setResult(null);
    }
  };

  const runTranslate = async (
    textOverride?: string,
    srcOverride?: LangCode,
    tgtOverride?: LangCode,
  ) => {
    const textToTranslate = (textOverride ?? input).trim();
    const src = srcOverride ?? sourceLang;
    const tgt = tgtOverride ?? targetLang;
    if (!textToTranslate || loading) return;

    if (textOverride !== undefined) setInput(textOverride);
    if (srcOverride !== undefined) setSourceLang(srcOverride);
    if (tgtOverride !== undefined) setTargetLang(tgtOverride);

    setLoading(true);
    setError(null);

    const out = await performTranslation(textToTranslate, src, tgt);
    setLoading(false);

    if (out.effectiveSource && out.effectiveSource !== src) {
      setSourceLang(out.effectiveSource);
    }

    if (out.error) {
      setResult(null);
      setError(out.error);
      return;
    }

    if (out.entry) {
      setResult(out.entry);
      const deduped = history.filter(
        (h) =>
          !(
            h.input.toLowerCase() === out.entry!.input.toLowerCase() &&
            h.sourceLang === out.entry!.sourceLang &&
            h.targetLang === out.entry!.targetLang
          ),
      );
      const next = [out.entry, ...deduped].slice(0, 120);
      setHistory(next);
      saveHistory(next);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void runTranslate();
    }
  };

  const handleSpeak = (slot: string, text: string, lang: LangCode) => {
    setSpeakingSlot(slot);
    void speakNative(text, lang, () => {
      setSpeakingSlot((cur) => (cur === slot ? null : cur));
    });
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleShare = async (entry: TranslationEntry) => {
    const summary = [
      `${entry.input} → ${entry.translatedText} (${LANG_LABEL[entry.sourceLang]} → ${LANG_LABEL[entry.targetLang]})`,
      entry.meaning ? `Meaning: ${entry.meaning}` : '',
      entry.synonyms.length ? `Synonyms: ${entry.synonyms.join(', ')}` : '',
      entry.antonyms.length ? `Antonyms: ${entry.antonyms.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Translator', text: summary });
        return;
      } catch {
        // User cancelled or unsupported; fallback to copy
      }
    }
    await handleCopy(summary);
  };

  const removeHistory = (id: string) => {
    const next = history.filter((h) => h.id !== id);
    setHistory(next);
    saveHistory(next);
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3200);
      return;
    }
    setHistory([]);
    saveHistory([]);
    setHistoryQuery('');
    setConfirmClear(false);
  };

  return (
    <div className="min-h-dvh bg-[var(--bg)] pb-[max(2.25rem,env(safe-area-inset-bottom))] text-[var(--fg)]">
      {/* Sleek Sticky Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/88 px-4 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <motion.div
            initial={{ rotate: -6, scale: 0.92 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={SPRING}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#14B8A6] to-[#0284C7] text-white shadow-sm"
          >
            <ArrowLeftRight className="h-5 w-5 stroke-[2.3]" aria-hidden="true" />
          </motion.div>
          <div>
            <h1 className="text-[1.12rem] font-extrabold leading-none tracking-tight">
              Translator
            </h1>
            <p className="mt-0.5 text-[11px] font-medium text-[var(--fg-muted)]">
              English · తెలుగు · हिन्दी
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--primary)]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Live
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-secondary)] cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </motion.button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl space-y-5 px-4 pt-5">
        {/* Language Selector Bar */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="translator-card-shadow flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2"
        >
          <select
            aria-label="Source language"
            value={sourceLang}
            onChange={(e) => {
              const next = e.target.value as LangCode;
              if (next === targetLang) setTargetLang(sourceLang);
              setSourceLang(next);
            }}
            className="h-11 min-w-0 flex-1 rounded-xl bg-[var(--surface-muted)] px-3 text-sm font-semibold text-[var(--fg)] outline-none"
          >
            <option value="en">{LANG_NATIVE.en}</option>
            <option value="te">{LANG_LABEL.te} ({LANG_NATIVE.te})</option>
            <option value="hi">{LANG_LABEL.hi} ({LANG_NATIVE.hi})</option>
          </select>

          <motion.button
            type="button"
            aria-label="Swap languages"
            onClick={handleSwap}
            animate={{ rotate: swapAngle }}
            whileTap={{ scale: 0.86 }}
            transition={SPRING}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0F766E] to-[#0284C7] text-white shadow-sm cursor-pointer"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </motion.button>

          <select
            aria-label="Target language"
            value={targetLang}
            onChange={(e) => {
              const next = e.target.value as LangCode;
              if (next === sourceLang) setSourceLang(targetLang);
              setTargetLang(next);
            }}
            className="h-11 min-w-0 flex-1 rounded-xl bg-[var(--surface-muted)] px-3 text-sm font-semibold text-[var(--fg)] outline-none"
          >
            <option value="en">{LANG_NATIVE.en}</option>
            <option value="te">{LANG_LABEL.te} ({LANG_NATIVE.te})</option>
            <option value="hi">{LANG_LABEL.hi} ({LANG_NATIVE.hi})</option>
          </select>
        </motion.div>

        {/* Input Card */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.03 }}
          className="translator-card-shadow space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <div className="relative">
            <textarea
              rows={3}
              enterKeyHint="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Type a ${LANG_LABEL[sourceLang]} word or sentence...`}
              className="w-full resize-none bg-transparent pr-10 text-[1.1rem] leading-relaxed text-[var(--fg)] placeholder:text-[var(--fg-muted)] outline-none"
            />
            {input.trim() ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                aria-label="Listen to input"
                onClick={() => handleSpeak('input', input, sourceLang)}
                className={`absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  speakingSlot === 'input'
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-[var(--surface-muted)] text-[var(--primary)]'
                }`}
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              </motion.button>
            ) : null}
          </div>

          {romanizedHint ? (
            <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Tip: Native {LANG_LABEL[sourceLang]} script gives the sharpest accuracy with live dictionary lookups.
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
            <div className="flex min-w-0 items-center gap-2">
              {input.trim() ? (
                <>
                  <span className="truncate rounded-lg bg-[var(--surface-muted)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--fg-secondary)]">
                    {scriptInfo.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setInput('');
                      setResult(null);
                      setError(null);
                    }}
                    className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear
                  </button>
                </>
              ) : (
                <span className="truncate text-xs text-[var(--fg-muted)]">
                  Meaning · Usage · Antonyms
                </span>
              )}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={!input.trim() || loading}
              onClick={() => void runTranslate()}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#0F766E] to-[#0284C7] px-5 text-sm font-bold text-white shadow-md transition-opacity disabled:opacity-45 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Translating
                </>
              ) : (
                'Translate'
              )}
            </motion.button>
          </div>
        </motion.section>

        {/* Quick Starter Words when idle */}
        <AnimatePresence>
          {!input.trim() && !result && !loading ? (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
            >
              <span className="shrink-0 text-[11px] font-semibold text-[var(--fg-muted)]">
                Try:
              </span>
              {STARTERS.map((w) => (
                <motion.button
                  key={w}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => void runTranslate(w, 'en', targetLang === 'en' ? 'te' : targetLang)}
                  className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-secondary)] hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                >
                  {w}
                </motion.button>
              ))}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Error Message */}
        <AnimatePresence>
          {error ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="rounded-2xl border border-rose-300/60 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {error}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Smooth Shimmer Loader */}
        <AnimatePresence>
          {loading ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="shimmer-bar h-7 w-2/3 rounded-xl" />
              <div className="shimmer-bar h-4 w-1/3 rounded-lg" />
              <div className="shimmer-bar h-16 w-full rounded-2xl" />
              <div className="flex gap-2">
                <div className="shimmer-bar h-7 w-20 rounded-lg" />
                <div className="shimmer-bar h-7 w-24 rounded-lg" />
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Result Showcase */}
        <AnimatePresence mode="wait">
          {result && !loading ? (
            <motion.section
              key={result.id}
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="translator-card-shadow space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              {/* Main Translation */}
              <div className="space-y-2.5 border-b border-[var(--border)] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">
                    {LANG_LABEL[result.targetLang]} Translation
                  </span>
                  <div className="flex items-center gap-1.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      aria-label="Listen to translation"
                      onClick={() =>
                        handleSpeak('output', result.translatedText, result.targetLang)
                      }
                      className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                        speakingSlot === 'output'
                          ? 'bg-[var(--primary)] text-white'
                          : 'bg-[var(--surface-muted)] text-[var(--primary)]'
                      }`}
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      aria-label="Copy translation"
                      onClick={() => void handleCopy(result.translatedText)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--fg-secondary)] cursor-pointer"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      aria-label="Share translation"
                      onClick={() => void handleShare(result)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--fg-secondary)] cursor-pointer"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
                    </motion.button>
                  </div>
                </div>

                <div>
                  <p className="break-words text-[1.65rem] font-extrabold leading-snug tracking-tight text-[var(--fg)]">
                    {result.translatedText}
                  </p>
                  {result.transliteration ? (
                    <p className="mt-0.5 text-sm font-medium italic text-[var(--primary)]">
                      {result.transliteration}
                    </p>
                  ) : null}
                </div>

                {result.alternatives && result.alternatives.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10.5px] font-semibold text-[var(--fg-muted)]">
                      Also:
                    </span>
                    {result.alternatives.map((alt) => (
                      <span
                        key={alt}
                        className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--fg-secondary)]"
                      >
                        {alt}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]">
                  {result.partOfSpeech ? (
                    <span className="rounded-lg bg-[var(--surface-muted)] px-2.5 py-0.5 font-semibold capitalize text-[var(--fg-secondary)]">
                      {result.partOfSpeech}
                    </span>
                  ) : null}
                  {result.phonetic ? <span className="font-mono">{result.phonetic}</span> : null}
                  <span className="rounded-lg border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                    {result.provider === 'ai' ? 'AI' : 'Live API'}
                  </span>
                </div>
              </div>

              {/* Meaning */}
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  Meaning
                </p>
                <p className="text-sm leading-relaxed text-[var(--fg-secondary)]">
                  {result.meaning}
                </p>
              </div>

              {/* How to Use It */}
              {result.howToUse.length > 0 ? (
                <div className="space-y-1.5 rounded-2xl bg-[var(--surface-muted)]/75 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">
                    How to Use It
                  </p>
                  <ul className="list-disc space-y-1 ps-4 text-xs leading-relaxed text-[var(--fg-secondary)]">
                    {result.howToUse.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                  {result.formalNote ? (
                    <p className="mt-2 border-t border-[var(--border)] pt-2 text-[11.5px] font-medium text-[var(--fg-secondary)]">
                      Tone: {result.formalNote}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Examples */}
              {result.examples.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    Examples
                  </p>
                  {result.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2.5 rounded-xl border border-[var(--border)] px-3 py-2.5 text-xs leading-relaxed text-[var(--fg)]"
                    >
                      <span>{ex}</span>
                      <button
                        type="button"
                        aria-label="Listen to example"
                        onClick={() => handleSpeak(`ex-${idx}`, ex, 'en')}
                        className="mt-0.5 shrink-0 text-[var(--primary)] cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Synonyms & Antonyms (tappable!) */}
              {result.synonyms.length > 0 || result.antonyms.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-3.5 sm:grid-cols-2">
                  {result.synonyms.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        Synonyms
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {result.synonyms.map((s) => (
                          <motion.button
                            key={s}
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => {
                              const isLatin = /^[A-Za-z\s-]+$/.test(s);
                              if (isLatin) {
                                void runTranslate(
                                  s,
                                  'en',
                                  targetLang === 'en' ? sourceLang : targetLang,
                                );
                              }
                            }}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60 cursor-pointer"
                          >
                            {s}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {result.antonyms.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                        Antonyms (Opposites)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {result.antonyms.map((a) => (
                          <motion.button
                            key={a}
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => {
                              const isLatin = /^[A-Za-z\s-]+$/.test(a);
                              if (isLatin) {
                                void runTranslate(
                                  a,
                                  'en',
                                  targetLang === 'en' ? sourceLang : targetLang,
                                );
                              }
                            }}
                            className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60 cursor-pointer"
                          >
                            {a}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </motion.section>
          ) : null}
        </AnimatePresence>

        {/* Previous History (Always saved locally on-device) */}
        <section className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              Previous History ({history.length})
            </h2>
            {history.length > 0 ? (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-semibold text-rose-600 cursor-pointer"
              >
                {confirmClear ? 'Tap again to clear' : 'Clear all'}
              </button>
            ) : null}
          </div>

          {history.length >= 4 ? (
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                placeholder="Search saved translations..."
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] outline-none focus:border-[var(--primary)]"
              />
            </div>
          ) : null}

          {history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/60 py-8 text-center text-xs text-[var(--fg-muted)]">
              Your translated words, meanings, and antonyms stay saved here automatically.
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/60 py-6 text-center text-xs text-[var(--fg-muted)]">
              No saved translations match “{historyQuery}”.
            </div>
          ) : (
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {filteredHistory.map((item) => (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.18 }}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSourceLang(item.sourceLang);
                        setTargetLang(item.targetLang);
                        setInput(item.input);
                        setResult(item);
                        setError(null);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                        {LANG_LABEL[item.sourceLang]} → {LANG_LABEL[item.targetLang]}
                      </p>
                      <p className="truncate text-sm font-semibold text-[var(--fg)]">{item.input}</p>
                      <p className="truncate text-xs font-medium text-[var(--primary)]">
                        {item.translatedText}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete history item"
                      onClick={() => removeHistory(item.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--fg-muted)] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
