import { z } from 'zod';
import { getDb } from '@/db/schema';
import { defaultProfile, nowIso } from '@/db/profileStore';
import type { ColourPrefType, Fit, Measurement, MeasurementType, Profile, Section } from '@/db/types';
import { validateDateOfBirth, validateManualAge, type AgeError } from '@/engine/age';
import { round1 } from '@/engine/units';
import {
  BODY_GROUPS, COLOURS, DEFAULT_FIT, FIT_CATEGORIES, FITS, HAIR_GROUPS, MEASUREMENT_BY_TYPE, OCCASIONS,
  SECTIONS, STYLES, UNSURE, type FitCategory, type OptionGroup,
} from '@/data/profileOptions';

/** All profile writes go through here and are validated before they reach Dexie (spec §11, plan 1B). */

export class ProfileValidationError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

async function patchProfile(mutate: (p: Profile) => void): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.profile, async () => {
    const p = { ...((await db.profile.get('me')) ?? defaultProfile('zh')) };
    mutate(p);
    p.updatedAt = nowIso();
    await db.profile.put(p);
  });
}

// ---- Age (spec §4.1): date of birth and manual age never coexist. ----

export async function setDateOfBirth(dateOfBirth: string, today = new Date()): Promise<void> {
  const result = validateDateOfBirth(dateOfBirth, today);
  if (!result.ok) throw new ProfileValidationError(result.error);
  await patchProfile((p) => {
    p.dateOfBirth = dateOfBirth;
    delete p.manualAge;
    delete p.manualAgeSetAt;
  });
}

export async function setManualAge(age: number, today = new Date()): Promise<void> {
  const result = validateManualAge(age);
  if (!result.ok) throw new ProfileValidationError(result.error);
  await patchProfile((p) => {
    p.manualAge = age;
    p.manualAgeSetAt = today.toISOString();
    delete p.dateOfBirth;
  });
}

export async function clearAge(): Promise<void> {
  await patchProfile((p) => {
    delete p.dateOfBirth;
    delete p.manualAge;
    delete p.manualAgeSetAt;
  });
}

export function isAgeError(e: unknown): e is ProfileValidationError & { code: AgeError } {
  return e instanceof ProfileValidationError && ['invalid', 'future', 'under18', 'over110'].includes(e.code);
}

// ---- Measurements (spec §4.2): every change adds a dated record. ----

export function validateMeasurement(type: MeasurementType, value: number): number {
  const spec = MEASUREMENT_BY_TYPE[type];
  if (!spec) throw new ProfileValidationError('unknownMeasurement');
  const schema = z.number().finite().min(spec.min).max(spec.max);
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ProfileValidationError('range');
  return round1(parsed.data);
}

export async function addMeasurement(type: MeasurementType, value: number, recordedAt = nowIso()): Promise<number> {
  const clean = validateMeasurement(type, value);
  const id = await getDb().measurements.add({ type, value: clean, recordedAt });
  return id as number;
}

export async function measurementHistory(type: MeasurementType): Promise<Measurement[]> {
  const rows = await getDb().measurements.where('type').equals(type).toArray();
  return rows.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || (b.id ?? 0) - (a.id ?? 0));
}

export async function latestMeasurements(): Promise<Partial<Record<MeasurementType, Measurement>>> {
  const all = await getDb().measurements.toArray();
  const latest: Partial<Record<MeasurementType, Measurement>> = {};
  for (const m of all) {
    const cur = latest[m.type];
    if (!cur || m.recordedAt > cur.recordedAt || (m.recordedAt === cur.recordedAt && (m.id ?? 0) > (cur.id ?? 0))) latest[m.type] = m;
  }
  return latest;
}

export async function deleteMeasurement(id: number): Promise<void> {
  await getDb().measurements.delete(id);
}

// ---- Fit (spec §4.3) ----

export async function setFit(category: FitCategory, fit: Fit): Promise<void> {
  if (!FIT_CATEGORIES.includes(category) || !FITS.includes(fit)) throw new ProfileValidationError('fit');
  await getDb().fitPrefs.put({ category, fit });
}

export async function getFits(): Promise<Record<FitCategory, Fit>> {
  const rows = await getDb().fitPrefs.toArray();
  const result = Object.fromEntries(FIT_CATEGORIES.map((c) => [c, DEFAULT_FIT])) as Record<FitCategory, Fit>;
  for (const r of rows) if ((FIT_CATEGORIES as readonly string[]).includes(r.category)) result[r.category as FitCategory] = r.fit;
  return result;
}

// ---- Styles (spec §4.4): order is weight; every style open to everyone. ----

export async function setStyles(orderedStyleIds: string[]): Promise<void> {
  const ids = z.array(z.enum(STYLES)).parse(orderedStyleIds);
  if (new Set(ids).size !== ids.length) throw new ProfileValidationError('duplicateStyle');
  const db = getDb();
  await db.transaction('rw', db.stylePrefs, async () => {
    await db.stylePrefs.clear();
    await db.stylePrefs.bulkPut(ids.map((styleId, rank) => ({ styleId, rank })));
  });
}

