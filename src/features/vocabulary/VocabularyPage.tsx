import { useMemo, useState } from 'react';
import { Bookmark, Check, Search, Volume2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { STARTER_DICTIONARY } from '@/data/starterDictionary';
import { db, enqueueSync, recordActivity } from '@/lib/db';
import { speakText } from '@/lib/speech';
import { useAppStore } from '@/stores/useAppStore';
import type { CefrLevel, DictionaryEntryRecord, SavedWordRecord } from '@/types/domain';

export function VocabularyPage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [query, setQuery] = useState('');
  const [level, setLevel] = useState<'ALL' | CefrLevel>('ALL');

  const savedWords = useLiveQuery(() => db.savedWords.toArray(), []) ?? [];
  const savedSet = useMemo(
    () => new Set(savedWords.map((w) => w.normalizedWord)),
    [savedWords],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STARTER_DICTIONARY.filter(
      (item) => level === 'ALL' || item.difficulty === level,
    ).filter(
      (item) =>
        !q ||
        item.word.toLowerCase().includes(q) ||
        (item.senses[0]?.definition ?? '').toLowerCase().includes(q),
    );
  }, [query, level]);

  const handleSave = async (entry: DictionaryEntryRecord) => {
    const now = Date.now();
    const record: SavedWordRecord = {
      id: `sw-${entry.normalizedWord}`,
      word: entry.word,
      normalizedWord: entry.normalizedWord,
      teMeaning: entry.teMeaning,
      hiMeaning: entry.hiMeaning,
      definition: entry.senses[0]?.definition,
      phonetic: entry.phonetic,
      partOfSpeech: entry.senses[0]?.partOfSpeech,
      collectionIds: ['col-daily'],
      status: 'normal',
      stage: 'new',
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      dueAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await db.savedWords.put(record);
    await recordActivity({ wordsSaved: 1 });
    await enqueueSync({
      entityType: 'saved_word',
      entityId: record.id,
      operation: 'upsert',
      payload: record,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('vocabulary.title')}
        description={t('vocabulary.subtitle')}
        badge={`${STARTER_DICTIONARY.length} ${t('common.words')}`}
      />

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-foreground-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('vocabulary.searchPlaceholder')}
            className="h-10 w-full rounded-md border border-border bg-surface ps-9 pe-3 text-sm text-foreground"
          />
        </div>
        <select
          aria-label={t('common.level')}
          value={level}
          onChange={(e) => setLevel(e.target.value as 'ALL' | CefrLevel)}
          className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-foreground"
        >
          <option value="ALL">{t('vocabulary.allLevels')}</option>
          {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]).map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-foreground-muted">
            {t('vocabulary.empty')}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((entry) => {
            const isSaved = savedSet.has(entry.normalizedWord);
            return (
              <Card key={entry.id}>
                <CardContent className="space-y-2.5 pt-4 pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-foreground">
                          {entry.word}
                        </h2>
                        {entry.difficulty ? (
                          <Badge variant="neutral">{entry.difficulty}</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-foreground-muted">
                        {entry.phonetic} · {entry.senses[0]?.partOfSpeech}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      aria-label={`${t('common.listen')}: ${entry.word}`}
                      onClick={() => speakText(entry.word, 'en-US')}
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>

                  <p className="text-sm text-foreground-secondary">
                    {entry.senses[0]?.definition}
                  </p>
                  {learningLanguage === 'te' && entry.teMeaning ? (
                    <p lang="te" className="text-xs font-medium text-primary">
                      {entry.teMeaning}
                    </p>
                  ) : null}
                  {learningLanguage === 'hi' && entry.hiMeaning ? (
                    <p lang="hi" className="text-xs font-medium text-primary">
                      {entry.hiMeaning}
                    </p>
                  ) : null}

                  <div className="flex items-center justify-between pt-1">
                    <Link
                      to={`/dictionary?q=${encodeURIComponent(entry.normalizedWord)}`}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      {t('vocabulary.viewInDictionary')}
                    </Link>
                    <Button
                      size="sm"
                      variant={isSaved ? 'secondary' : 'outline'}
                      disabled={isSaved}
                      onClick={() => void handleSave(entry)}
                    >
                      {isSaved ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                          {t('vocabulary.alreadySaved')}
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          {t('vocabulary.saveToList')}
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

