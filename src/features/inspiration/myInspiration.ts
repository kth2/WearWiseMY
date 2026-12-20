import { getDb } from '@/db/schema';
import { nowIso } from '@/db/profileStore';
import type { MyInspiration } from '@/db/types';
import { parsePinterestUrl } from './pinterest';

/** "我的灵感": pictures the user adds to a style. Kept only on this device, in `photos`. */

export const MAX_SIDE = 1200;
export const MAX_BYTES = 8 * 1024 * 1024;

/** Makes a big phone picture smaller (max 1200px, JPEG) so it stores and sends quickly. Keeps the original if the browser can't. */
export async function shrinkImage(file: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 600_000) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
    return out ?? file;
  } catch {
    return file;
  }
}

export type AddError = 'notImage' | 'tooBig';

/** Only http(s) links are kept; a Pinterest share text is reduced to its link. */
export function cleanLink(text: string | undefined): string | undefined {
  const t = text?.trim();
  if (!t) return undefined;
  const pin = parsePinterestUrl(t);
  if ('url' in pin) return pin.url;
  const m = t.match(/https?:\/\/[^\s]+/);
  return m ? m[0].slice(0, 500) : undefined;
}

export async function addMyInspiration(
  styleId: string,
  file: Blob,
  section: MyInspiration['section'],
  link?: string,
): Promise<{ id: number } | { error: AddError }> {
  if (!file.type.startsWith('image/')) return { error: 'notImage' };
  if (file.size > MAX_BYTES) return { error: 'tooBig' };
  const blob = await shrinkImage(file);
  const db = getDb();
  const id = await db.transaction('rw', db.photos, db.myInspiration, async () => {
    const photoId = (await db.photos.add({ blob })) as number;
    return (await db.myInspiration.add({ styleId, photoId, section, link: cleanLink(link), createdAt: nowIso() })) as number;
  });
  return { id };
}

export async function myInspirationFor(styleId: string): Promise<MyInspiration[]> {
  const rows = await getDb().myInspiration.where('styleId').equals(styleId).toArray();
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function myInspirationPhoto(id: number): Promise<{ entry: MyInspiration; blob: Blob } | null> {
  const db = getDb();
  const entry = await db.myInspiration.get(id);
  if (!entry) return null;
  const photo = await db.photos.get(entry.photoId);
  return photo ? { entry, blob: photo.blob } : null;
}

/** Removes the entry and its picture, so nothing is left behind. */
export async function removeMyInspiration(id: number): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.photos, db.myInspiration, async () => {
    const cur = await db.myInspiration.get(id);
    if (cur) await db.photos.delete(cur.photoId);
    await db.myInspiration.delete(id);
  });
}
