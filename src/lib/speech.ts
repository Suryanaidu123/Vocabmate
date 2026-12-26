import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

export const VOICE_PREF_STORAGE_KEY = 'vocabmate.preferred-voice';

export function isSpeechSynthesisSupported(): boolean {
  if (Capacitor.isNativePlatform()) return true;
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
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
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

/**
 * Dual-engine voice playback:
 * - On Android APK: uses native Android TextToSpeech engine (reliable & works offline!).
 * - On Web browser: uses SpeechSynthesis with preferred clear female English voice.
 */
export function speakText(
  text: string,
  lang: 'en-US' | 'te-IN' | 'hi-IN' = 'en-US',
  rate = 0.94,
): boolean {
  const clean = text.trim();
  if (!clean) return false;

  if (Capacitor.isNativePlatform()) {
    void (async () => {
      try {
        await TextToSpeech.stop().catch(() => {});
        await TextToSpeech.speak({
          text: clean,
          lang,
          rate: Math.max(0.5, Math.min(1.5, rate)),
          pitch: 1.04,
          volume: 1.0,
          category: 'ambient',
        });
      } catch {
        // Fallback to Web SpeechSynthesis if native TTS engine is missing on device
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance(clean);
          u.lang = lang;
          u.rate = rate;
          window.speechSynthesis.speak(u);
        }
      }
    })();
    return true;
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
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
  if (Capacitor.isNativePlatform()) {
    void TextToSpeech.stop().catch(() => {});
    return;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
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
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

/**
 * Native Android speech-to-text helper powered by @capacitor-community/speech-recognition.
 * Requests RECORD_AUDIO permission automatically and returns recognized text.
 */
export async function recognizeNativeSpeech(
  lang: 'en-US' | 'te-IN' | 'hi-IN' = 'en-US',
): Promise<{ text?: string; error?: string }> {
  try {
    const avail = await SpeechRecognition.available();
    if (!avail.available) {
      return { error: 'Speech recognition service is unavailable on this Android device.' };
    }
    const perm = await SpeechRecognition.checkPermissions();
    if (perm.speechRecognition !== 'granted') {
      const req = await SpeechRecognition.requestPermissions();
      if (req.speechRecognition !== 'granted') {
        return { error: 'Microphone permission denied. Enable Microphone in Android Settings.' };
      }
    }
    const res = await SpeechRecognition.start({
      language: lang,
      maxResults: 1,
      prompt: 'Speak in English now...',
      partialResults: false,
      popup: true,
    });
    const spoken = res.matches?.[0]?.trim();
    return spoken ? { text: spoken } : { error: 'Did not catch that. Please try again.' };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Microphone error. Please try typing below.',
    };
  }
}

export async function stopNativeSpeech(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await SpeechRecognition.stop().catch(() => {});
}

export function createSpeechRecognizer(
  lang: 'en-US' | 'te-IN' | 'hi-IN' = 'en-US',
): SpeechRecognitionInstanceLike | null {
  if (typeof window === 'undefined') return null;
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
