import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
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
import { GRAMMAR_TOPICS } from '@/data/grammar';
import { db, enqueueSync, recordActivity } from '@/lib/db';
import { useAppStore } from '@/stores/useAppStore';
import type { GrammarTopic } from '@/types/domain';

export function GrammarPage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);
  const [activeGrammar, setActiveGrammar] = useState<GrammarTopic | null>(null);

  const progressList = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
  const progressMap = new Map(progressList.map((p) => [p.lessonId, p]));

  const markCompleted = async (topic: GrammarTopic, scorePercent: number) => {
    const existing = progressMap.get(topic.id);
    const passed = scorePercent >= 60;
    const record = {
      lessonId: topic.id,
      level: 'GRAMMAR' as const,
      title: topic.title,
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
      entityId: topic.id,
      operation: 'upsert',
      payload: record,
    });
  };

  if (activeGrammar) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setActiveGrammar(null)}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('grammar.backToTopics')}
        </Button>

        <PageHeader
          title={activeGrammar.title}
          description={activeGrammar.enDefinition}
          badge={activeGrammar.category}
        />

        <Card>
          <CardContent className="space-y-4 pt-5">
            <div className="rounded-md bg-primary-soft p-4">
              <p className="text-xs font-semibold text-primary">
                {t('grammar.formula')}
              </p>
              <p className="mt-1 font-mono text-sm font-medium text-foreground">
                {activeGrammar.formula}
              </p>
            </div>

            {learningLanguage === 'te' ? (
              <div className="rounded-md border border-border p-4">
                <p className="text-xs font-semibold text-foreground-muted">
                  {t('common.telugu')} · {t('common.explanation')}
                </p>
                <p lang="te" className="mt-1 text-sm text-foreground">
                  {activeGrammar.teExplanation}
                </p>
              </div>
            ) : null}

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-foreground">
                {t('common.examples')}
              </h2>
              {activeGrammar.examples.map((ex, i) => (
                <div key={i} className="space-y-1 rounded-md bg-surface-muted p-3 text-sm">
                  <p className="font-medium text-foreground">{ex.en}</p>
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

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-foreground">
                {t('grammar.wrongVsCorrect')}
              </h2>
              {activeGrammar.wrongVsCorrect.map((wc, i) => (
                <div
                  key={i}
                  className="space-y-1 rounded-md border border-border p-3 text-sm"
                >
                  <p className="text-danger">✗ {wc.wrong}</p>
                  <p className="font-medium text-success">✓ {wc.correct}</p>
                  {learningLanguage === 'te' ? (
                    <p lang="te" className="text-xs text-foreground-secondary">
                      {wc.teNote}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <QuizRunner
          title={`${t('grammar.practiceTitle')}: ${activeGrammar.title}`}
          topicId={activeGrammar.id}
          level="GRAMMAR"
          questions={activeGrammar.quiz}
          onComplete={(score) => void markCompleted(activeGrammar, score)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('grammar.title')}
        description={t('grammar.subtitle')}
        badge={`${GRAMMAR_TOPICS.length}`}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {GRAMMAR_TOPICS.map((topic) => {
          const prog = progressMap.get(topic.id);
          return (
            <Card key={topic.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="neutral">{topic.category}</Badge>
                  {prog?.completed ? (
                    <Badge variant="success">
                      {t('common.completed')} ({prog.scorePercent}%)
                    </Badge>
                  ) : null}
                </div>
                <CardTitle className="mt-2">{topic.title}</CardTitle>
                <CardDescription>{topic.enDefinition}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="rounded bg-surface-muted px-2.5 py-1.5 font-mono text-xs text-primary">
                  {topic.formula}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveGrammar(topic)}
                >
                  {t('grammar.openTopic')}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

