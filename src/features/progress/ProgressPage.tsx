import { Flame } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { computeStreak, db } from '@/lib/db';
import { formatRelativeDate } from '@/lib/export';
import {
  buildProgressionState,
  getCurrentLevel,
  getOverallRoadmapStats,
  getSkillProgress,
} from '@/lib/progression';

export function ProgressPage() {
  const { t } = useTranslation();

  const lessonProgress = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
  const examAttempts = useLiveQuery(() => db.examAttempts.toArray(), []) ?? [];
  const practiceAttempts = useLiveQuery(() => db.practiceAttempts.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.dailyActivity.toArray(), []) ?? [];
  const speakingSessions = useLiveQuery(() => db.speakingSessions.toArray(), []) ?? [];
  const personalSentences = useLiveQuery(() => db.personalSentences.toArray(), []) ?? [];

  const totalSpeakingResponses = speakingSessions.reduce(
    (sum, s) => sum + s.userResponseCount,
    0,
  );
  const totalSpokenWords = speakingSessions.reduce((sum, s) => sum + s.totalUserWords, 0);
  const avgWordsPerResponse =
    totalSpeakingResponses > 0
      ? Math.round((totalSpokenWords / totalSpeakingResponses) * 10) / 10
      : 0;

  const state = buildProgressionState(lessonProgress, examAttempts);
  const currentLevel = getCurrentLevel(state);
  const overall = getOverallRoadmapStats(state);
  const skills = getSkillProgress(state);
  const streak = computeStreak(activities);

  // Derive real strengths (80%+) and weak topics (<70%) from lesson & exam history
  const topicBuckets = new Map<string, { sum: number; count: number }>();
  for (const row of lessonProgress) {
    if (row.scorePercent === undefined) continue;
    const prev = topicBuckets.get(row.title) ?? { sum: 0, count: 0 };
    topicBuckets.set(row.title, {
      sum: prev.sum + row.scorePercent,
      count: prev.count + 1,
    });
  }
  for (const att of examAttempts) {
    for (const wt of att.weakTopics) {
      const prev = topicBuckets.get(wt) ?? { sum: 0, count: 0 };
      topicBuckets.set(wt, { sum: prev.sum + 50, count: prev.count + 1 });
    }
  }
  const scoredTopics = Array.from(topicBuckets.entries()).map(([topic, b]) => ({
    topic,
    avg: Math.round(b.sum / b.count),
  }));
  const strengths = scoredTopics.filter((s) => s.avg >= 80).slice(0, 5);
  const weakTopics = scoredTopics.filter((s) => s.avg < 70).slice(0, 5);

  const sortedExams = [...examAttempts].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('progress.title')}
        description={t('progress.subtitle')}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-foreground-muted">{t('progress.currentLevel')}</p>
            <p className="mt-1 text-xl font-semibold text-foreground">
              {currentLevel.code}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-foreground-muted">{t('progress.lessonsCompleted')}</p>
            <p className="mt-1 text-xl font-semibold text-foreground">
              {overall.completedLessons} / {overall.totalLessons}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-foreground-muted">{t('progress.modulesCompleted')}</p>
            <p className="mt-1 text-xl font-semibold text-foreground">
              {overall.completedModules} / {overall.totalModules}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-foreground-muted">{t('progress.consistency')}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xl font-semibold text-foreground">
              <Flame className="h-4 w-4 text-accent" aria-hidden="true" />
              {streak} {t(streak === 1 ? 'common.day' : 'common.days')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Four-Skill Progress */}
      <Card>
        <CardHeader>
          <CardTitle>{t('progress.skillsTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(
            [
              ['speaking', skills.speaking],
              ['listening', skills.listening],
              ['reading', skills.reading],
              ['writing', skills.writing],
            ] as const
          ).map(([key, pct]) => (
            <div key={key} className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-foreground">{t(`progress.${key}`)}</span>
                <span className="text-xs font-semibold text-primary">{pct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Speaking Confidence Activity (Honest metrics — no invented fluency %) */}
      <Card>
        <CardHeader>
          <CardTitle>Speaking Confidence Activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-surface-muted/60 p-3">
              <p className="text-xs text-foreground-muted">Sessions</p>
              <p className="mt-0.5 text-lg font-bold text-foreground">
                {speakingSessions.length}
              </p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 p-3">
              <p className="text-xs text-foreground-muted">Responses</p>
              <p className="mt-0.5 text-lg font-bold text-foreground">
                {totalSpeakingResponses}
              </p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 p-3">
              <p className="text-xs text-foreground-muted">Avg words / reply</p>
              <p className="mt-0.5 text-lg font-bold text-foreground">
                {avgWordsPerResponse}
              </p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 p-3">
              <p className="text-xs text-foreground-muted">Personal entries</p>
              <p className="mt-0.5 text-lg font-bold text-foreground">
                {personalSentences.length}
              </p>
            </div>
          </div>
          <p className="text-xs text-foreground-muted">
            Metrics reflect actual recorded sessions only. VocabMate does not show an invented
            overall fluency percentage.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Exam Scores */}
        <Card>
          <CardHeader>
            <CardTitle>{t('progress.examScoresTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            {sortedExams.length === 0 ? (
              <p className="text-sm text-foreground-muted">{t('progress.noExams')}</p>
            ) : (
              <ul className="divide-y divide-border">
                {sortedExams.map((ex) => (
                  <li
                    key={ex.id}
                    className="flex items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {ex.level} Final Exam
                      </p>
                      <p className="text-xs text-foreground-muted">
                        {ex.correctCount}/{ex.totalQuestions} · {formatRelativeDate(ex.timestamp)}
                      </p>
                    </div>
                    <Badge variant={ex.passed ? 'success' : 'warning'}>
                      {ex.scorePercent}% · {ex.passed ? t('common.passed') : t('common.failed')}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Strengths & Weak Topics */}
        <Card>
          <CardHeader>
            <CardTitle>{t('progress.strengthsTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {strengths.length === 0 && weakTopics.length === 0 && practiceAttempts.length === 0 ? (
              <p className="text-foreground-muted">{t('progress.noData')}</p>
            ) : (
              <>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-success uppercase">
                    {t('progress.strengths')}
                  </p>
                  {strengths.length === 0 ? (
                    <p className="text-xs text-foreground-muted">—</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {strengths.map((s) => (
                        <Badge key={s.topic} variant="success">
                          {s.topic} ({s.avg}%)
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-warning uppercase">
                    {t('progress.weakTopics')}
                  </p>
                  {weakTopics.length === 0 ? (
                    <p className="text-xs text-foreground-muted">—</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {weakTopics.map((w) => (
                        <Badge key={w.topic} variant="warning">
                          {w.topic} ({w.avg}%)
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
