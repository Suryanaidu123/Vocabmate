import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  History,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  AnimatedProgressBar,
  AudioWaveBars,
  EASE_PREMIUM,
} from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import {
  db,
  recordActivity,
  type SpeakingSessionRecord,
  type SpeakingTurnRecord,
} from '@/lib/db';
import { formatRelativeDate } from '@/lib/export';
import {
  analyzeSpokenTurn,
  buildTransparentReport,
  type TurnAnalysis,
} from '@/lib/speakingCoach';
import { Capacitor } from '@capacitor/core';
import {
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  recognizeNativeSpeech,
  speakText,
  stopNativeSpeech,
} from '@/lib/speech';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import {
  callLocalAiSpeak,
  fetchLocalAiStatus,
  type LocalAiStatus,
} from '@/services/ai/localAiClient';
import { useAppStore } from '@/stores/useAppStore';

type StudioView = 'setup' | 'live' | 'report' | 'history';
type FeedbackMode = 'gentle' | 'detailed' | 'conversation_only';

interface TopicOption {
  id: string;
  title: string;
  level: string;
  opening: string;
  openingTe: string;
  openingHi: string;
  followUps: string[];
}

const TOPICS: TopicOption[] = [
  {
    id: 'daily',
    title: 'Daily Life',
    level: 'A1–A2',
    opening: 'Hi! Tell me a little about your day — what did you do this morning?',
    openingTe: 'హాయ్! మీ రోజు గురించి కొంచెం చెప్పండి — ఈ ఉదయం మీరు ఏం చేశారు?',
    openingHi: 'हाय! अपने दिन के बारे में थोड़ा बताएँ — आज सुबह आपने क्या किया?',
    followUps: [
      'That sounds nice. What are you planning for this evening?',
      'Do you usually follow the same routine on weekends?',
      'What was the best moment of your week so far?',
    ],
  },
  {
    id: 'college',
    title: 'College & Study',
    level: 'A2',
    opening: 'Hello! Which subject are you studying right now, and how is it going?',
    openingTe: 'హలో! మీరు ఇప్పుడు ఏ సబ్జెక్ట్ చదువుతున్నారు? ఎలా సాగుతోంది?',
    openingHi: 'हेलो! आप अभी कौन-सा विषय पढ़ रहे हैं और पढ़ाई कैसी चल रही है?',
    followUps: [
      'What topic do you find most challenging in that class?',
      'How do you usually prepare before exams?',
      'Do you prefer studying alone or with friends?',
    ],
  },
  {
    id: 'shopping',
    title: 'Shopping',
    level: 'A2',
    opening: 'Welcome to our store! Are you looking for anything specific today?',
    openingTe: 'మా స్టోర్‌కు స్వాగతం! ఈ రోజు మీరు ప్రత్యేకంగా ఏదైనా చూస్తున్నారా?',
    openingHi: 'हमारे स्टोर में स्वागत है! क्या आज आप कुछ खास ढूँढ रहे हैं?',
    followUps: [
      'What size or color would you prefer?',
      'Would you like to compare two similar options?',
      'How would you like to pay — card, UPI, or cash?',
    ],
  },
  {
    id: 'travelling',
    title: 'Travelling',
    level: 'A2–B1',
    opening: 'Where would you love to travel next, and why does that place interest you?',
    openingTe: 'మీరు తర్వాత ఎక్కడికి ప్రయాణించాలనుకుంటున్నారు? ఆ స్థలం మీకు ఎందుకు ఇష్టం?',
    openingHi: 'आप अगली यात्रा कहाँ करना चाहेंगे और वह जगह आपको क्यों पसंद है?',
    followUps: [
      'Do you prefer travelling by train, bus, or flight?',
      'What is one thing you always pack in your bag?',
      'Have you had a memorable trip with family or friends?',
    ],
  },
  {
    id: 'interview',
    title: 'Job Interview',
    level: 'B2',
    opening: 'Thank you for meeting with us today. Could you briefly introduce yourself?',
    openingTe: 'ఈ రోజు మాతో కలిసినందుకు ధన్యవాదాలు. మీ గురించి క్లుప్తంగా పరిచయం చేసుకోగలరా?',
    openingHi: 'आज हमारे साथ जुड़ने के लिए धन्यवाद। क्या आप संक्षेप में अपना परिचय दे सकते हैं?',
    followUps: [
      'Can you share a problem you solved recently and what you learned?',
      'Why does this role fit your career goals?',
      'What is one question you would like to ask our team?',
    ],
  },
  {
    id: 'workplace',
    title: 'Workplace Communication',
    level: 'B1–B2',
    opening: 'Good morning! Do you have a minute for a quick update on your current task?',
    openingTe: 'శుభోదయం! మీ ప్రస్తుత పని గురించి త్వరిత అప్‌డేట్ ఇవ్వడానికి ఒక నిమిషం ఉందా?',
    openingHi: 'सुप्रभात! क्या अपने काम का छोटा अपडेट देने के लिए आपके पास एक मिनट है?',
    followUps: [
      'Are there any blockers or dependencies we should discuss?',
      'When do you expect to share the next draft?',
      'How can I help keep this moving smoothly?',
    ],
  },
];

