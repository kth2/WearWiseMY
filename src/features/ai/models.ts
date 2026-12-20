import { DEFAULT_OLLAMA_ENDPOINT, type AiConfig, type AiError } from './providers';

/**
 * "查找可用模型": asks the chosen service which models this key can use, so the user can pick one
 * instead of typing its name. Only the key is sent; nothing about the user.
 */

export interface ModelInfo {
  id: string;
  /** Costs nothing to use (OpenRouter tells us; other services don't). */
  free?: boolean;
  /** Can read pictures (for AI 认图), when the service says so. */
  vision?: boolean;
}

export type ModelListResult = { ok: true; models: ModelInfo[]; builtIn?: boolean } | { ok: false; error: AiError };

/** Agnes's catalogue (checked 2026-12-20), used when its model list can't be fetched. */
export const AGNES_KNOWN: ModelInfo[] = [
  { id: 'agnes-2.5-flash', vision: true },
  { id: 'agnes-2.0-flash', vision: true },
  { id: 'agnes-1.5-flash', vision: true },
];

interface Req {
  url: string;
  headers: Record<string, string>;
}

export function modelListRequest(cfg: Pick<AiConfig, 'provider' | 'key' | 'endpoint'>): Req {
  switch (cfg.provider) {
    case 'gemini':
      return { url: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', headers: { 'x-goog-api-key': cfg.key ?? '' } };
    case 'agnes':
      return { url: 'https://apihub.agnes-ai.com/v1/models', headers: { Authorization: `Bearer ${cfg.key ?? ''}` } };
    case 'openrouter':
      return { url: 'https://openrouter.ai/api/v1/models', headers: {} };
    case 'ollama':
      return { url: `${(cfg.endpoint || DEFAULT_OLLAMA_ENDPOINT).replace(/\/+$/, '')}/api/tags`, headers: {} };
  }
}

const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 200;

/** Turns each service's answer into one list. Models that can't chat are left out. */
export function parseModelList(provider: AiConfig['provider'], body: unknown): ModelInfo[] {
  const b = (body ?? {}) as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []);
  let out: ModelInfo[] = [];
  if (provider === 'gemini') {
    out = arr(b.models)
      .filter((m) => arr(m.supportedGenerationMethods as unknown).length === 0 || (m.supportedGenerationMethods as string[]).includes('generateContent'))
      .map((m) => String(m.name ?? '').replace(/^models\//, ''))
      .filter((id) => str(id) && !/embedding|aqa|imagen|veo|tts/i.test(id))
      .map((id) => ({ id, vision: /gemini/i.test(id) ? true : undefined }));
  } else if (provider === 'openrouter') {
    out = arr(b.data)
      .filter((m) => str(m.id))
      .map((m) => {
        const pricing = (m.pricing ?? {}) as Record<string, unknown>;
        const arch = (m.architecture ?? {}) as Record<string, unknown>;
        const inputs = Array.isArray(arch.input_modalities) ? (arch.input_modalities as string[]) : [];
        return { id: m.id as string, free: String(pricing.prompt) === '0' && String(pricing.completion) === '0', vision: inputs.includes('image') };
      });
  } else if (provider === 'ollama') {
    out = arr(b.models)
      .map((m) => m.name ?? m.model)
      .filter(str)
      .map((id) => ({ id }));
  } else {
    out = arr(b.data)
      .map((m) => m.id)
      .filter(str)
      .filter((id) => !/image|video|embed|tts/i.test(id))
      .map((id) => ({ id, vision: AGNES_KNOWN.find((k) => k.id === id)?.vision }));
  }
  const seen = new Set<string>();
  return out.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true))).sort((a, b) => Number(!!b.free) - Number(!!a.free) || a.id.localeCompare(b.id));
}

export async function listModels(cfg: Pick<AiConfig, 'provider' | 'key' | 'endpoint'>, fetchImpl: typeof fetch = fetch): Promise<ModelListResult> {
  const needsKey = cfg.provider === 'gemini' || cfg.provider === 'agnes';
  if (needsKey && !cfg.key) return { ok: false, error: 'notConfigured' };
  const fallback = (error: AiError): ModelListResult => (cfg.provider === 'agnes' && error !== 'auth' ? { ok: true, models: AGNES_KNOWN, builtIn: true } : { ok: false, error });
  const req = modelListRequest(cfg);
  let res: Response;
  try {
    res = await fetchImpl(req.url, { headers: req.headers, signal: AbortSignal.timeout(20_000) });
  } catch {
    return fallback('network');
  }
  if (res.status === 401 || res.status === 403) return fallback('auth');
  if (!res.ok) return fallback('http');
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return fallback('badResponse');
  }
  const models = parseModelList(cfg.provider, body);
  return models.length ? { ok: true, models } : fallback('badResponse');
}
