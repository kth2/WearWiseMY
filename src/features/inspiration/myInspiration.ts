import { getDb } from '@/db/schema';
import { nowIso } from '@/db/profileStore';
import type { MyInspiration } from '@/db/types';
import { parsePinterestUrl } from './pinterest';

/** "我的灵感": pictures the user adds to a style. Kept only on this device, in `photos`. */

export const MAX_SIDE = 1200;
export const MAX_BYTES = 8 * 1024 * 1024;

/** A picture that belongs to no style. */
export const NO_STYLE = '';

/**
 * Makes a big phone picture smaller (max 1200px, JPEG) so it stores and sends quickly.
 * Null when this browser cannot show the picture at all (some phones save HEIC).
 */
export async function shrinkImage(file: Blob): Promise<Blob | null> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    return null;
  }
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 600_000 && file.type.startsWith('image/')) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.82));
    return out ?? file;
  } catch {
    return file;
  } finally {
    bmp.close();
  }
}

export type AddError = 'notImage' | 'unreadable' | 'tooBig' | 'notSaved';

/** Only http(s) links are kept; a Pinterest share text is reduced to its link. */
export function cleanLink(text: string | undefined): string | undefined {
  const t = text?.trim();
  if (!t) return undefined;
  const pin = parsePinterestUrl(t);
  if ('url' in pin) return pin.url;
  const m = t.match(/https?:\/\/[^\s]+/);
  return m ? m[0].slice(0, 500) : undefined;
}

/** Some phones hand over a picture without saying what it is, so only a type that is surely something else is refused. */
export const maybeImage = (file: Blob): boolean => !file.type || file.type === 'application/octet-stream' || file.type.startsWith('image/');

export async function addMyInspiration(
  styleId: string,
  file: Blob,
  section: MyInspiration['section'],
  link?: string,
): Promise<{ id: number } | { error: AddError }> {
  if (!maybeImage(file)) return { error: 'notImage' };
  const small = await shrinkImage(file);
  if (!small) return { error: 'unreadable' };
  if (small.size > MAX_BYTES) return { error: 'tooBig' };
  try {
    // A copy of the bytes, not a pointer to a file that the phone may move or delete.
    const blob = small === file && typeof file.arrayBuffer === 'function' ? new Blob([await file.arrayBuffer()], { type: file.type }) : small;
    const db = getDb();
    const id = await db.transaction('rw', db.photos, db.myInspiration, async () => {
      const photoId = (await db.photos.add({ blob })) as number;
      return (await db.myInspiration.add({ styleId, photoId, section, link: cleanLink(link), createdAt: nowIso() })) as number;
    });
    void keepStorage();
    return { id };
  } catch {
    return { error: 'notSaved' };
  }
}

/** Asks the browser not to clear the app's data when the phone runs low on space. It may say no; nothing else changes. */
async function keepStorage(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* not supported */
  }
}

export async function updateMyInspiration(id: number, change: { section?: MyInspiration['section']; link?: string }): Promise<void> {
  await getDb().myInspiration.update(id, {
    ...(change.section ? { section: change.section } : {}),
    ...(change.link !== undefined ? { link: cleanLink(change.link) } : {}),
  });
}

/** All of the user's own pictures, newest first. */
export async function allMyInspiration(): Promise<MyInspiration[]> {
  return (await getDb().myInspiration.toArray()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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
