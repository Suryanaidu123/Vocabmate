import { useState } from 'react';
import { Save, Sparkles, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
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
import { WRITING_PROMPTS } from '@/data/skills';
import { db, enqueueSync, recordActivity } from '@/lib/db';
import { formatRelativeDate } from '@/lib/export';
import { cn } from '@/lib/utils';
import { runBasicWritingCheck, type LocalWritingFeedback } from '@/lib/writingCheck';
import { useAppStore } from '@/stores/useAppStore';

export function WritingPage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [selectedPromptId, setSelectedPromptId] = useState(WRITING_PROMPTS[0].id);
  const prompt =
    WRITING_PROMPTS.find((p) => p.id === selectedPromptId) ?? WRITING_PROMPTS[0];

  const [draft, setDraft] = useState(prompt.starter);
  const [feedback, setFeedback] = useState<LocalWritingFeedback | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const savedDrafts =
    useLiveQuery(
      () => db.writingDrafts.orderBy('updatedAt').reverse().toArray(),
      [],
    ) ?? [];

  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;

  const handleCheckAndSave = async () => {
    if (!draft.trim()) return;
    const localResult = runBasicWritingCheck(draft);
    setFeedback(localResult);

    const record = {
      id: `wd-${Date.now()}`,
      promptId: prompt.id,
      promptTitle: prompt.title,
      originalText: draft,
      updatedAt: Date.now(),
      wordCount,
      feedback: localResult,
    };
    await db.writingDrafts.put(record);
    await recordActivity({ writingCount: 1 });
    await enqueueSync({
      entityType: 'writing_draft',
      entityId: record.id,
      operation: 'upsert',
      payload: record,
    });
    setSavedMsg(t('skills.draftSaved'));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('skills.writingTitle')}
        description={t('skills.writingSubtitle')}
      />

      <div className="flex flex-wrap gap-2">
        {WRITING_PROMPTS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setSelectedPromptId(p.id);
              setDraft(p.starter);
              setFeedback(null);
              setSavedMsg(null);
            }}
            className={cn(
              'rounded-md border px-3.5 py-1.5 text-sm font-medium cursor-pointer',
              p.id === prompt.id
                ? 'border-primary bg-primary-soft text-primary'
                : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted',
            )}
          >
            {p.title}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>{prompt.title}</CardTitle>
              {learningLanguage === 'te' ? (
                <CardDescription lang="te">{prompt.teHint}</CardDescription>
              ) : null}
            </div>
            <Badge variant="accent">{prompt.level}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <textarea
            rows={6}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setSavedMsg(null);
            }}
            placeholder={t('skills.writingPlaceholder')}
            className="w-full rounded-md border border-border bg-background p-3.5 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-foreground-muted">
              {wordCount} {t('common.words')}
            </span>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFeedback(runBasicWritingCheck(draft))}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t('skills.runBasicCheck')}
              </Button>
              <Button
                size="sm"
                onClick={() => void handleCheckAndSave()}
                disabled={!draft.trim()}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {t('skills.saveDraft')}
              </Button>
            </div>
          </div>
          {savedMsg ? (
            <p className="text-xs font-medium text-success">{savedMsg}</p>
          ) : null}

          {feedback ? (
            <div className="space-y-3 rounded-md border border-border bg-surface-muted p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-foreground">{t('skills.feedbackTitle')}</p>
                <Badge variant="neutral">{t('skills.localCheckBadge')}</Badge>
              </div>
              <p className="text-xs text-foreground-muted">{t('skills.localCheckNote')}</p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-md border border-border bg-surface p-3">
                  <p className="text-xs font-semibold text-danger uppercase">
                    {t('skills.grammarLabel')}
                  </p>
                  {feedback.grammar.length === 0 ? (
                    <p className="mt-1 text-xs text-success">{t('skills.noIssues')}</p>
                  ) : (
                    <ul className="mt-1 list-disc space-y-1 ps-4 text-xs text-foreground-secondary">
                      {feedback.grammar.map((g, i) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="rounded-md border border-border bg-surface p-3">
                  <p className="text-xs font-semibold text-warning uppercase">
                    {t('skills.spellingLabel')}
                  </p>
                  {feedback.spelling.length === 0 ? (
                    <p className="mt-1 text-xs text-success">{t('skills.noIssues')}</p>
                  ) : (
                    <ul className="mt-1 list-disc space-y-1 ps-4 text-xs text-foreground-secondary">
                      {feedback.spelling.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="rounded-md border border-border bg-surface p-3">
                  <p className="text-xs font-semibold text-primary uppercase">
                    {t('skills.styleLabel')}
                  </p>
                  {feedback.style.length === 0 ? (
                    <p className="mt-1 text-xs text-success">{t('skills.noIssues')}</p>
                  ) : (
                    <ul className="mt-1 list-disc space-y-1 ps-4 text-xs text-foreground-secondary">
                      {feedback.style.map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {t('skills.savedDrafts')} ({savedDrafts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {savedDrafts.length === 0 ? (
            <p className="text-sm text-foreground-muted">{t('skills.noDrafts')}</p>
          ) : (
            <ul className="divide-y divide-border">
              {savedDrafts.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-primary">
                      {item.promptTitle} · {item.wordCount} {t('common.words')} ·{' '}
                      {formatRelativeDate(item.updatedAt)}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                      {item.originalText}
                    </p>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    aria-label={t('common.delete')}
                    onClick={() => void db.writingDrafts.delete(item.id)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
