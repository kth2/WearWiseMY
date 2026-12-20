import { z } from 'zod';
import { getDb } from '@/db/schema';
import { DEFAULT_MODEL, PROVIDERS, type AiConfig, type ProviderId } from './providers';

/** AI settings in `aiSettings`; the key apart in `secrets` so it never reaches an export (spec §10, §12). */

export const KEY_ID = 'ai.key';

const settingsSchema = z.object({
  provider: z.enum(PROVIDERS as [ProviderId, ...ProviderId[]]),
  model: z.string().trim().min(1).max(120),
  endpoint: z.string().trim().url().optional(),
});

export async function getAiConfig(): Promise<AiConfig | null> {
  const db = getDb();
  const s = await db.aiSettings.get('ai');
  if (!s) return null;
  const key = (await db.secrets.get(KEY_ID))?.value;
  return { provider: s.provider as ProviderId, model: s.model, endpoint: s.endpoint, key };
}

export async function saveAiSettings(input: { provider: ProviderId; model?: string; endpoint?: string }): Promise<void> {
  const parsed = settingsSchema.parse({
    provider: input.provider,
    model: input.model?.trim() || DEFAULT_MODEL[input.provider],
    endpoint: input.provider === 'ollama' ? input.endpoint?.trim() || undefined : undefined,
  });
  await getDb().aiSettings.put({ id: 'ai', ...parsed });
}

export async function setKey(key: string): Promise<void> {
  const k = key.trim();
  if (!k) return clearKey();
  if (k.length > 500) throw new Error('key too long');
  await getDb().secrets.put({ id: KEY_ID, value: k });
}

export async function clearKey(): Promise<void> {
  await getDb().secrets.delete(KEY_ID);
}

/** Turns AI off: settings and key both removed. */
export async function clearAi(): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.aiSettings, db.secrets, async () => {
    await db.aiSettings.delete('ai');
    await db.secrets.delete(KEY_ID);
  });
}
