// Supabase Edge Function: ai-key-vault
// Secure server-side Bring-Your-Own-Key (BYOK) vault for Google Gemini & OpenRouter.
//
// Security guarantees:
//   - Requires a valid authenticated user JWT (verified via Supabase Auth).
//   - Encrypts keys at rest with Web Crypto AES-256-GCM using BYOK_ENCRYPTION_KEY (32-byte base64).
//   - NEVER returns plaintext API keys or ciphertext to clients (masked hint only).
//   - NEVER logs raw API keys or Authorization headers.
//   - Direct client DB access to public.user_ai_keys is blocked by RLS + REVOKE.
//   - Never silently switches providers or bills another account.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type Provider = 'gemini' | 'openrouter';

const ALLOWED_PROVIDERS = new Set<Provider>(['gemini', 'openrouter']);
const DEFAULT_MODELS: Record<Provider, string> = {
  gemini: 'gemini-2.0-flash',
  openrouter: 'google/gemini-2.0-flash-001',
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getAesKey(): Promise<CryptoKey> {
  const rawB64 = Deno.env.get('BYOK_ENCRYPTION_KEY');
  if (!rawB64) {
    throw new Error('BYOK_ENCRYPTION_KEY secret is not configured on the server.');
  }
  const keyBytes = base64ToBytes(rawB64);
  if (keyBytes.byteLength !== 32) {
    throw new Error('BYOK_ENCRYPTION_KEY must be a base64-encoded 32-byte key.');
  }
  return crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

async function encryptSecret(plaintext: string): Promise<{ ciphertextB64: string; ivB64: string }> {
  const key = await getAesKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return {
    ciphertextB64: bytesToBase64(new Uint8Array(cipher)),
    ivB64: bytesToBase64(iv),
  };
}

async function decryptSecret(ciphertextB64: string, ivB64: string): Promise<string> {
  const key = await getAesKey();
  const iv = base64ToBytes(ivB64);
  const cipher = base64ToBytes(ciphertextB64);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plain);
}

function maskKeyHint(rawKey: string): string {
  const trimmed = rawKey.trim();
  const tail = trimmed.length >= 4 ? trimmed.slice(-4) : trimmed.slice(-2);
  return `••••${tail}`;
}

async function probeProvider(
  provider: Provider,
  apiKey: string,
  model: string,
): Promise<{ ok: boolean; message: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    if (provider === 'gemini') {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'Reply with OK' }] }],
            generationConfig: { maxOutputTokens: 4 },
          }),
        },
      );
      if (!res.ok) return { ok: false, message: `Gemini returned HTTP ${res.status}.` };
      return { ok: true, message: 'Gemini key verified successfully.' };
    }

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
        max_tokens: 4,
        messages: [{ role: 'user', content: 'Reply with OK' }],
      }),
    });
    if (!res.ok) return { ok: false, message: `OpenRouter returned HTTP ${res.status}.` };
    return { ok: true, message: 'OpenRouter key verified successfully.' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Provider connection test failed.',
    };
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Server environment is missing Supabase credentials.' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const jwt = authHeader.slice('Bearer '.length);
  const { data: userData, error: userErr } = await adminClient.auth.getUser(jwt);
  if (userErr || !userData?.user) {
    return jsonResponse({ error: 'Invalid or expired session.' }, 401);
  }
  const userId = userData.user.id;

  try {
    const body = await req.json();
    const action = String(body?.action ?? '');

    if (action === 'status') {
      const { data, error } = await adminClient
        .from('user_ai_keys')
        .select('provider, model, key_hint, is_default, test_status, last_tested_at, updated_at')
        .eq('user_id', userId);
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ keys: data ?? [] });
    }

    const provider = String(body?.provider ?? '') as Provider;
    if (!ALLOWED_PROVIDERS.has(provider)) {
      return jsonResponse({ error: 'Unsupported provider.' }, 400);
    }

    if (action === 'save') {
      const rawKey = String(body?.apiKey ?? '').trim();
      const model = String(body?.model ?? DEFAULT_MODELS[provider]).trim();
      const isDefault = Boolean(body?.isDefault);

      if (rawKey.length < 12 || rawKey.length > 300) {
        return jsonResponse({ error: 'Please enter a valid API key.' }, 400);
      }

      const { ciphertextB64, ivB64 } = await encryptSecret(rawKey);
      const keyHint = maskKeyHint(rawKey);

      if (isDefault) {
        await adminClient
          .from('user_ai_keys')
          .update({ is_default: false })
          .eq('user_id', userId);
      }

      const { error } = await adminClient.from('user_ai_keys').upsert(
        {
          user_id: userId,
          provider,
          model,
          ciphertext_b64: ciphertextB64,
          iv_b64: ivB64,
          key_hint: keyHint,
          is_default: isDefault,
          test_status: 'untested',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,provider' },
      );
      if (error) return jsonResponse({ error: error.message }, 500);

      return jsonResponse({ ok: true, provider, model, keyHint });
    }

    if (action === 'test') {
      const { data: row, error } = await adminClient
        .from('user_ai_keys')
        .select('provider, model, ciphertext_b64, iv_b64')
        .eq('user_id', userId)
        .eq('provider', provider)
        .maybeSingle();

      if (error || !row) {
        return jsonResponse({ error: `No saved ${provider} key found.` }, 404);
      }

      const apiKey = await decryptSecret(row.ciphertext_b64, row.iv_b64);
      const probe = await probeProvider(provider, apiKey, row.model);

      await adminClient
        .from('user_ai_keys')
        .update({
          test_status: probe.ok ? 'ok' : 'failed',
          last_tested_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('provider', provider);

      return jsonResponse({ ok: probe.ok, message: probe.message }, probe.ok ? 200 : 502);
    }

    if (action === 'set_default') {
      await adminClient
        .from('user_ai_keys')
        .update({ is_default: false })
        .eq('user_id', userId);
      const { error } = await adminClient
        .from('user_ai_keys')
        .update({ is_default: true, updated_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('provider', provider);
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ ok: true, provider });
    }

    if (action === 'delete') {
      const { error } = await adminClient
        .from('user_ai_keys')
        .delete()
        .eq('user_id', userId)
        .eq('provider', provider);
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ ok: true, provider });
    }

    return jsonResponse({ error: 'Unsupported action.' }, 400);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Vault operation failed.' },
      500,
    );
  }
});

