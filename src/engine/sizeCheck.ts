import ease from '@/data/ease.json';
import type { Fit } from '@/db/types';
import { round1 } from './units';

/**
 * Size checker (spec §7). Three kinds of data are kept apart:
 * body measurements (from the profile), garment measurements (from the seller's chart)
 * and size labels (S, M, 32…), which are never used to judge fit.
 * It never claims precision: when data is missing it says "not enough data".
 */

export type GarmentKind = 'top' | 'bottom' | 'shoes';
export type Verdict = 'fit' | 'tight' | 'loose' | 'unknown';
export type ChartMode = 'flat' | 'circumference';

export const DIMENSIONS: Record<GarmentKind, string[]> = {
  top: ['chest', 'length', 'shoulder', 'sleeve'],
  bottom: ['waist', 'hip', 'length'],
  shoes: ['footLength'],
};
/** Circumference dimensions: a flat (laid-out) measurement must be doubled. */
export const CIRCUMFERENCE = new Set(['chest', 'waist', 'hip']);
/** The one measurement each kind cannot be judged without. */
export const KEY_DIMENSION: Record<GarmentKind, string> = { top: 'chest', bottom: 'waist', shoes: 'footLength' };

export interface ChartRow {
  label: string;
  /** Seller's numbers in cm, as typed (flat or circumference, see mode). */
  values: Partial<Record<string, number>>;
}

export interface Body {
  chest?: number;
  waist?: number;
  hip?: number;
  shoulder?: number;
  footLength?: number;
}

/** A garment the user owns that fits well (spec §7.5); circumferences in cm. */
export type Reference = Partial<Record<string, number>>;

export interface Reason {
  dim: string;
  verdict: Verdict;
  source: 'body' | 'reference';
  /** Garment value used (cm, circumference where relevant). */
  garment: number;
  /** body: garment − body; reference: garment − reference. */
  diff: number;
  range?: [number, number];
}

export interface RowResult {
  label: string;
  verdict: Verdict;
  reasons: Reason[];
  /** Dimensions the seller did not give. */
  missingFromChart: string[];
  /** Dimensions we could not judge because the user's own data is missing. */
  missingFromUser: string[];
}

type Range = [number, number];
const E = ease as unknown as {
  top: { chest: Record<Fit, Range>; shoulder: Record<Fit, Range> };
  bottom: { waist: Record<Fit, Range>; hip: Record<Fit, Range> };
  reference: { circumference: number; length: number; width: number };
  shoes: { fit: Range };
};

/** Seller value → circumference in cm. Flat chest/waist/hip are doubled (common on Taobao). */
export function toGarmentCm(dim: string, value: number, mode: ChartMode): number {
  return round1(CIRCUMFERENCE.has(dim) && mode === 'flat' ? value * 2 : value);
}

function judge(diff: number, range: Range): Verdict {
  if (diff < range[0]) return 'tight';
  if (diff > range[1]) return 'loose';
  return 'fit';
}

function bodyRange(kind: GarmentKind, dim: string, fit: Fit): Range | null {
  if (kind === 'top' && (dim === 'chest' || dim === 'shoulder')) return E.top[dim][fit];
  if (kind === 'bottom' && (dim === 'waist' || dim === 'hip')) return E.bottom[dim][fit];
  if (kind === 'shoes' && dim === 'footLength') return E.shoes.fit;
  return null;
}

function referenceTolerance(dim: string): number {
  if (CIRCUMFERENCE.has(dim)) return E.reference.circumference;
  if (dim === 'shoulder') return E.reference.width;
  return E.reference.length;
}

export function checkRow(kind: GarmentKind, row: ChartRow, mode: ChartMode, fit: Fit, body: Body, reference?: Reference): RowResult {
  const reasons: Reason[] = [];
  const missingFromChart: string[] = [];
  const missingFromUser: string[] = [];

  for (const dim of DIMENSIONS[kind]) {
    const raw = row.values[dim];
    if (raw === undefined || !Number.isFinite(raw)) {
      missingFromChart.push(dim);
      continue;
    }
    const garment = kind === 'shoes' ? round1(raw) : toGarmentCm(dim, raw, mode);
    const ref = reference?.[dim];
    if (ref !== undefined) {
      // A well-fitting garment of the user's own is the better comparison (spec §7.5).
      const diff = round1(garment - ref);
      const tol = referenceTolerance(dim);
      reasons.push({ dim, verdict: judge(diff, [-tol, tol]), source: 'reference', garment, diff, range: [-tol, tol] });
      continue;
    }
    const range = bodyRange(kind, dim, fit);
    const bodyValue = body[dim as keyof Body];
    if (!range) {
      // Lengths and sleeves need a reference garment; body measurements cannot judge them.
      missingFromUser.push(dim);
      continue;
    }
    if (bodyValue === undefined) {
      missingFromUser.push(dim);
      continue;
    }
    const diff = round1(garment - bodyValue);
    reasons.push({ dim, verdict: judge(diff, range), source: 'body', garment, diff, range });
  }

  const key = KEY_DIMENSION[kind];
  let verdict: Verdict;
  if (!reasons.some((r) => r.dim === key)) verdict = 'unknown';
  else if (reasons.some((r) => r.verdict === 'tight')) verdict = 'tight';
  else if (reasons.some((r) => r.verdict === 'loose')) verdict = 'loose';
  else verdict = 'fit';
  return { label: row.label, verdict, reasons, missingFromChart, missingFromUser };
}

export function checkChart(kind: GarmentKind, rows: ChartRow[], mode: ChartMode, fit: Fit, body: Body, reference?: Reference) {
  const results = rows.map((r) => checkRow(kind, r, mode, fit, body, reference));
  return { results, best: bestSize(results) };
}

/** The fitting size whose key measurement sits closest to the middle of its range. */
export function bestSize(results: RowResult[]): string | null {
  let best: { label: string; score: number } | null = null;
  for (const r of results) {
    if (r.verdict !== 'fit') continue;
    const key = r.reasons[0];
    const mid = key?.range ? (key.range[0] + key.range[1]) / 2 : 0;
    const score = key ? Math.abs(key.diff - mid) : 0;
    if (!best || score < best.score) best = { label: r.label, score };
  }
  return best?.label ?? null;
}
