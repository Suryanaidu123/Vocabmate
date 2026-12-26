export const VOICE_PREF_STORAGE_KEY = 'vocabmate.preferred-voice';

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

const PREFERRED_FEMALE_KEYWORDS = [
  'aria',
  'jenny',
  'neerja',
  'sonia',
  'libby',
  'natasha',
  'ava',
  'emma',
  'google uk english female',
  'google us english',
  'samantha',
  'karen',
  'zira',
  'susan',
  'victoria',
  'moira',
  'tessa',
  'female',
];

const AVOID_MALE_KEYWORDS = [
  'david',
  'mark',
  'george',
  'guy',
  'ryan',
  'daniel',
  'google uk english male',
  'male',
];

function scoreVoice(voice: SpeechSynthesisVoice, targetLang: string): number {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();
  const baseLang = targetLang.toLowerCase().split('-')[0];
  let score = 0;

  if (lang === targetLang.toLowerCase()) score += 40;
  else if (lang.startsWith(baseLang)) score += 25;
  else return -100;

  if (name.includes('natural') || name.includes('online')) score += 35;
  if (name.includes('neural') || name.includes('google')) score += 20;

  const prefIdx = PREFERRED_FEMALE_KEYWORDS.findIndex((k) => name.includes(k));
  if (prefIdx !== -1) score += 50 - prefIdx;

  if (AVOID_MALE_KEYWORDS.some((k) => name.includes(k))) score -= 45;

  return score;
}

export function getAvailableEnglishVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  return voices
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => scoreVoice(b, 'en-US') - scoreVoice(a, 'en-US'));
}

export function getPreferredVoiceName(): string {
  try {
    return window.localStorage.getItem(VOICE_PREF_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setPreferredVoiceName(name: string): void {
  try {
    if (!name) window.localStorage.removeItem(VOICE_PREF_STORAGE_KEY);
    else window.localStorage.setItem(VOICE_PREF_STORAGE_KEY, name);
  } catch {
    // Ignore storage errors
  }
}

function pickBestVoice(lang: 'en-US' | 'te-IN' | 'hi-IN'): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  if (lang.startsWith('en')) {
    const savedName = getPreferredVoiceName();
    if (savedName) {
      const exact = voices.find((v) => v.name === savedName);
      if (exact) return exact;
    }
  }

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -999;
  for (const voice of voices) {
    const s = scoreVoice(voice, lang);
    if (s > bestScore) {
      bestScore = s;
      best = voice;
    }
  }
  return bestScore > -100 ? best : null;
}

export function speakText(
  text: string,
  lang: 'en-US' | 'te-IN' | 'hi-IN' = 'en-US',
  rate = 0.94,
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = Math.max(0.5, Math.min(1.5, rate));
    utterance.pitch = 1.03;
    utterance.volume = 1;

    const voice = pickBestVoice(lang);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function createSpeechRecognizer(
  lang: 'en-US' | 'te-IN' | 'hi-IN' = 'en-US',
): SpeechRecognitionInstanceLike | null {
  if (!isSpeechRecognitionSupported()) return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  return recognition;
}

export function isAudioRecordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}
