import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Volume2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { QuizRunner } from '@/components/shared/QuizRunner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { CEFR_LEVEL_META, LEARNING_LESSONS } from '@/data/curriculum';
import { db, enqueueSync, recordActivity } from '@/lib/db';
import { speakText } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import type { CefrLevel, LearningLesson } from '@/types/domain';

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function LearnPage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);
  const currentLevel = useAppStore((s) => s.currentLevel);

  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(currentLevel);
  const [activeLesson, setActiveLesson] = useState<LearningLesson | null>(null);

  const progressList = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
  const progressMap = new Map(progressList.map((p) => [p.lessonId, p]));

  const markCompleted = async (lesson: LearningLesson, scorePercent: number) => {
    const existing = progressMap.get(lesson.id);
    const passed = scorePercent >= 60;
    const record = {
      lessonId: lesson.id,
      level: lesson.level,
      title: lesson.title,
      completed: existing?.completed || passed,
      scorePercent: Math.max(existing?.scorePercent ?? 0, scorePercent),
      attempts: (existing?.attempts ?? 0) + 1,
      lastStudiedAt: Date.now(),
    };
    await db.lessonProgress.put(record);
    if (!existing?.completed && passed) {
      await recordActivity({ lessonsCompleted: 1 });
    }
    await enqueueSync({
      entityType: 'lesson_progress',
      entityId: lesson.id,
      operation: 'upsert',
      payload: record,
    });
  };

  if (activeLesson) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setActiveLesson(null)}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('roadmap.backToLevel', { level: activeLesson.level })}
        </Button>

        <PageHeader
          title={activeLesson.title}
          description={activeLesson.intro}
          badge={activeLesson.level}
        />

        <Card>
          <CardContent className="space-y-4 pt-5">
            <div className="rounded-md bg-surface-muted p-4">
              <p className="text-xs font-semibold text-foreground-muted">
                {t('common.explanation')}
              </p>
              <p className="mt-1 text-sm text-foreground">
                {activeLesson.enExplanation}
              </p>
            </div>

            {learningLanguage === 'te' ? (
              <div className="rounded-md border border-primary-border bg-primary-soft p-4">
                <p className="text-xs font-semibold text-primary">
                  {t('common.telugu')} · {t('common.explanation')}
                </p>
                <p lang="te" className="mt-1 text-sm text-foreground">
                  {activeLesson.teExplanation}
                </p>
              </div>
            ) : null}

            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-foreground">
                {t('common.examples')}
              </h2>
              {activeLesson.examples.map((ex, i) => (
                <div
                  key={i}
                  className="space-y-1 rounded-md border border-border p-3.5 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-foreground">{ex.en}</p>
                    <button
                      type="button"
                      aria-label={t('common.listen')}
                      onClick={() => speakText(ex.en, 'en-US')}
                      className="text-foreground-muted hover:text-primary cursor-pointer"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  {learningLanguage === 'te' ? (
                    <p lang="te" className="text-xs text-foreground-secondary">
                      {ex.te}
                    </p>
                  ) : null}
                  {learningLanguage === 'hi' ? (
                    <p lang="hi" className="text-xs text-foreground-secondary">
                      {ex.hi}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <QuizRunner
          title={`${t('roadmap.lessonCheck')}: ${activeLesson.title}`}
          topicId={activeLesson.id}
          level={activeLesson.level}
          questions={activeLesson.quiz}
          onComplete={(score) => void markCompleted(activeLesson, score)}
        />
      </div>
    );
  }

  const levelLessons = LEARNING_LESSONS.filter((l) => l.level === selectedLevel);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('roadmap.title')}
        description={t('roadmap.subtitle')}
        badge={t('roadmap.lessonCount', { count: LEARNING_LESSONS.length })}
      />

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {LEVELS.map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setSelectedLevel(lvl)}
            className={cn(
              'rounded-md border px-3 py-2 text-center transition-colors cursor-pointer',
              selectedLevel === lvl
                ? 'border-primary bg-primary-soft text-primary font-semibold'
                : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted',
            )}
          >
            <span className="block text-sm font-semibold">{lvl}</span>
            <span className="block truncate text-[11px]">
              {CEFR_LEVEL_META[lvl].name.split(' ')[0]}
            </span>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {selectedLevel} — {CEFR_LEVEL_META[selectedLevel].name}
          </CardTitle>
          <CardDescription>{CEFR_LEVEL_META[selectedLevel].summary}</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {levelLessons.map((lesson) => {
            const prog = progressMap.get(lesson.id);
            return (
              <div
                key={lesson.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      {lesson.order}. {lesson.title}
                    </h3>
                    {prog?.completed ? (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        {t('common.completed')} ({prog.scorePercent}%)
                      </Badge>
                    ) : null}
                  </div>
                  {learningLanguage === 'te' ? (
                    <p lang="te" className="mt-0.5 text-xs text-primary">
                      {lesson.teTitle}
                    </p>
                  ) : null}
                  <p className="mt-0.5 text-xs text-foreground-muted">{lesson.intro}</p>
                </div>
                <Button
                  size="sm"
                  variant={prog?.completed ? 'outline' : 'primary'}
                  onClick={() => setActiveLesson(lesson)}
                >
                  {prog?.completed
                    ? t('roadmap.reviewLesson')
                    : t('roadmap.startLesson')}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
