import { useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { db, enqueueSync, recordActivity } from '@/lib/db';
import { useAppStore } from '@/stores/useAppStore';
import type { CefrLevel, PracticeAttemptRecord, QuizQuestion } from '@/types/domain';

interface QuizRunnerProps {
  title: string;
  topicId: string;
  level: CefrLevel | 'MIXED' | 'VOCAB' | 'GRAMMAR';
  questions: QuizQuestion[];
  onComplete?: (scorePercent: number) => void;
}

export function QuizRunner({
  title,
  topicId,
  level,
  questions,
  onComplete,
}: QuizRunnerProps) {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState('');
  const [arrangedWords, setArrangedWords] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [answers, setAnswers] = useState<
    { question: QuizQuestion; userAnswer: string; correct: boolean }[]
  >([]);
  const [finished, setFinished] = useState(false);

  const current = questions[index];
  if (!current) {
    return (
      <p className="text-sm text-foreground-muted">{t('common.none')}</p>
    );
  }

  const effectiveAnswer =
    current.type === 'arrange' ? arrangedWords.join(' ').trim() : selected.trim();

  const isCorrect =
    effectiveAnswer.toLowerCase() === current.correctAnswer.trim().toLowerCase();

  const explain = (q: QuizQuestion) =>
    learningLanguage === 'te' ? q.teExplanation : q.enExplanation;

  const handleCheck = () => {
    if (!effectiveAnswer) return;
    setSubmitted(true);
    setAnswers((prev) => [
      ...prev,
      { question: current, userAnswer: effectiveAnswer, correct: isCorrect },
    ]);
  };

  const handleNext = async () => {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelected('');
      setArrangedWords([]);
      setSubmitted(false);
      setShowHint(false);
      return;
    }

    const correctCount = answers.filter((a) => a.correct).length;
    const scorePercent = Math.round((correctCount / questions.length) * 100);
    const attempt: PracticeAttemptRecord = {
      id: `att-${Date.now()}`,
      topicId,
      topicTitle: title,
      level,
      exerciseType: questions[0]?.type ?? 'mcq',
      totalQuestions: questions.length,
      correctAnswers: correctCount,
      scorePercent,
      durationSec: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
      timestamp: Date.now(),
      mistakes: answers
        .filter((a) => !a.correct)
        .map((m) => ({
          question: m.question.prompt,
          userAnswer: m.userAnswer,
          correctAnswer: m.question.correctAnswer,
          teExplanation: m.question.teExplanation,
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
    setFinished(true);
    onComplete?.(scorePercent);
  };

  const handleRetry = () => {
    setIndex(0);
    setSelected('');
    setArrangedWords([]);
    setSubmitted(false);
    setShowHint(false);
    setAnswers([]);
    setFinished(false);
  };

  if (finished) {
    const correctCount = answers.filter((a) => a.correct).length;
    const score = Math.round((correctCount / questions.length) * 100);
    const mistakes = answers.filter((a) => !a.correct);

    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('practice.resultTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md bg-primary-soft p-5 text-center">
            <p className="text-3xl font-semibold text-primary">{score}%</p>
            <p className="mt-1 text-sm text-foreground-secondary">
              {t('practice.scoreSummary', {
                correct: correctCount,
                total: questions.length,
              })}
            </p>
          </div>

          {mistakes.length > 0 ? (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-foreground">
                {t('practice.mistakeReview')}
              </h3>
              {mistakes.map((m, idx) => (
                <div
                  key={idx}
                  className="space-y-1 rounded-md border border-danger/25 bg-danger-soft p-3 text-sm"
                >
                  <p className="font-medium text-foreground">{m.question.prompt}</p>
                  <p className="text-xs text-danger">
                    {t('practice.yourAnswer')}: {m.userAnswer}
                  </p>
                  <p className="text-xs font-medium text-success">
                    {t('common.correct')}: {m.question.correctAnswer}
                  </p>
                  <p lang={learningLanguage} className="text-xs text-foreground-secondary">
                    {explain(m.question)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm font-medium text-success">
              {t('practice.perfectScore')}
            </p>
          )}

          <Button onClick={handleRetry} variant="outline" size="sm">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t('practice.retryQuiz')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{title}</CardTitle>
          <div className="flex items-center gap-1.5">
            <Badge variant="neutral">{current.difficulty}</Badge>
            <Badge variant="primary">
              {index + 1} / {questions.length}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm font-medium text-foreground">{current.prompt}</p>

        {current.type === 'arrange' && current.wordsToArrange ? (
          <div className="space-y-2.5">
            <div className="min-h-10 rounded-md border border-border bg-surface-muted p-2.5 text-sm font-medium text-foreground">
              {arrangedWords.length === 0 ? (
                <span className="text-foreground-muted">
                  {t('practice.arrangePlaceholder')}
                </span>
              ) : (
                arrangedWords.join(' ')
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {current.wordsToArrange.map((w, wIdx) => {
                const used = arrangedWords.includes(w);
                return (
                  <button
                    key={`${w}-${wIdx}`}
                    type="button"
                    disabled={submitted || used}
                    onClick={() => setArrangedWords((prev) => [...prev, w])}
                    className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
                  >
                    {w}
                  </button>
                );
              })}
              {!submitted && arrangedWords.length > 0 ? (
                <Button size="sm" variant="ghost" onClick={() => setArrangedWords([])}>
                  {t('common.reset')}
                </Button>
              ) : null}
            </div>
          </div>
        ) : current.options ? (
          <div className="space-y-2">
            {current.options.map((opt) => {
              const chosen = selected === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={submitted}
                  onClick={() => setSelected(opt)}
                  className={`w-full rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                    chosen
                      ? 'border-primary bg-primary-soft text-foreground font-medium'
                      : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <input
            type="text"
            disabled={submitted}
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            placeholder={t('practice.typeAnswer')}
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
          />
        )}

        {submitted ? (
          <div
            className={`space-y-1 rounded-md border p-3.5 text-sm ${
              isCorrect
                ? 'border-success/25 bg-success-soft text-foreground'
                : 'border-danger/25 bg-danger-soft text-foreground'
            }`}
          >
            <p className="flex items-center gap-2 font-semibold">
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
            <p lang={learningLanguage} className="text-xs text-foreground-secondary">
              {explain(current)}
            </p>
          </div>
        ) : null}

        {!submitted && showHint ? (
          <p className="rounded-md bg-surface-muted px-3 py-2 text-xs text-foreground-secondary">
            {learningLanguage === 'te' && current.teHint
              ? current.teHint
              : current.enExplanation}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {!submitted ? (
            <Button size="sm" variant="ghost" onClick={() => setShowHint((v) => !v)}>
              {showHint ? t('common.hideHint') : t('common.showHint')}
            </Button>
          ) : (
            <span />
          )}

          {submitted ? (
            <Button size="sm" onClick={() => void handleNext()}>
              {index + 1 < questions.length
                ? t('common.nextQuestion')
                : t('common.finishQuiz')}
            </Button>
          ) : (
            <Button size="sm" disabled={!effectiveAnswer} onClick={handleCheck}>
              {t('common.checkAnswer')}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
