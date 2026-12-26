import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  RotateCw,
  Search,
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
  VERB_FORMS_BANK,
  getDailyVerbIndex,
  type VerbFormEntry,
} from '@/data/verbFormsBank';
import { db, getTodayKey } from '@/lib/db';
import { speakText } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

type VerbTab = 'ledger' | 'daily' | 'flashcards' | 'quiz' | 'saved';

const FORM_META = [
  { key: 'v1', code: 'V1', label: 'Base' },
  { key: 'v2', code: 'V2', label: 'Past' },
  { key: 'v3', code: 'V3', label: 'Participle' },
  { key: 'v4', code: 'V4', label: '-ing' },
  { key: 'v5', code: 'V5', label: '3rd Sing.' },
] as const;

export function VerbFormsPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [tab, setTab] = useState<VerbTab>('ledger');
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [regFilter, setRegFilter] = useState<'all' | 'regular' | 'irregular'>('all');
  const [letterFilter, setLetterFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(VERB_FORMS_BANK[0].id);

  // Flashcard state
  const [cardIdx, setCardIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPick, setQuizPick] = useState('');
  const [quizChecked, setQuizChecked] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  const verbStates = useLiveQuery(() => db.verbStates.toArray(), []) ?? [];
  const stateMap = useMemo(
    () => new Map(verbStates.map((s) => [s.verbId, s])),
    [verbStates],
  );

  const letters = useMemo(() => {
    const s = new Set(VERB_FORMS_BANK.map((v) => v.v1[0].toUpperCase()));
    return ['ALL', ...Array.from(s).sort()];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VERB_FORMS_BANK.filter((v) => {
      if (regFilter !== 'all' && v.regularity !== regFilter) return false;
      if (letterFilter !== 'ALL' && v.v1[0].toUpperCase() !== letterFilter) return false;
      if (!q) return true;
      return (
        v.v1.toLowerCase().includes(q) ||
        v.v2.toLowerCase().includes(q) ||
        v.v3.toLowerCase().includes(q) ||
        v.v4.toLowerCase().includes(q) ||
        v.v5.toLowerCase().includes(q) ||
        v.meaningEn.toLowerCase().includes(q)
      );
    });
  }, [query, regFilter, letterFilter]);

  const dailyVerb = VERB_FORMS_BANK[getDailyVerbIndex(getTodayKey())];
  const savedVerbs = VERB_FORMS_BANK.filter((v) => stateMap.get(v.id)?.favorite);

  const toggleState = async (
    verbId: string,
    patch: Partial<{ favorite: boolean; learned: boolean }>,
  ) => {
    const existing = stateMap.get(verbId);
    await db.verbStates.put({
      verbId,
      favorite: patch.favorite ?? existing?.favorite ?? false,
      learned: patch.learned ?? existing?.learned ?? false,
      reviewCount: (existing?.reviewCount ?? 0) + 1,
      collectionName: existing?.collectionName ?? 'Daily Verbs',
      notes: existing?.notes,
      updatedAt: Date.now(),
    });
  };

  // Quiz items derived directly from reviewed bank (V2 / V3 / V4 / V5)
  const quizQuestions = useMemo(() => {
    return VERB_FORMS_BANK.slice(0, 8).map((verb, i) => {
      const targetForm = (['v2', 'v3', 'v4', 'v5'] as const)[i % 4];
      const label =
        targetForm === 'v2'
          ? 'V2 (Simple Past)'
          : targetForm === 'v3'
            ? 'V3 (Past Participle)'
            : targetForm === 'v4'
              ? 'V4 (-ing form)'
              : 'V5 (3rd-person singular)';
      const distractors = new Set<string>([
        verb.v1,
        verb.v2,
        verb.v3,
        verb.v4,
        verb.v5,
        `${verb.v1}ed`,
      ]);
      distractors.delete(verb[targetForm]);
      const options = [verb[targetForm], ...Array.from(distractors).slice(0, 3)].sort();
      return {
        id: `${verb.id}-${targetForm}`,
        verb,
        label,
        correct: verb[targetForm],
        example: verb.examples[targetForm],
        options,
      };
    });
  }, []);

  const currentQuiz = quizQuestions[quizIdx % quizQuestions.length];
  const currentCard = VERB_FORMS_BANK[cardIdx % VERB_FORMS_BANK.length];

  const renderDetailSheet = (v: VerbFormEntry) => {
    const st = stateMap.get(v.id);
    return (
      <div className="space-y-5 bg-surface-muted/45 px-5 py-6 sm:px-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={v.regularity === 'irregular' ? 'primary' : 'success'}>
                {v.regularity}
              </Badge>
              <Badge variant="neutral">{v.verbType}</Badge>
              <span className="font-mono text-xs text-foreground-muted">{v.pronunciation}</span>
            </div>
            <p className="text-sm font-medium text-foreground">{v.meaningEn}</p>
            {learningLanguage === 'te' ? (
              <p lang="te" className="text-sm font-semibold text-primary">
                {v.meaningTe}
              </p>
            ) : learningLanguage === 'hi' ? (
              <p lang="hi" className="text-sm font-semibold text-primary">
                {v.meaningHi}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                speakText(`${v.v1}. ${v.v2}. ${v.v3}. ${v.v4}. ${v.v5}`, 'en-US', 0.9)
              }
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Listen V1–V5
            </Button>
            <Button
              size="sm"
              variant={st?.favorite ? 'primary' : 'outline'}
              onClick={() => void toggleState(v.id, { favorite: !st?.favorite })}
            >
              <Bookmark
                className={cn('h-3.5 w-3.5', st?.favorite && 'fill-current')}
                aria-hidden="true"
              />
              {st?.favorite ? 'Saved' : 'Save'}
            </Button>
            <Link
              to={`/sentences?word=${encodeURIComponent(v.v1)}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
            >
              Build sentence
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Example sentences mapped to V1–V5 */}
        <div className="divide-y divide-border border-y border-border">
          {FORM_META.map((fm) => (
            <div
              key={fm.key}
              className="grid grid-cols-1 gap-1.5 py-2.5 text-sm sm:grid-cols-[7.5rem_1fr_auto] sm:items-center sm:gap-4"
            >
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-[11px] font-semibold text-primary">{fm.code}</span>
                <span className="font-display font-semibold text-foreground">{v[fm.key]}</span>
              </div>
              <p className="text-foreground-secondary">{v.examples[fm.key]}</p>
              <button
                type="button"
                aria-label={`Listen to ${v[fm.key]} example`}
                onClick={() => speakText(v.examples[fm.key], 'en-US')}
                className="justify-self-start text-foreground-muted hover:text-primary sm:justify-self-end cursor-pointer"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1">
            <p className="vm-eyebrow">When to use</p>
            <p className="leading-relaxed text-foreground-secondary">{v.whenToUse}</p>
            {v.spellingNote ? (
              <p className="pt-1 font-medium text-accent">{v.spellingNote}</p>
            ) : null}
          </div>
          <div className="space-y-1">
            <p className="vm-eyebrow">Daily conversation</p>
            {v.conversation.map((turn, idx) => (
              <p key={idx} className="leading-relaxed text-foreground-secondary">
                <strong className="font-mono text-[10px] text-foreground">{turn.speaker}:</strong>{' '}
                {turn.line}
              </p>
            ))}
          </div>
          <div className="space-y-1">
            <p className="vm-eyebrow">Common mistake</p>
            <p className="text-danger line-through decoration-danger/50">
              {v.commonMistake.wrong}
            </p>
            <p className="font-semibold text-success">{v.commonMistake.correct}</p>
            <p className="text-foreground-muted">{v.commonMistake.note}</p>
            {v.similarVerb ? (
              <p className="pt-1 italic text-foreground-secondary">{v.similarVerb}</p>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={t('verbs.eyebrow')}
        title={t('verbs.title')}
        description={t('verbs.subtitle')}
        badge={`${VERB_FORMS_BANK.length} reviewed verbs`}
      />

      {/* Explicit Grammar Context Matrix (forms are NOT limited to one tense) */}
      <section className="grid grid-cols-1 gap-px border border-border-strong bg-border sm:grid-cols-2 lg:grid-cols-5">
        {[
          { code: 'V1', title: 'Base Form', uses: 'Simple present (I/you/we/they), after modals (can/will/should), after "do/did", imperatives.' },
          { code: 'V2', title: 'Past Form', uses: 'Completed actions in Simple Past only (affirmative statements).' },
          { code: 'V3', title: 'Past Participle', uses: 'Perfect tenses (have/has/had + V3), Passive voice (be + V3), and adjectives.' },
          { code: 'V4', title: '-ing Form', uses: 'Continuous tenses (be + V4), gerunds as nouns ("Reading helps"), and participles.' },
          { code: 'V5', title: '3rd Singular', uses: 'Simple present affirmative with he, she, it, or singular nouns (adds -s/-es).' },
        ].map((item) => (
          <div key={item.code} className="space-y-1 bg-surface p-4">
            <p className="font-mono text-xs font-semibold text-primary">
              {item.code} · {item.title}
            </p>
            <p className="text-xs leading-relaxed text-foreground-secondary">{item.uses}</p>
          </div>
        ))}
      </section>

      {/* Editorial underline tabs (single-row scrollable on mobile) */}
      <nav className="no-scrollbar flex gap-5 overflow-x-auto whitespace-nowrap border-b border-border" role="tablist">
        {(
          [
            ['ledger', t('verbs.tabLedger')],
            ['daily', t('verbs.tabDaily')],
            ['flashcards', t('verbs.tabFlashcards')],
            ['quiz', t('verbs.tabQuiz')],
            ['saved', `${t('verbs.tabSaved')} (${savedVerbs.length})`],
          ] as [VerbTab, string][]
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
                  layoutId="verbs-tab-underline"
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
        {tab === 'ledger' ? (
          <motion.div
            key="ledger"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE_PREMIUM }}
            className="space-y-5"
          >
            {/* Search & filter strip */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-0 w-full flex-1 sm:min-w-[14rem]">
                <Search
                  className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-foreground-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('verbs.searchPlaceholder')}
                  className="h-10 w-full rounded-md border border-border-strong bg-surface ps-9 pe-3 text-sm text-foreground"
                />
              </div>

              <div className="flex items-center gap-1 rounded-md border border-border bg-surface p-0.5">
                {(['all', 'irregular', 'regular'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRegFilter(mode)}
                    className={cn(
                      'rounded-[4px] px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer',
                      regFilter === mode
                        ? 'bg-foreground text-background'
                        : 'text-foreground-muted hover:text-foreground',
                    )}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Alphabetical index */}
            <div className="flex flex-wrap gap-1">
              {letters.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setLetterFilter(ch)}
                  className={cn(
                    'h-7 min-w-[1.75rem] rounded-[4px] px-1.5 font-mono text-[11px] font-medium transition-colors cursor-pointer',
                    letterFilter === ch
                      ? 'bg-primary text-primary-foreground'
                      : 'text-foreground-muted hover:bg-surface-muted hover:text-foreground',
                  )}
                >
                  {ch}
                </button>
              ))}
            </div>

            {/* Classic Editorial V1–V5 Reference Ledger */}
            <div className="overflow-hidden border-y border-border-strong bg-surface">
              <div className="hidden grid-cols-[1.2fr_1.1fr_1.1fr_1.1fr_1.1fr_auto] gap-3 border-b border-border bg-surface-muted/70 px-5 py-2.5 font-mono text-[11px] font-medium tracking-wider text-foreground-muted uppercase md:grid">
                <span>V1 · Base</span>
                <span>V2 · Past</span>
                <span>V3 · Participle</span>
                <span>V4 · -ing</span>
                <span>V5 · 3rd Sing.</span>
                <span className="w-6" />
              </div>

              {filtered.length === 0 ? (
                <p className="px-5 py-12 text-center text-sm text-foreground-muted">
                  No verbs matched your filter.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {filtered.map((v) => {
                    const isOpen = expandedId === v.id;
                    const st = stateMap.get(v.id);
                    return (
                      <li key={v.id}>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : v.id)}
                          aria-expanded={isOpen}
                          className="grid w-full grid-cols-2 gap-x-3 gap-y-1 px-5 py-3.5 text-left transition-colors hover:bg-surface-muted/50 cursor-pointer md:grid-cols-[1.2fr_1.1fr_1.1fr_1.1fr_1.1fr_auto] md:items-center"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-display text-base font-semibold text-foreground">
                              {v.v1}
                            </span>
                            {st?.favorite ? (
                              <Bookmark className="h-3.5 w-3.5 fill-primary text-primary" aria-hidden="true" />
                            ) : null}
                            {st?.learned ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                            ) : null}
                          </div>
                          <span className="text-sm font-medium text-primary md:text-foreground-secondary">
                            {v.v2}
                          </span>
                          <span className="text-sm text-foreground-secondary">{v.v3}</span>
                          <span className="text-sm text-foreground-secondary">{v.v4}</span>
                          <span className="text-sm text-foreground-secondary">{v.v5}</span>
                          <ChevronDown
                            className={cn(
                              'hidden h-4 w-4 text-foreground-muted transition-transform duration-200 md:block',
                              isOpen && 'rotate-180 text-primary',
                            )}
                            aria-hidden="true"
                          />
                        </button>

                        <AnimatePresence initial={false}>
                          {isOpen ? (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.24, ease: EASE_PREMIUM }}
                              className="overflow-hidden border-t border-border"
                            >
                              {renderDetailSheet(v)}
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        ) : tab === 'daily' ? (
          <motion.div
            key="daily"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="border border-border-strong bg-surface"
          >
            <div className="border-b border-border px-5 py-6 sm:px-7">
              <p className="vm-eyebrow">Today’s Featured Verb · {getTodayKey()}</p>
              <h2 className="mt-2 font-display text-4xl font-semibold text-foreground sm:text-5xl">
                {dailyVerb.v1}
              </h2>
              <p className="mt-3 flex flex-wrap items-center gap-2 font-mono text-sm text-foreground-secondary">
                <span>{dailyVerb.v1}</span>
                <span className="text-border-strong">|</span>
                <span className="font-semibold text-primary">{dailyVerb.v2}</span>
                <span className="text-border-strong">|</span>
                <span>{dailyVerb.v3}</span>
                <span className="text-border-strong">|</span>
                <span>{dailyVerb.v4}</span>
                <span className="text-border-strong">|</span>
                <span>{dailyVerb.v5}</span>
              </p>
            </div>
            {renderDetailSheet(dailyVerb)}
          </motion.div>
        ) : tab === 'flashcards' ? (
          <motion.div
            key="flashcards"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mx-auto max-w-xl space-y-5"
          >
            <div className="flex items-center justify-between font-mono text-xs text-foreground-muted">
              <span>Card {cardIdx + 1} / {VERB_FORMS_BANK.length}</span>
              <span>{currentCard.regularity}</span>
            </div>

            <button
              type="button"
              onClick={() => setRevealed((r) => !r)}
              className="w-full cursor-pointer border border-border-strong bg-surface px-8 py-14 text-center transition-colors hover:bg-surface-muted/40"
            >
              <p className="vm-eyebrow">{revealed ? 'V1 · V2 · V3 · V4 · V5' : 'Recall V2–V5 forms'}</p>
              <p className="mt-3 font-display text-5xl font-semibold text-foreground">
                {currentCard.v1}
              </p>
              <p className="mt-3 text-sm text-foreground-secondary">{currentCard.meaningEn}</p>

              <AnimatePresence mode="wait">
                {revealed ? (
                  <motion.div
                    key="ans"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-7 grid grid-cols-2 gap-3 border-t border-border pt-6 text-sm sm:grid-cols-4"
                  >
                    <div>
                      <span className="vm-eyebrow block">V2 Past</span>
                      <strong className="mt-1 block font-display text-lg text-primary">
                        {currentCard.v2}
                      </strong>
                    </div>
                    <div>
                      <span className="vm-eyebrow block">V3 Participle</span>
                      <strong className="mt-1 block font-display text-lg text-foreground">
                        {currentCard.v3}
                      </strong>
                    </div>
                    <div>
                      <span className="vm-eyebrow block">V4 -ing</span>
                      <strong className="mt-1 block font-display text-lg text-foreground">
                        {currentCard.v4}
                      </strong>
                    </div>
                    <div>
                      <span className="vm-eyebrow block">V5 3rd Sing.</span>
                      <strong className="mt-1 block font-display text-lg text-foreground">
                        {currentCard.v5}
                      </strong>
                    </div>
                  </motion.div>
                ) : (
                  <p className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Click card to reveal all five forms
                  </p>
                )}
              </AnimatePresence>
            </button>

            <div className="flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setRevealed(false);
                  setCardIdx((i) => (i - 1 + VERB_FORMS_BANK.length) % VERB_FORMS_BANK.length);
                }}
              >
                Previous
              </Button>
              <Button
                variant={stateMap.get(currentCard.id)?.learned ? 'secondary' : 'outline'}
                size="sm"
                onClick={() =>
                  void toggleState(currentCard.id, {
                    learned: !stateMap.get(currentCard.id)?.learned,
                  })
                }
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {stateMap.get(currentCard.id)?.learned ? 'Learned' : 'Mark learned'}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setRevealed(false);
                  setCardIdx((i) => (i + 1) % VERB_FORMS_BANK.length);
                }}
              >
                Next Verb
              </Button>
            </div>
          </motion.div>
        ) : tab === 'quiz' ? (
          <motion.div
            key="quiz"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mx-auto max-w-xl space-y-5 border border-border-strong bg-surface p-6 sm:p-8"
          >
            <div className="flex items-center justify-between font-mono text-xs text-foreground-muted">
              <span>Question {quizIdx + 1} of {quizQuestions.length}</span>
              <span>Score: {quizScore}</span>
            </div>
            <div>
              <p className="vm-eyebrow">{currentQuiz.label}</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-foreground">
                “{currentQuiz.verb.v1}” → ?
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {currentQuiz.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={quizChecked}
                  onClick={() => setQuizPick(opt)}
                  className={cn(
                    'rounded-md border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer',
                    quizPick === opt
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-border bg-surface text-foreground-secondary hover:border-border-strong',
                  )}
                >
                  {opt}
                </button>
              ))}
            </div>
            {!quizChecked ? (
              <Button
                size="sm"
                disabled={!quizPick}
                onClick={() => {
                  setQuizChecked(true);
                  if (quizPick === currentQuiz.correct) setQuizScore((s) => s + 1);
                }}
              >
                Check answer
              </Button>
            ) : (
              <div className="space-y-3 border-t border-border pt-4 text-sm">
                <p
                  className={cn(
                    'font-semibold',
                    quizPick === currentQuiz.correct ? 'text-success' : 'text-danger',
                  )}
                >
                  {quizPick === currentQuiz.correct
                    ? `Correct — ${currentQuiz.correct}`
                    : `Expected "${currentQuiz.correct}"`}
                </p>
                <p className="text-foreground-secondary">{currentQuiz.example}</p>
                <Button
                  size="sm"
                  onClick={() => {
                    if (quizIdx + 1 < quizQuestions.length) {
                      setQuizIdx((i) => i + 1);
                    } else {
                      setQuizIdx(0);
                      setQuizScore(0);
                    }
                    setQuizPick('');
                    setQuizChecked(false);
                  }}
                >
                  {quizIdx + 1 < quizQuestions.length ? 'Next question' : 'Restart quiz'}
                </Button>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="saved"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {savedVerbs.length === 0 ? (
              <div className="border border-border bg-surface px-6 py-12 text-center text-sm text-foreground-muted">
                No favorite verbs saved yet. Open any verb in the ledger and click Save.
              </div>
            ) : (
              <div className="divide-y divide-border border-y border-border-strong bg-surface">
                {savedVerbs.map((v) => (
                  <div key={v.id}>{renderDetailSheet(v)}</div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

