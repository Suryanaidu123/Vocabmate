export interface AiServerEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;
  AI_PROVIDER?: string;
}

export interface AiStatusResponse {
  gemini: boolean;
  openrouter: boolean;
  preferred: 'auto' | 'gemini' | 'openrouter';
  geminiModel: string;
  openRouterModel: string;
}

export interface AiRequestPayload {
  action: 'translate' | 'speak' | 'sentence' | 'explain';
  text: string;
  sourceLang?: string;
  targetLang?: string;
  topic?: string;
  level?: string;
  feedbackMode?: string;
  history?: { role: 'user' | 'coach'; text: string }[];
}

export interface AiSuccessResponse {
  status: 'success';
  provider: 'gemini' | 'openrouter';
  data: Record<string, unknown>;
}

const DEFAULT_GEMINI_MODEL = 'gemini-3-flash-preview';
const DEFAULT_OPENROUTER_MODEL = 'nvidia/nemotron-3.5-lightning:free';

function cleanKey(val?: string): string {
  const trimmed = (val ?? '').trim();
  if (!trimmed || trimmed.startsWith('your-')) return '';
  return trimmed;
}

export function getAiStatus(env: AiServerEnv): AiStatusResponse {
  const prefRaw = (env.AI_PROVIDER ?? 'auto').toLowerCase();
  const preferred: 'auto' | 'gemini' | 'openrouter' =
    prefRaw === 'gemini' || prefRaw === 'openrouter' ? prefRaw : 'auto';
  return {
    gemini: Boolean(cleanKey(env.GEMINI_API_KEY)),
    openrouter: Boolean(cleanKey(env.OPENROUTER_API_KEY)),
    preferred,
    geminiModel: env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    openRouterModel: env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL,
  };
}

function buildPrompts(payload: AiRequestPayload): { system: string; user: string } {
  const baseSystem =
    'You are VocabMate, a warm, accurate English fluency teacher for Telugu and Hindi speakers. Always respond with valid JSON ONLY — no markdown fences, no commentary outside JSON.';

  if (payload.action === 'translate') {
    return {
      system: baseSystem,
      user: `Translate naturally (NOT word-for-word). Understand native scripts, Romanized Telugu, Romanized Hindi, and mixed input.
Source: ${payload.sourceLang ?? 'auto'}
Target: ${payload.targetLang ?? 'en'}
Input: ${payload.text}

Return JSON:
{
  "normalizedText": "normalized input",
  "detectedLanguage": "en | te | hi | te-Latn | hi-Latn | mixed",
  "translatedText": "natural translation",
  "alternativeTranslations": ["alt 1", "alt 2"],
  "contextExplanation": "brief practical context note",
  "formalNote": "polite/formal vs casual note or null"
}`,
    };
  }

  if (payload.action === 'speak') {
    const recent = (payload.history ?? [])
      .slice(-6)
      .map((t) => `${t.role === 'user' ? 'Learner' : 'Coach'}: ${t.text}`)
      .join('\n');
    return {
      system: baseSystem,
      user: `Continue this English speaking practice naturally as a patient, encouraging teacher.
Topic: ${payload.topic ?? 'Daily Life'}
CEFR Level: ${payload.level ?? 'A2'}
Feedback mode: ${payload.feedbackMode ?? 'gentle'}
Recent turns:
${recent || '(start of conversation)'}
Latest learner message: "${payload.text}"

Return JSON:
{
  "reply": "natural 1-2 sentence reply with one engaging follow-up question matching CEFR level",
  "correctedSentence": "corrected version if there is an error, else null",
  "issue": "short name of mistake if any, else null",
  "why": "brief friendly explanation if corrected, else null",
  "moreNatural": "more natural phrasing if helpful, else null",
  "tip": "one short practical speaking tip"
}`,
    };
  }

  return {
    system: baseSystem,
    user: `Help a Telugu/Hindi speaker understand this English sentence or word: "${payload.text}".
Return JSON:
{
  "translatedText": "clear natural English or explanation",
  "contextExplanation": "practical usage, grammar role, and one example"
}`,
  };
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as Record<string, unknown>;
}

async function callGemini(
  apiKey: string,
  model: string,
  system: string,
  user: string,
): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18_000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ parts: [{ text: user }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.25 },
        }),
      },
    );
    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned empty response');
    return extractJsonObject(text);
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenRouter(
  apiKey: string,
  model: string,
  system: string,
  user: string,
): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18_000);
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'X-Title': 'VocabMate',
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        temperature: 0.25,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenRouter HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content;
    if (!text) throw new Error('OpenRouter returned empty response');
    return extractJsonObject(text);
  } finally {
    clearTimeout(timer);
  }
}

export async function runAiRequest(
  env: AiServerEnv,
  payload: AiRequestPayload,
): Promise<AiSuccessResponse> {
  const text = String(payload.text ?? '').trim();
  if (!text || text.length > 2500) {
    throw new Error('Input text must be between 1 and 2500 characters.');
  }

  const status = getAiStatus(env);
  const geminiKey = cleanKey(env.GEMINI_API_KEY);
  const openRouterKey = cleanKey(env.OPENROUTER_API_KEY);

  const providers: ('gemini' | 'openrouter')[] =
    status.preferred === 'openrouter'
      ? ['openrouter', 'gemini']
      : ['gemini', 'openrouter'];

  const active = providers.filter((p) => (p === 'gemini' ? Boolean(geminiKey) : Boolean(openRouterKey)));
  if (active.length === 0) {
    throw new Error('Add GEMINI_API_KEY or OPENROUTER_API_KEY to your .env file and restart the dev server.');
  }

  const { system, user } = buildPrompts(payload);
  const errors: string[] = [];

  for (const provider of active) {
    try {
      const data =
        provider === 'gemini'
          ? await callGemini(geminiKey, status.geminiModel, system, user)
          : await callOpenRouter(openRouterKey, status.openRouterModel, system, user);
      return { status: 'success', provider, data };
    } catch (err) {
      errors.push(`${provider}: ${err instanceof Error ? err.message : 'failed'}`);
    }
  }

  throw new Error(`AI provider error (${errors.join('; ')})`);
}

