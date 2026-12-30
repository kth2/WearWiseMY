import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { Blob as NodeBlob } from 'node:buffer';
import { WearWiseDB, setDbForTests } from '@/db/schema';
import { addMyInspiration, allMyInspiration, cleanLink, myInspirationFor, myInspirationPhoto, removeMyInspiration, updateMyInspiration } from '@/features/inspiration/myInspiration';
import { MAX_BYTES } from '@/lib/pictures';
import { exportAll } from '@/features/data/backup';

// jsdom's Blob does not survive fake-indexeddb's structured clone; browsers' does. Use Node's here.
globalThis.Blob = NodeBlob as unknown as typeof Blob;

let db: WearWiseDB;
let name: string;
beforeEach(async () => {
  name = `myinspo-${crypto.randomUUID()}`;
  db = new WearWiseDB(name);
  await db.open();
  setDbForTests(db);
});
afterEach(async () => {
  setDbForTests(null);
  db.close();
  await Dexie.delete(name);
});

const png = () => new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });

describe('my inspiration', () => {
  it('adds a picture to a style and removes it with its photo', async () => {
    const r = await addMyInspiration('jp-casual', png(), 'men', 'Look at this https://pin.it/1hW6CHqPe');
    expect('id' in r).toBe(true);
    const list = await myInspirationFor('jp-casual');
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ styleId: 'jp-casual', section: 'men', link: 'https://pin.it/1hW6CHqPe' });
    expect(await myInspirationFor('kr-minimal')).toHaveLength(0);
    const got = await myInspirationPhoto(list[0]!.id!);
    expect(got?.blob.size).toBe(4);
    await removeMyInspiration(list[0]!.id!);
    expect(await db.myInspiration.count()).toBe(0);
    expect(await db.photos.count()).toBe(0);
  });

  it('refuses files that are not pictures or are too big', async () => {
    expect(await addMyInspiration('jp-casual', new Blob(['x'], { type: 'text/plain' }), 'any')).toEqual({ error: 'notImage' });
    const big = { type: 'image/jpeg', size: MAX_BYTES + 1 } as Blob;
    expect(await addMyInspiration('jp-casual', big, 'any')).toEqual({ error: 'tooBig' });
  });

  it('accepts a picture whose type the phone does not say, and finds it among all pictures', async () => {
    expect(await addMyInspiration('', new Blob([new Uint8Array(4)]), 'any')).toHaveProperty('id');
    await addMyInspiration('jp-casual', png(), 'men');
    expect(await allMyInspiration()).toHaveLength(2);
  });

  it('says so when the picture could not be stored', async () => {
    db.close();
    expect(await addMyInspiration('jp-casual', png(), 'any')).toEqual({ error: 'notSaved' });
  });

  it('adds the kind and the source afterwards', async () => {
    const r = (await addMyInspiration('jp-casual', png(), 'any')) as { id: number };
    await updateMyInspiration(r.id, { section: 'men' });
    await updateMyInspiration(r.id, { link: 'Look https://pin.it/abc' });
    expect((await allMyInspiration())[0]).toMatchObject({ section: 'men', link: 'https://pin.it/abc' });
  });

  it('keeps only http(s) links', () => {
    expect(cleanLink('javascript:alert(1)')).toBeUndefined();
    expect(cleanLink('  ')).toBeUndefined();
    expect(cleanLink('see https://example.com/a b')).toBe('https://example.com/a');
    expect(cleanLink('https://www.pinterest.com/pin/892486851179533824/')).toBe('https://www.pinterest.com/pin/892486851179533824/');
  });

  it('is left out of an export without photos, and kept with photos', async () => {
    await addMyInspiration('jp-casual', png(), 'women');
    expect((await exportAll({ includePhotos: false })).tables.myInspiration).toEqual([]);
    expect((await exportAll({ includePhotos: true })).tables.myInspiration).toHaveLength(1);
  });
});
