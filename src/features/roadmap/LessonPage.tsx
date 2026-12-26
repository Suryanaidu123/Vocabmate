import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mic,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { db, enqueueSync, recordActivity } from '@/lib/db';
import {
  buildProgressionState,
  findLessonLocation,
  isLessonUnlocked,
  LESSON_PASS_THRESHOLD,
} from '@/lib/progression';
import {
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  speakText,
} from '@/lib/speech';
import { useAppStore } from '@/stores/useAppStore';
import type { LearningLanguage } from '@/types/app';
import type { RoadmapExercise } from '@/types/roadmap';

function InlineExercise({
  exercise,
  learningLanguage,
  allowHint = true,
  onSelect,
  value,
  showFeedback,
}: {
  exercise: RoadmapExercise;
  learningLanguage: LearningLanguage;
  allowHint?: boolean;
  value: string;
  onSelect: (val: string) => void;
  showFeedback: boolean;
}) {
  const { t } = useTranslation();
  const [hintOpen, setHintOpen] = useState(false);
  const [words, setWords] = useState<string[]>([]);

  const isCorrect =
    value.trim().toLowerCase() === exercise.correctAnswer.trim().toLowerCase();

  return (
    <div className="space-y-3 rounded-lg border border-border bg-background/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-primary uppercase">
          {exercise.skill} · {exercise.topic}
        </span>
        {exercise.audioText ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => speakText(exercise.audioText!, 'en-US', 0.9)}
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            {t('common.listen')}
          </Button>
        ) : null}
      </div>

      {exercise.passage ? (
        <p className="rounded-md bg-surface-muted p-3 text-sm text-foreground">
          {exercise.passage}
        </p>
      ) : null}

      <p className="text-sm font-medium text-foreground">{exercise.prompt}</p>

      {exercise.type === 'word_order' && exercise.wordsToOrder ? (
        <div className="space-y-2">
          <div className="min-h-10 rounded-md border border-border bg-surface p-2.5 text-sm font-medium text-foreground">
            {words.length === 0 ? (
              <span className="text-foreground-muted">{t('practice.arrangePrompt')}</span>
            ) : (
              words.join(' ')
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {exercise.wordsToOrder.map((w, idx) => (
              <button
                key={`${w}-${idx}`}
                type="button"
                disabled={showFeedback || words.includes(w)}
                onClick={() => {
                  const next = [...words, w];
                  setWords(next);
                  onSelect(next.join(' '));
                }}
                className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
              >
                {w}
              </button>
            ))}
            {!showFeedback && words.length > 0 ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setWords([]);
                  onSelect('');
                }}
              >
                {t('common.reset')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : exercise.options ? (
        <div className="space-y-1.5">
          {exercise.options.map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={showFeedback}
              onClick={() => onSelect(opt)}
              className={`w-full rounded-md border px-3.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                value === opt
                  ? 'border-primary bg-primary-soft text-foreground font-medium'
                  : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      ) : null}

      {allowHint && !showFeedback ? (
        <div>
          <Button size="sm" variant="ghost" onClick={() => setHintOpen((v) => !v)}>
            {hintOpen ? t('common.hideHint') : t('common.showHint')}
          </Button>
          {hintOpen ? (
            <p className="mt-1 rounded-md bg-surface-muted p-2.5 text-xs text-foreground-secondary">
              {exercise.explanation[learningLanguage]}
            </p>
          ) : null}
        </div>
      ) : null}

      {showFeedback ? (
        <div
          className={`space-y-1 rounded-md border p-3 text-xs ${
            isCorrect
              ? 'border-success/30 bg-success-soft text-foreground'
              : 'border-danger/30 bg-danger-soft text-foreground'
          }`}
        >
          <p className="flex items-center gap-1.5 font-semibold">
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                {t('common.correct')}
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 text-danger" aria-hidden="true" />
                {t('common.incorrect')} {exercise.correctAnswer}
              </>
            )}
          </p>
          <p lang={learningLanguage} className="text-foreground-secondary">
            {exercise.explanation[learningLanguage]}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const learningLanguage = useAppStore((s) => s.learningLanguage);
  const updateLearningPrefs = useAppStore((s) => s.updateLearningPrefs);

  const lessonProgress = useLiveQuery(() => db.lessonProgress.toArray(), []) ?? [];
  const examAttempts = useLiveQuery(() => db.examAttempts.toArray(), []) ?? [];

  const [guidedVal, setGuidedVal] = useState('');
  const [guidedChecked, setGuidedChecked] = useState(false);
  const [indepVals, setIndepVals] = useState<Record<string, string>>({});
  const [indepChecked, setIndepChecked] = useState(false);
  const [assessVals, setAssessVals] = useState<Record<string, string>>({});
  const [assessResult, setAssessResult] = useState<{ score: number; passed: boolean } | null>(null);
  const [sttText, setSttText] = useState('');
  const [sttActive, setSttActive] = useState(false);

  const location = lessonId ? findLessonLocation(lessonId) : null;
  if (!location) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <CardContent className="py-10 space-y-4">
          <p className="text-sm text-foreground-muted">{t('app.notFoundDescription')}</p>
          <Link to="/roadmap" className="text-sm font-medium text-primary hover:underline">
            {t('common.backToRoadmap')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const { level, module, moduleIndex, lesson, lessonIndex } = location;
  const state = buildProgressionState(lessonProgress, examAttempts);
  const unlocked = isLessonUnlocked(level, moduleIndex, lessonIndex, state);

  if (!unlocked) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardContent className="space-y-4 py-12">
          <Lock className="mx-auto h-8 w-8 text-foreground-muted" aria-hidden="true" />
          <h1 className="text-lg font-semibold text-foreground">
            {t('lesson.lockedTitle')}
          </h1>
          <p className="text-sm text-foreground-muted">
            {t('lesson.lockedDescription')}
          </p>
          <Link
            to="/roadmap"
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            {t('common.backToRoadmap')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const allAssessAnswered = lesson.assessment.every((q) => Boolean(assessVals[q.id]));

  const handleSubmitAssessment = async () => {
    const correctCount = lesson.assessment.filter(
      (q) =>
        (assessVals[q.id] ?? '').trim().toLowerCase() ===
        q.correctAnswer.trim().toLowerCase(),
    ).length;
    const score = Math.round((correctCount / lesson.assessment.length) * 100);
    const passed = score >= LESSON_PASS_THRESHOLD;

    const existing = await db.lessonProgress.get(lesson.id);
    const record = {
      lessonId: lesson.id,
      level: level.code,
      title: lesson.title,
      completed: Boolean(existing?.completed) || passed,
      scorePercent: Math.max(existing?.scorePercent ?? 0, score),
      attempts: (existing?.attempts ?? 0) + 1,
      lastStudiedAt: Date.now(),
    };
    await db.lessonProgress.put(record);
    if (!existing?.completed && passed) {
      await recordActivity({ lessonsCompleted: 1 });
    }
    await enqueueSync({
      entityType: 'lesson_progress',
      entityId: lesson.id,
      operation: 'upsert',
      payload: record,
    });
    setAssessResult({ score, passed });
  };

  const handleSpeakPrompt = () => {
    const rec = createSpeechRecognizer('en-US');
    if (!rec) return;
    setSttActive(true);
    setSttText('');
    rec.onresult = (ev) => {
      setSttText(ev.results[0]?.[0]?.transcript ?? '');
      void recordActivity({ speakingCount: 1 });
    };
    rec.onerror = () => setSttActive(false);
    rec.onend = () => setSttActive(false);
    rec.start();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/roadmap"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('common.backToRoadmap')}
        </Link>

        {/* Independent Explanation Language toggle */}
        <label className="flex items-center gap-2 text-xs text-foreground-muted">
          <span>{t('lesson.explanationLang')}:</span>
          <select
            value={learningLanguage}
            onChange={(e) =>
              updateLearningPrefs({
                learningLanguage: e.target.value as LearningLanguage,
              })
            }
            className="h-8 rounded-md border border-border bg-surface px-2 text-xs font-medium text-foreground"
          >
            <option value="en">{t('common.english')}</option>
            <option value="te">{t('common.telugu')}</option>
            <option value="hi">{t('common.hindi')}</option>
          </select>
        </label>
      </div>

      <PageHeader
        title={lesson.title}
        description={`${level.code} · ${module.title} · ${lesson.durationMinutes} ${t('common.min')}`}
        badge={lesson.skills.join(' · ')}
      />

      {/* 1. Objective */}
      <Card>
        <CardHeader>
          <CardTitle>{t('lesson.stepObjective')}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-foreground">{lesson.objective}</CardContent>
      </Card>

      {/* 2 & 3. Explanation */}
      <Card>
        <CardHeader>
          <CardTitle>{t('lesson.stepExplanation')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {learningLanguage !== 'en' ? (
            <div className="rounded-md border border-primary-border bg-primary-soft p-4">
              <p lang={learningLanguage} className="text-foreground">
                {lesson.explanation[learningLanguage]}
              </p>
            </div>
          ) : null}
          <div className="rounded-md bg-surface-muted p-4">
            <p className="text-xs font-semibold text-foreground-muted">
              {t('lesson.stepEnglish')}
            </p>
            <p className="mt-1 text-foreground">{lesson.explanation.en}</p>
          </div>
        </CardContent>
      </Card>

      {/* 4. Examples */}
      <Card>
        <CardHeader>
          <CardTitle>{t('lesson.stepExamples')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {lesson.examples.map((ex, i) => (
            <div key={i} className="space-y-1 rounded-md border border-border p-3.5 text-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-foreground">{ex.en}</p>
                <button
                  type="button"
                  aria-label={t('common.listen')}
                  onClick={() => speakText(ex.en, 'en-US')}
                  className="text-foreground-muted hover:text-primary cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {learningLanguage === 'te' ? (
                <p lang="te" className="text-xs text-foreground-secondary">
                  {ex.te}
                </p>
              ) : null}
              {learningLanguage === 'hi' ? (
                <p lang="hi" className="text-xs text-foreground-secondary">
                  {ex.hi}
                </p>
              ) : null}
              {ex.note ? (
                <p className="text-[11px] text-primary">{ex.note}</p>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 5 & 6. Real-life usage & Common mistakes + Vocabulary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('lesson.stepUsage')}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-foreground-secondary">
            {lesson.realLifeUsage}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('lesson.stepMistakes')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {lesson.commonMistakes.map((m, i) => (
              <div key={i} className="space-y-0.5 rounded-md bg-surface-muted p-3">
                <p className="text-danger">✗ {m.wrong}</p>
                <p className="font-medium text-success">✓ {m.correct}</p>
                <p className="text-xs text-foreground-muted">{m.note}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Contextual vocabulary */}
      {lesson.contextVocabulary.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('lesson.stepVocab')}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {lesson.contextVocabulary.map((v) => (
              <div
                key={v.word}
                className="flex items-start justify-between gap-2 rounded-md border border-border p-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-foreground">{v.word}</p>
                  <p className="text-xs text-foreground-secondary">{v.meaning}</p>
                  {learningLanguage === 'te' ? (
                    <p lang="te" className="text-xs text-primary">{v.te}</p>
                  ) : null}
                  {learningLanguage === 'hi' ? (
                    <p lang="hi" className="text-xs text-primary">{v.hi}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label={t('lesson.lookupWord')}
                  onClick={() => speakText(v.word, 'en-US')}
                  className="text-foreground-muted hover:text-primary cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Integrated Speaking Practice */}
      {lesson.speakingPrompt ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('lesson.stepSpeaking')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="rounded-md bg-surface-muted p-3 text-sm font-medium text-foreground">
              “{lesson.speakingPrompt}”
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => speakText(lesson.speakingPrompt!, 'en-US', 0.9)}
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('common.listen')}
              </Button>
              <Button
                size="sm"
                disabled={!isSpeechRecognitionSupported() || sttActive}
                onClick={handleSpeakPrompt}
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                {sttActive ? t('common.listening') : t('common.speak')}
              </Button>
            </div>
            {!isSpeechRecognitionSupported() ? (
              <p className="text-xs text-foreground-muted">{t('lesson.sttUnavailable')}</p>
            ) : null}
            {sttText ? (
              <p className="text-xs text-foreground-secondary">
                {t('lesson.recognized')}: <strong>{sttText}</strong>
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* 7. Guided Practice */}
      <Card>
        <CardHeader>
          <CardTitle>{t('lesson.stepGuided')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <InlineExercise
            exercise={lesson.guidedPractice}
            learningLanguage={learningLanguage}
            value={guidedVal}
            onSelect={setGuidedVal}
            showFeedback={guidedChecked}
          />
          {!guidedChecked ? (
            <Button
              size="sm"
              disabled={!guidedVal}
              onClick={() => setGuidedChecked(true)}
            >
              {t('common.checkAnswer')}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {/* 8. Independent Exercises */}
      <Card>
        <CardHeader>
          <CardTitle>{t('lesson.stepIndependent')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {lesson.independentExercises.map((ex) => (
            <InlineExercise
              key={ex.id}
              exercise={ex}
              learningLanguage={learningLanguage}
              allowHint={false}
              value={indepVals[ex.id] ?? ''}
              onSelect={(val) => setIndepVals((prev) => ({ ...prev, [ex.id]: val }))}
              showFeedback={indepChecked}
            />
          ))}
          {!indepChecked ? (
            <Button
              size="sm"
              disabled={lesson.independentExercises.some((e) => !indepVals[e.id])}
              onClick={() => setIndepChecked(true)}
            >
              {t('common.checkAnswer')}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {/* 9. Lesson Completion Assessment */}
      <Card className="border-primary-border">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{t('lesson.stepAssessment')}</CardTitle>
            <Badge variant="primary">70%+</Badge>
          </div>
          <p className="text-xs text-foreground-muted">{t('lesson.assessmentRule')}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {lesson.assessment.map((ex) => (
            <InlineExercise
              key={ex.id}
              exercise={ex}
              learningLanguage={learningLanguage}
              allowHint={false}
              value={assessVals[ex.id] ?? ''}
              onSelect={(val) => setAssessVals((prev) => ({ ...prev, [ex.id]: val }))}
              showFeedback={assessResult !== null}
            />
          ))}

          {assessResult ? (
            <div
              className={`space-y-3 rounded-lg border p-4 text-sm ${
                assessResult.passed
                  ? 'border-success/30 bg-success-soft text-foreground'
                  : 'border-warning/40 bg-warning-soft text-foreground'
              }`}
            >
              <p className="font-semibold">
                {assessResult.passed
                  ? t('lesson.passedBanner', { score: assessResult.score })
                  : t('lesson.failedBanner', { score: assessResult.score })}
              </p>
              <div className="flex flex-wrap gap-2">
                {assessResult.passed ? (
                  <Button size="sm" onClick={() => navigate('/roadmap')}>
                    {t('common.backToRoadmap')}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAssessVals({});
                      setAssessResult(null);
                    }}
                  >
                    {t('common.retry')}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <Button
              disabled={!allAssessAnswered}
              onClick={() => void handleSubmitAssessment()}
            >
              {t('common.finish')}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

