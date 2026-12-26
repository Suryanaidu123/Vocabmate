// Supabase Edge Function: ai-language
// Replaceable server-side AI provider abstraction supporting:
//   1. Google Gemini API (GEMINI_API_KEY)
//   2. OpenRouter API (OPENROUTER_API_KEY)
// Provider order controlled by AI_PROVIDER = "auto" | "gemini" | "openrouter"
// with automatic fallback when the primary provider fails or is unconfigured.
// NEVER expose GEMINI_API_KEY or OPENROUTER_API_KEY to client bundles.

const ALLOWED_ACTIONS = new Set([
  'translate',
  'transliterate',
  'daily_words',
  'writing_feedback',
  'explain',
  'wrong_answer_explanation',
]);
const MAX_TEXT_LENGTH = 2000;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface AIProviderResult {
  provider: 'gemini' | 'openrouter';
  content: string;
}

interface AIProvider {
  name: 'gemini' | 'openrouter';
  isConfigured: () => boolean;
  generateJson: (systemPrompt: string, userPrompt: string) => Promise<string>;
}

const requestBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxPerMinute = 30): boolean {
  const now = Date.now();
  const bucket = requestBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    requestBuckets.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= maxPerMinute) return false;
  bucket.count += 1;
  return true;
}

const geminiProvider: AIProvider = {
  name: 'gemini',
  isConfigured: () => Boolean(Deno.env.get('GEMINI_API_KEY')),
  async generateJson(systemPrompt, userPrompt) {
    const apiKey = Deno.env.get('GEMINI_API_KEY')!;
    const model = Deno.env.get('GEMINI_MODEL') ?? 'gemini-2.0-flash';
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: [{ text: userPrompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      },
    );
    if (!response.ok) {
      throw new Error(`Gemini returned HTTP ${response.status}`);
    }
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned empty content');
    return text;
  },
};

const openRouterProvider: AIProvider = {
  name: 'openrouter',
  isConfigured: () => Boolean(Deno.env.get('OPENROUTER_API_KEY')),
  async generateJson(systemPrompt, userPrompt) {
    const apiKey = Deno.env.get('OPENROUTER_API_KEY')!;
    const model = Deno.env.get('OPENROUTER_MODEL') ?? 'google/gemini-2.0-flash-001';
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'X-Title': 'VocabMate',
      },
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!response.ok) {
      throw new Error(`OpenRouter returned HTTP ${response.status}`);
    }
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('OpenRouter returned empty content');
    return text;
  },
};

async function runWithFallback(
  systemPrompt: string,
  userPrompt: string,
): Promise<AIProviderResult> {
  const preferred = (Deno.env.get('AI_PROVIDER') ?? 'auto').toLowerCase();
  const order: AIProvider[] =
    preferred === 'openrouter'
      ? [openRouterProvider, geminiProvider]
      : preferred === 'gemini'
        ? [geminiProvider, openRouterProvider]
        : [geminiProvider, openRouterProvider];

  const configured = order.filter((p) => p.isConfigured());
  if (configured.length === 0) {
    throw new Error(
      'No AI provider configured. Set GEMINI_API_KEY or OPENROUTER_API_KEY in Supabase secrets.',
    );
  }

  const errors: string[] = [];
  for (const provider of configured) {
    try {
      const content = await provider.generateJson(systemPrompt, userPrompt);
      // Validate strict JSON before returning
      JSON.parse(content);
      return { provider: provider.name, content };
    } catch (err) {
      errors.push(`${provider.name}: ${err instanceof Error ? err.message : 'failed'}`);
    }
  }
  throw new Error(`All configured AI providers failed (${errors.join('; ')})`);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  const clientIp = req.headers.get('x-forwarded-for') ?? 'unknown';
  if (!checkRateLimit(clientIp)) {
    return new Response(JSON.stringify({ error: 'Rate limit exceeded. Try again shortly.' }), {
      status: 429,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const action = String(body?.action ?? '');
    const text = String(body?.text ?? '').trim();

    if (!ALLOWED_ACTIONS.has(action)) {
      return new Response(JSON.stringify({ error: 'Unsupported action' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    if (action !== 'daily_words' && (!text || text.length > MAX_TEXT_LENGTH)) {
      return new Response(
        JSON.stringify({ error: `Text must be 1–${MAX_TEXT_LENGTH} characters.` }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    const systemPrompt =
      'You are VocabMate, a practical English teacher for Telugu and Hindi speakers. Always respond with strict valid JSON only. Never invent dictionary facts.';

    const userPrompt =
      action === 'daily_words'
        ? `Generate 5 practical everyday English words excluding: ${JSON.stringify(body?.excludeWords ?? [])}. Return JSON { "words": [{ "word", "phonetic", "partOfSpeech", "simpleDefinition", "teMeaning", "hiMeaning", "synonyms", "antonyms", "examples": [{"en","te","hi"}], "whereToUse": [], "whenToUse", "conversation": [{"speaker","en","te","hi"}], "collocations": [], "commonMistakes": [{"wrong","correct","note"}] }] }.`
        : `Action: ${action}
Input: ${text}
Source: ${body?.sourceLang ?? 'auto'} -> Target: ${body?.targetLang ?? 'en'}
Detected hint: ${body?.detectedLanguage ?? 'unknown'}
Return JSON with: normalizedText, detectedLanguage, transliterationOutput, translatedText, alternativeTranslations, contextExplanation, formalNote, examples ([{ en, te, hi }]).`;

    const result = await runWithFallback(systemPrompt, userPrompt);
    const parsed = JSON.parse(result.content);

    return new Response(
      JSON.stringify({ ...parsed, aiProvider: result.provider, status: 'success' }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'AI provider failure',
        status: 'error',
      }),
      { status: 502, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  }
});
