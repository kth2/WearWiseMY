import { z } from 'zod';
import { getDb } from '@/db/schema';
import { nowIso } from '@/db/profileStore';
import { CATALOG_IDS, FABRICS } from '@/data/catalog';
import { COLOURS, FITS } from '@/data/profileOptions';
import { METALS, NECKLACE_LENGTHS, NECKLINES, PATTERNS } from '@/data/wardrobe';
import type { WardrobeItem } from '@/db/types';

/** Device-only storage for 1E: wardrobe items, photos, wear log, saved outfits and feedback (spec §8). */

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}/);

export const itemInputSchema = z.object({
  category: z.enum(CATALOG_IDS as [string, ...string[]]),
  colours: z.array(z.enum(COLOURS)).min(1).max(2),
  pattern: z.enum(PATTERNS).optional(),
  fabric: z.enum(FABRICS).optional(),
  formality: z.number().int().min(1).max(5).optional(),
  sizeLabel: z.string().trim().min(1).max(20).optional(),
  brand: z.string().trim().min(1).max(40).optional(),
  priceRm: z.number().min(0).max(100_000).optional(),
  purchasedAt: isoDate.optional(),
  fit: z.enum(FITS as [string, ...string[]]).optional(),
  metal: z.enum(METALS).optional(),
  neckline: z.enum(NECKLINES).optional(),
  necklaceLength: z.enum(NECKLACE_LENGTHS).optional(),
  garmentMeasurements: z.record(z.string(), z.number().gt(0).lt(300)).optional(),
});
export type ItemInput = z.input<typeof itemInputSchema>;

function clean(input: ItemInput): Omit<WardrobeItem, 'id' | 'createdAt' | 'photoId'> {
  const parsed = itemInputSchema.parse(input);
  const gm = parsed.garmentMeasurements && Object.keys(parsed.garmentMeasurements).length ? parsed.garmentMeasurements : undefined;
  return { ...parsed, garmentMeasurements: gm } as Omit<WardrobeItem, 'id' | 'createdAt' | 'photoId'>;
}

/** Adds one item; only category and main colour are required (spec §8.1). */
export async function addItem(input: ItemInput, photo?: Blob): Promise<number> {
  const data = clean(input);
  const db = getDb();
  return db.transaction('rw', db.wardrobeItems, db.photos, async () => {
    const photoId = photo ? ((await db.photos.add({ blob: photo })) as number) : undefined;
    return (await db.wardrobeItems.add({ ...data, photoId, createdAt: nowIso() })) as number;
  });
}

/** Replaces the item's details; `photo` null removes the photo, undefined keeps it. */
export async function updateItem(id: number, input: ItemInput, photo?: Blob | null): Promise<void> {
  const data = clean(input);
  const db = getDb();
  await db.transaction('rw', db.wardrobeItems, db.photos, async () => {
    const cur = await db.wardrobeItems.get(id);
    if (!cur) throw new Error('not found');
    let photoId = cur.photoId;
    if (photo !== undefined) {
      if (photoId !== undefined) await db.photos.delete(photoId);
      photoId = photo ? ((await db.photos.add({ blob: photo })) as number) : undefined;
    }
    await db.wardrobeItems.put({ ...data, id, photoId, createdAt: cur.createdAt });
  });
}

/** Deletes the item with its photo and wear log, so nothing is left behind. */
export async function deleteItem(id: number): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.wardrobeItems, db.photos, db.wearLog, async () => {
    const cur = await db.wardrobeItems.get(id);
    if (cur?.photoId !== undefined) await db.photos.delete(cur.photoId);
    await db.wearLog.where('itemId').equals(id).delete();
    await db.wardrobeItems.delete(id);
  });
}

/** One wear-log row per item per wear (spec §8.2). */
export async function logWear(itemIds: number[], at: string = nowIso()): Promise<void> {
  if (itemIds.length === 0) return;
  isoDate.parse(at);
  await getDb().wearLog.bulkAdd(itemIds.map((itemId) => ({ itemId, wornAt: at })));
}

export async function deleteWear(id: number): Promise<void> {
  await getDb().wearLog.delete(id);
}

export async function saveOutfit(o: { itemIds: number[]; occasion: string; score: number; knownDimensions: string[]; explanation: string }): Promise<number> {
  if (o.itemIds.length === 0) throw new Error('empty outfit');
  return (await getDb().outfits.add({ ...o, createdAt: nowIso() })) as number;
}

/** rating: 1 = like, -1 = dislike. */
export async function rateOutfit(outfitId: number, rating: 1 | -1): Promise<void> {
  await getDb().outfitFeedback.add({ outfitId, rating, createdAt: nowIso() });
}

export async function deleteOutfit(id: number): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.outfits, db.outfitFeedback, async () => {
    await db.outfitFeedback.where('outfitId').equals(id).delete();
    await db.outfits.delete(id);
  });
}
