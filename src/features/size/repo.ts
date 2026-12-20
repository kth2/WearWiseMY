import { z } from 'zod';
import { getDb } from '@/db/schema';
import { DIMENSIONS, type Reference } from '@/engine/sizeCheck';

/** Reference garments (spec §7.5): one best-fitting top and one pair of trousers, garment measurements in cm. */
export type ReferenceKind = 'top' | 'bottom';

const value = z.number().finite().gt(0).lt(300);

export async function getReference(kind: ReferenceKind): Promise<Reference | undefined> {
  const row = await getDb().referenceGarments.where('category').equals(kind).first();
  return row?.measurements;
}

export async function setReference(kind: ReferenceKind, measurements: Reference): Promise<void> {
  const clean: Record<string, number> = {};
  for (const [dim, v] of Object.entries(measurements)) {
    if (v === undefined) continue;
    if (!DIMENSIONS[kind].includes(dim)) throw new Error(`unknown dimension ${dim}`);
    clean[dim] = value.parse(v);
  }
  const db = getDb();
  await db.transaction('rw', db.referenceGarments, async () => {
    await db.referenceGarments.where('category').equals(kind).delete();
    if (Object.keys(clean).length) await db.referenceGarments.add({ category: kind, measurements: clean });
  });
}
