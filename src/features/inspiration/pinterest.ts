import { getDb } from '@/db/schema';
import { nowIso } from '@/db/profileStore';
import type { PinterestLink } from '@/db/types';

/**
 * Pinterest in 1G uses only public links: a search link per style, and pin or board links the user
 * pastes. The official embed script shows them; the app keeps only the link (no API, no copied images).
 */

export type ParsedPinterest = { kind: 'pin' | 'board'; url: string };
export type ParseError = 'empty' | 'notPinterest' | 'shortLink' | 'notPinOrBoard';

const RESERVED = new Set(['search', 'pin', 'ideas', 'today', 'business', 'settings', 'login', 'explore', '_', 'categories']);

export function parsePinterestUrl(input: string): ParsedPinterest | { error: ParseError } {
  const text = input.trim();
  if (!text) return { error: 'empty' };
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return { error: 'notPinterest' };
  }
  const host = url.hostname.toLowerCase();
  if (host === 'pin.it') return { error: 'shortLink' };
  if (!/(^|\.)pinterest\.(com|co\.uk|ca|de|fr|es|it|jp|ph|nz|ie|at|ch|pt|se|dk|cl|com\.au|com\.mx)$/.test(host)) return { error: 'notPinterest' };
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'pin' && parts[1]) {
    const id = /(\d{5,})$/.exec(parts[1])?.[1];
    if (!id) return { error: 'notPinOrBoard' };
    return { kind: 'pin', url: `https://www.pinterest.com/pin/${id}/` };
  }
  if (parts.length === 2 && !RESERVED.has(parts[0]!.toLowerCase())) {
    const [user, board] = parts.map((p) => encodeURIComponent(decodeURIComponent(p)));
    return { kind: 'board', url: `https://www.pinterest.com/${user}/${board}/` };
  }
  return { error: 'notPinOrBoard' };
}

export async function addPinterestLink(styleId: string, input: string): Promise<ParsedPinterest | { error: ParseError | 'duplicate' }> {
  const parsed = parsePinterestUrl(input);
  if ('error' in parsed) return parsed;
  const db = getDb();
  const existing = await db.pinterestLinks.where('styleId').equals(styleId).toArray();
  if (existing.some((l) => l.url === parsed.url)) return { error: 'duplicate' };
  await db.pinterestLinks.add({ styleId, url: parsed.url, kind: parsed.kind, createdAt: nowIso() });
  return parsed;
}

export async function removePinterestLink(id: number): Promise<void> {
  await getDb().pinterestLinks.delete(id);
}

export async function linksForStyle(styleId: string): Promise<PinterestLink[]> {
  return getDb().pinterestLinks.where('styleId').equals(styleId).sortBy('createdAt');
}
