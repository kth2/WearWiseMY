import type { Fit, Units } from '@/db/types';
import type { GarmentKind, Reason } from '@/engine/sizeCheck';
import { fromCm } from '@/engine/units';

type T = (key: string, vars?: Record<string, string | number>) => string;

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export function formatReason(r: Reason, kind: GarmentKind, fit: Fit, t: T, units: Units): string {
  const unit = units === 'in' ? 'in' : 'cm';
  const c = (n: number) => fromCm(n, units);
  const dim = t(`size.dim.${r.dim}`);
  const verdict = t(`size.verdict.${r.verdict}`);
  let text: string;
  if (r.source === 'reference') {
    text = t('size.reasonRef', { dim, garment: c(r.garment), diff: signed(c(r.diff)), tol: c(r.range![1]), unit });
  } else if (kind === 'shoes') {
    text = t('size.reasonShoes', { garment: c(r.garment), diff: signed(c(r.diff)), min: c(r.range![0]), max: c(r.range![1]), unit });
  } else {
    text = t('size.reasonBody', { dim, garment: c(r.garment), diff: signed(c(r.diff)), fit: t(`fit.${fit}`), min: c(r.range![0]), max: c(r.range![1]), unit });
  }
  return `${verdict} · ${text}`;
}
