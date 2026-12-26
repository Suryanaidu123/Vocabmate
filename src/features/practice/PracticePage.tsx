import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { ROADMAP_LEVELS } from '@/data/roadmapCurriculum';
import { db, enqueueSync, recordActivity } from '@/lib/db';
import {
  buildProgressionState,
  getUnlockedExercises,
  isLevelUnlocked,
} from '@/lib/progression';
import { speakText } from '@/lib/speech';
import { useAppStore } from '@/stores/useAppStore';
import type { RoadmapExercise, SkillTag } from '@/types/roadmap';

export function PracticePage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const lessonProgress = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
  const examAttempts = useLiveQuery(() => db.examAttempts.toArray(), []) ?? [];

  const state = useMemo(
    () => buildProgressionState(lessonProgress, examAttempts),
    [lessonProgress, examAttempts],
  );
  const unlockedLevels = ROADMAP_LEVELS.filter((l) => isLevelUnlocked(l.code, state));
  const pool = useMemo(() => getUnlockedExercises(state), [state]);

  const [skillFilter, setSkillFilter] = useState<'all' | SkillTag>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [session, setSession] = useState<RoadmapExercise[] | null>(null);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [orderedWords, setOrderedWords] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<
    { exercise: RoadmapExercise; userAnswer: string; correct: boolean }[]
  >([]);
  const [done, setDone] = useState(false);

  const filtered = pool.filter(
    (ex) =>
      (skillFilter === 'all' || ex.skill === skillFilter) &&
      (typeFilter === 'all' || ex.type === typeFilter),
  );
  const uniqueTypes = Array.from(new Set(pool.map((e) => e.type)));

  const startSession = (items: RoadmapExercise[]) => {
    setSession(items);
    setIndex(0);
    setSelected('');
    setOrderedWords([]);
    setChecked(false);
    setResults([]);
    setDone(false);
  };

  const current = session?.[index];
  const answerValue =
    current?.type === 'word_order' ? orderedWords.join(' ').trim() : selected.trim();
  const isCorrect =
    current &&
    answerValue.toLowerCase() === current.correctAnswer.trim().toLowerCase();

  const handleCheck = () => {
    if (!current || !answerValue) return;
    setChecked(true);
    setResults((prev) => [
      ...prev,
      { exercise: current, userAnswer: answerValue, correct: Boolean(isCorrect) },
    ]);
  };

  const handleNext = async () => {
    if (!session) return;
    if (index + 1 < session.length) {
      setIndex((i) => i + 1);
      setSelected('');
      setOrderedWords([]);
      setChecked(false);
      return;
    }

    const correctCount = results.filter((r) => r.correct).length;
    const scorePercent = Math.round((correctCount / session.length) * 100);
    const attempt = {
      id: `prac-${Date.now()}`,
      topicId: `practice-${skillFilter}-${typeFilter}`,
      topicTitle: `${unlockedLevels.map((l) => l.code).join(', ')} Practice`,
      level: unlockedLevels[unlockedLevels.length - 1]?.code ?? 'A1',
      exerciseType: typeFilter === 'all' ? 'mixed' : typeFilter,
      totalQuestions: session.length,
      correctAnswers: correctCount,
      scorePercent,
      durationSec: session.length * 20,
      timestamp: Date.now(),
      mistakes: results
        .filter((r) => !r.correct)
        .map((m) => ({
          question: m.exercise.prompt,
          userAnswer: m.userAnswer,
          correctAnswer: m.exercise.correctAnswer,
          teExplanation: m.exercise.explanation.te,
        })),
    };
    await db.practiceAttempts.put(attempt);
    await recordActivity({ practiceCount: 1 });
    await enqueueSync({
      entityType: 'practice_attempt',
      entityId: attempt.id,
      operation: 'upsert',
      payload: attempt,
    });
    setDone(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('practice.title')}
        description={t('practice.subtitle')}
        badge={unlockedLevels.map((l) => l.code).join(', ')}
      />

      <Card>
        <CardHeader>
          <CardTitle>
            {t('practice.unlockedOnly', {
              levels: unlockedLevels.map((l) => l.code).join(', '),
            })}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label={t('practice.allSkills')}
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value as 'all' | SkillTag)}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-foreground"
          >
            <option value="all">{t('practice.allSkills')}</option>
            <option value="speaking">{t('progress.speaking')}</option>
            <option value="listening">{t('progress.listening')}</option>
            <option value="reading">{t('progress.reading')}</option>
            <option value="writing">{t('progress.writing')}</option>
          </select>

          <select
            aria-label={t('practice.allTypes')}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-foreground"
          >
            <option value="all">{t('practice.allTypes')}</option>
            {uniqueTypes.map((type) => (
              <option key={type} value={type}>
                {type.replaceAll('_', ' ')}
              </option>
            ))}
          </select>

          <Button
            size="sm"
            disabled={filtered.length === 0}
            onClick={() => startSession(filtered.slice(0, 12))}
          >
            {t('practice.startSession', { count: Math.min(filtered.length, 12) })}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={pool.length === 0}
            onClick={() => startSession(pool.slice(0, 6))}
          >
            {t('practice.quickSet')}
          </Button>
        </CardContent>
      </Card>

      {done && session ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('practice.resultTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-primary-soft p-5 text-center">
              <p className="text-2xl font-semibold text-primary">
                {t('practice.scoreLabel', {
                  correct: results.filter((r) => r.correct).length,
                  total: session.length,
                  score: Math.round(
                    (results.filter((r) => r.correct).length / session.length) * 100,
                  ),
                })}
              </p>
            </div>

            {results.some((r) => !r.correct) ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-foreground">
                  {t('practice.mistakeReview')}
                </h3>
                {results
                  .filter((r) => !r.correct)
                  .map((m, idx) => (
                    <div
                      key={idx}
                      className="space-y-1 rounded-md border border-danger/25 bg-danger-soft p-3 text-xs"
                    >
                      <p className="font-semibold text-foreground">{m.exercise.prompt}</p>
                      <p className="text-danger">
                        {t('practice.yourAnswer')}: {m.userAnswer} · {t('common.correct')}:{' '}
                        {m.exercise.correctAnswer}
                      </p>
                      <p lang={learningLanguage} className="text-foreground-secondary">
                        {m.exercise.explanation[learningLanguage]}
                      </p>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-sm font-medium text-success">{t('practice.perfect')}</p>
            )}

            <Button size="sm" variant="outline" onClick={() => startSession(session)}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('common.retry')}
            </Button>
          </CardContent>
        </Card>
      ) : current && session ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="primary">
                {current.skill} · {current.topic}
              </Badge>
              <span className="text-xs font-medium text-foreground-muted">
                {index + 1} / {session.length}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {current.audioText ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => speakText(current.audioText!, 'en-US', 0.9)}
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('common.listen')}
              </Button>
            ) : null}

            {current.passage ? (
              <p className="rounded-md bg-surface-muted p-3 text-sm text-foreground">
                {current.passage}
              </p>
            ) : null}

            <p className="text-sm font-medium text-foreground">{current.prompt}</p>

            {current.type === 'word_order' && current.wordsToOrder ? (
              <div className="space-y-2">
                <div className="min-h-10 rounded-md border border-border bg-surface-muted p-2.5 text-sm font-medium text-foreground">
                  {orderedWords.length === 0 ? (
                    <span className="text-foreground-muted">
                      {t('practice.arrangePrompt')}
                    </span>
                  ) : (
                    orderedWords.join(' ')
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {current.wordsToOrder.map((w, i) => (
                    <button
                      key={`${w}-${i}`}
                      type="button"
                      disabled={checked || orderedWords.includes(w)}
                      onClick={() => setOrderedWords((prev) => [...prev, w])}
                      className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
                    >
                      {w}
                    </button>
                  ))}
                  {!checked && orderedWords.length > 0 ? (
                    <Button size="sm" variant="ghost" onClick={() => setOrderedWords([])}>
                      {t('common.reset')}
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {current.options?.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelected(opt)}
                    className={`w-full rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                      selected === opt
                        ? 'border-primary bg-primary-soft text-foreground font-medium'
                        : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {checked ? (
              <div
                className={`space-y-1 rounded-md border p-3 text-xs ${
                  isCorrect
                    ? 'border-success/30 bg-success-soft text-foreground'
                    : 'border-danger/30 bg-danger-soft text-foreground'
                }`}
              >
                <p className="flex items-center gap-1.5 font-semibold">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                      {t('common.correct')}
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-danger" aria-hidden="true" />
                      {t('common.incorrect')} {current.correctAnswer}
                    </>
                  )}
                </p>
                <p lang={learningLanguage} className="text-foreground-secondary">
                  {current.explanation[learningLanguage]}
                </p>
              </div>
            ) : null}

            <div className="flex justify-end">
              {checked ? (
                <Button size="sm" onClick={() => void handleNext()}>
                  {index + 1 < session.length ? t('common.next') : t('common.finish')}
                </Button>
              ) : (
                <Button size="sm" disabled={!answerValue} onClick={handleCheck}>
                  {t('common.checkAnswer')}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
