export interface LocalAiStatus {
  gemini: boolean;
  openrouter: boolean;
  preferred: 'auto' | 'gemini' | 'openrouter';
  geminiModel: string;
  openRouterModel: string;
}

export interface LocalAiSpeakResult {
  provider: 'gemini' | 'openrouter';
  reply: string;
  correctedSentence?: string;
  issue?: string;
  why?: string;
  moreNatural?: string;
  tip?: string;
}

export interface LocalAiTranslateResult {
  provider: 'gemini' | 'openrouter';
  normalizedText?: string;
  detectedLanguage?: string;
  translatedText: string;
  alternativeTranslations: string[];
  contextExplanation?: string;
  formalNote?: string;
}

export async function fetchLocalAiStatus(): Promise<LocalAiStatus | null> {
  try {
    const res = await fetch('/api/ai', { method: 'GET' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as LocalAiStatus;
  } catch {
    return null;
  }
}

export async function callLocalAiSpeak(payload: {
  text: string;
  topic: string;
  level: string;
  feedbackMode: string;
  history: { role: 'user' | 'coach'; text: string }[];
}): Promise<LocalAiSpeakResult | null> {
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'speak', ...payload }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      status?: string;
      provider?: 'gemini' | 'openrouter';
      data?: Record<string, unknown>;
    };
    if (json.status !== 'success' || !json.data?.reply || !json.provider) return null;
    return {
      provider: json.provider,
      reply: String(json.data.reply),
      correctedSentence: json.data.correctedSentence ? String(json.data.correctedSentence) : undefined,
      issue: json.data.issue ? String(json.data.issue) : undefined,
      why: json.data.why ? String(json.data.why) : undefined,
      moreNatural: json.data.moreNatural ? String(json.data.moreNatural) : undefined,
      tip: json.data.tip ? String(json.data.tip) : undefined,
    };
  } catch {
    return null;
  }
}

export async function callLocalAiTranslate(payload: {
  text: string;
  sourceLang: string;
  targetLang: string;
}): Promise<LocalAiTranslateResult | null> {
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'translate', ...payload }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      status?: string;
      provider?: 'gemini' | 'openrouter';
      data?: Record<string, unknown>;
    };
    if (json.status !== 'success' || !json.data?.translatedText || !json.provider) return null;
    return {
      provider: json.provider,
      normalizedText: json.data.normalizedText ? String(json.data.normalizedText) : undefined,
      detectedLanguage: json.data.detectedLanguage ? String(json.data.detectedLanguage) : undefined,
      translatedText: String(json.data.translatedText),
      alternativeTranslations: Array.isArray(json.data.alternativeTranslations)
        ? json.data.alternativeTranslations.map(String)
        : [],
      contextExplanation: json.data.contextExplanation ? String(json.data.contextExplanation) : undefined,
      formalNote: json.data.formalNote ? String(json.data.formalNote) : undefined,
    };
  } catch {
    return null;
  }
}

