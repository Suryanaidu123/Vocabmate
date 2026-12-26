import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, FolderPlus, Play, Plus, Trash2, Volume2 } from 'lucide-react';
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
import { db, enqueueSync, ensureDefaultCollections, recordActivity } from '@/lib/db';
import { exportAsCsv, exportAsJson } from '@/lib/export';
import { speakText } from '@/lib/speech';
import { isDueForReview, scheduleNextReview, type ReviewQuality } from '@/lib/srs';
import { useAppStore } from '@/stores/useAppStore';
import type { SavedWordRecord } from '@/types/domain';

export function SavedWordsPage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [search, setSearch] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [reviewMode, setReviewMode] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    void ensureDefaultCollections();
  }, []);

  const words = useLiveQuery(() => db.savedWords.toArray(), []) ?? [];
  const collections = useLiveQuery(() => db.collections.toArray(), []) ?? [];

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return words
      .filter(
        (w) =>
          selectedCollection === 'all' || w.collectionIds.includes(selectedCollection),
      )
      .filter((w) => stageFilter === 'all' || w.stage === stageFilter)
      .filter(
        (w) =>
          !q ||
          w.word.toLowerCase().includes(q) ||
          (w.definition ?? '').toLowerCase().includes(q) ||
          (w.teMeaning ?? '').toLowerCase().includes(q) ||
          (w.hiMeaning ?? '').toLowerCase().includes(q),
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [words, search, selectedCollection, stageFilter]);

  const dueWords = useMemo(
    () => words.filter((w) => isDueForReview(w)).sort((a, b) => a.dueAt - b.dueAt),
    [words],
  );

  const handleCreateCollection = async (e: FormEvent) => {
    e.preventDefault();
    const name = newCollectionName.trim();
    if (!name) return;
    const col = { id: `col-${Date.now()}`, name, createdAt: Date.now() };
    await db.collections.put(col);
    await enqueueSync({
      entityType: 'collection',
      entityId: col.id,
      operation: 'upsert',
      payload: col,
    });
    setNewCollectionName('');
  };

  const handleAddCustomWord = async (e: FormEvent) => {
    e.preventDefault();
    const word = newWord.trim();
    if (!word) return;
    const now = Date.now();
    const record: SavedWordRecord = {
      id: `sw-${word.toLowerCase().replace(/\s+/g, '-')}-${now}`,
      word,
      normalizedWord: word.toLowerCase(),
      definition: newMeaning.trim() || undefined,
      collectionIds: [selectedCollection === 'all' ? 'col-daily' : selectedCollection],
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
    setNewWord('');
    setNewMeaning('');
  };

  const handleRateCard = async (word: SavedWordRecord, quality: ReviewQuality) => {
    const updated = scheduleNextReview(word, quality);
    await db.savedWords.put(updated);
    await recordActivity({ wordsReviewed: 1 });
    await enqueueSync({
      entityType: 'saved_word',
      entityId: updated.id,
      operation: 'upsert',
      payload: updated,
    });
    setShowAnswer(false);
  };

  const activeReviewWord = dueWords[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('saved.title')}
        description={t('saved.subtitle')}
        actions={
          <>
            <Button
              size="sm"
              variant={reviewMode ? 'secondary' : 'primary'}
              onClick={() => {
                setReviewMode((v) => !v);
                setShowAnswer(false);
              }}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {reviewMode
                ? t('saved.exitReview')
                : t('saved.reviewDue', { count: dueWords.length })}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                exportAsCsv(
                  words.map((w) => ({
                    word: w.word,
                    definition: w.definition ?? '',
                    teMeaning: w.teMeaning ?? '',
                    hiMeaning: w.hiMeaning ?? '',
                    stage: w.stage,
                    status: w.status,
                    notes: w.notes ?? '',
                  })),
                  'vocabmate-saved-words.csv',
                )
              }
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => exportAsJson(words, 'vocabmate-saved-words.json')}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              JSON
            </Button>
          </>
        }
      />

      {reviewMode ? (
        <Card className="border-primary-border">
          <CardHeader>
            <CardTitle>{t('saved.srsTitle')}</CardTitle>
            <CardDescription>{t('saved.srsDesc', { count: dueWords.length })}</CardDescription>
          </CardHeader>
          <CardContent>
            {!activeReviewWord ? (
              <p className="text-sm text-foreground-muted">{t('saved.allCaughtUp')}</p>
            ) : (
              <div className="space-y-4 rounded-md border border-border bg-surface-muted p-6 text-center">
                <Badge variant="primary">
                  {t(`saved.stages.${activeReviewWord.stage}`)}
                </Badge>
                <p className="text-2xl font-semibold text-foreground">
                  {activeReviewWord.word}
                </p>
                {activeReviewWord.phonetic ? (
                  <p className="text-xs text-foreground-muted">
                    {activeReviewWord.phonetic}
                  </p>
                ) : null}
                <div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => speakText(activeReviewWord.word, 'en-US')}
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('common.listen')}
                  </Button>
                </div>

                {showAnswer ? (
                  <div className="space-y-3 border-t border-border pt-4">
                    {learningLanguage === 'te' && activeReviewWord.teMeaning ? (
                      <p lang="te" className="text-base font-semibold text-foreground">
                        {activeReviewWord.teMeaning}
                      </p>
                    ) : null}
                    {learningLanguage === 'hi' && activeReviewWord.hiMeaning ? (
                      <p lang="hi" className="text-base font-semibold text-foreground">
                        {activeReviewWord.hiMeaning}
                      </p>
                    ) : null}
                    {activeReviewWord.definition ? (
                      <p className="text-sm text-foreground-secondary">
                        {activeReviewWord.definition}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => void handleRateCard(activeReviewWord, 1)}
                      >
                        {t('saved.again')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleRateCard(activeReviewWord, 3)}
                      >
                        {t('saved.hard')}
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => void handleRateCard(activeReviewWord, 4)}
                      >
                        {t('saved.good')}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleRateCard(activeReviewWord, 5)}
                      >
                        {t('saved.easy')}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button size="sm" onClick={() => setShowAnswer(true)}>
                    {t('saved.showMeaning')}
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('saved.addWordTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => void handleAddCustomWord(e)}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="text"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder={t('saved.wordPlaceholder')}
                className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm text-foreground"
              />
              <input
                type="text"
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                placeholder={t('saved.meaningPlaceholder')}
                className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm text-foreground"
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {t('saved.addBtn')}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('saved.createCollectionTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => void handleCreateCollection(e)}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                placeholder={t('saved.collectionPlaceholder')}
                className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm text-foreground"
              />
              <Button type="submit" size="sm" variant="outline">
                <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                {t('saved.createBtn')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('saved.searchPlaceholder')}
          className="h-9 min-w-[12rem] flex-1 rounded-md border border-border bg-surface px-3 text-sm text-foreground"
        />
        <select
          aria-label={t('saved.allCollections')}
          value={selectedCollection}
          onChange={(e) => setSelectedCollection(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-foreground"
        >
          <option value="all">
            {t('saved.allCollections')} ({words.length})
          </option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label={t('saved.allStages')}
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-surface px-3 text-xs text-foreground"
        >
          <option value="all">{t('saved.allStages')}</option>
          {(['new', 'learning', 'review', 'mastered'] as const).map((s) => (
            <option key={s} value={s}>
              {t(`saved.stages.${s}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filteredWords.length === 0 ? (
          <Card className="md:col-span-2">
            <CardContent className="py-8 text-center text-sm text-foreground-muted">
              {t('saved.empty')}
            </CardContent>
          </Card>
        ) : (
          filteredWords.map((word) => (
            <Card key={word.id}>
              <CardContent className="space-y-2.5 pt-4 pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-semibold text-foreground">
                        {word.word}
                      </h3>
                      <Badge variant="primary">
                        {t(`saved.stages.${word.stage}`)}
                      </Badge>
                      {word.status === 'difficult' ? (
                        <Badge variant="warning">{t('saved.difficult')}</Badge>
                      ) : null}
                      {word.status === 'learned' ? (
                        <Badge variant="success">{t('saved.learned')}</Badge>
                      ) : null}
                    </div>
                    {learningLanguage === 'te' && word.teMeaning ? (
                      <p lang="te" className="mt-1 text-xs text-foreground-secondary">
                        {word.teMeaning}
                      </p>
                    ) : null}
                    {learningLanguage === 'hi' && word.hiMeaning ? (
                      <p lang="hi" className="mt-1 text-xs text-foreground-secondary">
                        {word.hiMeaning}
                      </p>
                    ) : null}
                    {word.definition ? (
                      <p className="mt-0.5 text-xs text-foreground-muted">
                        {word.definition}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      aria-label={t('common.listen')}
                      onClick={() => speakText(word.word, 'en-US')}
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      aria-label={t('common.delete')}
                      onClick={() => void db.savedWords.delete(word.id)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant={word.status === 'learned' ? 'primary' : 'outline'}
                    onClick={() =>
                      void db.savedWords.update(word.id, {
                        status: word.status === 'learned' ? 'normal' : 'learned',
                        updatedAt: Date.now(),
                      })
                    }
                  >
                    {t('saved.markLearned')}
                  </Button>
                  <Button
                    size="sm"
                    variant={word.status === 'difficult' ? 'danger' : 'outline'}
                    onClick={() =>
                      void db.savedWords.update(word.id, {
                        status: word.status === 'difficult' ? 'normal' : 'difficult',
                        updatedAt: Date.now(),
                      })
                    }
                  >
                    {t('saved.markDifficult')}
                  </Button>
                </div>

                <input
                  type="text"
                  defaultValue={word.notes ?? ''}
                  placeholder={t('saved.notePlaceholder')}
                  onBlur={(e) =>
                    void db.savedWords.update(word.id, {
                      notes: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="h-8 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                />
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
