import { describe, expect, it } from 'vitest';
import { checkChart, checkRow, toGarmentCm } from '@/engine/sizeCheck';

const body = { chest: 96, waist: 82, hip: 96, shoulder: 44, footLength: 26 };

describe('flat vs circumference', () => {
  it('doubles flat chest, waist and hip only', () => {
    expect(toGarmentCm('chest', 54, 'flat')).toBe(108);
    expect(toGarmentCm('waist', 42, 'flat')).toBe(84);
    expect(toGarmentCm('length', 70, 'flat')).toBe(70);
    expect(toGarmentCm('shoulder', 46, 'flat')).toBe(46);
    expect(toGarmentCm('chest', 108, 'circumference')).toBe(108);
  });

  it('a flat chart and the same chart as circumference give the same result', () => {
    const a = checkRow('top', { label: 'M', values: { chest: 54 } }, 'flat', 'regular', body);
    const b = checkRow('top', { label: 'M', values: { chest: 108 } }, 'circumference', 'regular', body);
    expect(a.verdict).toBe(b.verdict);
    expect(a.reasons[0]!.diff).toBe(12);
  });
});

describe('ease ranges per fit (top chest, body 96 cm)', () => {
  it.each([
    ['slim', 101, 'tight'], ['slim', 104, 'fit'], ['slim', 107, 'loose'],
    ['regular', 105, 'tight'], ['regular', 106, 'fit'], ['regular', 112, 'fit'], ['regular', 113, 'loose'],
    ['relaxed', 110, 'tight'], ['relaxed', 115, 'fit'], ['relaxed', 119, 'loose'],
    ['oversized', 117, 'tight'], ['oversized', 125, 'fit'],
  ] as const)('%s with garment chest %i → %s', (fit, chest, verdict) => {
    expect(checkRow('top', { label: 'X', values: { chest } }, 'circumference', fit, body).verdict).toBe(verdict);
  });

  it('bottoms use waist and hip', () => {
    expect(checkRow('bottom', { label: '32', values: { waist: 84, hip: 104 } }, 'circumference', 'regular', body).verdict).toBe('fit');
    expect(checkRow('bottom', { label: '30', values: { waist: 80, hip: 104 } }, 'circumference', 'regular', body).verdict).toBe('tight');
    expect(checkRow('bottom', { label: '36', values: { waist: 92 } }, 'circumference', 'regular', body).verdict).toBe('loose');
  });

  it('tight wins over loose when dimensions disagree', () => {
    expect(checkRow('top', { label: 'M', values: { chest: 120, shoulder: 40 } }, 'circumference', 'regular', body).verdict).toBe('tight');
  });
});

describe('not enough data', () => {
  it('no body chest → unknown, and says what is missing', () => {
    const r = checkRow('top', { label: 'M', values: { chest: 108 } }, 'circumference', 'regular', {});
    expect(r.verdict).toBe('unknown');
    expect(r.missingFromUser).toContain('chest');
  });

  it('seller gave no chest → unknown; lists missing chart dimensions', () => {
    const r = checkRow('top', { label: 'M', values: { length: 70 } }, 'circumference', 'regular', body);
    expect(r.verdict).toBe('unknown');
    expect(r.missingFromChart).toEqual(['chest', 'shoulder', 'sleeve']);
  });

  it('length cannot be judged from body measurements, only from a reference garment', () => {
    const r = checkRow('top', { label: 'M', values: { chest: 108, length: 70 } }, 'circumference', 'regular', body);
    expect(r.verdict).toBe('fit');
    expect(r.missingFromUser).toEqual(['length']);
  });
});

describe('reference garment', () => {
  const ref = { chest: 110, length: 70, shoulder: 45 };

  it('compares with the reference instead of body + ease', () => {
    const r = checkRow('top', { label: 'L', values: { chest: 111, length: 71, shoulder: 45.5 } }, 'circumference', 'slim', body, ref);
    expect(r.verdict).toBe('fit');
    expect(r.reasons.every((x) => x.source === 'reference')).toBe(true);
  });

  it('too short length vs reference is tight', () => {
    expect(checkRow('top', { label: 'S', values: { chest: 110, length: 66 } }, 'circumference', 'regular', body, ref).verdict).toBe('tight');
  });
});

describe('shoes', () => {
  it('compares the chart foot length with the user', () => {
    expect(checkRow('shoes', { label: '41', values: { footLength: 26.5 } }, 'circumference', 'regular', body).verdict).toBe('fit');
    expect(checkRow('shoes', { label: '40', values: { footLength: 25.5 } }, 'circumference', 'regular', body).verdict).toBe('tight');
    expect(checkRow('shoes', { label: '43', values: { footLength: 28 } }, 'circumference', 'regular', body).verdict).toBe('loose');
    expect(checkRow('shoes', { label: '41', values: { footLength: 26.5 } }, 'circumference', 'regular', {}).verdict).toBe('unknown');
  });
});

describe('whole chart', () => {
  it('checks every size and picks the best fitting one', () => {
    const rows = [
      { label: 'S', values: { chest: 50 } },
      { label: 'M', values: { chest: 53 } },
      { label: 'L', values: { chest: 55 } },
      { label: 'XL', values: { chest: 58 } },
    ];
    const { results, best } = checkChart('top', rows, 'flat', 'regular', body);
    expect(results.map((r) => r.verdict)).toEqual(['tight', 'fit', 'fit', 'loose']);
    // L (ease 14) is nearer the middle of the regular range (10–16) than M (ease 10).
    expect(best).toBe('L');
  });

  it('size labels are never used to judge fit', () => {
    const a = checkRow('top', { label: 'XXL', values: { chest: 108 } }, 'circumference', 'regular', body);
    const b = checkRow('top', { label: 'S', values: { chest: 108 } }, 'circumference', 'regular', body);
    expect(a.verdict).toBe(b.verdict);
  });
});

describe('reference garments are stored', () => {
  it('saves, replaces and validates', async () => {
    const { default: Dexie } = await import('dexie');
    const { WearWiseDB, setDbForTests } = await import('@/db/schema');
    const { getReference, setReference } = await import('@/features/size/repo');
    const name = `ref-${crypto.randomUUID()}`;
    const db = new WearWiseDB(name);
    await db.open();
    setDbForTests(db);
    await setReference('top', { chest: 108, length: 70 });
    await setReference('top', { chest: 110 });
    expect(await getReference('top')).toEqual({ chest: 110 });
    expect(await db.referenceGarments.count()).toBe(1);
    await expect(setReference('bottom', { waist: -1 })).rejects.toThrow();
    await expect(setReference('bottom', { chest: 100 })).rejects.toThrow();
    await setReference('top', {});
    expect(await getReference('top')).toBeUndefined();
    setDbForTests(null);
    db.close();
    await Dexie.delete(name);
  });
});
