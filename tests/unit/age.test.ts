import { describe, expect, it } from 'vitest';
import { ageBand, computeAge, currentAge, manualAgeNeedsUpdate, validateDateOfBirth, validateManualAge } from '@/engine/age';

const d = (iso: string) => new Date(`${iso}T12:00:00`);

describe('computeAge', () => {
  it('turns a year older on the birthday, not the day before', () => {
    expect(computeAge('1990-06-15', d('2026-06-14'))).toBe(35);
    expect(computeAge('1990-06-15', d('2026-06-15'))).toBe(36);
  });

  it('29 February birthdays age on 1 March in non-leap years', () => {
    expect(computeAge('2000-02-29', d('2026-02-28'))).toBe(25);
    expect(computeAge('2000-02-29', d('2026-03-01'))).toBe(26);
  });

  it('29 February birthdays age on 29 February in leap years', () => {
    expect(computeAge('2000-02-29', d('2028-02-28'))).toBe(27);
    expect(computeAge('2000-02-29', d('2028-02-29'))).toBe(28);
  });

  it('rejects impossible dates', () => {
    expect(computeAge('2001-02-29', d('2026-01-01'))).toBeNull();
    expect(computeAge('1990-13-01', d('2026-01-01'))).toBeNull();
    expect(computeAge('not a date', d('2026-01-01'))).toBeNull();
  });
});

describe('validation', () => {
  const today = d('2026-12-19');
  it('rejects future dates, under 18 and over 110', () => {
    expect(validateDateOfBirth('2027-01-01', today)).toEqual({ ok: false, error: 'future' });
    expect(validateDateOfBirth('2008-12-20', today)).toEqual({ ok: false, error: 'under18' });
    expect(validateDateOfBirth('2008-12-19', today)).toEqual({ ok: true, age: 18 });
    expect(validateDateOfBirth('1915-01-01', today)).toEqual({ ok: false, error: 'over110' });
    expect(validateDateOfBirth('2026-02-30', today)).toEqual({ ok: false, error: 'invalid' });
  });

  it('validates manual ages', () => {
    expect(validateManualAge(17)).toEqual({ ok: false, error: 'under18' });
    expect(validateManualAge(18)).toEqual({ ok: true, age: 18 });
    expect(validateManualAge(110)).toEqual({ ok: true, age: 110 });
    expect(validateManualAge(111)).toEqual({ ok: false, error: 'over110' });
    expect(validateManualAge(30.5)).toEqual({ ok: false, error: 'invalid' });
  });
});

describe('ageBand', () => {
  it.each([
    [17, null], [18, '18-24'], [24, '18-24'], [25, '25-34'], [34, '25-34'], [35, '35-44'],
    [44, '35-44'], [45, '45-54'], [54, '45-54'], [55, '55+'], [90, '55+'],
  ])('%i → %s', (age, band) => {
    expect(ageBand(age)).toBe(band);
  });
});

describe('currentAge and reminder', () => {
  it('prefers the date of birth', () => {
    expect(currentAge({ dateOfBirth: '1990-01-01', manualAge: 50 }, d('2026-06-01'))).toBe(36);
    expect(currentAge({ manualAge: 40 })).toBe(40);
    expect(currentAge({})).toBeNull();
  });

  it('reminds to update a manual age after one year', () => {
    const p = { manualAge: 40, manualAgeSetAt: '2025-12-19T00:00:00.000Z' };
    expect(manualAgeNeedsUpdate(p, new Date('2026-12-18T00:00:00.000Z'))).toBe(false);
    expect(manualAgeNeedsUpdate(p, new Date('2026-12-19T00:00:00.000Z'))).toBe(true);
    expect(manualAgeNeedsUpdate({ ...p, dateOfBirth: '1990-01-01' }, new Date('2030-01-01'))).toBe(false);
  });
});
