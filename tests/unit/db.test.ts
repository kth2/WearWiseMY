import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { DB_NAME, SCHEMA_VERSIONS, WearWiseDB, setDbForTests } from '@/db/schema';
import { acknowledgePrivacy, ensureProfile, setLanguage, setUnits } from '@/db/profileStore';

const EXPECTED_TABLES = [
  'profile', 'measurements', 'referenceGarments', 'fitPrefs', 'stylePrefs', 'colourPrefs', 'occasionPrefs',
  'wardrobeItems', 'photos', 'wearLog', 'outfits', 'outfitFeedback', 'shoppingList', 'aiSettings', 'secrets',
  'keywordOverrides', 'searchFeedback', 'pinterestLinks', 'myInspiration',
];

let db: WearWiseDB;
let name: string;

beforeEach(async () => {
  name = `test-${crypto.randomUUID()}`;
  db = new WearWiseDB(name);
  await db.open();
  setDbForTests(db);
});

afterEach(async () => {
  setDbForTests(null);
  db.close();
  await Dexie.delete(name);
});

describe('database', () => {
  it('uses the app database name by default', () => {
    expect(DB_NAME).toBe('wearwise-my');
  });

  it('creates every table from spec §11.2', () => {
    expect(db.tables.map((t) => t.name).sort()).toEqual([...EXPECTED_TABLES].sort());
  });

  it('creates a guest profile on first launch and keeps it after', async () => {
    const first = await ensureProfile('zh');
    expect(first).toMatchObject({ id: 'me', language: 'zh', units: 'cm', section: 'any' });
    expect(first.privacyAcknowledgedAt).toBeUndefined();
    const again = await ensureProfile('en');
    expect(again.language).toBe('zh');
  });

  it('saves language, units and privacy acknowledgement', async () => {
    await ensureProfile('zh');
    await setLanguage('en');
    await setUnits('in');
    await acknowledgePrivacy();
    const p = await db.profile.get('me');
    expect(p?.language).toBe('en');
    expect(p?.units).toBe('in');
    expect(p?.privacyAcknowledgedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('keeps existing data when a new schema version is added', async () => {
    await ensureProfile('zh');
    await db.measurements.add({ type: 'height', value: 170, recordedAt: '2026-01-01T00:00:00.000Z' });
    db.close();

    const upgraded = new WearWiseDB(name, [
      ...SCHEMA_VERSIONS,
      {
        version: SCHEMA_VERSIONS.length + 1,
        stores: { measurements: '++id, type, recordedAt, [type+recordedAt], source' },
        upgrade: async (tx) => {
          await tx.table('measurements').toCollection().modify({ source: 'manual' });
        },
      },
    ]);
    await upgraded.open();
    expect((await upgraded.profile.get('me'))?.language).toBe('zh');
    const m = await upgraded.measurements.toArray();
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ type: 'height', value: 170, source: 'manual' });
    upgraded.close();
    db = new WearWiseDB(name);
  });

  it('version 1 data survives the real upgrade to the latest version', async () => {
    db.close();
    await Dexie.delete(name);
    const v1 = new WearWiseDB(name, SCHEMA_VERSIONS.slice(0, 1));
    await v1.open();
    await v1.measurements.add({ type: 'waist', value: 84, recordedAt: '2026-01-01T00:00:00.000Z' });
    v1.close();
    db = new WearWiseDB(name);
    await db.open();
    expect(await db.measurements.count()).toBe(1);
    expect(await db.keywordOverrides.count()).toBe(0);
  });

  it('schema versions only increase', () => {
    const versions = SCHEMA_VERSIONS.map((v) => v.version);
    expect(versions).toEqual([...versions].sort((a, b) => a - b));
    expect(new Set(versions).size).toBe(versions.length);
  });
});
