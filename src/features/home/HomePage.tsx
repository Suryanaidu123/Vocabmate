import { useEffect } from 'react';
import { ArrowRight, BookOpenText, Flame, Rows3, Trophy } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  AnimatedProgressBar,
  AnimatedRing,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { ROADMAP_LEVELS } from '@/data/roadmapCurriculum';
import { computeStreak, db, getTodayKey } from '@/lib/db';
import { formatRelativeDate } from '@/lib/export';
import {
  buildProgressionState,
  getCurrentLevel,
  getLevelStats,
  getNextStep,
  getOverallRoadmapStats,
} from '@/lib/progression';
import { ensureDailyWordSet, getWordById } from '@/services/dailyWords/dailyWordsService';
import { useAppStore } from '@/stores/useAppStore';

export function HomePage() {
  const { t } = useTranslation();
  const dailyGoalMinutes = useAppStore((s) => s.dailyGoalMinutes);
  const today = getTodayKey();

  useEffect(() => {
    void ensureDailyWordSet(today);
  }, [today]);

  const lessonProgress = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
  const examAttempts = useLiveQuery(() => db.examAttempts.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.dailyActivity.toArray(), []) ?? [];
  const dailyWordSet = useLiveQuery(() => db.dailyWordSets.get(today), [today]);
  const dailyWordStates = useLiveQuery(() => db.dailyWordStates.toArray(), []) ?? [];

  const state = buildProgressionState(lessonProgress, examAttempts);
  const currentLevel = getCurrentLevel(state);
  const nextStep = getNextStep(state);
  const overall = getOverallRoadmapStats(state);
  const levelStats = getLevelStats(currentLevel, state);
  const streak = computeStreak(activities);

  const todayWordIds = dailyWordSet?.wordIds ?? [];
  const todayWords = todayWordIds
    .map(getWordById)
    .filter((w): w is NonNullable<typeof w> => Boolean(w));
  const dailyStateMap = new Map(dailyWordStates.map((s) => [s.wordId, s]));
  const dailyLearnedCount = todayWords.filter((w) => dailyStateMap.get(w.id)?.learned).length;

  const todayActivity = activities.find((a) => a.date === today);
  const minutesToday = todayActivity
    ? Math.min(
        dailyGoalMinutes,
        todayActivity.lessonsCompleted * 10 + todayActivity.practiceCount * 4,
      )
    : 0;
  const goalPct = Math.round((minutesToday / Math.max(1, dailyGoalMinutes)) * 100);

  const isNewLearner = lessonProgress.length === 0 && examAttempts.length === 0;
  const recentLessons = [...lessonProgress]
    .sort((a, b) => b.lastStudiedAt - a.lastStudiedAt)
    .slice(0, 4);

  const currentIdx = ROADMAP_LEVELS.findIndex((l) => l.code === currentLevel.code);
  const nextLevel = ROADMAP_LEVELS[currentIdx + 1];
  const remainingInLevel = levelStats.totalLessons - levelStats.completedLessons;

  return (
    <StaggerContainer className="space-y-10">
      {/* Editorial Masthead */}
      <StaggerItem>
        <section className="flex flex-col gap-6 border-b border-border pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="vm-eyebrow">
              {currentLevel.code} · {currentLevel.name} · {today}
            </p>
            <h1 className="font-display text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-5xl">
              {isNewLearner ? t('dashboard.welcomeNew') : t('dashboard.welcomeBack')}
            </h1>
            <p className="text-[0.98rem] leading-relaxed text-foreground-secondary">
              {nextStep.kind === 'lesson'
                ? `${t('dashboard.currentStep')}: ${nextStep.lesson.title} — ${nextStep.module.title}`
                : nextStep.kind === 'exam'
                  ? `${t('roadmap.examTitle', { level: nextStep.level.code })} · ${t('roadmap.examPassRule')}`
                  : t('dashboard.allComplete')}
            </p>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
            {nextStep.kind === 'lesson' ? (
              <Link
                to={`/roadmap/lesson/${nextStep.lesson.id}`}
                className="vm-glow-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-md px-5 text-sm font-medium sm:w-auto"
              >
                {t('dashboard.continueLearning')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : nextStep.kind === 'exam' ? (
              <Link
                to={`/roadmap/exam/${nextStep.level.code}`}
                className="vm-glow-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-md px-5 text-sm font-medium sm:w-auto"
              >
                {t('dashboard.takeFinalExam', { level: nextStep.level.code })}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                to="/roadmap"
                className="vm-glow-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-md px-5 text-sm font-medium sm:w-auto"
              >
                <Trophy className="h-4 w-4" aria-hidden="true" />
                {t('common.review')}
              </Link>
            )}

            <Link
              to="/speak"
              className="inline-flex h-11 w-full items-center justify-center rounded-md border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted sm:w-auto"
            >
              {t('nav.speak')}
            </Link>
          </div>
        </section>
      </StaggerItem>

      {/* Hairline Typographic Ledger (No 4-box SaaS card grid) */}
      <StaggerItem>
        <section className="grid grid-cols-2 gap-y-6 border-b border-border pb-8 sm:grid-cols-4 sm:gap-x-8">
          <div>
            <p className="vm-eyebrow">{t('dashboard.overallProgress')}</p>
            <p className="mt-1.5 font-display text-3xl font-semibold text-foreground">
              {overall.percentComplete}%
            </p>
            <p className="mt-0.5 text-xs text-foreground-muted">
              {overall.completedLessons}/{overall.totalLessons} {t('common.lessons')}
            </p>
          </div>

          <div>
            <p className="vm-eyebrow">{t('dashboard.dailyGoal')}</p>
            <p className="mt-1.5 font-display text-3xl font-semibold text-foreground">
              {minutesToday}
              <span className="text-base font-normal text-foreground-muted">/{dailyGoalMinutes}m</span>
            </p>
            <div className="mt-2 max-w-[8rem]">
              <AnimatedProgressBar percent={goalPct} colorClass="bg-primary" heightClass="h-1.5" />
            </div>
          </div>

          <div>
            <p className="vm-eyebrow">{t('progress.consistency')}</p>
            <p className="mt-1.5 flex items-center gap-1.5 font-display text-3xl font-semibold text-foreground">
              <Flame className="h-5 w-5 text-primary" aria-hidden="true" />
              {streak}
            </p>
            <p className="mt-0.5 text-xs text-foreground-muted">
              {t(streak === 1 ? 'common.day' : 'common.days')} active
            </p>
          </div>

          <div className="flex items-center gap-3">
            <AnimatedRing
              percent={Math.round((dailyLearnedCount / 5) * 100)}
              size={58}
              stroke={5}
              trackColor="var(--border)"
              indicatorColor="var(--success)"
              label={`${dailyLearnedCount}/5`}
            />
            <div>
              <p className="vm-eyebrow">Daily Words</p>
              <p className="mt-0.5 text-xs text-foreground-secondary">
                {dailyLearnedCount === 5 ? 'Complete today' : `${5 - dailyLearnedCount} remaining`}
              </p>
            </div>
          </div>
        </section>
      </StaggerItem>

      {/* Today's 5 Words — Editorial Numbered Shelf */}
      <StaggerItem>
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="vm-eyebrow">Daily Issue</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-foreground">
                {t('dailyWords.title')}
              </h2>
            </div>
            <Link
              to="/daily-words"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              {t('dailyWords.cardCta')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="divide-y divide-border border-y border-border-strong bg-surface">
            {todayWords.map((w, idx) => {
              const done = dailyStateMap.get(w.id)?.learned;
              return (
                <Link
                  key={w.id}
                  to={`/daily-words?word=${idx}`}
                  className="group grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 px-5 py-4 transition-colors hover:bg-surface-muted/60 sm:grid-cols-[3rem_10rem_1fr_auto]"
                >
                  <span className="font-mono text-xs text-foreground-muted">
                    {done ? '✓' : `0${idx + 1}`}
                  </span>
                  <span className="font-display text-lg font-semibold text-foreground group-hover:text-primary">
                    {w.word}
                  </span>
                  <span className="hidden truncate text-sm text-foreground-secondary sm:block">
                    {w.simpleDefinition}
                  </span>
                  <Badge variant={done ? 'success' : 'neutral'}>{w.partOfSpeech}</Badge>
                </Link>
              );
            })}
          </div>
        </section>
      </StaggerItem>

      {/* Dedicated Workbenches: Sentence Builder & Verb Forms */}
      <StaggerItem>
        <section className="grid grid-cols-1 gap-px border border-border-strong bg-border md:grid-cols-2">
          <Link
            to="/sentences"
            className="group flex flex-col justify-between gap-5 bg-surface p-6 transition-colors hover:bg-surface-muted/50 sm:p-7"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="vm-eyebrow">Syntax Studio</span>
                <Rows3 className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-foreground group-hover:text-primary">
                {t('nav.sentences')}
              </h3>
              <p className="text-sm leading-relaxed text-foreground-secondary">
                Turn any single word, Telugu/Hindi sentence, or scrambled tiles into natural English with S–V–O breakdowns.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              Open Sentence Builder
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/verbs"
            className="group flex flex-col justify-between gap-5 bg-surface p-6 transition-colors hover:bg-surface-muted/50 sm:p-7"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="vm-eyebrow">Reference Ledger</span>
                <BookOpenText className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-foreground group-hover:text-primary">
                {t('nav.verbs')}
              </h3>
              <p className="text-sm leading-relaxed text-foreground-secondary">
                Compare V1 to V5 forms side by side with reviewed examples, spelling rules, flashcards, and daily challenges.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              Open Verb Forms
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        </section>
      </StaggerItem>

      {/* Bottom Split: Next Milestone & Recent Activity Ledger */}
      <StaggerItem>
        <section className="grid grid-cols-1 gap-8 border-t border-border pt-8 lg:grid-cols-[18rem_1fr]">
          <div className="space-y-2">
            <p className="vm-eyebrow">{t('dashboard.nextMilestone')}</p>
            <p className="font-display text-lg font-medium leading-snug text-foreground">
              {remainingInLevel > 0
                ? t('dashboard.milestoneLessons', {
                    remaining: remainingInLevel,
                    level: currentLevel.code,
                  })
                : nextLevel
                  ? t('dashboard.milestoneExam', {
                      level: currentLevel.code,
                      next: nextLevel.code,
                    })
                  : t('dashboard.milestoneFinal')}
            </p>
            <Link
              to="/roadmap"
              className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-primary hover:underline"
            >
              {t('nav.roadmap')}
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-3">
            <p className="vm-eyebrow">{t('dashboard.recentActivity')}</p>
            {recentLessons.length === 0 ? (
              <p className="text-sm text-foreground-muted">{t('dashboard.noActivity')}</p>
            ) : (
              <ul className="divide-y divide-border border-t border-border">
                {recentLessons.map((item) => (
                  <li
                    key={item.lessonId}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{item.title}</p>
                      <p className="font-mono text-[11px] text-foreground-muted">
                        {item.level} · {formatRelativeDate(item.lastStudiedAt)}
                      </p>
                    </div>
                    <Badge variant={item.completed ? 'success' : 'warning'}>
                      {item.scorePercent !== undefined ? `${item.scorePercent}%` : item.level}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </StaggerItem>
    </StaggerContainer>
  );
}
