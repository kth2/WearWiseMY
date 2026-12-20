/**
 * Bring-your-own-key AI providers (spec §10). One interface; business code never sees
 * provider details. Requests go straight from the phone to the provider: no server of ours.
 */

export type ProviderId = 'gemini' | 'agnes' | 'openrouter' | 'ollama';
export const PROVIDERS: ProviderId[] = ['gemini', 'agnes', 'openrouter', 'ollama'];

export const DEFAULT_MODEL: Record<ProviderId, string> = {
  // Alias that Google moves to the newest Flash model (checked 2026-12-20).
  gemini: 'gemini-flash-latest',
  // OpenRouter's free router picks a free model (checked 2026-12-20).
  openrouter: 'openrouter/free',
  // Agnes AI: free key, OpenAI-compatible; its catalogue lists image input for this model (checked 2026-12-20).
  agnes: 'agnes-2.5-flash',
  ollama: 'llama3.2',
};
export const AGNES_URL = 'https://apihub.agnes-ai.com/v1/chat/completions';
export const DEFAULT_OLLAMA_ENDPOINT = 'http://localhost:11434';
export const NEEDS_KEY: Record<ProviderId, boolean> = { gemini: true, agnes: true, openrouter: true, ollama: false };

export interface AiConfig {
  provider: ProviderId;
  model: string;
  endpoint?: string;
  key?: string;
}

export interface AiRequest {
  url: string;
  init: RequestInit;
}

/** A picture sent with the prompt (only when the user presses 分析 on one). */
export interface AiImage {
  mimeType: string;
  base64: string;
}

function openAiUser(user: string, image?: AiImage) {
  if (!image) return user;
  return [
    { type: 'text', text: user },
    { type: 'image_url', image_url: { url: `data:${image.mimeType};base64,${image.base64}` } },
  ];
}

/** Builds the HTTP request for a system + user prompt (and optional picture) that must be answered with JSON. */
export function buildRequest(cfg: AiConfig, system: string, user: string, image?: AiImage): AiRequest {
  const json = { 'Content-Type': 'application/json' };
  switch (cfg.provider) {
    case 'agnes':
      return {
        url: AGNES_URL,
        init: {
          method: 'POST',
          headers: { ...json, Authorization: `Bearer ${cfg.key ?? ''}` },
          body: JSON.stringify({
            model: cfg.model,
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: openAiUser(user, image) },
            ],
            temperature: 0.4,
          }),
        },
      };
    case 'gemini':
      return {
        url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent`,
        init: {
          method: 'POST',
          headers: { ...json, 'x-goog-api-key': cfg.key ?? '' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [
              { role: 'user', parts: image ? [{ text: user }, { inlineData: { mimeType: image.mimeType, data: image.base64 } }] : [{ text: user }] },
            ],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
          }),
        },
      };
    case 'openrouter':
      return {
        url: 'https://openrouter.ai/api/v1/chat/completions',
        init: {
          method: 'POST',
          headers: { ...json, Authorization: `Bearer ${cfg.key ?? ''}`, 'X-Title': 'WearWise MY' },
          body: JSON.stringify({
            model: cfg.model,
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: openAiUser(user, image) },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.4,
          }),
        },
      };
    case 'ollama':
      return {
        url: `${(cfg.endpoint || DEFAULT_OLLAMA_ENDPOINT).replace(/\/+$/, '')}/api/chat`,
        init: {
          method: 'POST',
          headers: json,
          body: JSON.stringify({
            model: cfg.model,
            stream: false,
            format: 'json',
            messages: [
              { role: 'system', content: system },
              image ? { role: 'user', content: user, images: [image.base64] } : { role: 'user', content: user },
            ],
          }),
        },
      };
  }
}

/** Pulls the model's text out of each provider's response shape. */
export function extractText(provider: ProviderId, body: unknown): string | null {
  const b = body as Record<string, unknown>;
  try {
    if (provider === 'gemini') {
      const parts = (b.candidates as { content: { parts: { text?: string }[] } }[])[0]!.content.parts;
      return parts.map((p) => p.text ?? '').join('') || null;
    }
    if (provider === 'openrouter' || provider === 'agnes') return (b.choices as { message: { content: string } }[])[0]!.message.content || null;
    return (b.message as { content: string }).content || null;
  } catch {
    return null;
  }
}

/** Parses JSON text, also when a model wraps it in ``` fences. */
export function parseJsonText(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(t);
  } catch {
    return undefined;
  }
}

export type AiError = 'notConfigured' | 'network' | 'auth' | 'http' | 'badResponse';

export type AiResult = { ok: true; json: unknown } | { ok: false; error: AiError; status?: number };

export async function callAi(cfg: AiConfig, system: string, user: string, fetchImpl: typeof fetch = fetch, image?: AiImage): Promise<AiResult> {
  if (!cfg.model || (NEEDS_KEY[cfg.provider] && !cfg.key)) return { ok: false, error: 'notConfigured' };
  const req = buildRequest(cfg, system, user, image);
  let res: Response;
  try {
    res = await fetchImpl(req.url, { ...req.init, signal: AbortSignal.timeout(image ? 90_000 : 45_000) });
  } catch {
    // Includes CORS refusals, which the browser reports as a network error.
    return { ok: false, error: 'network' };
  }
  if (res.status === 401 || res.status === 403) return { ok: false, error: 'auth', status: res.status };
  if (!res.ok) return { ok: false, error: 'http', status: res.status };
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { ok: false, error: 'badResponse' };
  }
  const text = extractText(cfg.provider, body);
  const json = text === null ? undefined : parseJsonText(text);
  return json === undefined ? { ok: false, error: 'badResponse' } : { ok: true, json };
}
