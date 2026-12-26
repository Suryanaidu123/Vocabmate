import { useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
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
import { LISTENING_LESSONS } from '@/data/skills';
import { speakText, stopSpeaking } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

export function ListeningPage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [selectedId, setSelectedId] = useState(LISTENING_LESSONS[0].id);
  const [showTranscript, setShowTranscript] = useState(false);

  const lesson =
    LISTENING_LESSONS.find((l) => l.id === selectedId) ?? LISTENING_LESSONS[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('skills.listeningTitle')}
        description={t('skills.listeningSubtitle')}
      />

      <div className="flex flex-wrap gap-2">
        {LISTENING_LESSONS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => {
              stopSpeaking();
              setSelectedId(l.id);
              setShowTranscript(false);
            }}
            className={cn(
              'rounded-md border px-3.5 py-1.5 text-sm font-medium cursor-pointer',
              l.id === lesson.id
                ? 'border-primary bg-primary-soft text-primary'
                : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted',
            )}
          >
            {l.title} ({l.level})
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>{lesson.title}</CardTitle>
            <Badge variant="accent">{lesson.level}</Badge>
          </div>
          {learningLanguage === 'te' ? (
            <CardDescription lang="te">{lesson.teTitle}</CardDescription>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => speakText(lesson.transcript, 'en-US', 1)}>
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('skills.playNormal')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => speakText(lesson.transcript, 'en-US', 0.72)}
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('skills.playSlow')}
            </Button>
            <Button size="sm" variant="ghost" onClick={stopSpeaking}>
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              {t('common.stop')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowTranscript((v) => !v)}
            >
              {showTranscript
                ? t('skills.hideTranscript')
                : t('skills.showTranscript')}
            </Button>
          </div>

          {showTranscript ? (
            <div className="space-y-2 rounded-md bg-surface-muted p-4 text-sm">
              <p className="text-foreground">{lesson.transcript}</p>
              {learningLanguage === 'te' ? (
                <p lang="te" className="text-xs text-foreground-secondary">
                  {lesson.teExplanation}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-md border border-border p-3 text-xs">
            <p className="mb-1.5 font-semibold text-foreground-muted uppercase">
              {t('common.keyVocabulary')}
            </p>
            <div className="flex flex-wrap gap-4">
              {lesson.vocabulary.map((v, i) => (
                <span key={i}>
                  <strong className="text-foreground">{v.en}</strong>
                  {learningLanguage === 'te' ? (
                    <span lang="te"> : {v.te}</span>
                  ) : null}
                  {learningLanguage === 'hi' ? (
                    <span lang="hi"> : {v.hi}</span>
                  ) : null}
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <QuizRunner
        key={lesson.id}
        title={lesson.title}
        topicId={lesson.id}
        level={lesson.level}
        questions={lesson.quiz}
      />
    </div>
  );
}
