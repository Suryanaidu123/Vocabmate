import { useState } from 'react';
import { Volume2 } from 'lucide-react';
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
import { READING_PASSAGES } from '@/data/skills';
import { speakText } from '@/lib/speech';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

export function ReadingPage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [selectedId, setSelectedId] = useState(READING_PASSAGES[0].id);
  const passage =
    READING_PASSAGES.find((p) => p.id === selectedId) ?? READING_PASSAGES[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('skills.readingTitle')}
        description={t('skills.readingSubtitle')}
      />

      <div className="flex flex-wrap gap-2">
        {READING_PASSAGES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelectedId(p.id)}
            className={cn(
              'rounded-md border px-3.5 py-1.5 text-sm font-medium cursor-pointer',
              p.id === passage.id
                ? 'border-primary bg-primary-soft text-primary'
                : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted',
            )}
          >
            {p.title} ({p.level})
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle>{passage.title}</CardTitle>
                <Badge variant="accent">{passage.level}</Badge>
                <Badge variant="neutral" className="capitalize">
                  {passage.kind}
                </Badge>
              </div>
              {learningLanguage === 'te' ? (
                <CardDescription lang="te">{passage.teTitle}</CardDescription>
              ) : null}
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => speakText(passage.body.join(' '), 'en-US', 0.9)}
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('skills.readAloud')}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3 text-sm leading-relaxed text-foreground sm:text-[0.9375rem]">
            {passage.body.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {learningLanguage === 'te' ? (
            <div className="rounded-md border border-primary-border bg-primary-soft p-3.5">
              <p className="text-xs font-semibold text-primary">
                {t('common.summary')}
              </p>
              <p lang="te" className="mt-1 text-sm text-foreground">
                {passage.teSummary}
              </p>
            </div>
          ) : null}

          <div className="rounded-md bg-surface-muted p-3.5 text-xs">
            <p className="mb-2 font-semibold text-foreground-muted uppercase">
              {t('common.keyVocabulary')}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {passage.vocabulary.map((v, idx) => (
                <div key={idx} className="rounded border border-border bg-surface p-2">
                  <strong className="text-foreground">{v.en}</strong>
                  {learningLanguage === 'te' ? (
                    <p lang="te" className="text-foreground-secondary">
                      {v.te}
                    </p>
                  ) : null}
                  {learningLanguage === 'hi' ? (
                    <p lang="hi" className="text-foreground-secondary">
                      {v.hi}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <QuizRunner
        key={passage.id}
        title={passage.title}
        topicId={passage.id}
        level={passage.level}
        questions={passage.quiz}
      />
    </div>
  );
}
