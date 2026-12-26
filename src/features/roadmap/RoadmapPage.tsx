import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, CheckCircle2, Lock, Play } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { ROADMAP_LEVELS } from '@/data/roadmapCurriculum';
import { db } from '@/lib/db';
import {
  buildProgressionState,
  getCurrentLevel,
  getLevelStats,
  isLessonUnlocked,
  isLevelUnlocked,
  isModuleComplete,
  isModuleUnlocked,
} from '@/lib/progression';
import { cn } from '@/lib/utils';
import type { CefrLevel } from '@/types/domain';

/**
 * Coordinates along the winding S-curve road matching the uploaded reference:
 * yellow -> mint teal -> coral -> violet -> steel blue -> emerald.
 */
const ROAD_PINS: {
  code: CefrLevel;
  x: number;
  y: number;
  color: string;
}[] = [
  { code: 'A1', x: 255, y: 315, color: '#F2C14E' },
  { code: 'A2', x: 145, y: 245, color: '#78D6C6' },
  { code: 'B1', x: 385, y: 210, color: '#F06459' },
  { code: 'B2', x: 540, y: 155, color: '#8F78E2' },
  { code: 'C1', x: 690, y: 105, color: '#4B82B0' },
  { code: 'C2', x: 845, y: 78, color: '#2E966C' },
];