export function SpeakPage() {
  const { t } = useTranslation();
  const learningLanguage = useAppStore((s) => s.learningLanguage);

  const [view, setView] = useState<StudioView>('setup');
  const [topicId, setTopicId] = useState(TOPICS[0].id);
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>('gentle');
  const [sessionId, setSessionId] = useState('');
  const [turns, setTurns] = useState<SpeakingTurnRecord[]>([]);
  const [analyses, setAnalyses] = useState<TurnAnalysis[]>([]);
  const [draft, setDraft] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<LocalAiStatus | null>(null);

  useEffect(() => {
    void fetchLocalAiStatus().then(setAiStatus);
  }, []);

  const hasEnvAi = Boolean(aiStatus?.gemini || aiStatus?.openrouter);

  const recRef = useRef<ReturnType<typeof createSpeechRecognizer>>(null);
  const sessions =
    useLiveQuery(() => db.speakingSessions.orderBy('updatedAt').reverse().toArray(), []) ?? [];

  const topic = useMemo(() => TOPICS.find((x) => x.id === topicId) ?? TOPICS[0], [topicId]);

  const speakLine = (line: string) => {
    setIsSpeaking(true);
    speakText(line, 'en-US', 0.96);
    window.setTimeout(() => setIsSpeaking(false), 1800);
  };

  const startConversation = () => {
    const id = `spk-${Date.now()}-${topic.id}`;
    const openTurn: SpeakingTurnRecord = {
      id: `open-${Date.now()}`,
      role: 'coach',
      text: topic.opening,
      timestamp: Date.now(),
    };
    setSessionId(id);
    setTurns([openTurn]);
    setAnalyses([]);
    setDraft('');
    setVoiceNote(null);
    setView('live');
    speakLine(topic.opening);
  };

  const toggleMic = () => {
    // Native Android APK speech recognition
    if (Capacitor.isNativePlatform()) {
      if (isListening) {
        void stopNativeSpeech();
        setIsListening(false);
        return;
      }
      setVoiceNote('Listening via Android microphone...');
      setIsListening(true);
      void recognizeNativeSpeech('en-US').then((res) => {
        setIsListening(false);
        if (res.text) {
          setDraft((prev) => (prev ? `${prev} ${res.text}` : res.text!));
          setVoiceNote('Transcript ready — review or edit before sending.');
        } else if (res.error) {
          setVoiceNote(res.error);
        }
      });
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      setVoiceNote(t('lesson.sttUnavailable'));
      return;
    }
    if (isListening) {
      recRef.current?.stop();
      setIsListening(false);
      return;
    }
    const rec = createSpeechRecognizer('en-US');
    if (!rec) {
      setVoiceNote(t('lesson.sttUnavailable'));
      return;
    }
    recRef.current = rec;
    setVoiceNote('Listening... After speaking, review or edit your transcript before sending.');
    setIsListening(true);
    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript ?? '';
      if (spoken) setDraft((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    rec.onerror = (ev) => {
      setIsListening(false);
      setVoiceNote(`Microphone notice: ${ev.error}. You can type your response below.`);
    };
    rec.onend = () => setIsListening(false);
    rec.start();
  };

  const handleSend = async () => {
    const clean = draft.trim();
    if (!clean || isBusy) return;
    setIsBusy(true);
    setDraft('');
    setVoiceNote(null);

    const userTurn: SpeakingTurnRecord = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: Date.now(),
    };
    const analysis = analyzeSpokenTurn(clean, feedbackMode);
    const userCount = turns.filter((x) => x.role === 'user').length;
    let reply = topic.followUps[userCount % topic.followUps.length] ?? 'Tell me more about that!';
    let source: 'local_coach' | 'gemini' | 'openrouter' = 'local_coach';
    let fbCorrected = analysis.corrected;
    let fbIssue = analysis.issue;
    let fbWhy = analysis.why;
    let fbMoreNatural = analysis.naturalAlternative;
    let fbTip = analysis.tip;

    // 1. Prefer direct .env Gemini / OpenRouter via secure server-side /api/ai proxy
    if (hasEnvAi) {
      const envRes = await callLocalAiSpeak({
        text: clean,
        topic: topic.title,
        level: topic.level,
        feedbackMode,
        history: turns.map((tr) => ({ role: tr.role, text: tr.text })),
      });
      if (envRes) {
        reply = envRes.reply;
        source = envRes.provider;
        if (envRes.correctedSentence) fbCorrected = envRes.correctedSentence;
        if (envRes.issue) fbIssue = envRes.issue;
        if (envRes.why) fbWhy = envRes.why;
        if (envRes.moreNatural) fbMoreNatural = envRes.moreNatural;
        if (envRes.tip) fbTip = envRes.tip;
      }
    } else if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.functions.invoke('ai-language', {
          body: {
            action: 'explain',
            text: `Speaking practice topic: ${topic.title} (${topic.level}). Learner said: "${clean}". Reply warmly with one relevant follow-up question.`,
            sourceLang: 'en',
            targetLang: 'en',
          },
        });
        if (!error && data?.translatedText) {
          reply = String(data.translatedText);
          source = data.aiProvider === 'openrouter' ? 'openrouter' : 'gemini';
        }
      } catch {
        // Honest fallback to local studio coach
      }
    }

    const coachTurn: SpeakingTurnRecord = {
      id: `c-${Date.now() + 1}`,
      role: 'coach',
      text: reply,
      timestamp: Date.now() + 1,
      feedback:
        feedbackMode !== 'conversation_only'
          ? {
              correctedSentence: fbCorrected,
              issue: fbIssue,
              why: fbWhy,
              moreNatural: fbMoreNatural,
              tip: fbTip,
              source,
            }
          : undefined,
    };

    const nextTurns = [...turns, userTurn, coachTurn];
    setTurns(nextTurns);
    setAnalyses((prev) => [...prev, analysis]);

    const userTurns = nextTurns.filter((x) => x.role === 'user');
    const totalWords = userTurns.reduce(
      (sum, x) => sum + x.text.trim().split(/\s+/).filter(Boolean).length,
      0,
    );
    const rec: SpeakingSessionRecord = {
      id: sessionId,
      modeId: topic.id,
      modeTitle: topic.title,
      correctionStyle: feedbackMode,
      turns: nextTurns,
      userResponseCount: userTurns.length,
      totalUserWords: totalWords,
      startedAt: nextTurns[0]?.timestamp ?? Date.now(),
      updatedAt: Date.now(),
    };
    await db.speakingSessions.put(rec);
    await recordActivity({ speakingCount: 1, minutesSpent: 1 });
    speakLine(reply);
    setIsBusy(false);
  };

  const report = useMemo(
    () =>
      buildTransparentReport(
        turns.filter((x) => x.role === 'user').map((x) => x.text),
        analyses,
      ),
    [turns, analyses],
  );

  const accuracyPct =
    report.totalTurns > 0 ? Math.round((report.cleanTurns / report.totalTurns) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <PageHeader
        eyebrow="AI Speaking Studio"
        title={t('speak.title')}
        description="Start a focused conversation, speak or edit your transcript naturally, get turn-by-turn feedback, and review your session report."
        actions={
          <Button
            size="sm"
            variant={view === 'history' ? 'primary' : 'outline'}
            onClick={() => setView(view === 'history' ? 'setup' : 'history')}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            History ({sessions.length})
          </Button>
        }
      />

      <AnimatePresence mode="wait">
        {view === 'setup' ? (
          <motion.section
            key="setup"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EASE_PREMIUM }}
            className="space-y-8"
          >
            {/* Topic Picker */}
            <div className="space-y-3">
              <p className="vm-eyebrow">01 · Choose a Conversation Topic</p>
              <div className="grid grid-cols-1 gap-px border border-border-strong bg-border sm:grid-cols-2 lg:grid-cols-3">
                {TOPICS.map((item) => {
                  const selected = topicId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTopicId(item.id)}
                      className={cn(
                        'flex flex-col items-start gap-1.5 p-5 text-left transition-colors cursor-pointer',
                        selected
                          ? 'bg-primary-soft text-foreground'
                          : 'bg-surface text-foreground-secondary hover:bg-surface-muted/60',
                      )}
                    >
                      <span className="font-mono text-[11px] font-medium text-primary">
                        {item.level}
                      </span>
                      <span className="font-display text-lg font-semibold text-foreground">
                        {item.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feedback Mode */}
            <div className="space-y-3">
              <p className="vm-eyebrow">02 · Feedback Style</p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['gentle', 'Gentle feedback'],
                    ['detailed', 'Detailed feedback'],
                    ['conversation_only', 'Conversation-only mode'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFeedbackMode(id)}
                    className={cn(
                      'rounded-md border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer',
                      feedbackMode === id
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border-strong bg-surface text-foreground hover:bg-surface-muted',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Start CTA */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
              <p className="max-w-lg text-xs text-foreground-muted">
                {hasEnvAi
                  ? `Live AI active via .env (${[aiStatus?.gemini ? 'Gemini' : '', aiStatus?.openrouter ? 'OpenRouter' : ''].filter(Boolean).join(' + ')}). Keys stay strictly on the server.`
                  : isSupabaseConfigured
                    ? 'Offline coach mode locally. Paste GEMINI_API_KEY or OPENROUTER_API_KEY in .env for instant live replies.'
                    : 'Offline coach mode: rule-based grammar checks run locally. Paste GEMINI_API_KEY or OPENROUTER_API_KEY in .env for live open-ended replies.'}
              </p>
              <Button size="lg" onClick={startConversation}>
                Start Conversation
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </motion.section>
        ) : view === 'live' ? (
          <motion.section
            key="live"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EASE_PREMIUM }}
            className="border border-border-strong bg-surface"
          >
            {/* Calm Studio Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-full border',
                    isListening
                      ? 'border-danger bg-danger-soft text-danger'
                      : isSpeaking
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border bg-surface-muted text-foreground-muted',
                  )}
                >
                  {isSpeaking ? (
                    <AudioWaveBars active />
                  ) : isListening ? (
                    <Mic className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    {topic.title}
                  </h2>
                  <p className="font-mono text-[11px] text-foreground-muted">
                    {isListening
                      ? 'Listening to your voice...'
                      : isSpeaking
                        ? 'Partner speaking...'
                        : `Ready · ${feedbackMode.replace('_', ' ')}`}
                  </p>
                </div>
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setView('report')}
                disabled={turns.filter((x) => x.role === 'user').length === 0}
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                End Conversation
              </Button>
            </div>

            {learningLanguage === 'te' ? (
              <p lang="te" className="border-b border-border bg-surface-muted/40 px-5 py-2.5 text-xs text-primary sm:px-7">
                {topic.openingTe}
              </p>
            ) : learningLanguage === 'hi' ? (
              <p lang="hi" className="border-b border-border bg-surface-muted/40 px-5 py-2.5 text-xs text-primary sm:px-7">
                {topic.openingHi}
              </p>
            ) : null}

            {/* Clean Dialogue Transcript */}
            <div className="max-h-[440px] space-y-5 overflow-y-auto px-5 py-6 sm:px-7">
              {turns.map((turn, idx) => {
                const prevUser =
                  turn.role === 'coach' && turns[idx - 1]?.role === 'user' ? turns[idx - 1] : null;
                return (
                  <motion.div
                    key={turn.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-2.5"
                  >
                    <div
                      className={cn(
                        'space-y-1',
                        turn.role === 'user' ? 'ps-8 text-right' : 'pe-8',
                      )}
                    >
                      <p className="vm-eyebrow">{turn.role === 'user' ? 'You' : 'Coach'}</p>
                      <p
                        className={cn(
                          'inline-block rounded-md px-4 py-3 text-[0.96rem] leading-relaxed',
                          turn.role === 'user'
                            ? 'bg-primary text-primary-foreground'
                            : 'border border-border bg-surface-muted/50 text-foreground',
                        )}
                      >
                        {turn.text}
                      </p>
                      {turn.role === 'coach' ? (
                        <div>
                          <button
                            type="button"
                            onClick={() => speakLine(turn.text)}
                            className="inline-flex items-center gap-1 text-xs text-foreground-muted hover:text-primary cursor-pointer"
                          >
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Replay audio
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {/* Non-intrusive post-turn feedback */}
                    {turn.feedback &&
                    feedbackMode !== 'conversation_only' &&
                    (turn.feedback.correctedSentence || turn.feedback.issue || turn.feedback.tip) ? (
                      <div className="border-s-2 border-accent bg-accent-soft/55 px-4 py-3 text-sm space-y-1">
                        {prevUser && turn.feedback.correctedSentence ? (
                          <p className="text-foreground">
                            <span className="text-foreground-muted line-through me-2">
                              {prevUser.text}
                            </span>
                            <strong className="text-success">→ {turn.feedback.correctedSentence}</strong>
                          </p>
                        ) : null}
                        {turn.feedback.why ? (
                          <p className="text-xs text-foreground-secondary">{turn.feedback.why}</p>
                        ) : null}
                        {turn.feedback.moreNatural ? (
                          <p className="text-xs text-foreground-secondary">
                            <strong>More natural:</strong> {turn.feedback.moreNatural}
                          </p>
                        ) : null}
                        {turn.feedback.tip ? (
                          <p className="text-xs text-accent">{turn.feedback.tip}</p>
                        ) : null}
                      </div>
                    ) : null}
                  </motion.div>
                );
              })}
            </div>

            {/* Voice + Editable Transcript Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="space-y-2 border-t border-border bg-surface-muted/30 p-4 sm:px-7"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  size="icon"
                  variant={isListening ? 'danger' : 'outline'}
                  aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
                  onClick={toggleMic}
                >
                  {isListening ? (
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Speak or type your reply (editable before sending)..."
                  className="h-11 min-w-0 flex-1 rounded-md border border-border-strong bg-surface px-3.5 text-sm text-foreground sm:px-4"
                />
                <Button type="submit" disabled={!draft.trim() || isBusy}>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send
                </Button>
              </div>
              {voiceNote ? (
                <p className="text-xs text-foreground-muted">{voiceNote}</p>
              ) : null}
            </form>
          </motion.section>
        ) : view === 'report' ? (
          <motion.section
            key="report"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
            className="space-y-7 border border-border-strong bg-surface p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
              <div>
                <p className="vm-eyebrow">Conversation Performance Report</p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-foreground">
                  {topic.title}
                </h2>
              </div>
              <Badge variant="success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Session saved
              </Badge>
            </div>

            {/* Transparent Metrics */}
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <div>
                <p className="vm-eyebrow">Turns Completed</p>
                <p className="mt-1 font-display text-3xl font-semibold text-foreground">
                  {report.totalTurns}
                </p>
              </div>
              <div>
                <p className="vm-eyebrow">Grammar-Clean Turns</p>
                <p className="mt-1 font-display text-3xl font-semibold text-foreground">
                  {report.cleanTurns}/{report.totalTurns}
                </p>
                <div className="mt-2 max-w-[7rem]">
                  <AnimatedProgressBar percent={accuracyPct} colorClass="bg-success" heightClass="h-1.5" />
                </div>
              </div>
              <div>
                <p className="vm-eyebrow">Total Words</p>
                <p className="mt-1 font-display text-3xl font-semibold text-foreground">
                  {report.totalWords}
                </p>
              </div>
              <div>
                <p className="vm-eyebrow">Avg Words / Turn</p>
                <p className="mt-1 font-display text-3xl font-semibold text-foreground">
                  {report.avgWordsPerTurn}
                </p>
              </div>
            </div>

            {/* Main Mistakes & Corrections */}
            <div className="space-y-3 border-t border-border pt-6">
              <p className="vm-eyebrow">Corrections from This Session</p>
              {report.mistakes.length === 0 ? (
                <p className="text-sm text-success">
                  No rule-based grammar issues flagged in your replies.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {report.mistakes.map((m, idx) => (
                    <li key={idx} className="space-y-1 py-3 text-sm">
                      <p className="text-danger line-through">{m.original}</p>
                      <p className="font-semibold text-success">{m.corrected}</p>
                      <p className="text-xs text-foreground-muted">{m.why}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Vocabulary Used & Recommendations */}
            <div className="grid grid-cols-1 gap-6 border-t border-border pt-6 md:grid-cols-2">
              <div className="space-y-2">
                <p className="vm-eyebrow">Unique Vocabulary Used ({report.uniqueVocab.length})</p>
                <div className="flex flex-wrap gap-1.5">
                  {report.uniqueVocab.map((w) => (
                    <Badge key={w} variant="neutral">
                      {w}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <p className="vm-eyebrow">Recommended Revision</p>
                <div className="flex flex-wrap gap-2">
                  {report.recommendedTopics.map((rt) => (
                    <Link
                      key={rt.label}
                      to={rt.to}
                      className="inline-flex h-9 items-center gap-1 rounded-md border border-border-strong px-3 text-xs font-medium text-foreground hover:bg-surface-muted"
                    >
                      {rt.label} →
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <p className="border-t border-border pt-4 text-xs text-foreground-muted">
              Scoring note: Grammar-clean turns are computed transparently from turn-level checks.
              Pronunciation is not scored because browser speech recognition does not provide
              phonetic accuracy evaluation.
            </p>

            <div className="flex flex-wrap gap-3">
              <Button onClick={startConversation}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Practice Again
              </Button>
              <Button variant="outline" onClick={() => setView('setup')}>
                Choose Another Topic
              </Button>
            </div>
          </motion.section>
        ) : (
          <motion.section
            key="history"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {sessions.length === 0 ? (
              <div className="border border-border bg-surface py-14 text-center text-sm text-foreground-muted">
                No speaking sessions saved yet.
              </div>
            ) : (
              <ul className="divide-y divide-border border-y border-border-strong bg-surface">
                {sessions.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                  >
                    <div>
                      <p className="font-display text-lg font-semibold text-foreground">
                        {s.modeTitle}
                      </p>
                      <p className="font-mono text-xs text-foreground-muted">
                        {s.userResponseCount} turns · {s.totalUserWords} words ·{' '}
                        {formatRelativeDate(s.updatedAt)}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete session"
                      onClick={() => void db.speakingSessions.delete(s.id)}
                    >
                      <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
