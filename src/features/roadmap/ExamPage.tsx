import { useState } from 'react';
import { ArrowLeft, Award, Lock, RotateCcw } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { ROADMAP_LEVELS } from '@/data/roadmapCurriculum';
import { db, recordActivity } from '@/lib/db';
import {
  buildProgressionState,
  EXAM_PASS_THRESHOLD,
  isExamUnlocked,
} from '@/lib/progression';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAppStore } from '@/stores/useAppStore';
import type { CefrLevel } from '@/types/domain';

export function ExamPage() {
  const { levelCode } = useParams<{ levelCode: string }>();
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const lessonProgress = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
  const examAttempts = useLiveQuery(() => db.examAttempts.toArray(), []) ?? [];

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{
    score: number;
    correct: number;
    total: number;
    passed: boolean;
    weakTopics: string[];
  } | null>(null);

  const levelIdx = ROADMAP_LEVELS.findIndex((l) => l.code === levelCode);
  const level = levelIdx >= 0 ? ROADMAP_LEVELS[levelIdx] : null;
  if (!level) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <CardContent className="py-10">
          <Link to="/roadmap" className="text-sm font-medium text-primary hover:underline">
            {t('common.backToRoadmap')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const state = buildProgressionState(lessonProgress, examAttempts);
  const unlocked = isExamUnlocked(level, state);
  const nextLevel = ROADMAP_LEVELS[levelIdx + 1];

  if (!unlocked) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardContent className="space-y-4 py-12">
          <Lock className="mx-auto h-8 w-8 text-foreground-muted" aria-hidden="true" />
          <h1 className="text-lg font-semibold text-foreground">
            {t('exam.lockedTitle')}
          </h1>
          <p className="text-sm text-foreground-muted">
            {t('exam.lockedDesc', { level: level.code })}
          </p>
          <Link
            to="/roadmap"
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            {t('common.backToRoadmap')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const allAnswered = level.finalExam.every((q) => Boolean(answers[q.id]));

  const handleSubmit = async () => {
    const total = level.finalExam.length;
    const missed = level.finalExam.filter(
      (q) =>
        (answers[q.id] ?? '').trim().toLowerCase() !==
        q.correctAnswer.trim().toLowerCase(),
    );
    const correct = total - missed.length;
    const score = Math.round((correct / total) * 100);
    const passed = score >= EXAM_PASS_THRESHOLD;
    const weakTopics = Array.from(new Set(missed.map((m) => m.topic)));

    await db.examAttempts.put({
      id: `exam-${level.code}-${Date.now()}`,
      level: level.code as CefrLevel,
      scorePercent: score,
      correctCount: correct,
      totalQuestions: total,
      passed,
      weakTopics,
      timestamp: Date.now(),
    });
    await recordActivity({ practiceCount: 1 });

    // Server-side authoritative verification when Supabase session is active
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        await supabase.rpc('record_level_exam_attempt', {
          p_level_code: level.code,
          p_correct_count: correct,
          p_total_questions: total,
          p_weak_topics: weakTopics,
        });
      }
    }

    setResult({ score, correct, total, passed, weakTopics });
  };

  return (
    <div className="space-y-6">
      <Link
        to="/roadmap"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('common.backToRoadmap')}
      </Link>

      <PageHeader
        title={t('exam.title', { level: level.code })}
        description={t('exam.subtitle', { level: level.code })}
        badge="80% to pass"
      />

      {result ? (
        <Card className={result.passed ? 'border-success/30' : 'border-warning/40'}>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Award
                className={`h-5 w-5 ${result.passed ? 'text-success' : 'text-warning'}`}
                aria-hidden="true"
              />
              <CardTitle>
                {result.passed
                  ? t('exam.passedTitle', { level: level.code })
                  : t('exam.failedTitle', { score: result.score })}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-foreground-secondary">
              {result.passed
                ? t('exam.passedDesc', result)
                : t('exam.failedDesc', result)}
            </p>
            {result.passed && nextLevel ? (
              <p className="font-medium text-success">
                {t('exam.unlockedNext', { next: nextLevel.code })}
              </p>
            ) : null}

            {result.weakTopics.length > 0 ? (
              <div className="rounded-md bg-warning-soft p-3.5">
                <p className="text-xs font-semibold text-warning">{t('exam.weakTopics')}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {result.weakTopics.map((topic) => (
                    <Badge key={topic} variant="warning">{topic}</Badge>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-2 pt-2">
              {level.finalExam.map((q) => {
                const ok =
                  (answers[q.id] ?? '').trim().toLowerCase() ===
                  q.correctAnswer.trim().toLowerCase();
                return (
                  <div
                    key={q.id}
                    className={`rounded-md border p-3 text-xs ${
                      ok ? 'border-success/25 bg-success-soft' : 'border-danger/25 bg-danger-soft'
                    }`}
                  >
                    <p className="font-semibold text-foreground">{q.prompt}</p>
                    {!ok ? (
                      <p className="mt-0.5 text-danger">
                        {t('practice.yourAnswer')}: {answers[q.id]} · {t('common.correct')}: {q.correctAnswer}
                      </p>
                    ) : null}
                    <p lang={learningLanguage} className="mt-1 text-foreground-secondary">
                      {q.explanation[learningLanguage]}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/roadmap"
                className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
              >
                {t('exam.reviewRoadmap', { level: level.code })}
              </Link>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setAnswers({});
                  setResult(null);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {t('common.retake')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {level.finalExam.map((q, idx) => (
            <Card key={q.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>
                    {t('exam.questionCount', {
                      current: idx + 1,
                      total: level.finalExam.length,
                    })}
                  </CardTitle>
                  <Badge variant="neutral">{q.topic}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm font-medium text-foreground">{q.prompt}</p>
                <div className="space-y-1.5">
                  {q.options?.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`w-full rounded-md border px-3.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                        answers[q.id] === opt
                          ? 'border-primary bg-primary-soft text-foreground font-medium'
                          : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}

          <Button disabled={!allAnswered} onClick={() => void handleSubmit()}>
            {t('exam.submitExam')}
          </Button>
        </div>
      )}
    </div>
  );
}

