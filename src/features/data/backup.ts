import { z } from 'zod';
import { getDb, SCHEMA_VERSIONS } from '@/db/schema';
import { nowIso } from '@/db/profileStore';

/**
 * Export, import and delete everything (spec §12). API keys (the `secrets` table) are never
 * exported; photos are optional. Import replaces all data except the API key.
 */

export const APP_ID = 'wearwise-my';
export const FORMAT = 1;

/** Tables in the export, in restore order. `secrets` is deliberately absent. */
export const EXPORT_TABLES = [
  'profile',
  'measurements',
  'referenceGarments',
  'fitPrefs',
  'stylePrefs',
  'colourPrefs',
  'occasionPrefs',
  'wardrobeItems',
  'photos',
  'wearLog',
  'outfits',
  'outfitFeedback',
  'shoppingList',
  'aiSettings',
  'keywordOverrides',
  'searchFeedback',
  'pinterestLinks',
  'myInspiration',
] as const;
export type ExportTable = (typeof EXPORT_TABLES)[number];

export interface ExportedPhoto {
  id: number;
  type: string;
  base64: string;
}

export interface BackupFile {
  app: typeof APP_ID;
  format: typeof FORMAT;
  schemaVersion: number;
  exportedAt: string;
  includesPhotos: boolean;
  tables: Partial<Record<ExportTable, unknown[]>>;
}

const backupSchema = z.object({
  app: z.literal(APP_ID),
  format: z.literal(FORMAT),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string(),
  includesPhotos: z.boolean(),
  tables: z.partialRecord(z.enum(EXPORT_TABLES), z.array(z.record(z.string(), z.unknown()))),
});

const latestVersion = () => Math.max(...SCHEMA_VERSIONS.map((v) => v.version));

/** Blob bytes; FileReader fallback for environments without Blob.arrayBuffer. */
export function blobBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer().then((b) => new Uint8Array(b));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(blob);
  });
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = await blobBytes(blob);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function base64ToBlob(base64: string, type: string): Blob {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

export async function exportAll(options: { includePhotos: boolean }): Promise<BackupFile> {
  const db = getDb();
  const tables: BackupFile['tables'] = {};
  for (const name of EXPORT_TABLES) {
    if (name === 'photos') continue;
    tables[name] = await db.table(name).toArray();
  }
  if (options.includePhotos) {
    const photos = await db.photos.toArray();
    tables.photos = await Promise.all(photos.map(async (p) => ({ id: p.id!, type: p.blob.type || 'image/jpeg', base64: await blobToBase64(p.blob) }) satisfies ExportedPhoto));
  } else {
    // Without photos, links to them would point at nothing after import.
    tables.wardrobeItems = (tables.wardrobeItems as Record<string, unknown>[]).map(({ photoId: _photoId, ...rest }) => rest);
    // "My inspiration" entries are only a picture, so without photos there is nothing to keep.
    tables.myInspiration = [];
  }
  return { app: APP_ID, format: FORMAT, schemaVersion: latestVersion(), exportedAt: nowIso(), includesPhotos: options.includePhotos, tables };
}

export function backupFileName(date = new Date()): string {
  return `wearwise-my-${date.toISOString().slice(0, 10)}.json`;
}

export type ImportError = 'notJson' | 'notOurs' | 'newer';

export function parseBackup(text: string): { ok: true; backup: BackupFile } | { ok: false; error: ImportError } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'notJson' };
  }
  const r = backupSchema.safeParse(json);
  if (!r.success) return { ok: false, error: 'notOurs' };
  if (r.data.schemaVersion > latestVersion()) return { ok: false, error: 'newer' };
  return { ok: true, backup: r.data as BackupFile };
}

/** Replaces all data with the backup's. The API key on this device is kept. */
export async function importAll(backup: BackupFile): Promise<void> {
  const db = getDb();
  const tables = EXPORT_TABLES.map((n) => db.table(n));
  await db.transaction('rw', tables, async () => {
    for (const name of EXPORT_TABLES) {
      await db.table(name).clear();
      const rows = backup.tables[name] ?? [];
      if (rows.length === 0) continue;
      if (name === 'photos') {
        await db.photos.bulkAdd((rows as ExportedPhoto[]).map((p) => ({ id: p.id, blob: base64ToBlob(p.base64, p.type) })));
      } else {
        await db.table(name).bulkAdd(rows);
      }
    }
  });
}

/** Deletes every table, including the API key. */
export async function deleteAll(): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear();
  });
}