export async function getStyles(): Promise<string[]> {
  return (await getDb().stylePrefs.orderBy('rank').toArray()).map((s) => s.styleId);
}

// ---- Colours (spec §4.5): a colour sits in at most one group. ----

export type ColourChoices = Partial<Record<string, ColourPrefType>>;

export async function setColours(choices: ColourChoices): Promise<void> {
  const schema = z.partialRecord(z.enum(COLOURS), z.enum(['like', 'dislike', 'explore']));
  const clean = schema.parse(Object.fromEntries(Object.entries(choices).filter(([, v]) => v !== undefined)));
  const db = getDb();
  await db.transaction('rw', db.colourPrefs, async () => {
    await db.colourPrefs.clear();
    await db.colourPrefs.bulkPut(Object.entries(clean).map(([colour, type]) => ({ colour, type })));
  });
}

export async function getColours(): Promise<ColourChoices> {
  return Object.fromEntries((await getDb().colourPrefs.toArray()).map((c) => [c.colour, c.type]));
}

// ---- Occasions, budget, section (spec §4.6) ----

export async function setOccasions(occasions: string[]): Promise<void> {
  const ids = z.array(z.enum(OCCASIONS)).parse([...new Set(occasions)]);
  const db = getDb();
  await db.transaction('rw', db.occasionPrefs, async () => {
    await db.occasionPrefs.clear();
    await db.occasionPrefs.bulkPut(ids.map((occasion) => ({ occasion })));
  });
}

export async function getOccasions(): Promise<string[]> {
  return (await getDb().occasionPrefs.toArray()).map((o) => o.occasion);
}

export interface Budget {
  minRm?: number;
  maxRm?: number;
  totalRm?: number;
}

const money = z.number().finite().min(0).max(1_000_000).optional();
const budgetSchema = z
  .object({ minRm: money, maxRm: money, totalRm: money })
  .refine((b) => b.minRm === undefined || b.maxRm === undefined || b.minRm <= b.maxRm);

export async function setBudget(budget: Budget): Promise<void> {
  const parsed = budgetSchema.safeParse(budget);
  if (!parsed.success) throw new ProfileValidationError('budget');
  const b = parsed.data;
  await patchProfile((p) => {
    p.budgetMinRm = b.minRm;
    p.budgetMaxRm = b.maxRm;
    p.totalBudgetRm = b.totalRm;
    if (b.minRm === undefined) delete p.budgetMinRm;
    if (b.maxRm === undefined) delete p.budgetMaxRm;
    if (b.totalRm === undefined) delete p.totalBudgetRm;
  });
}

export async function setSection(section: Section): Promise<void> {
  const s = z.enum(SECTIONS as [Section, ...Section[]]).parse(section);
  await patchProfile((p) => {
    p.section = s;
  });
}

// ---- Body and hair: self-selected, optional, never inferred. ----

export function validateGroupChoice(groups: OptionGroup[], groupId: string, values: string[]): string[] {
  const group = groups.find((g) => g.id === groupId);
  if (!group) throw new ProfileValidationError('unknownGroup');
  const unique = [...new Set(values)];
  for (const v of unique) if (v !== UNSURE && !group.options.includes(v)) throw new ProfileValidationError('unknownOption');
  if (unique.includes(UNSURE) && unique.length > 1) throw new ProfileValidationError('unsureAlone');
  if (!group.multi && unique.length > 1) throw new ProfileValidationError('singleChoice');
  return unique;
}

async function setGroup(field: 'body' | 'hair', groups: OptionGroup[], groupId: string, values: string[]): Promise<void> {
  const clean = validateGroupChoice(groups, groupId, values);
  await patchProfile((p) => {
    const next = { ...(p[field] ?? {}) };
    if (clean.length === 0) delete next[groupId];
    else next[groupId] = clean;
    p[field] = next;
  });
}

export const setBodyChoice = (groupId: string, values: string[]) => setGroup('body', BODY_GROUPS, groupId, values);
export const setHairChoice = (groupId: string, values: string[]) => setGroup('hair', HAIR_GROUPS, groupId, values);

// ---- Onboarding progress (resumable) ----
// Three taps; age, sizes, fit, colours and body/hair live in the profile. A step saved by an older
// version can be higher than the last one here, so readers clamp it.

export const ONBOARDING_STEPS = ['section', 'looks', 'occasions'] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export async function setOnboardingStep(step: number): Promise<void> {
  const n = z.number().int().min(0).max(ONBOARDING_STEPS.length - 1).parse(step);
  await patchProfile((p) => {
    p.onboardingStep = n;
  });
}

export async function completeOnboarding(): Promise<void> {
  await patchProfile((p) => {
    p.onboardingDone = true;
    delete p.onboardingStep;
  });
}
