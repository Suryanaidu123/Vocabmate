import { useEffect, useState } from 'react';
import { CheckCircle2, Download, HardDrive, RefreshCw, Trash2 } from 'lucide-react';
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
import { LEARNING_LESSONS } from '@/data/curriculum';
import { GRAMMAR_TOPICS } from '@/data/grammar';
import { getAllPracticeQuestions } from '@/data/practiceBank';
import { CONVERSATION_SCENARIOS, READING_PASSAGES } from '@/data/skills';
import { STARTER_DICTIONARY } from '@/data/starterDictionary';
import { db } from '@/lib/db';
import { formatBytes } from '@/lib/export';
import { flushSyncOutbox } from '@/services/sync/syncService';
import type { DownloadPackRecord } from '@/types/domain';

interface AvailablePack {
  id: string;
  title: string;
  category: DownloadPackRecord['category'];
  version: string;
  itemCount: number;
  buildPayload: () => unknown;
}

const AVAILABLE_PACKS: AvailablePack[] = [
  { id: 'pack-core-dict', title: 'Core Dictionary Pack', category: 'dictionary', version: '1.0.0', itemCount: STARTER_DICTIONARY.length, buildPayload: () => STARTER_DICTIONARY },
  { id: 'pack-curriculum-all', title: 'A1–C2 Curriculum Pack', category: 'curriculum', version: '1.0.0', itemCount: LEARNING_LESSONS.length, buildPayload: () => LEARNING_LESSONS },
  { id: 'pack-grammar', title: 'Grammar Reference Pack', category: 'grammar', version: '1.0.0', itemCount: GRAMMAR_TOPICS.length, buildPayload: () => GRAMMAR_TOPICS },
  { id: 'pack-practice', title: 'Practice Question Bank', category: 'practice', version: '1.0.0', itemCount: getAllPracticeQuestions().length, buildPayload: () => getAllPracticeQuestions() },
  { id: 'pack-reading', title: 'Reading Passages Pack', category: 'reading', version: '1.0.0', itemCount: READING_PASSAGES.length, buildPayload: () => READING_PASSAGES },
  { id: 'pack-conversations', title: 'Conversation Scenarios Pack', category: 'conversations', version: '1.0.0', itemCount: CONVERSATION_SCENARIOS.length, buildPayload: () => CONVERSATION_SCENARIOS },
];

export function DownloadsPage() {
  const { t } = useTranslation();
  const [storageInfo, setStorageInfo] = useState<{ usage: number; quota: number } | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const installedPacks = useLiveQuery(() => db.downloadPacks.toArray(), []) ?? [];
  const outboxCount = useLiveQuery(() => db.syncOutbox.count(), []) ?? 0;

  useEffect(() => {
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => setStorageInfo({ usage: est.usage ?? 0, quota: est.quota ?? 0 }))
        .catch(() => {});
    }
  }, [installedPacks.length]);

  const installedMap = new Map(installedPacks.map((p) => [p.id, p]));

  const handleInstall = async (pack: AvailablePack) => {
    const payloadJson = JSON.stringify(pack.buildPayload());
    const sizeBytes = new Blob([payloadJson]).size;
    await db.downloadPacks.put({
      id: pack.id,
      title: pack.title,
      category: pack.category,
      sizeBytes,
      itemCount: pack.itemCount,
      version: pack.version,
      installedAt: Date.now(),
      payloadJson,
    });
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    const report = await flushSyncOutbox();
    setSyncing(false);
    setSyncMessage(
      report.skippedReason ?? `${report.synced} / ${report.failed}`,
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('downloads.title')}
        description={t('downloads.subtitle')}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-primary" aria-hidden="true" />
              <CardTitle>{t('downloads.storageTitle')}</CardTitle>
            </div>
            <CardDescription>
              {t('downloads.storageDesc', {
                installed: installedPacks.length,
                total: AVAILABLE_PACKS.length,
              })}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-foreground-secondary">
            {storageInfo ? (
              <p>
                {t('downloads.used')}:{' '}
                <strong className="text-foreground">{formatBytes(storageInfo.usage)}</strong> ·{' '}
                {t('downloads.quota')}:{' '}
                <strong className="text-foreground">{formatBytes(storageInfo.quota)}</strong>
              </p>
            ) : (
              <p>{t('downloads.storageUnavailable')}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{t('downloads.outboxTitle')}</CardTitle>
              <Badge variant={outboxCount > 0 ? 'warning' : 'success'}>
                {t('downloads.pending', { count: outboxCount })}
              </Badge>
            </div>
            <CardDescription>{t('downloads.outboxDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button size="sm" disabled={syncing} onClick={() => void handleSync()}>
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {syncing ? t('downloads.syncing') : t('downloads.syncNow')}
            </Button>
            {syncMessage ? (
              <p className="text-xs text-foreground-secondary">{syncMessage}</p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('downloads.packsTitle')}</CardTitle>
          <CardDescription>{t('downloads.packsDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {AVAILABLE_PACKS.map((pack) => {
            const installed = installedMap.get(pack.id);
            const approxSize = new Blob([JSON.stringify(pack.buildPayload())]).size;
            return (
              <div
                key={pack.id}
                className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">{pack.title}</h3>
                    {installed ? (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        {t('common.downloaded')}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-foreground-muted">
                    {pack.itemCount} {t('common.items')} · v{pack.version} ·{' '}
                    {formatBytes(installed?.sizeBytes ?? approxSize)}
                  </p>
                </div>

                {installed ? (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => void db.downloadPacks.delete(pack.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('common.remove')}
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => void handleInstall(pack)}>
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('common.download')}
                  </Button>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
