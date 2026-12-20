import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { WearWiseDB, setDbForTests } from '@/db/schema';
import * as wardrobe from '@/features/wardrobe/repo';
import { lastWornMap, wardrobeStats } from '@/engine/wardrobeStats';
import { isOwned } from '@/engine/checklist';
import { TEMPLATES } from '@/data/templates';
import type { WardrobeItem, WearLogEntry } from '@/db/types';

let db: WearWiseDB;
let name: string;

beforeEach(async () => {
  name = `wardrobe-${crypto.randomUUID()}`;
  db = new WearWiseDB(name);
  await db.open();
  setDbForTests(db);
});

afterEach(async () => {
  setDbForTests(null);
  db.close();
  await Dexie.delete(name);
});

describe('wardrobe repo (spec §8.1)', () => {
  it('adds with only category and main colour', async () => {
    const id = await wardrobe.addItem({ category: 'tshirt', colours: ['white'] });
    const item = await db.wardrobeItems.get(id);
    expect(item).toMatchObject({ category: 'tshirt', colours: ['white'] });
    expect(item?.createdAt).toBeTruthy();
  });

  it('rejects unknown categories, missing colour and bad numbers', async () => {
    await expect(wardrobe.addItem({ category: 'spaceSuit', colours: ['white'] })).rejects.toThrow();
    await expect(wardrobe.addItem({ category: 'tshirt', colours: [] })).rejects.toThrow();
    await expect(wardrobe.addItem({ category: 'tshirt', colours: ['white'], formality: 6 })).rejects.toThrow();
    await expect(wardrobe.addItem({ category: 'tshirt', colours: ['white'], priceRm: -1 })).rejects.toThrow();
    await expect(wardrobe.addItem({ category: 'tshirt', colours: ['white'], garmentMeasurements: { chest: 400 } })).rejects.toThrow();
    expect(await db.wardrobeItems.count()).toBe(0);
  });

  it('keeps optional details, the photo on this device, and replaces them on update', async () => {
    const id = await wardrobe.addItem(
      { category: 'necklace', colours: ['grey'], metal: 'silver', necklaceLength: 'short', brand: ' Padini ', priceRm: 39.9 },
      new Blob(['x'], { type: 'image/png' }),
    );
    const item = (await db.wardrobeItems.get(id))!;
    expect(item).toMatchObject({ metal: 'silver', necklaceLength: 'short', brand: 'Padini', priceRm: 39.9 });
    expect(await db.photos.count()).toBe(1);
    await wardrobe.updateItem(id, { category: 'necklace', colours: ['grey'] }, null);
    const after = (await db.wardrobeItems.get(id))!;
    expect(after.metal).toBeUndefined();
    expect(after.photoId).toBeUndefined();
    expect(after.createdAt).toBe(item.createdAt);
    expect(await db.photos.count()).toBe(0);
  });

  it('delete leaves nothing behind: item, photo and wear log', async () => {
    const id = await wardrobe.addItem({ category: 'jeans', colours: ['blue'] }, new Blob(['x']));
    const other = await wardrobe.addItem({ category: 'tshirt', colours: ['white'] });
    await wardrobe.logWear([id, other]);
    await wardrobe.deleteItem(id);
    expect(await db.wardrobeItems.get(id)).toBeUndefined();
    expect(await db.photos.count()).toBe(0);
    expect((await db.wearLog.toArray()).map((l) => l.itemId)).toEqual([other]);
  });

  it('logs one row per wear and can delete a wear', async () => {
    const id = await wardrobe.addItem({ category: 'tshirt', colours: ['white'] });
    await wardrobe.logWear([id], '2026-12-01T08:00:00.000Z');
    await wardrobe.logWear([id], '2026-12-02T08:00:00.000Z');
    const rows = await db.wearLog.toArray();
    expect(rows).toHaveLength(2);
    await wardrobe.deleteWear(rows[0]!.id!);
    expect(await db.wearLog.count()).toBe(1);
  });

  it('saves outfits with feedback and deletes both', async () => {
    const oid = await wardrobe.saveOutfit({ itemIds: [1, 2], occasion: 'daily', score: 80, knownDimensions: ['colour'], explanation: 'colour.maxMain' });
    await wardrobe.rateOutfit(oid, 1);
    expect(await db.outfitFeedback.count()).toBe(1);
    await wardrobe.deleteOutfit(oid);
    expect(await db.outfits.count()).toBe(0);
    expect(await db.outfitFeedback.count()).toBe(0);
  });
});

describe('wardrobe stats (spec §8.2, §8.5)', () => {
  const now = new Date('2026-12-20T00:00:00Z');
  const items: WardrobeItem[] = [
    { id: 1, category: 'tshirt', colours: ['white'], priceRm: 30, createdAt: '2026-01-01T00:00:00Z' },
    { id: 2, category: 'jeans', colours: ['blue'], createdAt: '2026-01-01T00:00:00Z' },
    { id: 3, category: 'loafers', colours: ['brown'], createdAt: '2026-12-15T00:00:00Z' },
    { id: 4, category: 'polo', colours: ['navy'], createdAt: '2026-01-01T00:00:00Z' },
  ];
  const log: WearLogEntry[] = [
    { itemId: 1, wornAt: '2026-12-18T00:00:00Z' },
    { itemId: 1, wornAt: '2026-12-10T00:00:00Z' },
    { itemId: 1, wornAt: '2026-10-01T00:00:00Z' },
    { itemId: 2, wornAt: '2026-09-01T00:00:00Z' },
  ];
  it('counts, cost per wear, often and long-unworn', () => {
    const s = wardrobeStats(items, log, now);
    expect(s.total).toBe(4);
    expect(s.bySlot).toEqual({ top: 2, bottom: 1, shoes: 1 });
    expect(s.items[1]).toMatchObject({ wears: 3, wearsLast30: 2, lastWornAt: '2026-12-18T00:00:00Z', costPerWearRm: 10 });
    expect(s.items[2]!.costPerWearRm).toBeUndefined();
    expect(s.often).toEqual([1]);
    // jeans: last worn > 60 days; polo: never worn and added long ago; loafers: new.
    expect(s.longUnworn).toEqual([2, 4]);
  });
  it('last-worn map keeps the latest', () => {
    expect(lastWornMap(log)).toEqual({ 1: '2026-12-18T00:00:00Z', 2: '2026-09-01T00:00:00Z' });
  });
});

describe('不用买 with similar colours (spec §5.6)', () => {
  it('a blue chino counts for a navy chino of the same formality', () => {
    const t = TEMPLATES.find((x) => x.items.some((i) => i.catalog === 'chino'))!;
    const chino = t.items.find((i) => i.catalog === 'chino')!;
    const near = chino.colours.includes('navy') ? 'blue' : 'beige';
    expect(isOwned(chino, chino.colours as string[], [{ category: 'chino', colours: [near], formality: chino.formality }])).toBe(true);
    expect(isOwned(chino, chino.colours as string[], [{ category: 'chino', colours: ['red'], formality: chino.formality }])).toBe(false);
    expect(isOwned(chino, chino.colours as string[], [{ category: 'chino', colours: [near], formality: chino.formality + 1 }])).toBe(false);
  });
});
