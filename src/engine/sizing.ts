import ease from '@/data/ease.json';
import type { SizeKind } from '@/data/catalog';
import type { Fit, MeasurementType } from '@/db/types';
import { round1 } from './units';

/**
 * Suggested garment size ranges from body measurements plus ease (spec §6.1, §7.3).
 * Ease values are initial and still to be calibrated (data/ease.json).
 */

export type SizeHint =
  | { kind: 'range'; measure: 'chest' | 'waist' | 'hip'; minCm: number; maxCm: number }
  | { kind: 'foot'; footCm: number }
  | { kind: 'missing'; needs: MeasurementType[] }
  | { kind: 'none' };

type Range = [number, number];
const ranges = ease as unknown as {
  top: { chest: Record<Fit, Range> };
  bottom: { waist: Record<Fit, Range>; hip: Record<Fit, Range> };
};

function add(body: number, r: Range, measure: 'chest' | 'waist' | 'hip'): SizeHint {
  return { kind: 'range', measure, minCm: round1(body + r[0]), maxCm: round1(body + r[1]) };
}

export function sizeHints(sizeKind: SizeKind, fit: Fit, latest: Partial<Record<MeasurementType, number>>): SizeHint[] {
  switch (sizeKind) {
    case 'top':
      return latest.chest === undefined ? [{ kind: 'missing', needs: ['chest'] }] : [add(latest.chest, ranges.top.chest[fit], 'chest')];
    case 'bottom': {
      const out: SizeHint[] = [];
      if (latest.waist === undefined) out.push({ kind: 'missing', needs: ['waist'] });
      else out.push(add(latest.waist, ranges.bottom.waist[fit], 'waist'));
      if (latest.hip !== undefined) out.push(add(latest.hip, ranges.bottom.hip[fit], 'hip'));
      return out;
    }
    case 'dress': {
      const needs = (['chest', 'hip'] as const).filter((m) => latest[m] === undefined);
      if (needs.length) return [{ kind: 'missing', needs: [...needs] }];
      return [add(latest.chest!, ranges.top.chest[fit], 'chest'), add(latest.hip!, ranges.bottom.hip[fit], 'hip')];
    }
    case 'shoes':
      return latest.footLength === undefined ? [{ kind: 'missing', needs: ['footLength'] }] : [{ kind: 'foot', footCm: latest.footLength }];
    default:
      return [{ kind: 'none' }];
  }
}
