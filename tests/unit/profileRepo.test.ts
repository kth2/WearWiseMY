import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { WearWiseDB, setDbForTests } from '@/db/schema';
import { ensureProfile } from '@/db/profileStore';
import * as repo from '@/features/profile/repo';

let db: WearWiseDB;
let name: string;
const today = new Date('2026-12-19T12:00:00');

beforeEach(async () => {
  name = `repo-${crypto.randomUUID()}`;
  db = new WearWiseDB(name);
  await db.open();
  setDbForTests(db);
  await ensureProfile('zh');
});

afterEach(async () => {
  setDbForTests(null);
  db.close();
  await Dexie.delete(name);
});

const profile = async () => (await db.profile.get('me'))!;

describe('age', () => {
  it('date of birth clears the manual age and vice versa', async () => {
    await repo.setManualAge(40, today);
    expect(await profile()).toMatchObject({ manualAge: 40 });
    await repo.setDateOfBirth('1990-05-01', today);
    let p = await profile();
    expect(p.dateOfBirth).toBe('1990-05-01');
    expect(p.manualAge).toBeUndefined();
    expect(p.manualAgeSetAt).toBeUndefined();
    await repo.setManualAge(36, today);
    p = await profile();
    expect(p.dateOfBirth).toBeUndefined();
    expect(p.manualAge).toBe(36);
  });

  it('does not save under 18, future or over 110', async () => {
    await expect(repo.setManualAge(17, today)).rejects.toMatchObject({ code: 'under18' });
    await expect(repo.setDateOfBirth('2030-01-01', today)).rejects.toMatchObject({ code: 'future' });
    await expect(repo.setManualAge(111, today)).rejects.toMatchObject({ code: 'over110' });
    const p = await profile();
    expect(p.manualAge).toBeUndefined();
    expect(p.dateOfBirth).toBeUndefined();
  });

  it('can remove the age', async () => {
    await repo.setDateOfBirth('1990-05-01', today);
    await repo.clearAge();
    expect((await profile()).dateOfBirth).toBeUndefined();
  });
});

describe('measurements', () => {
  it('keeps history; latest is the newest; deleting an old record keeps the latest', async () => {
    const oldId = await repo.addMeasurement('waist', 86, '2026-01-01T00:00:00.000Z');
    await repo.addMeasurement('waist', 84.04, '2026-06-01T00:00:00.000Z');
    expect((await repo.measurementHistory('waist')).map((m) => m.value)).toEqual([84, 86]);
    expect((await repo.latestMeasurements()).waist?.value).toBe(84);
    await repo.deleteMeasurement(oldId);
    expect((await repo.measurementHistory('waist'))).toHaveLength(1);
    expect((await repo.latestMeasurements()).waist?.value).toBe(84);
  });

  it('rejects unreasonable values', async () => {
    await expect(repo.addMeasurement('height', 300)).rejects.toMatchObject({ code: 'range' });
    await expect(repo.addMeasurement('height', 119.9)).rejects.toMatchObject({ code: 'range' });
    await expect(repo.addMeasurement('weight', Number.NaN)).rejects.toMatchObject({ code: 'range' });
    await expect(repo.addMeasurement('fingerCircumference', 9)).rejects.toMatchObject({ code: 'range' });
    expect(await db.measurements.count()).toBe(0);
  });
});

describe('preferences', () => {
  it('fit defaults to regular per category', async () => {
    await repo.setFit('jeans', 'slim');
    const fits = await repo.getFits();
    expect(fits.jeans).toBe('slim');
    expect(fits.shirt).toBe('regular');
  });

  it('styles keep their order', async () => {
    await repo.setStyles(['korean', 'casual', 'formal']);
    expect(await repo.getStyles()).toEqual(['korean', 'casual', 'formal']);
    await repo.setStyles(['formal', 'korean']);
    expect(await repo.getStyles()).toEqual(['formal', 'korean']);
    await expect(repo.setStyles(['nope'])).rejects.toThrow();
  });

  it('colours: one group per colour', async () => {
    await repo.setColours({ navy: 'like', pink: 'dislike', olive: 'explore' });
    await repo.setColours({ navy: 'dislike', olive: undefined });
    expect(await repo.getColours()).toEqual({ navy: 'dislike' });
    await expect(repo.setColours({ neon: 'like' })).rejects.toThrow();
  });

  it('occasions, budget and section', async () => {
    await repo.setOccasions(['work', 'daily', 'work']);
    expect((await repo.getOccasions()).sort()).toEqual(['daily', 'work']);
    await repo.setBudget({ minRm: 50, maxRm: 150, totalRm: 800 });
    expect(await profile()).toMatchObject({ budgetMinRm: 50, budgetMaxRm: 150, totalBudgetRm: 800 });
    await expect(repo.setBudget({ minRm: 200, maxRm: 100 })).rejects.toMatchObject({ code: 'budget' });
    await expect(repo.setBudget({ minRm: -1 })).rejects.toMatchObject({ code: 'budget' });
    await repo.setBudget({ minRm: 30 });
    expect((await profile()).budgetMaxRm).toBeUndefined();
    await repo.setSection('menswear');
    expect((await profile()).section).toBe('menswear');
  });

  it('body and hair are optional self-selected choices', async () => {
    await repo.setHairChoice('density', ['thinCrown', 'recedingHairline']);
    await repo.setBodyChoice('silhouette', ['unsure']);
    let p = await profile();
    expect(p.hair).toEqual({ density: ['thinCrown', 'recedingHairline'] });
    expect(p.body).toEqual({ silhouette: ['unsure'] });
    await expect(repo.setBodyChoice('silhouette', ['slimLong', 'broadOverall'])).rejects.toMatchObject({ code: 'singleChoice' });
    await expect(repo.setHairChoice('density', ['unsure', 'thin'])).rejects.toMatchObject({ code: 'unsureAlone' });
    await expect(repo.setHairChoice('length', ['purple'])).rejects.toMatchObject({ code: 'unknownOption' });
    await repo.setHairChoice('density', []);
    p = await profile();
    expect(p.hair).toEqual({});
  });

  it('onboarding progress is resumable', async () => {
    await repo.setOnboardingStep(2);
    expect((await profile()).onboardingStep).toBe(2);
    await repo.completeOnboarding();
    const p = await profile();
    expect(p.onboardingDone).toBe(true);
    expect(p.onboardingStep).toBeUndefined();
  });
});
