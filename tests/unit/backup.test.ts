import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { WearWiseDB, setDbForTests } from '@/db/schema';
import { blobBytes, backupFileName, deleteAll, exportAll, EXPORT_TABLES, importAll, parseBackup } from '@/features/data/backup';
import { saveAiSettings, setKey, getAiConfig } from '@/features/ai/settings';
import { addItem, logWear } from '@/features/wardrobe/repo';

import { Blob as NodeBlob } from 'node:buffer';

// jsdom's Blob does not survive fake-indexeddb's structured clone; browsers' does. Use Node's here.
globalThis.Blob = NodeBlob as unknown as typeof Blob;

let db: WearWiseDB;
let name: string;

beforeEach(async () => {
  name = `backup-${crypto.randomUUID()}`;
  db = new WearWiseDB(name);
  await db.open();
  setDbForTests(db);
});
afterEach(async () => {
  setDbForTests(null);
  db.close();
  await Dexie.delete(name);
});

async function seed() {
  await db.profile.put({ id: 'me', section: 'menswear', language: 'zh', units: 'cm', manualAge: 40, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' });
  await db.measurements.add({ type: 'chest', value: 96, recordedAt: '2026-01-02T00:00:00Z' });
  await db.colourPrefs.put({ colour: 'navy', type: 'dislike' });
  const id = await addItem({ category: 'tshirt', colours: ['white'], priceRm: 30 }, new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'image/png' }));
  await logWear([id], '2026-12-01T00:00:00.000Z');
  await db.shoppingList.add({ itemKey: 'a:b', spec: { catalog: 'chino' }, priority: 1, status: 'wanted' });
  await saveAiSettings({ provider: 'gemini' });
  await setKey('SECRET-KEY-123');
}

const snapshot = async () => {
  const out: Record<string, unknown[]> = {};
  for (const t of EXPORT_TABLES) out[t] = t === 'photos' ? [] : await db.table(t).toArray();
  return out;
};

describe('export / import / delete (spec §12, §13.2)', () => {
  it('exports everything except the API key', async () => {
    await seed();
    const backup = await exportAll({ includePhotos: true });
    const text = JSON.stringify(backup);
    expect(text).not.toContain('SECRET-KEY-123');
    expect(text).not.toContain('secrets');
    expect(backup.tables.aiSettings).toEqual([{ id: 'ai', provider: 'gemini', model: 'gemini-flash-latest' }]);
    expect(backup.tables.photos).toHaveLength(1);
  });

  it('export then import gives the same data, photos included', async () => {
    await seed();
    const before = await snapshot();
    const photoBefore = await blobBytes((await db.photos.toArray())[0]!.blob);
    const text = JSON.stringify(await exportAll({ includePhotos: true }));
    await deleteAll();
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    await importAll(parsed.backup);
    expect(await snapshot()).toEqual(before);
    const photo = (await db.photos.toArray())[0]!;
    expect(await blobBytes(photo.blob)).toEqual(photoBefore);
    expect(photo.blob.type).toBe('image/png');
    // The key was deleted with everything else and is not in the file.
    expect((await getAiConfig())?.key).toBeUndefined();
  });

  it('without photos, items lose their photo link and no photo is restored', async () => {
    await seed();
    const backup = await exportAll({ includePhotos: false });
    expect(backup.tables.photos).toBeUndefined();
    await importAll(backup);
    expect(await db.photos.count()).toBe(0);
    expect((await db.wardrobeItems.toArray())[0]!.photoId).toBeUndefined();
  });

  it('import replaces current data but keeps the key on this device', async () => {
    await seed();
    const backup = await exportAll({ includePhotos: false });
    await addItem({ category: 'jeans', colours: ['blue'] });
    await importAll(backup);
    expect((await db.wardrobeItems.toArray()).map((i) => i.category)).toEqual(['tshirt']);
    expect((await getAiConfig())?.key).toBe('SECRET-KEY-123');
  });

  it('delete leaves nothing in any table', async () => {
    await seed();
    await deleteAll();
    for (const t of db.tables) expect(await t.count()).toBe(0);
  });

  it('rejects files that are not ours or come from a newer app', () => {
    expect(parseBackup('nope')).toEqual({ ok: false, error: 'notJson' });
    expect(parseBackup('{"app":"other"}')).toEqual({ ok: false, error: 'notOurs' });
    const newer = { app: 'wearwise-my', format: 1, schemaVersion: 999, exportedAt: 'x', includesPhotos: false, tables: {} };
    expect(parseBackup(JSON.stringify(newer))).toEqual({ ok: false, error: 'newer' });
  });

  it('file name has the date', () => {
    expect(backupFileName(new Date('2026-12-20T10:00:00Z'))).toBe('wearwise-my-2026-12-20.json');
  });
});
