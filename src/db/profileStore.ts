import { getDb } from './schema';
import type { Language, Profile, Units } from './types';

export function nowIso(): string {
  return new Date().toISOString();
}

export function defaultProfile(language: Language): Profile {
  const now = nowIso();
  return {
    id: 'me',
    section: 'any',
    language,
    units: 'cm',
    createdAt: now,
    updatedAt: now,
  };
}

/** Returns the guest profile, creating it on first launch. */
export async function ensureProfile(language: Language): Promise<Profile> {
  const db = getDb();
  return db.transaction('rw', db.profile, async () => {
    const existing = await db.profile.get('me');
    if (existing) return existing;
    const created = defaultProfile(language);
    await db.profile.put(created);
    return created;
  });
}

export async function updateProfile(patch: Partial<Omit<Profile, 'id' | 'createdAt'>>): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.profile, async () => {
    const existing = (await db.profile.get('me')) ?? defaultProfile('zh');
    await db.profile.put({ ...existing, ...patch, id: 'me', updatedAt: nowIso() });
  });
}

export const setLanguage = (language: Language) => updateProfile({ language });
export const setUnits = (units: Units) => updateProfile({ units });
export const acknowledgePrivacy = () => updateProfile({ privacyAcknowledgedAt: nowIso() });
