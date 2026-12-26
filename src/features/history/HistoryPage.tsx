import { useMemo, useState } from 'react';
import { Download, Heart, Search, Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { db } from '@/lib/db';
import { exportAsCsv, exportAsJson, formatRelativeDate } from '@/lib/export';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

type HistoryTab = 'dictionary' | 'translation' | 'learning' | 'practice';

export function HistoryPage() {
  const { t } = useTranslation();
  const autoSaveHistory = useAppStore((s) => s.autoSaveHistory);
  const updateLearningPrefs = useAppStore((s) => s.updateLearningPrefs);

  const [tab, setTab] = useState<HistoryTab>('dictionary');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const dictHistory = useLiveQuery(() => db.dictionaryHistory.toArray(), []) ?? [];
  const trHistory = useLiveQuery(() => db.translationHistory.toArray(), []) ?? [];
  const learningHistory = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
  const practiceHistory = useLiveQuery(() => db.practiceAttempts.toArray(), []) ?? [];

  const filteredDict = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dictHistory
      .filter((i) => !favoritesOnly || i.favorite)
      .filter((i) => !q || i.word.toLowerCase().includes(q))
      .sort((a, b) =>
        sortOrder === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp,
      );
  }, [dictHistory, favoritesOnly, search, sortOrder]);

  const filteredTr = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trHistory
      .filter((i) => !favoritesOnly || i.favorite)
      .filter(
        (i) =>
          !q ||
          i.originalInput.toLowerCase().includes(q) ||
          i.translatedText.toLowerCase().includes(q),
      )
      .sort((a, b) =>
        sortOrder === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp,
      );
  }, [trHistory, favoritesOnly, search, sortOrder]);

  const handleClearCurrentTab = async () => {
    const confirmed = window.confirm(
      t('history.clearConfirm', { tab: t(`history.tabs.${tab}`) }),
    );
    if (!confirmed) return;
    if (tab === 'dictionary') await db.dictionaryHistory.clear();
    if (tab === 'translation') await db.translationHistory.clear();
    if (tab === 'learning') await db.lessonProgress.clear();
    if (tab === 'practice') await db.practiceAttempts.clear();
  };

  const handleExport = (format: 'json' | 'csv') => {
    const rows =
      tab === 'dictionary'
        ? filteredDict.map((r) => ({
            word: r.word,
            phonetic: r.phonetic ?? '',
            source: r.source,
            timestamp: new Date(r.timestamp).toISOString(),
          }))
        : tab === 'translation'
          ? filteredTr.map((r) => ({
              originalInput: r.originalInput,
              sourceLang: r.sourceLang,
              targetLang: r.targetLang,
              translatedText: r.translatedText,
              provider: r.provider,
              timestamp: new Date(r.timestamp).toISOString(),
            }))
          : tab === 'learning'
            ? learningHistory.map((r) => ({
                title: r.title,
                level: r.level,
                completed: r.completed,
                scorePercent: r.scorePercent ?? '',
              }))
            : practiceHistory.map((r) => ({
                topicTitle: r.topicTitle,
                level: r.level,
                scorePercent: r.scorePercent,
                correctAnswers: r.correctAnswers,
                totalQuestions: r.totalQuestions,
              }));

    if (format === 'json') {
      exportAsJson(rows, `vocabmate-${tab}-history.json`);
    } else {
      exportAsCsv(rows, `vocabmate-${tab}-history.csv`);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('history.title')}
        description={t('history.subtitle')}
        actions={
          <label className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={autoSaveHistory}
              onChange={(e) =>
                updateLearningPrefs({ autoSaveHistory: e.target.checked })
              }
            />
            {t('history.autoSave')}
          </label>
        }
      />

      <div className="flex flex-wrap gap-1.5" role="tablist">
        {(
          [
            ['dictionary', `${t('history.tabs.dictionary')} (${dictHistory.length})`],
            ['translation', `${t('history.tabs.translation')} (${trHistory.length})`],
            ['learning', `${t('history.tabs.learning')} (${learningHistory.length})`],
            ['practice', `${t('history.tabs.practice')} (${practiceHistory.length})`],
          ] as [HistoryTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer',
              tab === id
                ? 'border-primary bg-primary-soft text-primary'
                : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 pt-4 pb-4">
          <div className="relative min-w-[12rem] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-foreground-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('history.searchPlaceholder')}
              className="h-9 w-full rounded-md border border-border bg-background ps-9 pe-3 text-sm text-foreground"
            />
          </div>

          <select
            aria-label={t('history.newest')}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
            className="h-9 rounded-md border border-border bg-surface px-2.5 text-xs text-foreground"
          >
            <option value="newest">{t('history.newest')}</option>
            <option value="oldest">{t('history.oldest')}</option>
          </select>

          {tab === 'dictionary' || tab === 'translation' ? (
            <Button
              size="sm"
              variant={favoritesOnly ? 'primary' : 'outline'}
              onClick={() => setFavoritesOnly((v) => !v)}
            >
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              {t('history.favorites')}
            </Button>
          ) : null}

          <Button size="sm" variant="outline" onClick={() => handleExport('csv')}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleExport('json')}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            JSON
          </Button>
          <Button size="sm" variant="danger" onClick={() => void handleClearCurrentTab()}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            {t('history.clearTab')}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 pb-4">
          {tab === 'dictionary' ? (
            filteredDict.length === 0 ? (
              <p className="text-sm text-foreground-muted">{t('history.emptyDict')}</p>
            ) : (
              <ul className="divide-y divide-border">
                {filteredDict.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/dictionary?q=${encodeURIComponent(item.normalizedWord)}`}
                          className="text-sm font-semibold text-primary hover:underline"
                        >
                          {item.word}
                        </Link>
                        {item.phonetic ? (
                          <span className="text-xs text-foreground-muted">{item.phonetic}</span>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-foreground-secondary">
                        {item.senses[0]?.definition}
                      </p>
                      <p className="text-[11px] text-foreground-muted">
                        {formatRelativeDate(item.timestamp)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        aria-label={t('history.favorites')}
                        onClick={() =>
                          void db.dictionaryHistory.update(item.id, {
                            favorite: !item.favorite,
                          })
                        }
                      >
                        <Heart
                          className={cn(
                            'h-4 w-4',
                            item.favorite ? 'fill-danger text-danger' : '',
                          )}
                          aria-hidden="true"
                        />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        aria-label={t('common.delete')}
                        onClick={() => void db.dictionaryHistory.delete(item.id)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : tab === 'translation' ? (
            filteredTr.length === 0 ? (
              <p className="text-sm text-foreground-muted">{t('history.emptyTr')}</p>
            ) : (
              <ul className="divide-y divide-border">
                {filteredTr.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="primary">
                          {item.sourceLang.toUpperCase()} → {item.targetLang.toUpperCase()}
                        </Badge>
                        <span className="text-[11px] text-foreground-muted">
                          {formatRelativeDate(item.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-foreground">
                        {item.originalInput}
                      </p>
                      <p className="truncate text-xs text-accent">{item.translatedText}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        aria-label={t('history.favorites')}
                        onClick={() =>
                          void db.translationHistory.update(item.id, {
                            favorite: !item.favorite,
                          })
                        }
                      >
                        <Heart
                          className={cn(
                            'h-4 w-4',
                            item.favorite ? 'fill-danger text-danger' : '',
                          )}
                          aria-hidden="true"
                        />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        aria-label={t('common.delete')}
                        onClick={() => void db.translationHistory.delete(item.id)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : tab === 'learning' ? (
            learningHistory.length === 0 ? (
              <p className="text-sm text-foreground-muted">{t('history.emptyLearning')}</p>
            ) : (
              <ul className="divide-y divide-border">
                {learningHistory.map((item) => (
                  <li key={item.lessonId} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-foreground-muted">
                        {item.level} · {formatRelativeDate(item.lastStudiedAt)}
                      </p>
                    </div>
                    <Badge variant={item.completed ? 'success' : 'neutral'}>
                      {item.scorePercent !== undefined
                        ? `${item.scorePercent}%`
                        : item.completed
                          ? t('common.completed')
                          : t('common.inProgress')}
                    </Badge>
                  </li>
                ))}
              </ul>
            )
          ) : practiceHistory.length === 0 ? (
            <p className="text-sm text-foreground-muted">{t('history.emptyPractice')}</p>
          ) : (
            <ul className="divide-y divide-border">
              {practiceHistory.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-foreground">{item.topicTitle}</p>
                    <p className="text-xs text-foreground-muted">
                      {t('history.correctOf', {
                        correct: item.correctAnswers,
                        total: item.totalQuestions,
                      })}{' '}
                      · {formatRelativeDate(item.timestamp)}
                    </p>
                  </div>
                  <Badge variant={item.scorePercent >= 70 ? 'success' : 'warning'}>
                    {item.scorePercent}%
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