export function RoadmapPage() {
  const { t } = useTranslation();

  const lessonProgress = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
  const examAttempts = useLiveQuery(() => db.examAttempts.toArray(), []) ?? [];

  const state = buildProgressionState(lessonProgress, examAttempts);
  const currentLevel = getCurrentLevel(state);

  const [selectedCode, setSelectedCode] = useState<CefrLevel>(currentLevel.code);
  const selectedLevel =
    ROADMAP_LEVELS.find((l) => l.code === selectedCode) ?? currentLevel;
  const selectedIdx = ROADMAP_LEVELS.findIndex((l) => l.code === selectedLevel.code);
  const selectedUnlocked = isLevelUnlocked(selectedLevel.code, state);
  const selectedStats = getLevelStats(selectedLevel, state);
  const prevCode = selectedIdx > 0 ? ROADMAP_LEVELS[selectedIdx - 1].code : '';

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('roadmap.title')}
        description={t('roadmap.subtitle')}
      />

      {/* Winding S-Curve Roadmap (inspired by user's uploaded reference image) */}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface p-3 sm:p-5">
        <svg
          viewBox="0 0 960 365"
          role="img"
          aria-label="CEFR A1 to C2 Learning Roadmap"
          className="h-auto w-full select-none"
        >
          <defs>
            <filter id="road-shadow" x="-10%" y="-15%" width="120%" height="145%">
              <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#1E2030" floodOpacity="0.18" />
            </filter>
            <filter id="pin-shadow" x="-30%" y="-20%" width="160%" height="160%">
              <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#1E2030" floodOpacity="0.22" />
            </filter>
          </defs>

          {/* 3D Road Base Edge / Extrusion */}
          <path
            d="M 110 385 C 280 355, 360 320, 240 282 C 110 242, 70 218, 225 202 C 395 186, 465 205, 535 162 C 600 122, 645 112, 735 98 C 820 84, 895 72, 970 68"
            fill="none"
            stroke="#D6D9E2"
            strokeWidth="62"
            strokeLinecap="round"
            filter="url(#road-shadow)"
            transform="translate(0, 8)"
          />

          {/* Crisp White Outer Border */}
          <path
            d="M 110 385 C 280 355, 360 320, 240 282 C 110 242, 70 218, 225 202 C 395 186, 465 205, 535 162 C 600 122, 645 112, 735 98 C 820 84, 895 72, 970 68"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="60"
            strokeLinecap="round"
          />

          {/* Dark Slate Asphalt Ribbon */}
          <path
            d="M 110 385 C 280 355, 360 320, 240 282 C 110 242, 70 218, 225 202 C 395 186, 465 205, 535 162 C 600 122, 645 112, 735 98 C 820 84, 895 72, 970 68"
            fill="none"
            stroke="#26283B"
            strokeWidth="44"
            strokeLinecap="round"
          />

          {/* White Dashed Center Line */}
          <path
            d="M 110 385 C 280 355, 360 320, 240 282 C 110 242, 70 218, 225 202 C 395 186, 465 205, 535 162 C 600 122, 645 112, 735 98 C 820 84, 895 72, 970 68"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.88"
            strokeWidth="3.5"
            strokeDasharray="13 13"
            strokeLinecap="round"
          />

          {/* Teardrop Map Pin Milestones */}
          {ROAD_PINS.map((pin) => {
            const levelObj = ROADMAP_LEVELS.find((l) => l.code === pin.code)!;
            const unlocked = isLevelUnlocked(pin.code, state);
            const lvlStats = getLevelStats(levelObj, state);
            const isSelected = selectedCode === pin.code;
            const fill = unlocked ? pin.color : '#A3A8B5';

            return (
              <g
                key={pin.code}
                transform={`translate(${pin.x}, ${pin.y})`}
                onClick={() => setSelectedCode(pin.code)}
                role="button"
                tabIndex={0}
                aria-label={`${pin.code} ${levelObj.name} (${lvlStats.examPassed ? t('common.completed') : unlocked ? t('common.current') : t('common.locked')})`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedCode(pin.code);
                  }
                }}
                className="cursor-pointer transition-transform duration-200 hover:-translate-y-1.5 focus:outline-none"
              >
                {/* Ground shadow dot */}
                <ellipse cx="0" cy="2" rx="14" ry="5" fill="#1E2030" fillOpacity="0.22" />

                {/* Selection ring */}
                {isSelected ? (
                  <circle cx="0" cy="-42" r="30" fill="none" stroke={fill} strokeWidth="3" strokeOpacity="0.55" />
                ) : null}

                {/* Teardrop pin shape */}
                <path
                  d="M 0 0 C -6 -12 -24 -28 -24 -44 C -24 -58 -13 -68 0 -68 C 13 -68 24 -58 24 -44 C 24 -28 6 -12 0 0 Z"
                  fill={fill}
                  stroke="#FFFFFF"
                  strokeWidth={isSelected ? '3.5' : '2'}
                  filter="url(#pin-shadow)"
                />

                {/* Inner white disc */}
                <circle cx="0" cy="-44" r="14" fill="#FFFFFF" />

                {/* Label inside disc */}
                <text
                  x="0"
                  y="-39.5"
                  textAnchor="middle"
                  fontSize={lvlStats.examPassed ? '13' : '11.5'}
                  fontWeight="700"
                  fill={unlocked ? '#26283B' : '#737988'}
                >
                  {lvlStats.examPassed ? '✓' : unlocked ? pin.code : '🔒'}
                </text>

                {/* Caption badge below/beside pin */}
                <text
                  x="0"
                  y="-76"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill={isSelected ? '#7664D8' : '#282638'}
                >
                  {pin.code}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Quick accessible level chips below the SVG */}
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {ROAD_PINS.map((pin) => {
            const levelObj = ROADMAP_LEVELS.find((l) => l.code === pin.code)!;
            const unlocked = isLevelUnlocked(pin.code, state);
            const lvlStats = getLevelStats(levelObj, state);
            const active = selectedCode === pin.code;
            return (
              <button
                key={pin.code}
                type="button"
                onClick={() => setSelectedCode(pin.code)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer active:scale-95',
                  active
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-border bg-surface text-foreground-secondary hover:border-border-strong',
                )}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: unlocked ? pin.color : '#A3A8B5' }}
                />
                {pin.code}
                {lvlStats.examPassed ? ' ✓' : !unlocked ? ' (Locked)' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Level Detail Panel */}
      <AnimatePresence mode="wait">
        <motion.section
          key={selectedLevel.code}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="vm-card rounded-2xl p-5 sm:p-6 space-y-5"
        >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">
                {selectedLevel.code} — {selectedLevel.name}
              </h2>
              {selectedStats.examPassed ? (
                <Badge variant="success">{t('common.completed')}</Badge>
              ) : selectedUnlocked ? (
                <Badge variant="primary">{t('common.current')}</Badge>
              ) : (
                <Badge variant="neutral">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  {t('common.locked')}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-foreground-muted">
              {selectedUnlocked
                ? selectedLevel.summary
                : t('roadmap.lockedLevelHint', { prev: prevCode })}
            </p>
          </div>
          <span className="text-xs font-semibold text-primary">
            {t('roadmap.moduleProgress', {
              done: selectedStats.completedLessons,
              total: selectedStats.totalLessons,
            })}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-300',
              selectedStats.examPassed ? 'bg-success' : 'bg-primary',
            )}
            style={{ width: `${selectedStats.percentComplete}%` }}
          />
        </div>

        <div className="space-y-4">
          {selectedLevel.modules.map((mod, modIdx) => {
            const modUnlocked = isModuleUnlocked(selectedLevel, modIdx, state);
            const modDone = isModuleComplete(mod, state);
            return (
              <div
                key={mod.id}
                className="rounded-lg border border-border bg-background/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {mod.order}. {mod.title}
                    </h3>
                    <p className="text-xs text-foreground-muted">{mod.description}</p>
                  </div>
                  {modDone ? (
                    <Badge variant="success">{t('common.completed')}</Badge>
                  ) : !modUnlocked ? (
                    <Badge variant="neutral">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      {t('common.locked')}
                    </Badge>
                  ) : null}
                </div>

                <ul className="mt-3 divide-y divide-border rounded-md border border-border bg-surface">
                  {mod.lessons.map((lesson, lessonIdx) => {
                    const lessonUnlocked = isLessonUnlocked(
                      selectedLevel,
                      modIdx,
                      lessonIdx,
                      state,
                    );
                    const lessonDone = state.completedLessonIds.has(lesson.id);
                    const bestScore = state.bestLessonScores.get(lesson.id);

                    return (
                      <li
                        key={lesson.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {lessonDone ? (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-success"
                              aria-hidden="true"
                            />
                          ) : lessonUnlocked ? (
                            <Play
                              className="h-4 w-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                          ) : (
                            <Lock
                              className="h-4 w-4 shrink-0 text-foreground-muted"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <p
                              className={cn(
                                'truncate font-medium',
                                lessonUnlocked
                                  ? 'text-foreground'
                                  : 'text-foreground-muted',
                              )}
                            >
                              {lesson.title}
                            </p>
                            <p className="text-[11px] text-foreground-muted">
                              {lesson.durationMinutes} {t('common.min')} ·{' '}
                              {lesson.skills.join(', ')}
                              {bestScore !== undefined ? ` · ${bestScore}%` : ''}
                            </p>
                          </div>
                        </div>

                        {lessonUnlocked ? (
                          <Link
                            to={`/roadmap/lesson/${lesson.id}`}
                            className={cn(
                              'inline-flex h-8 shrink-0 items-center rounded-md px-3 text-xs font-medium transition-all active:scale-95',
                              lessonDone
                                ? 'border border-border bg-surface text-foreground hover:bg-surface-muted'
                                : 'bg-primary text-primary-foreground hover:opacity-90',
                            )}
                          >
                            {lessonDone ? t('common.review') : t('common.start')}
                          </Link>
                        ) : (
                          <span className="text-[11px] text-foreground-muted">
                            {t('common.locked')}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Final Examination Row */}
        <div
          className={cn(
            'flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between',
            selectedStats.examPassed
              ? 'border-success/30 bg-success-soft'
              : selectedStats.examUnlocked
                ? 'border-accent-border bg-accent-soft'
                : 'border-border bg-surface-muted/60',
          )}
        >
          <div className="flex items-start gap-3">
            <Award
              className={cn(
                'mt-0.5 h-5 w-5 shrink-0',
                selectedStats.examPassed
                  ? 'text-success'
                  : selectedStats.examUnlocked
                    ? 'text-accent'
                    : 'text-foreground-muted',
              )}
              aria-hidden="true"
            />
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {t('roadmap.examTitle', { level: selectedLevel.code })}
              </h3>
              <p className="text-xs text-foreground-secondary">
                {selectedStats.examPassed
                  ? t('roadmap.examPassed', { score: selectedStats.bestExamScore })
                  : selectedStats.bestExamScore !== undefined
                    ? t('roadmap.examAttempted', { score: selectedStats.bestExamScore })
                    : selectedStats.examUnlocked
                      ? `${t('roadmap.examReady')} · ${t('roadmap.examPassRule')}`
                      : t('roadmap.examLocked', { level: selectedLevel.code })}
              </p>
            </div>
          </div>

          {selectedStats.examUnlocked ? (
            <Link
              to={`/roadmap/exam/${selectedLevel.code}`}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground transition-all hover:opacity-90 active:scale-95"
            >
              {selectedStats.examPassed ? t('common.retake') : t('common.takeExam')}
            </Link>
          ) : (
            <Badge variant="neutral">
              <Lock className="h-3 w-3" aria-hidden="true" />
              {t('common.locked')}
            </Badge>
          )}
        </div>
      </motion.section>
      </AnimatePresence>

      {/* Unified Nested Learning Categories (keeps main sidebar clean at 7 items) */}
      <section className="space-y-5 border-t border-border pt-8">
        <div>
          <p className="vm-eyebrow">Reference &amp; Skill Library</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-foreground">
            Organized Learning Sections
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-px border border-border-strong bg-border lg:grid-cols-3">
          {/* Grammar & Sentence Skills */}
          <div className="space-y-4 bg-surface p-6">
            <p className="vm-eyebrow text-primary">01 · Grammar &amp; Sentence Skills</p>
            <ul className="divide-y divide-border text-sm">
              {[
                { label: 'Verb Forms (V1–V5)', to: '/verbs', primary: true },
                { label: 'Modal Verbs (Can–Ought to)', to: '/roadmap/modals', primary: true },
                { label: 'Sentence Formation & Builder', to: '/sentences', primary: true },
                { label: 'Tenses & Consistency', to: '/practice' },
                { label: 'Articles, Prepositions & Pronouns', to: '/practice' },
                { label: 'Active & Passive Voice', to: '/sentences' },
                { label: 'Direct & Indirect Speech', to: '/sentences' },
                { label: 'Conditionals & Phrasal Verbs', to: '/practice' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className={cn(
                      'flex items-center justify-between py-2.5 transition-colors hover:text-primary',
                      item.primary ? 'font-semibold text-foreground' : 'text-foreground-secondary',
                    )}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs text-foreground-muted">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Vocabulary */}
          <div className="space-y-4 bg-surface p-6">
            <p className="vm-eyebrow text-primary">02 · Vocabulary</p>
            <ul className="divide-y divide-border text-sm">
              {[
                { label: 'Daily 5 Words', to: '/daily-words', primary: true },
                { label: 'Common Verbs (V1–V5)', to: '/verbs', primary: true },
                { label: 'Synonyms & Antonyms', to: '/daily-words' },
                { label: 'Everyday Expressions & Collocations', to: '/daily-words' },
                { label: 'Idioms & Natural Phrasing', to: '/practice' },
                { label: 'Saved Words & Personal Entries', to: '/daily-words' },
                { label: 'Vocabulary Revision (SM-2)', to: '/daily-words' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className={cn(
                      'flex items-center justify-between py-2.5 transition-colors hover:text-primary',
                      item.primary ? 'font-semibold text-foreground' : 'text-foreground-secondary',
                    )}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs text-foreground-muted">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Communication Skills */}
          <div className="space-y-4 bg-surface p-6">
            <p className="vm-eyebrow text-primary">03 · Communication Skills</p>
            <ul className="divide-y divide-border text-sm">
              {[
                { label: 'Speaking Studio (AI Coach)', to: '/speak', primary: true },
                { label: 'Real-life Conversations', to: '/speak', primary: true },
                { label: 'Pronunciation & Minimal Pairs', to: '/speak' },
                { label: 'Listening Practice', to: '/practice' },
                { label: 'Reading Comprehension', to: '/practice' },
                { label: 'Writing & Sentence Check', to: '/sentences' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className={cn(
                      'flex items-center justify-between py-2.5 transition-colors hover:text-primary',
                      item.primary ? 'font-semibold text-foreground' : 'text-foreground-secondary',
                    )}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs text-foreground-muted">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
