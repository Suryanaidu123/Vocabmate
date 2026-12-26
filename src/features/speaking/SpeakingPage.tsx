import { useRef, useState } from 'react';
import { Mic, Square, Volume2 } from 'lucide-react';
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
import { CONVERSATION_SCENARIOS, SPEAKING_SOUND_GUIDES } from '@/data/skills';
import { recordActivity } from '@/lib/db';
import {
  createSpeechRecognizer,
  isAudioRecordingSupported,
  isSpeechRecognitionSupported,
  speakText,
} from '@/lib/speech';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

export function SpeakingPage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [tab, setTab] = useState<'practice' | 'conversations' | 'sounds'>('practice');
  const [customPhrase, setCustomPhrase] = useState(
    'Good morning! I want to learn English step by step.',
  );
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [sttError, setSttError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState(CONVERSATION_SCENARIOS[0].id);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const sttSupported = isSpeechRecognitionSupported();
  const recSupported = isAudioRecordingSupported();
  const scenario =
    CONVERSATION_SCENARIOS.find((s) => s.id === activeScenarioId) ??
    CONVERSATION_SCENARIOS[0];

  const handleStartStt = () => {
    setSttError(null);
    const recognizer = createSpeechRecognizer('en-US');
    if (!recognizer) {
      setSttError(t('skills.sttUnavailable'));
      return;
    }
    setListening(true);
    setTranscript('');
    recognizer.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript ?? '';
      setTranscript(text);
      void recordActivity({ speakingCount: 1 });
    };
    recognizer.onerror = (event) => {
      setSttError(event.error);
      setListening(false);
    };
    recognizer.onend = () => setListening(false);
    recognizer.start();
  };

  const handleToggleRecording = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((tr) => tr.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      void recordActivity({ speakingCount: 1 });
    } catch {
      setSttError(t('skills.sttUnavailable'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('skills.speakingTitle')}
        description={t('skills.speakingSubtitle')}
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['practice', t('skills.tabPractice')],
            ['conversations', `${t('skills.tabConversations')} (${CONVERSATION_SCENARIOS.length})`],
            ['sounds', t('skills.tabSounds')],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'rounded-md border px-3.5 py-1.5 text-sm font-medium cursor-pointer',
              tab === id
                ? 'border-primary bg-primary-soft text-primary'
                : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'practice' ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('skills.tabPractice')}</CardTitle>
            <CardDescription>{t('skills.sttNote')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <textarea
              rows={3}
              value={customPhrase}
              onChange={(e) => setCustomPhrase(e.target.value)}
              className="w-full rounded-md border border-border bg-background p-3 text-sm text-foreground"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => speakText(customPhrase, 'en-US', 1)}
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('skills.playNormal')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => speakText(customPhrase, 'en-US', 0.72)}
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('skills.playSlow')}
              </Button>
              <Button
                size="sm"
                disabled={!sttSupported || listening}
                onClick={handleStartStt}
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                {listening ? t('skills.listening') : t('skills.speakBtn')}
              </Button>
              {recSupported ? (
                <Button
                  size="sm"
                  variant={recording ? 'danger' : 'secondary'}
                  onClick={() => void handleToggleRecording()}
                >
                  {recording ? (
                    <>
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('skills.stopRecord')}
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('skills.selfRecord')}
                    </>
                  )}
                </Button>
              ) : null}
            </div>

            {!sttSupported ? (
              <p className="text-xs text-foreground-muted">{t('skills.sttUnavailable')}</p>
            ) : null}
            {sttError ? (
              <p className="rounded-md bg-danger-soft p-3 text-xs text-danger">{sttError}</p>
            ) : null}
            {transcript ? (
              <div className="rounded-md bg-surface-muted p-3 text-sm">
                <p className="text-xs text-foreground-muted">{t('skills.recognizedText')}</p>
                <p className="mt-1 font-medium text-foreground">{transcript}</p>
              </div>
            ) : null}
            {audioUrl ? (
              <div className="space-y-1">
                <p className="text-xs text-foreground-muted">{t('skills.yourRecording')}</p>
                <audio controls src={audioUrl} className="w-full" />
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {tab === 'conversations' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {CONVERSATION_SCENARIOS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveScenarioId(s.id)}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer',
                  s.id === scenario.id
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-border bg-surface text-foreground-secondary hover:bg-surface-muted',
                )}
              >
                {s.title} ({s.level})
              </button>
            ))}
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{scenario.title}</CardTitle>
                <Badge variant="accent">{scenario.level}</Badge>
              </div>
              <CardDescription>
                {scenario.context}
                {learningLanguage === 'te' ? (
                  <span lang="te"> · {scenario.teContext}</span>
                ) : null}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {scenario.turns.map((turn, idx) => (
                <div
                  key={idx}
                  className="space-y-1 rounded-md border border-border p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-primary">
                        {turn.speaker}
                      </span>
                      <p className="text-sm font-medium text-foreground">{turn.en}</p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      aria-label={t('common.listen')}
                      onClick={() => speakText(turn.en, 'en-US')}
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                  {learningLanguage === 'te' ? (
                    <p lang="te" className="text-xs text-foreground-secondary">
                      {turn.te}
                    </p>
                  ) : null}
                  {learningLanguage === 'hi' ? (
                    <p lang="hi" className="text-xs text-foreground-secondary">
                      {turn.hi}
                    </p>
                  ) : null}
                  {turn.pronunciation ? (
                    <p className="text-[11px] text-foreground-muted">
                      {t('skills.pronunciationGuide')}: {turn.pronunciation}
                    </p>
                  ) : null}
                  {turn.alternatives?.length ? (
                    <p className="text-[11px] text-accent">
                      {t('skills.alternative')}: {turn.alternatives.join(' / ')}
                    </p>
                  ) : null}
                </div>
              ))}

              <div className="rounded-md bg-surface-muted p-3">
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-foreground-muted uppercase">
                  {t('common.keyVocabulary')}
                </p>
                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  {scenario.vocabulary.map((v, i) => (
                    <div key={i}>
                      <span className="font-semibold text-foreground">{v.en}</span>
                      {learningLanguage === 'te' ? (
                        <span lang="te" className="text-foreground-secondary">
                          {' '}— {v.te}
                        </span>
                      ) : null}
                      {learningLanguage === 'hi' ? (
                        <span lang="hi" className="text-foreground-secondary">
                          {' '}— {v.hi}
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === 'sounds' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {SPEAKING_SOUND_GUIDES.map((guide) => (
            <Card key={guide.id}>
              <CardHeader>
                <CardTitle>{guide.sound}</CardTitle>
                <CardDescription>{guide.examples.join(' · ')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {learningLanguage === 'te' ? (
                  <p lang="te" className="text-foreground-secondary">
                    {guide.teGuide}
                  </p>
                ) : learningLanguage === 'hi' ? (
                  <p lang="hi" className="text-foreground-secondary">
                    {guide.hiGuide}
                  </p>
                ) : null}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => speakText(guide.examples.join(', '), 'en-US', 0.8)}
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('skills.hearExamples')}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
