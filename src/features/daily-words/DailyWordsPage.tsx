import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Heart,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { useSearchParams, Link } from 'react-router-dom';
import {
  AnimatedProgressBar,
  AudioWaveBars,
} from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { DAILY_WORDS_BANK } from '@/data/dailyWordsBank';
import { db, getTodayKey, type PersonalSentenceRecord } from '@/lib/db';
import { speakText } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { runBasicWritingCheck } from '@/lib/writingCheck';
import {
  ensureDailyWordSet,
  getWordById,
  reviewDailyWord,
  updateDailyWordState,
} from '@/services/dailyWords/dailyWordsService';
import { useAppStore } from '@/stores/useAppStore';
import type { DailyWordItem, DailyWordUserStateRecord } from '@/types/dailyWords';

type DailyTab = 'today' | 'yesterday' | 'history' | 'revision' | 'personal';

function InteractiveWordCard({
  item,
  state,
  learningLanguage,
  onSpeak,
  speakingId,
}: {
  item: DailyWordItem;
  state?: DailyWordUserStateRecord;
  learningLanguage: 'en' | 'te' | 'hi';
  onSpeak: (id: string, text: string) => void;
  speakingId: string | null;
}) {
  const { t } = useTranslation();
  const [deepOpen, setDeepOpen] = useState(true);
  const [selectedAns, setSelectedAns] = useState('');
  const [checked, setChecked] = useState(false);

  const isCorrect =
    selectedAns.trim().toLowerCase() === item.practice.correctAnswer.trim().toLowerCase();
  const isSpeaking = speakingId === item.id;

  return (
    <Card className="overflow-hidden border-primary-border/60">
      {/* Accent top header strip */}
      <div className="border-b border-border bg-gradient-to-r from-primary-soft/90 via-surface to-accent-soft/55 px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{item.partOfSpeech}</Badge>
              <Badge variant="neutral" className="capitalize">{item.category}</Badge>
              {state?.learned ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {t('dailyWords.learned')}
                </Badge>
              ) : null}
              {state?.difficult ? (
                <Badge variant="warning">{t('dailyWords.markDifficult')}</Badge>
              ) : null}
            </div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {item.word}
            </h2>
            <p className="text-sm font-medium text-foreground-muted">{item.phonetic}</p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onSpeak(item.id, item.word)}
              className="gap-2"
            >
              {isSpeaking ? (
                <AudioWaveBars active />
              ) : (
                <Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />
              )}
              {t('common.listen')}
            </Button>
            <Button
              size="icon"
              variant={state?.favorite ? 'primary' : 'outline'}
              aria-label={t('dailyWords.favorite')}
              onClick={() =>
                void updateDailyWordState(item.id, { favorite: !state?.favorite })
              }
            >
              <Heart
                className={cn('h-4 w-4', state?.favorite && 'fill-current')}
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>

        {/* Simple definition + optional localized meaning */}
        <p className="mt-4 text-base font-medium text-foreground">
          {item.simpleDefinition}
        </p>
        {learningLanguage === 'te' ? (
          <p lang="te" className="mt-1.5 text-base font-semibold text-primary">
            {item.teMeaning}
          </p>
        ) : null}
        {learningLanguage === 'hi' ? (
          <p lang="hi" className="mt-1.5 text-base font-semibold text-primary">
            {item.hiMeaning}
          </p>
        ) : null}
      </div>

      <CardContent className="space-y-5 pt-5 text-sm">
        {/* Synonyms & Antonyms */}
        <div className="flex flex-wrap gap-2">
          {item.synonyms.map((s) => (
            <span
              key={s}
              className="rounded-lg bg-success-soft px-2.5 py-1 text-xs font-medium text-success"
            >
              ≈ {s}
            </span>
          ))}
          {item.antonyms.map((a) => (
            <span
              key={a}
              className="rounded-lg bg-danger-soft px-2.5 py-1 text-xs font-medium text-danger"
            >
              ≠ {a}
            </span>
          ))}
        </div>

        {/* Real-life Conversation Bubbles */}
        <div className="space-y-2 rounded-2xl border border-border bg-surface-muted/45 p-4">
          <p className="text-[11px] font-bold tracking-wider text-primary uppercase">
            {t('dailyWords.conversation')}
          </p>
          <div className="space-y-2.5">
            {item.conversation.map((turn, idx) => (
              <div
                key={idx}
                className={cn('flex', idx % 2 === 1 ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'max-w-[88%] rounded-2xl px-4 py-2.5 text-xs shadow-xs sm:text-sm',
                    idx % 2 === 1
                      ? 'rounded-br-sm bg-primary text-primary-foreground'
                      : 'rounded-bl-sm border border-border bg-surface text-foreground',
                  )}
                >
                  <p className="font-medium">{turn.en}</p>
                  {learningLanguage === 'te' ? (
                    <p
                      lang="te"
                      className={cn(
                        'mt-0.5 text-[11px]',
                        idx % 2 === 1 ? 'text-white/85' : 'text-foreground-muted',
                      )}
                    >
                      {turn.te}
                    </p>
                  ) : null}
                  {learningLanguage === 'hi' ? (
                    <p
                      lang="hi"
                      className={cn(
                        'mt-0.5 text-[11px]',
                        idx % 2 === 1 ? 'text-white/85' : 'text-foreground-muted',
                      )}
                    >
                      {turn.hi}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Smooth Expandable Deep-Dive */}
        <div className="rounded-xl border border-border">
          <button
            type="button"
            onClick={() => setDeepOpen((v) => !v)}
            aria-expanded={deepOpen}
            className="flex w-full items-center justify-between px-4 py-3 text-xs font-bold tracking-wider text-foreground-secondary uppercase cursor-pointer"
          >
            <span>Usage Guide, Examples &amp; Common Mistakes</span>
            <ChevronDown
              className={cn(
                'h-4 w-4 transition-transform duration-200',
                deepOpen && 'rotate-180',
              )}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence initial={false}>
            {deepOpen ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24 }}
                className="overflow-hidden border-t border-border"
              >
                <div className="space-y-4 p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-surface-muted/55 p-3.5">
                      <p className="text-xs font-bold text-primary">
                        {t('dailyWords.whereToUse')}
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 ps-4 text-xs text-foreground-secondary">
                        {item.whereToUse.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl bg-surface-muted/55 p-3.5">
                      <p className="text-xs font-bold text-primary">
                        {t('dailyWords.whenToUse')}
                      </p>
                      <p className="mt-1 text-xs text-foreground-secondary">
                        {item.whenToUse}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-bold tracking-wider text-foreground-muted uppercase">
                      {t('dailyWords.examples')}
                    </p>
                    {item.examples.map((ex, i) => (
                      <div key={i} className="space-y-0.5 rounded-xl border border-border p-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm text-foreground">{ex.en}</p>
                          <button
                            type="button"
                            aria-label={t('common.listen')}
                            onClick={() => onSpeak(`${item.id}-ex-${i}`, ex.en)}
                            className="text-foreground-muted hover:text-primary cursor-pointer"
                          >
                            <Volume2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        {learningLanguage === 'te' ? (
                          <p lang="te" className="text-xs text-foreground-secondary">{ex.te}</p>
                        ) : null}
                        {learningLanguage === 'hi' ? (
                          <p lang="hi" className="text-xs text-foreground-secondary">{ex.hi}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                    <div className="rounded-xl bg-surface-muted p-3">
                      <p className="font-bold text-foreground">
                        {t('dailyWords.collocations')}
                      </p>
                      <p className="mt-1 text-foreground-secondary">
                        {item.collocations.join(' · ')}
                      </p>
                    </div>
                    <div className="rounded-xl bg-danger-soft/80 p-3">
                      <p className="font-bold text-danger">{t('dailyWords.mistakes')}</p>
                      {item.commonMistakes.map((m, i) => (
                        <p key={i} className="mt-1 text-foreground-secondary">
                          ✗ {m.wrong} → <strong className="text-success">✓ {m.correct}</strong>
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Interactive Quick Practice */}
        <div className="space-y-2.5 rounded-2xl border border-border p-4">
          <p className="text-xs font-bold text-foreground">
            {t('dailyWords.quickPractice')}: {item.practice.prompt}
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {item.practice.options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={checked}
                onClick={() => setSelectedAns(opt)}
                className={cn(
                  'rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-all cursor-pointer active:scale-[0.99]',
                  selectedAns === opt
                    ? 'border-primary bg-primary-soft text-foreground'
                    : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted',
                )}
              >
                {opt}
              </button>
            ))}
          </div>
          {!checked ? (
            <Button size="sm" disabled={!selectedAns} onClick={() => setChecked(true)}>
              {t('common.checkAnswer')}
            </Button>
          ) : (
            <p
              lang={learningLanguage}
              className={cn(
                'rounded-lg px-3 py-2 text-xs font-medium',
                isCorrect ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
              )}
            >
              {isCorrect ? '✓ ' : `✗ (${item.practice.correctAnswer}) `}
              {learningLanguage === 'te'
                ? item.practice.explanationTe
                : learningLanguage === 'hi'
                  ? item.practice.explanationHi
                  : item.practice.explanationEn}
            </p>
          )}
        </div>

        {/* Action Bar + Notes */}
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Button
            size="sm"
            variant={state?.learned ? 'primary' : 'outline'}
            onClick={() =>
              void updateDailyWordState(item.id, { learned: !state?.learned })
            }
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {state?.learned ? t('dailyWords.learned') : t('dailyWords.markLearned')}
          </Button>
          <Button
            size="sm"
            variant={state?.difficult ? 'danger' : 'outline'}
            onClick={() =>
              void updateDailyWordState(item.id, { difficult: !state?.difficult })
            }
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            {t('dailyWords.markDifficult')}
          </Button>
          <Link
            to={`/sentences?word=${encodeURIComponent(item.word.toLowerCase())}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            Build sentence
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            defaultValue={state?.notes ?? ''}
            placeholder={t('dailyWords.notePlaceholder')}
            onBlur={(e) =>
              void updateDailyWordState(item.id, { notes: e.target.value })
            }
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground"
          />
          <input
            type="text"
            defaultValue={state?.customSentence ?? ''}
            placeholder={t('dailyWords.sentencePlaceholder')}
            onBlur={(e) =>
              void updateDailyWordState(item.id, { customSentence: e.target.value })
            }
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground"
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function DailyWordsPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const initialIdx = Math.max(0, Math.min(4, Number(searchParams.get('word') ?? 0) || 0));
  const [tab, setTab] = useState<DailyTab>('today');
  const [activeIdx, setActiveIdx] = useState(initialIdx);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'learned' | 'difficult' | 'favorites' | 'due'>('all');
  const [loading, setLoading] = useState(true);
  const [showRevAnswer, setShowRevAnswer] = useState(false);

  // Personal sentences state (never overwrites originalSentence)
  const [psInput, setPsInput] = useState('');
  const [psMeaningTe, setPsMeaningTe] = useState('');
  const [psMeaningHi, setPsMeaningHi] = useState('');
  const [psSituation, setPsSituation] = useState('');
  const [psCollection, setPsCollection] = useState('Daily Sentences');
  const [psFilter, setPsFilter] = useState('');

  const todayKey = getTodayKey();
  const yesterdayKey = getTodayKey(-1);

  useEffect(() => {
    void ensureDailyWordSet(todayKey).finally(() => setLoading(false));
  }, [todayKey]);

  const sets = useLiveQuery(() => db.dailyWordSets.toArray(), []) ?? [];
  const statesList = useLiveQuery(() => db.dailyWordStates.toArray(), []) ?? [];
  const personalSentences =
    useLiveQuery(() => db.personalSentences.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const stateMap = useMemo(
    () => new Map(statesList.map((s) => [s.wordId, s])),
    [statesList],
  );

  const todaySet = sets.find((s) => s.date === todayKey);
  const yesterdaySet = sets.find((s) => s.date === yesterdayKey);
  const todayWords = (todaySet?.wordIds ?? [])
    .map(getWordById)
    .filter((w): w is DailyWordItem => Boolean(w));
  const yesterdayWords = (yesterdaySet?.wordIds ?? [])
    .map(getWordById)
    .filter((w): w is DailyWordItem => Boolean(w));

  const deliveredIds = new Set(sets.flatMap((s) => s.wordIds));
  const historyWords = DAILY_WORDS_BANK.filter(
    (w) => deliveredIds.has(w.id) || stateMap.has(w.id),
  );
  const now = Date.now();
  const dueRevisionWords = historyWords.filter((w) => {
    const st = stateMap.get(w.id);
    return !st || st.dueAt <= now;
  });

  const filteredHistory = historyWords.filter((w) => {
    const st = stateMap.get(w.id);
    const q = search.trim().toLowerCase();
    if (q && !w.word.toLowerCase().includes(q) && !w.simpleDefinition.toLowerCase().includes(q)) {
      return false;
    }
    if (filter === 'learned') return Boolean(st?.learned);
    if (filter === 'difficult') return Boolean(st?.difficult);
    if (filter === 'favorites') return Boolean(st?.favorite);
    if (filter === 'due') return !st || st.dueAt <= now;
    return true;
  });

  const handleSpeak = (id: string, text: string) => {
    setSpeakingId(id);
    speakText(text, 'en-US');
    window.setTimeout(() => setSpeakingId((cur) => (cur === id ? null : cur)), 1300);
  };

  const handleAddPersonalSentence = async (e: React.FormEvent) => {
    e.preventDefault();
    const original = psInput.trim();
    if (!original) return;
    const now = Date.now();
    const record: PersonalSentenceRecord = {
      id: `ps-${now}`,
      originalSentence: original,
      meaningTe: psMeaningTe.trim() || undefined,
      meaningHi: psMeaningHi.trim() || undefined,
      situation: psSituation.trim() || undefined,
      collectionName: psCollection.trim() || 'Daily Sentences',
      contentStatus: 'user_created',
      createdAt: now,
      updatedAt: now,
    };
    await db.personalSentences.put(record);
    setPsInput('');
    setPsMeaningTe('');
    setPsMeaningHi('');
    setPsSituation('');
  };

  const handleCheckPersonalSentence = async (rec: PersonalSentenceRecord) => {
    const check = runBasicWritingCheck(rec.originalSentence);
    let suggested = rec.originalSentence.trim();
    if (/^[a-z]/.test(suggested)) suggested = suggested.charAt(0).toUpperCase() + suggested.slice(1);
    suggested = suggested.replace(/\bi\b/g, 'I');
    if (suggested && !/[.!?]$/.test(suggested)) suggested = `${suggested}.`;

    const notes = [...check.grammar, ...check.spelling, ...check.style];
    await db.personalSentences.update(rec.id, {
      suggestedCorrection: suggested !== rec.originalSentence ? suggested : rec.originalSentence,
      suggestionExplanation:
        notes.length > 0
          ? notes.join(' ')
          : 'No basic punctuation, capitalization, or common spelling issues found.',
      suggestionSource: 'local_basic_check',
      updatedAt: Date.now(),
    });
  };

  const filteredPersonal = personalSentences.filter((rec) => {
    const q = psFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      rec.originalSentence.toLowerCase().includes(q) ||
      rec.collectionName.toLowerCase().includes(q) ||
      (rec.situation?.toLowerCase().includes(q) ?? false)
    );
  });

  const todayLearnedCount = todayWords.filter((w) => stateMap.get(w.id)?.learned).length;
  const activeWord = todayWords[activeIdx] ?? todayWords[0];
  const activeRevision = dueRevisionWords[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('dailyWords.title')}
        description={t('dailyWords.subtitle')}
        badge={t('dailyWords.progressLabel', { done: todayLearnedCount })}
      />

      {/* Crisp Single-Row Scrollable Sliding Pill Tabs */}
      <div className="no-scrollbar flex w-full gap-1 overflow-x-auto rounded-2xl border border-border bg-surface p-1.5 shadow-xs" role="tablist">
        {(
          [
            ['today', t('dailyWords.tabToday')],
            ['yesterday', t('dailyWords.tabYesterday')],
            ['history', `${t('dailyWords.tabHistory')} (${historyWords.length})`],
            ['revision', `${t('dailyWords.tabRevision')} (${dueRevisionWords.length})`],
            ['personal', `Personal (${personalSentences.length})`],
          ] as [DailyTab, string][]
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
                'relative shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer active:scale-95',
                active
                  ? 'text-primary-foreground'
                  : 'text-foreground-secondary hover:text-foreground',
              )}
            >
              {active ? (
                <motion.span
                  layoutId="daily-tab-pill"
                  transition={{ type: 'spring', stiffness: 520, damping: 36, mass: 0.8 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-xl bg-primary shadow-xs"
                />
              ) : null}
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <Skeleton className="h-96 w-full rounded-2xl" />
      ) : tab === 'today' ? (
        <div className="space-y-5">
          {/* Interactive 5-Word Journey Stepper */}
          <div className="vm-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-foreground-muted">
              <span>Word {activeIdx + 1} of {todayWords.length}</span>
              <span>{todayLearnedCount}/5 completed</span>
            </div>
            <AnimatedProgressBar
              percent={Math.round((todayLearnedCount / Math.max(1, todayWords.length)) * 100)}
              colorClass={todayLearnedCount === 5 ? 'bg-success' : 'bg-primary'}
            />
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-5 sm:overflow-visible sm:pb-0">
              {todayWords.map((w, idx) => {
                const done = stateMap.get(w.id)?.learned;
                const selected = idx === activeIdx;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={cn(
                      'shrink-0 rounded-xl border px-3.5 py-2 text-center text-xs font-semibold transition-all cursor-pointer sm:shrink sm:px-2',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                        : done
                          ? 'border-success/35 bg-success-soft text-success'
                          : 'border-border bg-surface-muted/60 text-foreground-secondary hover:border-border-strong',
                    )}
                  >
                    <span className="block truncate">{w.word}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {todayLearnedCount === 5 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success-soft p-4 text-sm font-semibold text-success"
            >
              <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
              All 5 daily words completed for today! Come back tomorrow for 5 fresh words.
            </motion.div>
          ) : null}

          {activeWord ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeWord.id}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <InteractiveWordCard
                  item={activeWord}
                  state={stateMap.get(activeWord.id)}
                  learningLanguage={learningLanguage}
                  onSpeak={handleSpeak}
                  speakingId={speakingId}
                />
              </motion.div>
            </AnimatePresence>
          ) : null}

          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              disabled={activeIdx <= 0}
              onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </Button>
            <Button
              size="sm"
              disabled={activeIdx >= todayWords.length - 1}
              onClick={() => setActiveIdx((i) => Math.min(todayWords.length - 1, i + 1))}
            >
              Next Word
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : tab === 'yesterday' ? (
        yesterdayWords.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-foreground-muted">
              {t('dailyWords.noYesterday')}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {yesterdayWords.map((word) => (
              <InteractiveWordCard
                key={word.id}
                item={word}
                state={stateMap.get(word.id)}
                learningLanguage={learningLanguage}
                onSpeak={handleSpeak}
                speakingId={speakingId}
              />
            ))}
          </div>
        )
      ) : tab === 'history' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-0 w-full flex-1 sm:min-w-[12rem]">
              <Search
                className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-foreground-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('dailyWords.searchPlaceholder')}
                className="h-10 w-full rounded-xl border border-border bg-surface ps-9 pe-3 text-sm text-foreground"
              />
            </div>
            <select
              aria-label={t('dailyWords.filterAll')}
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
              className="h-10 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground"
            >
              <option value="all">{t('dailyWords.filterAll')}</option>
              <option value="learned">{t('dailyWords.filterLearned')}</option>
              <option value="difficult">{t('dailyWords.filterDifficult')}</option>
              <option value="favorites">{t('dailyWords.filterFavorites')}</option>
              <option value="due">{t('dailyWords.filterDue')}</option>
            </select>
          </div>

          {filteredHistory.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-foreground-muted">
                {t('dailyWords.noHistory')}
              </CardContent>
            </Card>
          ) : (
            filteredHistory.map((word) => (
              <InteractiveWordCard
                key={word.id}
                item={word}
                state={stateMap.get(word.id)}
                learningLanguage={learningLanguage}
                onSpeak={handleSpeak}
                speakingId={speakingId}
              />
            ))
          )}
        </div>
      ) : tab === 'personal' ? (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Add Personal Word or Sentence</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleAddPersonalSentence(e)} className="space-y-3">
                <textarea
                  required
                  rows={2}
                  value={psInput}
                  onChange={(e) => setPsInput(e.target.value)}
                  placeholder="Write a word, phrase, or sentence you want to save..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={psCollection}
                    onChange={(e) => setPsCollection(e.target.value)}
                    placeholder="Collection name (e.g., Interviews)"
                    className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground"
                  />
                  <input
                    type="text"
                    value={psSituation}
                    onChange={(e) => setPsSituation(e.target.value)}
                    placeholder="Where to use / situation (optional)"
                    className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground"
                  />
                  <input
                    type="text"
                    value={psMeaningTe}
                    onChange={(e) => setPsMeaningTe(e.target.value)}
                    placeholder="Telugu meaning (optional)"
                    className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground"
                  />
                  <input
                    type="text"
                    value={psMeaningHi}
                    onChange={(e) => setPsMeaningHi(e.target.value)}
                    placeholder="Hindi meaning (optional)"
                    className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground"
                  />
                </div>
                <Button type="submit" size="sm" disabled={!psInput.trim()}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Save Personal Entry
                </Button>
              </form>
            </CardContent>
          </Card>

          <input
            type="search"
            value={psFilter}
            onChange={(e) => setPsFilter(e.target.value)}
            placeholder="Search personal words & sentences..."
            className="h-10 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground"
          />

          {filteredPersonal.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-foreground-muted">
                No personal words or sentences saved yet.
              </CardContent>
            </Card>
          ) : (
            filteredPersonal.map((rec) => (
              <Card key={rec.id}>
                <CardContent className="space-y-3 pt-4 pb-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="neutral">{rec.collectionName}</Badge>
                        <Badge variant="primary">User created</Badge>
                      </div>
                      <p className="font-medium text-foreground">
                        Original: {rec.originalSentence}
                      </p>
                      {rec.situation ? (
                        <p className="text-xs text-foreground-muted">
                          Situation: {rec.situation}
                        </p>
                      ) : null}
                      {rec.meaningTe && learningLanguage === 'te' ? (
                        <p lang="te" className="text-xs text-primary">{rec.meaningTe}</p>
                      ) : null}
                      {rec.meaningHi && learningLanguage === 'hi' ? (
                        <p lang="hi" className="text-xs text-primary">{rec.meaningHi}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleCheckPersonalSentence(rec)}
                      >
                        Check sentence
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete personal entry"
                        onClick={() => void db.personalSentences.delete(rec.id)}
                      >
                        <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {rec.suggestedCorrection ? (
                    <div className="space-y-1.5 rounded-xl border border-primary-border/60 bg-primary-soft/50 p-3 text-xs">
                      <p>
                        <strong className="text-primary">Suggested correction:</strong>{' '}
                        {rec.suggestedCorrection}
                      </p>
                      <p className="text-foreground-secondary">
                        <strong>Explanation ({rec.suggestionSource}):</strong>{' '}
                        {rec.suggestionExplanation}
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        {rec.acceptedSuggestion ? (
                          <Badge variant="success">Accepted</Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void db.personalSentences.update(rec.id, {
                                acceptedSuggestion: true,
                                updatedAt: Date.now(),
                              })
                            }
                          >
                            Mark accepted (keeps original)
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t('dailyWords.revisionTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            {!activeRevision ? (
              <p className="py-8 text-center text-sm text-foreground-muted">
                {t('dailyWords.revisionEmpty')}
              </p>
            ) : (
              <div className="space-y-4 rounded-2xl border border-primary-border bg-gradient-to-br from-primary-soft/70 to-surface p-7 text-center">
                <p className="font-display text-3xl font-extrabold text-foreground">
                  {activeRevision.word}
                </p>
                <p className="text-xs text-foreground-muted">
                  {activeRevision.phonetic} · {activeRevision.partOfSpeech}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSpeak(activeRevision.id, activeRevision.word)}
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  {t('common.listen')}
                </Button>

                {showRevAnswer ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3 border-t border-border pt-4"
                  >
                    <p className="text-sm font-medium text-foreground">
                      {activeRevision.simpleDefinition}
                    </p>
                    {learningLanguage === 'te' ? (
                      <p lang="te" className="text-sm font-bold text-primary">
                        {activeRevision.teMeaning}
                      </p>
                    ) : null}
                    {learningLanguage === 'hi' ? (
                      <p lang="hi" className="text-sm font-bold text-primary">
                        {activeRevision.hiMeaning}
                      </p>
                    ) : null}
                    <p className="text-xs text-foreground-secondary">
                      {activeRevision.examples[0]?.en}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      {([
                        [1, t('dailyWords.rateAgain'), 'danger'],
                        [3, t('dailyWords.rateHard'), 'outline'],
                        [4, t('dailyWords.rateGood'), 'primary'],
                        [5, t('dailyWords.rateEasy'), 'secondary'],
                      ] as const).map(([q, label, variant]) => (
                        <Button
                          key={q}
                          size="sm"
                          variant={variant}
                          onClick={() => {
                            void reviewDailyWord(activeRevision.id, q).then(() =>
                              setShowRevAnswer(false),
                            );
                          }}
                        >
                          {label}
                        </Button>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <div>
                    <Button size="sm" onClick={() => setShowRevAnswer(true)}>
                      {t('dailyWords.showAnswer')}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
