/**
 * Age rules (spec §4.1). Pure functions; dates are calendar dates (YYYY-MM-DD),
 * compared in the device's local time zone.
 */

export const MIN_AGE = 18;
export const MAX_AGE = 110;

export type AgeBand = '18-24' | '25-34' | '35-44' | '45-54' | '55+';
export const AGE_BANDS: AgeBand[] = ['18-24', '25-34', '35-44', '45-54', '55+'];

export type AgeError = 'invalid' | 'future' | 'under18' | 'over110';
export type AgeResult = { ok: true; age: number } | { ok: false; error: AgeError };

interface Ymd {
  y: number;
  m: number;
  d: number;
}

function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function parseDate(iso: string): Ymd | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const days = [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (mo < 1 || mo > 12 || d < 1 || d > (days[mo - 1] ?? 0)) return null;
  return { y, m: mo, d };
}

export function toYmd(date: Date): Ymd {
  return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
}

function compare(a: Ymd, b: Ymd): number {
  return a.y - b.y || a.m - b.m || a.d - b.d;
}

/**
 * Whole years between birth and today. Someone born on 29 February turns a
 * year older on 1 March in non-leap years.
 */
export function computeAge(dateOfBirth: string, today: Date = new Date()): number | null {
  const birth = parseDate(dateOfBirth);
  if (!birth) return null;
  const now = toYmd(today);
  let birthday: Ymd = { y: now.y, m: birth.m, d: birth.d };
  if (birth.m === 2 && birth.d === 29 && !isLeap(now.y)) birthday = { y: now.y, m: 3, d: 1 };
  return now.y - birth.y - (compare(now, birthday) < 0 ? 1 : 0);
}

function checkRange(age: number): AgeResult {
  if (age < MIN_AGE) return { ok: false, error: 'under18' };
  if (age > MAX_AGE) return { ok: false, error: 'over110' };
  return { ok: true, age };
}

export function validateDateOfBirth(dateOfBirth: string, today: Date = new Date()): AgeResult {
  const birth = parseDate(dateOfBirth);
  if (!birth) return { ok: false, error: 'invalid' };
  if (compare(birth, toYmd(today)) > 0) return { ok: false, error: 'future' };
  const age = computeAge(dateOfBirth, today);
  return age === null ? { ok: false, error: 'invalid' } : checkRange(age);
}

export function validateManualAge(age: number): AgeResult {
  if (!Number.isInteger(age) || age < 0) return { ok: false, error: 'invalid' };
  return checkRange(age);
}

export function ageBand(age: number): AgeBand | null {
  if (age < MIN_AGE) return null;
  if (age <= 24) return '18-24';
  if (age <= 34) return '25-34';
  if (age <= 44) return '35-44';
  if (age <= 54) return '45-54';
  return '55+';
}

interface AgeSource {
  dateOfBirth?: string;
  manualAge?: number;
  manualAgeSetAt?: string;
}

/** The date of birth wins whenever it is present (spec §4.1). */
export function currentAge(profile: AgeSource, today: Date = new Date()): number | null {
  if (profile.dateOfBirth) return computeAge(profile.dateOfBirth, today);
  return profile.manualAge ?? null;
}

/** A manually entered age older than a year should be confirmed again. */
export function manualAgeNeedsUpdate(profile: AgeSource, today: Date = new Date()): boolean {
  if (profile.dateOfBirth || profile.manualAge === undefined || !profile.manualAgeSetAt) return false;
  const set = new Date(profile.manualAgeSetAt);
  const due = new Date(set);
  due.setFullYear(set.getFullYear() + 1);
  return today.getTime() >= due.getTime();
}
