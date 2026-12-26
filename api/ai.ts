import { getAiStatus, runAiRequest, type AiRequestPayload } from '../server/aiHandler.js';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  end: (body?: string) => void;
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const env = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    OPENROUTER_MODEL: process.env.OPENROUTER_MODEL,
    AI_PROVIDER: process.env.AI_PROVIDER,
  };

  if (req.method === 'GET') {
    res.status(200).json(getAiStatus(env));
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ status: 'error', error: 'Method not allowed' });
    return;
  }

  try {
    const raw =
      typeof req.body === 'string'
        ? (JSON.parse(req.body || '{}') as AiRequestPayload)
        : ((req.body ?? {}) as AiRequestPayload);
    const out = await runAiRequest(env, raw);
    res.status(200).json(out);
  } catch (err) {
    res.status(502).json({
      status: 'error',
      error: err instanceof Error ? err.message : 'AI request failed',
    });
  }
}

