import { getDb } from '@/db/schema';
import { nowIso } from '@/db/profileStore';
import type { MyInspiration } from '@/db/types';
import { readPicture, type PictureError } from '@/lib/pictures';
import { parsePinterestUrl } from './pinterest';

/** "我的灵感": pictures the user adds to a style. Kept only on this device, in `photos`. */

/** A picture that belongs to no style. */
export const NO_STYLE = '';

export type AddError = PictureError | 'notSaved';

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
  const read = await readPicture(file);
  if ('error' in read) return read;
  const { blob } = read;
  try {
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
export async function keepStorage(): Promise<void> {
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
