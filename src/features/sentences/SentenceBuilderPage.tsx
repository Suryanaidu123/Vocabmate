import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  History,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { EASE_PREMIUM } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import {
  REVIEWED_BRIDGES,
  SENTENCE_STRUCTURES,
  WORD_ORDER_EXERCISES,
  type ReviewedSentenceBridge,
} from '@/data/sentenceStructures';
import { VERB_FORMS_BANK, type VerbFormEntry } from '@/data/verbFormsBank';
import { db } from '@/lib/db';
import { formatRelativeDate } from '@/lib/export';
import { speakText } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { runBasicWritingCheck } from '@/lib/writingCheck';
import { useAppStore } from '@/stores/useAppStore';

type SentenceTab = 'builder' | 'structures' | 'lab' | 'history';

type AnalysisResult =
  | { kind: 'single_word'; verb: VerbFormEntry; raw: string }
  | { kind: 'bridge'; bridge: ReviewedSentenceBridge; raw: string }
  | {
      kind: 'draft_review';
      raw: string;
      status: 'incorrect' | 'unnatural' | 'natural' | 'formal';
      suggested: string;
      formalNote: string;
      issues: string[];
      scrambledWords?: string[];
    };

function analyzeInputLocally(raw: string): AnalysisResult {
  const clean = raw.trim();
  const lower = clean.toLowerCase();

  // 1. Check exact reviewed Telugu/Hindi sentence bridge
  const matchedBridge = REVIEWED_BRIDGES.find((b) =>
    b.triggers.some((trig) => lower === trig.toLowerCase() || lower.includes(trig.toLowerCase())),
  );
  if (matchedBridge) {
    return { kind: 'bridge', bridge: matchedBridge, raw: clean };
  }

  // 2. Single English word matching our reviewed verb bank
  if (/^[a-zA-Z]+$/.test(clean)) {
    const verb = VERB_FORMS_BANK.find(
      (v) =>
        v.v1 === lower ||
        v.v2.toLowerCase() === lower ||
        v.v3 === lower ||
        v.v4 === lower ||
        v.v5 === lower,
    );
    if (verb) {
      return { kind: 'single_word', verb, raw: clean };
    }
  }

  // 3. Scrambled words (separated by "/" or ",")
  if (clean.includes('/') || (clean.includes(',') && clean.split(',').length >= 3)) {
    const parts = clean
      .split(/[\/,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      kind: 'draft_review',
      raw: clean,
      status: 'unnatural',
      suggested: parts.join(' '),
      formalNote: 'Arrange the subject first, then the verb/helping verb, then the object or time phrase.',
      issues: ['Scrambled tokens detected — try placing them in S + V + O order inside the Word Order Lab.'],
      scrambledWords: parts,
    };
  }

  // 4. Incomplete or draft English sentence review (preserves user's original!)
  const check = runBasicWritingCheck(clean);
  const issues = [...check.grammar, ...check.spelling, ...check.style];
  let suggested = clean;
  if (/^[a-z]/.test(suggested)) suggested = suggested.charAt(0).toUpperCase() + suggested.slice(1);
  suggested = suggested.replace(/\bi\b/g, 'I');
  if (/\bgoing to home\b/i.test(suggested)) {
    issues.push('Remove "to" before "home" — say "going home".');
    suggested = suggested.replace(/\bgoing to home\b/gi, 'going home');
  }
  if (/\bi am go\b/i.test(suggested)) {
    issues.push('After "am", use V4 (-ing): "I am going..."');
    suggested = suggested.replace(/\bi am go\b/gi, 'I am going');
  }
  if (suggested && !/[.!?]$/.test(suggested)) suggested = `${suggested}.`;

  const status: 'incorrect' | 'unnatural' | 'natural' | 'formal' =
    check.grammar.length > 0 || check.spelling.length > 0 || /\bgoing to home\b/i.test(clean)
      ? 'incorrect'
      : check.style.length > 0
        ? 'unnatural'
        : /\b(would like|currently|regarding|sincerely)\b/i.test(clean)
          ? 'formal'
          : 'natural';

  return {
    kind: 'draft_review',
    raw: clean,
    status,
    suggested,
    formalNote:
      status === 'formal'
        ? 'Reads smoothly in formal or professional writing.'
        : 'For formal settings, avoid contractions and expand short phrases into full clauses.',
    issues:
      issues.length > 0
        ? issues
        : ['No basic grammar, spelling, or punctuation errors detected offline.'],
  };
}

export function SentenceBuilderPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const initialWord = searchParams.get('word') ?? '';
  const [tab, setTab] = useState<SentenceTab>('builder');
  const [input, setInput] = useState(initialWord);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(() =>
    initialWord ? analyzeInputLocally(initialWord) : null,
  );

  // Interactive Word Order Lab state
  const [labIdx, setLabIdx] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [labFeedback, setLabFeedback] = useState<{
    kind: 'natural' | 'incorrect';
    message: string;
  } | null>(null);

  const history = useLiveQuery(
    () => db.sentenceHistory.orderBy('timestamp').reverse().limit(20).toArray(),
    [],
  ) ?? [];

  useEffect(() => {
    if (initialWord) {
      setInput(initialWord);
      setAnalysis(analyzeInputLocally(initialWord));
    }
  }, [initialWord]);

  const handleAnalyze = async (rawOverride?: string) => {
    const val = (rawOverride ?? input).trim();
    if (!val) return;
    if (rawOverride) setInput(rawOverride);
    const res = analyzeInputLocally(val);
    setAnalysis(res);

    const finalSentence =
      res.kind === 'single_word'
        ? res.verb.examples.v1
        : res.kind === 'bridge'
          ? res.bridge.naturalEnglish
          : res.suggested;

    await db.sentenceHistory.put({
      id: `sb-${Date.now()}`,
      rawInput: val,
      mode:
        res.kind === 'single_word'
          ? 'single_word'
          : res.kind === 'bridge'
            ? 'telugu_hindi'
            : res.scrambledWords
              ? 'incomplete_or_scrambled'
              : 'english_phrase',
      finalSentence,
      source: 'reviewed_local',
      timestamp: Date.now(),
    });
  };

  const activeLab = WORD_ORDER_EXERCISES[labIdx % WORD_ORDER_EXERCISES.length];
  const remainingTiles = useMemo(() => {
    const used = new Map<string, number>();
    chosen.forEach((w) => used.set(w, (used.get(w) ?? 0) + 1));
    return activeLab.tiles.filter((tile) => {
      const c = used.get(tile) ?? 0;
      if (c > 0) {
        used.set(tile, c - 1);
        return false;
      }
      return true;
    });
  }, [activeLab, chosen]);

  const handleCheckLab = () => {
    const attempt = chosen.join(' ').trim();
    const normalized = attempt.toLowerCase().replace(/[.!?]/g, '');
    const matched = activeLab.acceptedAnswers.some(
      (a) => a.toLowerCase() === normalized,
    );
    setLabFeedback(
      matched
        ? {
            kind: 'natural',
            message: `${activeLab.naturalLabel} — Formal option: "${activeLab.formalAlternative}"`,
          }
        : {
            kind: 'incorrect',
            message: `${activeLab.explanation} (Your sentence was preserved so you can revise it.)`,
          },
    );
  };

  const roleColor = (role: 'subject' | 'verb' | 'object' | 'connector') =>
    role === 'subject'
      ? 'border-b-2 border-foreground text-foreground'
      : role === 'verb'
        ? 'border-b-2 border-primary text-primary'
        : role === 'object'
          ? 'border-b-2 border-success text-success'
          : 'border-b-2 border-accent text-accent';

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={t('sentences.eyebrow')}
        title={t('sentences.title')}
        description={t('sentences.subtitle')}
        badge="Offline reviewed engine"
      />

      {/* Editorial Underline Tabs (single-row scrollable on mobile) */}
      <nav className="no-scrollbar flex gap-5 overflow-x-auto whitespace-nowrap border-b border-border" role="tablist">
        {(
          [
            ['builder', t('sentences.tabBuilder')],
            ['structures', t('sentences.tabStructures')],
            ['lab', t('sentences.tabPractice')],
            ['history', `${t('sentences.tabHistory')} (${history.length})`],
          ] as [SentenceTab, string][]
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={cn(
                'relative shrink-0 pb-3 text-sm font-medium transition-colors cursor-pointer',
                active
                  ? 'font-semibold text-foreground'
                  : 'text-foreground-muted hover:text-foreground',
              )}
            >
              {label}
              {active ? (
                <motion.span
                  layoutId="sentences-tab-underline"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-primary"
                />
              ) : null}
            </button>
          );
        })}
      </nav>

      <AnimatePresence mode="wait">
        {tab === 'builder' ? (
          <motion.div
            key="builder"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_PREMIUM }}
            className="space-y-6"
          >
            {/* Focused Workbench Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAnalyze();
              }}
              className="space-y-3 border border-border-strong bg-surface p-5 sm:p-6"
            >
              <label htmlFor="sentence-input" className="vm-eyebrow block">
                {t('sentences.inputLabel')}
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="sentence-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t('sentences.inputPlaceholder')}
                  className="h-11 flex-1 rounded-md border border-border-strong bg-background px-4 text-sm text-foreground"
                />
                <Button type="submit" disabled={!input.trim()}>
                  {t('sentences.analyze')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="text-foreground-muted">Try:</span>
                {[
                  'go',
                  'write',
                  'Nenu book chaduvutunnanu',
                  'Mujhe English seekhni hai',
                  'I am go to home',
                  'going / am / I / home',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void handleAnalyze(sample)}
                    className="rounded-[4px] border border-border bg-surface-muted/70 px-2.5 py-1 text-foreground-secondary transition-colors hover:border-primary-border hover:text-primary cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </form>

            {/* Analysis Specimen */}
            {analysis ? (
              <motion.div
                key={analysis.raw}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: EASE_PREMIUM }}
                className="border border-border-strong bg-surface"
              >
                {analysis.kind === 'single_word' ? (
                  <div className="divide-y divide-border">
                    <div className="flex flex-wrap items-end justify-between gap-4 px-5 py-6 sm:px-7">
                      <div>
                        <p className="vm-eyebrow">Single Word Breakdown · Verb ({analysis.verb.regularity})</p>
                        <h2 className="mt-1 font-display text-4xl font-semibold text-foreground">
                          {analysis.verb.v1}
                        </h2>
                        <p className="mt-1 text-sm text-foreground-secondary">
                          {analysis.verb.meaningEn}
                        </p>
                        {learningLanguage === 'te' ? (
                          <p lang="te" className="mt-1 text-sm font-semibold text-primary">
                            {analysis.verb.meaningTe}
                          </p>
                        ) : learningLanguage === 'hi' ? (
                          <p lang="hi" className="mt-1 text-sm font-semibold text-primary">
                            {analysis.verb.meaningHi}
                          </p>
                        ) : null}
                      </div>
                      <Link
                        to={`/verbs?q=${encodeURIComponent(analysis.verb.v1)}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-strong px-3.5 text-xs font-medium text-foreground hover:bg-surface-muted"
                      >
                        Open V1–V5 ledger
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>

                    <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
                      {(
                        [
                          ['Simple Present', analysis.verb.examples.v1],
                          ['Simple Past', analysis.verb.examples.v2],
                          ['Future', `I will ${analysis.verb.v1} tomorrow.`],
                          ['Negative', `I do not ${analysis.verb.v1} late at night.`],
                          ['Question Form', `Do you ${analysis.verb.v1} every day?`],
                          ['Present Continuous', analysis.verb.examples.v4],
                        ] as const
                      ).map(([label, sentence]) => (
                        <div key={label} className="space-y-1.5 bg-surface p-5">
                          <div className="flex items-center justify-between">
                            <span className="vm-eyebrow">{label}</span>
                            <button
                              type="button"
                              aria-label={`Listen to ${label}`}
                              onClick={() => speakText(sentence, 'en-US')}
                              className="text-foreground-muted hover:text-primary cursor-pointer"
                            >
                              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          <p className="text-sm font-medium text-foreground">{sentence}</p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-4 px-5 py-5 text-xs sm:grid-cols-2 sm:px-7">
                      <div>
                        <p className="vm-eyebrow">Real-life conversation</p>
                        {analysis.verb.conversation.map((c, i) => (
                          <p key={i} className="mt-1 text-sm text-foreground-secondary">
                            <strong className="font-mono text-xs text-foreground">{c.speaker}:</strong>{' '}
                            {c.line}
                          </p>
                        ))}
                      </div>
                      <div>
                        <p className="vm-eyebrow">Common mistake</p>
                        <p className="mt-1 text-sm text-danger line-through">
                          {analysis.verb.commonMistake.wrong}
                        </p>
                        <p className="text-sm font-semibold text-success">
                          {analysis.verb.commonMistake.correct}
                        </p>
                        <p className="mt-0.5 text-foreground-muted">
                          {analysis.verb.commonMistake.note}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : analysis.kind === 'bridge' ? (
                  <div className="divide-y divide-border">
                    <div className="px-5 py-6 sm:px-7">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="success">Reviewed SOV → SVO bridge</Badge>
                      </div>
                      <p className="mt-3 text-xs text-foreground-muted">{analysis.bridge.originalLabel}</p>
                      <h2 className="mt-1 font-display text-3xl font-semibold text-foreground">
                        {analysis.bridge.naturalEnglish}
                      </h2>
                      <p className="mt-1 text-sm text-foreground-secondary">
                        Formal alternative: <strong className="text-foreground">{analysis.bridge.formalAlternative}</strong>
                      </p>
                      {learningLanguage === 'te' ? (
                        <p lang="te" className="mt-2 text-sm text-primary">{analysis.bridge.te}</p>
                      ) : learningLanguage === 'hi' ? (
                        <p lang="hi" className="mt-2 text-sm text-primary">{analysis.bridge.hi}</p>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 gap-4 px-5 py-5 text-sm sm:grid-cols-3 sm:px-7">
                      <div>
                        <p className="vm-eyebrow">Subject</p>
                        <p className="mt-1 font-medium text-foreground">{analysis.bridge.subject}</p>
                      </div>
                      <div>
                        <p className="vm-eyebrow">Verb</p>
                        <p className="mt-1 font-medium text-primary">{analysis.bridge.verb}</p>
                      </div>
                      <div>
                        <p className="vm-eyebrow">Object</p>
                        <p className="mt-1 font-medium text-success">{analysis.bridge.object}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 px-5 py-5 text-sm sm:grid-cols-2 sm:px-7">
                      <div>
                        <p className="vm-eyebrow">Word order shift</p>
                        <p className="mt-1.5 text-xs text-foreground-muted">{analysis.bridge.sovOrder}</p>
                        <p className="mt-0.5 font-semibold text-foreground">{analysis.bridge.svoOrder}</p>
                        <ol className="mt-3 list-decimal space-y-1 ps-4 text-xs text-foreground-secondary">
                          {analysis.bridge.steps.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ol>
                      </div>
                      <div className="space-y-2 text-xs">
                        <p className="vm-eyebrow">Why this is correct</p>
                        <p className="text-foreground-secondary">{analysis.bridge.tenseNote}</p>
                        <p className="text-foreground-secondary">{analysis.bridge.whyCorrect}</p>
                        <p className="pt-1 font-medium text-foreground">
                          Alternatives: {analysis.bridge.alternatives.join(' · ')}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 px-5 py-6 sm:px-7">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          analysis.status === 'incorrect'
                            ? 'danger'
                            : analysis.status === 'unnatural'
                              ? 'warning'
                              : analysis.status === 'formal'
                                ? 'primary'
                                : 'success'
                        }
                      >
                        {analysis.status === 'incorrect'
                          ? 'Incorrect grammar'
                          : analysis.status === 'unnatural'
                            ? 'Correct but unnatural'
                            : analysis.status === 'formal'
                              ? 'Formal English'
                              : 'Natural conversational English'}
                      </Badge>
                      <Badge variant="neutral">Local rule check</Badge>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-y border-border py-4 sm:grid-cols-2">
                      <div>
                        <p className="vm-eyebrow">Your original input (preserved)</p>
                        <p className="mt-1 text-base text-foreground-secondary">{analysis.raw}</p>
                      </div>
                      <div>
                        <p className="vm-eyebrow">Suggested version</p>
                        <p className="mt-1 font-display text-lg font-semibold text-foreground">
                          {analysis.suggested}
                        </p>
                      </div>
                    </div>

                    <ul className="list-disc space-y-1 ps-4 text-sm text-foreground-secondary">
                      {analysis.issues.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ul>
                    <p className="text-xs text-foreground-muted">{analysis.formalNote}</p>
                  </div>
                )}
              </motion.div>
            ) : null}
          </motion.div>
        ) : tab === 'structures' ? (
          <motion.div
            key="structures"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="divide-y divide-border border-y border-border-strong bg-surface"
          >
            {SENTENCE_STRUCTURES.map((st) => (
              <div
                key={st.id}
                className="grid grid-cols-1 gap-4 px-5 py-5 sm:px-7 lg:grid-cols-[4rem_14rem_1fr_16rem] lg:items-start"
              >
                <span className="font-mono text-xs font-semibold text-primary">{st.number}</span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-foreground">{st.title}</h3>
                  <p className="mt-0.5 font-mono text-[11px] text-foreground-muted">{st.formula}</p>
                </div>
                <div className="space-y-2">
                  <p className="flex flex-wrap gap-2 text-lg font-medium">
                    {st.parts.map((p, idx) => (
                      <span
                        key={idx}
                        title={p.label}
                        className={cn('pb-0.5', roleColor(p.role))}
                      >
                        {p.text}
                      </span>
                    ))}
                  </p>
                  <p className="text-xs text-foreground-secondary">{st.whenToUse}</p>
                </div>
                <div className="text-xs">
                  <p className="text-danger line-through">{st.mistake.wrong}</p>
                  <p className="font-semibold text-success">{st.mistake.correct}</p>
                </div>
              </div>
            ))}
          </motion.div>
        ) : tab === 'lab' ? (
          <motion.div
            key="lab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mx-auto max-w-2xl space-y-6 border border-border-strong bg-surface p-6 sm:p-8"
          >
            <div className="flex items-center justify-between">
              <p className="vm-eyebrow">
                Word Order Lab · {labIdx + 1} / {WORD_ORDER_EXERCISES.length}
              </p>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setChosen([]);
                  setLabFeedback(null);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            </div>

            <h2 className="font-display text-2xl font-semibold text-foreground">
              {activeLab.prompt}
            </h2>

            {/* Constructed sentence tray */}
            <div className="min-h-[3.75rem] border-y-2 border-foreground/20 bg-surface-muted/40 px-4 py-3">
              {chosen.length === 0 ? (
                <p className="text-xs text-foreground-muted">
                  Tap word tiles below to construct your English sentence...
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {chosen.map((word, idx) => (
                    <motion.button
                      key={`${word}-${idx}`}
                      layout
                      type="button"
                      onClick={() => {
                        setChosen((prev) => prev.filter((_, i) => i !== idx));
                        setLabFeedback(null);
                      }}
                      className="rounded-[4px] border border-primary bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground cursor-pointer"
                    >
                      {word}
                    </motion.button>
                  ))}
                </div>
              )}
            </div>

            {/* Word bank */}
            <div className="flex flex-wrap gap-2">
              {remainingTiles.map((word, idx) => (
                <motion.button
                  key={`${word}-bank-${idx}`}
                  layout
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    setChosen((prev) => [...prev, word]);
                    setLabFeedback(null);
                  }}
                  className="rounded-[4px] border border-border-strong bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary cursor-pointer"
                >
                  {word}
                </motion.button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" disabled={chosen.length === 0} onClick={handleCheckLab}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Check sentence
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setLabIdx((i) => (i + 1) % WORD_ORDER_EXERCISES.length);
                  setChosen([]);
                  setLabFeedback(null);
                }}
              >
                Next exercise
              </Button>
            </div>

            {labFeedback ? (
              <div
                className={cn(
                  'border-s-2 px-4 py-3 text-sm',
                  labFeedback.kind === 'natural'
                    ? 'border-success bg-success-soft text-success'
                    : 'border-warning bg-warning-soft text-foreground-secondary',
                )}
              >
                {labFeedback.message}
              </div>
            ) : null}
          </motion.div>
        ) : (
          <motion.div
            key="history"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {history.length === 0 ? (
              <div className="flex flex-col items-center gap-2 border border-border bg-surface py-12 text-center text-sm text-foreground-muted">
                <History className="h-5 w-5" aria-hidden="true" />
                {t('sentences.noHistory')}
              </div>
            ) : (
              <ul className="divide-y divide-border border-y border-border-strong bg-surface">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{item.finalSentence}</p>
                      <p className="text-xs text-foreground-muted">
                        Input: “{item.rawInput}” · {formatRelativeDate(item.timestamp)}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete saved breakdown"
                      onClick={() => void db.sentenceHistory.delete(item.id)}
                    >
                      <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

