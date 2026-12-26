import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeftRight,
  Bookmark,
  Check,
  Copy,
  Trash2,
  Volume2,
} from 'lucide-react';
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
import { useLiveQuery } from 'dexie-react-hooks';
import { formatRelativeDate } from '@/lib/export';
import { VERIFIED_PHRASES } from '@/data/starterPhrases';
import { db, enqueueSync } from '@/lib/db';
import { speakText } from '@/lib/speech';
import { detectLanguageAndTransliterate } from '@/services/language/detectLanguage';
import { translateText } from '@/services/translation/translationService';
import { useAppStore } from '@/stores/useAppStore';
import type {
  DetectedLanguage,
  LangCode,
  TranslationResultRecord,
} from '@/types/domain';

const SPEECH_LANG: Record<LangCode, 'en-US' | 'te-IN' | 'hi-IN'> = {
  en: 'en-US',
  te: 'te-IN',
  hi: 'hi-IN',
};

export function TranslatePage() {
  const { t } = useTranslation();
  const autoSaveHistory = useAppStore((s) => s.autoSaveHistory);
  const recentTranslations =
    useLiveQuery(
      () => db.translationHistory.orderBy('timestamp').reverse().limit(8).toArray(),
      [],
    ) ?? [];

  const [sourceLang, setSourceLang] = useState<LangCode>('te');
  const [targetLang, setTargetLang] = useState<LangCode>('en');
  const [inputText, setInputText] = useState('');
  const [manualDetected, setManualDetected] = useState<DetectedLanguage | 'auto'>('auto');
  const [editedUnicode, setEditedUnicode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TranslationResultRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [swapSpin, setSwapSpin] = useState(0);

  const detection = useMemo(
    () =>
      detectLanguageAndTransliterate(
        inputText,
        manualDetected === 'auto' ? undefined : manualDetected,
      ),
    [inputText, manualDetected],
  );

  const langLabel = (code: LangCode) =>
    code === 'en'
      ? t('common.english')
      : code === 'te'
        ? t('common.telugu')
        : t('common.hindi');

  const handleSwap = () => {
    setSwapSpin((s) => s + 180);
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    if (result) {
      setInputText(result.translatedText);
      setResult(null);
      setEditedUnicode('');
    }
  };

  const handleTranslate = async () => {
    setLoading(true);
    setError(null);
    setSavedNote(null);

    const res = await translateText({
      text: inputText,
      sourceLang,
      targetLang,
      manualDetectedLang: manualDetected === 'auto' ? undefined : manualDetected,
      editedUnicodeInput: editedUnicode || undefined,
      saveHistory: autoSaveHistory,
    });

    setLoading(false);
    if (res.error) {
      setResult(null);
      setError(res.error);
    } else if (res.result) {
      setResult(res.result);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSaveAsWord = async () => {
    if (!result) return;
    const now = Date.now();
    const wordRecord = {
      id: `sw-tr-${now}`,
      word: result.translatedText,
      normalizedWord: result.translatedText.toLowerCase().slice(0, 64),
      teMeaning: result.targetLang === 'te' ? result.translatedText : undefined,
      hiMeaning: result.targetLang === 'hi' ? result.translatedText : undefined,
      definition: result.contextExplanation,
      collectionIds: ['col-daily'],
      status: 'normal' as const,
      stage: 'new' as const,
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      dueAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await db.savedWords.put(wordRecord);
    await enqueueSync({
      entityType: 'saved_word',
      entityId: wordRecord.id,
      operation: 'upsert',
      payload: wordRecord,
    });
    setSavedNote(t('dictionary.savedSuccess'));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('translator.title')}
        description={t('translator.subtitle')}
      />

      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              aria-label={t('translator.sourceLanguage')}
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value as LangCode)}
              className="h-10 flex-1 rounded-md border border-border bg-surface px-3 text-sm font-medium text-foreground"
            >
              {(['en', 'te', 'hi'] as LangCode[]).map((code) => (
                <option key={code} value={code}>
                  {langLabel(code)}
                </option>
              ))}
            </select>

            <Button
              variant="outline"
              size="icon"
              aria-label={t('translator.swap')}
              onClick={handleSwap}
            >
              <motion.span
                animate={{ rotate: swapSpin }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="inline-flex"
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              </motion.span>
            </Button>

            <select
              aria-label={t('translator.targetLanguage')}
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value as LangCode)}
              className="h-10 flex-1 rounded-md border border-border bg-surface px-3 text-sm font-medium text-foreground"
            >
              {(['en', 'te', 'hi'] as LangCode[]).map((code) => (
                <option key={code} value={code}>
                  {langLabel(code)}
                </option>
              ))}
            </select>
          </div>

          <textarea
            id="translate-input"
            rows={4}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              setEditedUnicode('');
            }}
            placeholder={t('translator.placeholder')}
            className="w-full rounded-md border border-border bg-background p-3 text-sm text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none"
          />

          {inputText.trim() ? (
            <div className="space-y-2 rounded-md bg-surface-muted p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">
                    {t('dictionary.detected')}: {detection.detectedLanguage}
                  </Badge>
                  <span className="text-foreground-secondary">
                    {t('dictionary.script')}: {detection.script} ·{' '}
                    {t('dictionary.confidence')}: {Math.round(detection.confidence * 100)}%
                  </span>
                </div>
                <select
                  aria-label={t('translator.overrideInput')}
                  value={manualDetected}
                  onChange={(e) =>
                    setManualDetected(e.target.value as DetectedLanguage | 'auto')
                  }
                  className="h-7 rounded border border-border bg-surface px-2 text-xs text-foreground"
                >
                  <option value="auto">{t('common.autoDetect')}</option>
                  <option value="te-Latn">{t('common.romanizedTelugu')}</option>
                  <option value="hi-Latn">{t('common.romanizedHindi')}</option>
                  <option value="te">{t('common.telugu')}</option>
                  <option value="hi">{t('common.hindi')}</option>
                  <option value="en">{t('common.english')}</option>
                </select>
              </div>
              <p className="text-foreground-secondary">{detection.note}</p>
              {detection.transliteration &&
              detection.transliteration !== inputText.trim() ? (
                <div className="space-y-1">
                  <label
                    htmlFor="editable-translit"
                    className="block font-medium text-foreground"
                  >
                    {t('translator.editablePreview')}
                  </label>
                  <input
                    id="editable-translit"
                    type="text"
                    value={editedUnicode || detection.transliteration}
                    onChange={(e) => setEditedUnicode(e.target.value)}
                    className="h-9 w-full rounded border border-border bg-surface px-3 text-sm text-foreground"
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setInputText('');
                setEditedUnicode('');
                setResult(null);
                setError(null);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {t('common.clear')}
            </Button>
            <Button onClick={() => void handleTranslate()} disabled={loading}>
              {loading ? t('translator.translating') : t('translator.translate')}
            </Button>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{t('translator.resultTitle')}</CardTitle>
                <CardDescription>
                  {result.sourceLang.toUpperCase()} → {result.targetLang.toUpperCase()} ·{' '}
                  {result.provider === 'starter_pack'
                    ? t('translator.providerOffline')
                    : result.provider === 'cache'
                      ? t('translator.providerCache')
                      : t('translator.providerCloud')}
                </CardDescription>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    speakText(result.translatedText, SPEECH_LANG[result.targetLang])
                  }
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('common.listen')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCopy(result.translatedText)}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copied ? t('common.copied') : t('common.copy')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSaveAsWord()}
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('common.save')}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-md bg-primary-soft p-4">
              <p lang={result.targetLang} className="text-lg font-semibold text-foreground">
                {result.translatedText}
              </p>
              {result.pronunciation ? (
                <p className="mt-1 text-xs text-foreground-muted">{result.pronunciation}</p>
              ) : null}
            </div>

            {savedNote ? (
              <p className="text-xs font-medium text-success">{savedNote}</p>
            ) : null}

            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-md border border-border p-3">
                <span className="text-xs font-medium text-foreground-muted">
                  {t('translator.originalInput')}
                </span>
                <p className="mt-1 text-foreground">{result.originalInput}</p>
              </div>
              <div className="rounded-md border border-border p-3">
                <span className="text-xs font-medium text-foreground-muted">
                  {t('translator.normalizedText')}
                </span>
                <p className="mt-1 text-foreground">{result.normalizedText}</p>
              </div>
            </div>

            {result.contextExplanation ? (
              <p className="text-sm text-foreground-secondary">
                <strong className="text-foreground">{t('translator.context')}: </strong>
                {result.contextExplanation}
              </p>
            ) : null}
            {result.formalNote ? (
              <p className="text-xs text-foreground-muted">
                <strong>{t('translator.formality')}:</strong> {result.formalNote}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t('translator.samplePhrases')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {VERIFIED_PHRASES.slice(0, 5).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSourceLang('te');
                  setTargetLang('en');
                  setInputText(p.romanizedTe[0] ?? p.te);
                  setEditedUnicode('');
                  setError(null);
                }}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground-secondary hover:border-border-strong hover:text-foreground cursor-pointer"
              >
                {p.romanizedTe[0]}
              </button>
            ))}
            {VERIFIED_PHRASES.slice(0, 3).map((p) => (
              <button
                key={`${p.id}-hi`}
                type="button"
                onClick={() => {
                  setSourceLang('hi');
                  setTargetLang('en');
                  setInputText(p.romanizedHi[0] ?? p.hi);
                  setEditedUnicode('');
                  setError(null);
                }}
                className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground-secondary hover:border-border-strong hover:text-foreground cursor-pointer"
              >
                {p.romanizedHi[0]}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Translation History ({recentTranslations.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTranslations.length === 0 ? (
            <p className="text-sm text-foreground-muted">
              Successful translations are saved here for offline reuse.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {recentTranslations.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="neutral">
                        {item.sourceLang.toUpperCase()} → {item.targetLang.toUpperCase()}
                      </Badge>
                      <span className="text-[11px] text-foreground-muted">
                        {formatRelativeDate(item.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-foreground">
                      {item.originalInput}
                    </p>
                    <p className="truncate text-xs text-primary">{item.translatedText}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSourceLang(item.sourceLang);
                        setTargetLang(item.targetLang);
                        setInputText(item.originalInput);
                        setResult(item);
                      }}
                    >
                      Reuse
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      aria-label="Delete translation"
                      onClick={() => void db.translationHistory.delete(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
