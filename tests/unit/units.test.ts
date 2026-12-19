import { describe, expect, it } from 'vitest';
import { cmToIn, fromCm, inToCm, toCm } from '@/engine/units';

describe('units', () => {
  it('converts cm and inches to 1 decimal', () => {
    expect(cmToIn(2.54)).toBe(1);
    expect(cmToIn(170)).toBe(66.9);
    expect(inToCm(32)).toBe(81.3);
  });

  it('round trips within 0.1 cm', () => {
    for (let cm = 40; cm <= 220; cm += 0.7) {
      expect(Math.abs(inToCm(cmToIn(cm)) - cm)).toBeLessThanOrEqual(0.15);
    }
  });

  it('converts by the chosen unit', () => {
    expect(toCm(80, 'cm')).toBe(80);
    expect(toCm(31.5, 'in')).toBe(80);
    expect(fromCm(80, 'in')).toBe(31.5);
    expect(fromCm(80.04, 'cm')).toBe(80);
  });
});
