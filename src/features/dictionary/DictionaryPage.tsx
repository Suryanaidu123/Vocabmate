import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  Search,
  Share2,
  Volume2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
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
import { speakText } from '@/lib/speech';
import {
  getDictionarySuggestions,
  lookupWord,
} from '@/services/dictionary/dictionaryService';
import { detectLanguageAndTransliterate } from '@/services/language/detectLanguage';
import { useAppStore } from '@/stores/useAppStore';
import type {
  DetectedLanguage,
  DictionaryEntryRecord,
  SavedWordRecord,
} from '@/types/domain';

export function DictionaryPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const autoSaveHistory = useAppStore((s) => s.autoSaveHistory);
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [manualLang, setManualLang] = useState<DetectedLanguage | 'auto'>('auto');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DictionaryEntryRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedCollectionId, setSelectedCollectionId] = useState('col-daily');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const collections = useLiveQuery(() => db.collections.toArray(), []) ?? [];
  const savedWords = useLiveQuery(() => db.savedWords.toArray(), []) ?? [];

  useEffect(() => {
    void ensureDefaultCollections();
  }, []);

  const detection = useMemo(
    () =>
      detectLanguageAndTransliterate(
        query,
        manualLang === 'auto' ? undefined : manualLang,
      ),
    [query, manualLang],
  );

  const suggestions = useMemo(() => getDictionarySuggestions(query, 6), [query]);

  const runSearch = async (term: string) => {
    const cleaned = term.trim();
    if (!cleaned) {
      setError(t('dictionary.emptyError'));
      return;
    }
    setLoading(true);
    setError(null);
    setSavedFeedback(null);
    setSearchParams({ q: cleaned });

    const res = await lookupWord(cleaned, {
      saveHistory: autoSaveHistory,
      manualLang: manualLang === 'auto' ? undefined : manualLang,
    });
    setLoading(false);

    if (res.error) {
      setResult(null);
      setError(res.error);
    } else if (res.entry) {
      setResult(res.entry);
    }
  };

  useEffect(() => {
    const initial = searchParams.get('q');
    if (initial && !result) {
      setQuery(initial);
      void runSearch(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runSearch(query);
  };

  const isSaved = result
    ? savedWords.some((w) => w.normalizedWord === result.normalizedWord)
    : false;

  const handleSaveWord = async () => {
    if (!result) return;
    const existing = await db.savedWords
      .where('normalizedWord')
      .equals(result.normalizedWord)
      .first();
    const now = Date.now();
    const record: SavedWordRecord = existing
      ? {
          ...existing,
          collectionIds: Array.from(
            new Set([...existing.collectionIds, selectedCollectionId]),
          ),
          updatedAt: now,
        }
      : {
          id: `sw-${result.normalizedWord}`,
          word: result.word,
          normalizedWord: result.normalizedWord,
          teMeaning: result.teMeaning,
          hiMeaning: result.hiMeaning,
          definition: result.senses[0]?.definition,
          phonetic: result.phonetic,
          partOfSpeech: result.senses[0]?.partOfSpeech,
          collectionIds: [selectedCollectionId],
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
    await recordActivity({ wordsSaved: existing ? 0 : 1 });
    await enqueueSync({
      entityType: 'saved_word',
      entityId: record.id,
      operation: 'upsert',
      payload: record,
    });
    setSavedFeedback(t('dictionary.savedSuccess'));
  };

  const handleCopy = async (text: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(tag);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleShare = async () => {
    if (!result) return;
    const summary = `${result.word} ${result.phonetic ?? ''} — ${result.senses[0]?.definition ?? ''}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `VocabMate: ${result.word}`, text: summary });
      } catch {
        // User cancelled
      }
    } else {
      await handleCopy(summary, 'share');
    }
  };

  const playPronunciation = (entry: DictionaryEntryRecord) => {
    if (entry.audioUrl) {
      const audio = new Audio(entry.audioUrl);
      audio.play().catch(() => {
        speakText(entry.word, 'en-US');
      });
    } else {
      speakText(entry.word, 'en-US');
    }
  };

  const showTeMeaning = learningLanguage === 'te' && result?.teMeaning;
  const showHiMeaning = learningLanguage === 'hi' && result?.hiMeaning;
  const showTeExplanation = learningLanguage === 'te' && result?.teExplanation;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('dictionary.title')}
        description={t('dictionary.subtitle')}
      />

      <Card>
        <CardContent className="space-y-4 pt-5">
          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
            <label htmlFor="dictionary-search" className="sr-only">
              {t('common.search')}
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-foreground-muted"
                aria-hidden="true"
              />
              <input
                id="dictionary-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('dictionary.placeholder')}
                className="h-10 w-full rounded-md border border-border bg-background ps-9 pe-3 text-sm text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none"
              />
            </div>

            <select
              aria-label={t('translator.overrideInput')}
              value={manualLang}
              onChange={(e) =>
                setManualLang(e.target.value as DetectedLanguage | 'auto')
              }
              className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-foreground"
            >
              <option value="auto">{t('common.autoDetect')}</option>
              <option value="en">{t('common.english')}</option>
              <option value="te-Latn">{t('common.romanizedTelugu')}</option>
              <option value="hi-Latn">{t('common.romanizedHindi')}</option>
              <option value="te">{t('common.telugu')}</option>
              <option value="hi">{t('common.hindi')}</option>
            </select>

            <Button type="submit" disabled={loading}>
              {loading ? t('common.searching') : t('common.search')}
            </Button>
          </form>

          {query.trim() ? (
            <div className="flex flex-wrap items-center gap-2 rounded-md bg-surface-muted px-3 py-2 text-xs text-foreground-secondary">
              <Badge variant="primary">
                {t('dictionary.detected')}: {detection.detectedLanguage}
              </Badge>
              <span>
                {t('dictionary.script')}: {detection.script}
              </span>
              <span>
                · {t('dictionary.confidence')}: {Math.round(detection.confidence * 100)}%
              </span>
              {detection.transliteration &&
              detection.transliteration !== query.trim() ? (
                <span className="font-semibold text-foreground">
                  → {detection.transliteration}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-foreground-muted">
              {t('dictionary.quickSuggestions')}
            </span>
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setQuery(item.word);
                  void runSearch(item.word);
                }}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground-secondary transition-colors hover:border-border-strong hover:text-foreground cursor-pointer"
              >
                {item.word}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {error ? (
        <Card className="border-warning/30 bg-warning-soft">
          <CardContent className="flex items-start gap-2.5 pt-5 text-sm text-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <p>{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {result ? (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-xl font-semibold">{result.word}</CardTitle>
                  {result.difficulty ? (
                    <Badge variant="accent">{result.difficulty}</Badge>
                  ) : null}
                  <Badge variant="neutral">
                    {result.source === 'starter_pack'
                      ? t('dictionary.sourceStarter')
                      : t('dictionary.sourceLive')}
                  </Badge>
                </div>
                {result.phonetic ? (
                  <CardDescription className="text-sm">{result.phonetic}</CardDescription>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => playPronunciation(result)}
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('common.listen')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    void handleCopy(
                      `${result.word}: ${result.senses[0]?.definition ?? ''}`,
                      'entry',
                    )
                  }
                >
                  {copiedId === 'entry' ? (
                    <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copiedId === 'entry' ? t('common.copied') : t('common.copy')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => void handleShare()}>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('common.share')}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {result.needsVerification && result.verifiedNotice ? (
              <div className="rounded-md border border-warning/30 bg-warning-soft p-3 text-xs text-foreground">
                <strong>{t('common.verificationNote')}:</strong> {result.verifiedNotice}
              </div>
            ) : null}

            {/* Meaning block only displays the selected Learning Content Language */}
            {showTeMeaning ? (
              <div className="rounded-md bg-surface-muted p-3.5">
                <p className="text-xs font-medium text-foreground-muted">
                  {t('common.telugu')} · {t('dictionary.meaningLabel')}
                </p>
                <p lang="te" className="mt-1 text-base font-semibold text-foreground">
                  {result.teMeaning}
                </p>
              </div>
            ) : null}

            {showHiMeaning ? (
              <div className="rounded-md bg-surface-muted p-3.5">
                <p className="text-xs font-medium text-foreground-muted">
                  {t('common.hindi')} · {t('dictionary.meaningLabel')}
                </p>
                <p lang="hi" className="mt-1 text-base font-semibold text-foreground">
                  {result.hiMeaning}
                </p>
              </div>
            ) : null}

            {showTeExplanation ? (
              <div className="rounded-md border border-primary-border bg-primary-soft p-3.5">
                <p className="text-xs font-semibold text-primary">
                  {t('common.explanation')}
                </p>
                <p lang="te" className="mt-1 text-sm text-foreground">
                  {result.teExplanation}
                </p>
              </div>
            ) : null}

            {/* Save to collection */}
            <div className="flex flex-wrap items-center gap-2 border-y border-border py-3">
              <Bookmark className="h-4 w-4 text-primary" aria-hidden="true" />
              <select
                aria-label={t('saved.allCollections')}
                value={selectedCollectionId}
                onChange={(e) => setSelectedCollectionId(e.target.value)}
                className="h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-foreground"
              >
                {collections.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
              </select>
              <Button size="sm" onClick={() => void handleSaveWord()}>
                {isSaved ? t('dictionary.addToCollection') : t('dictionary.saveWord')}
              </Button>
              {savedFeedback ? (
                <span className="text-xs font-medium text-success">{savedFeedback}</span>
              ) : null}
            </div>

            {/* Senses */}
            <div className="space-y-3">
              {result.senses.map((sense, idx) => (
                <div
                  key={`${sense.partOfSpeech}-${idx}`}
                  className="space-y-2 rounded-md border border-border p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{sense.partOfSpeech}</Badge>
                    {learningLanguage === 'te' && sense.teMeaning ? (
                      <span lang="te" className="text-sm font-medium text-foreground">
                        {sense.teMeaning}
                      </span>
                    ) : null}
                    {learningLanguage === 'hi' && sense.hiMeaning ? (
                      <span lang="hi" className="text-sm font-medium text-foreground">
                        {sense.hiMeaning}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-foreground">{sense.definition}</p>

                  {sense.examples.length > 0 ? (
                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] font-semibold tracking-wider text-foreground-muted uppercase">
                        {t('common.examples')}
                      </p>
                      {sense.examples.map((ex, exIdx) => (
                        <div
                          key={exIdx}
                          className="space-y-1 rounded-md bg-surface-muted p-3 text-sm"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-foreground">{ex.en}</p>
                            <button
                              type="button"
                              aria-label={t('common.listen')}
                              onClick={() => speakText(ex.en, 'en-US')}
                              className="shrink-0 text-foreground-muted hover:text-primary cursor-pointer"
                            >
                              <Volume2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                          {learningLanguage === 'te' && ex.te ? (
                            <p lang="te" className="text-xs text-foreground-secondary">
                              {ex.te}
                            </p>
                          ) : null}
                          {learningLanguage === 'hi' && ex.hi ? (
                            <p lang="hi" className="text-xs text-foreground-secondary">
                              {ex.hi}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {(sense.synonyms.length > 0 || sense.antonyms.length > 0) ? (
                    <div className="flex flex-wrap gap-4 pt-1 text-xs">
                      {sense.synonyms.length > 0 ? (
                        <div>
                          <span className="font-semibold text-foreground-muted">
                            {t('common.synonyms')}:{' '}
                          </span>
                          <span className="text-foreground">
                            {sense.synonyms.join(', ')}
                          </span>
                        </div>
                      ) : null}
                      {sense.antonyms.length > 0 ? (
                        <div>
                          <span className="font-semibold text-foreground-muted">
                            {t('common.antonyms')}:{' '}
                          </span>
                          <span className="text-foreground">
                            {sense.antonyms.join(', ')}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            {(result.commonMistake || result.formalInformal || result.relatedWords?.length) ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {result.commonMistake ? (
                  <div className="rounded-md bg-danger-soft p-3 text-xs text-foreground">
                    <strong className="text-danger">{t('common.commonMistake')}: </strong>
                    {result.commonMistake}
                  </div>
                ) : null}
                {result.formalInformal ? (
                  <div className="rounded-md bg-surface-muted p-3 text-xs text-foreground-secondary">
                    <strong className="text-foreground">{t('common.registerTone')}: </strong>
                    {result.formalInformal}
                  </div>
                ) : null}
                {result.relatedWords?.length ? (
                  <div className="rounded-md bg-surface-muted p-3 text-xs text-foreground-secondary sm:col-span-2">
                    <strong className="text-foreground">{t('common.relatedWords')}: </strong>
                    {result.relatedWords.join(', ')}
                  </div>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
