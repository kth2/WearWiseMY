import type { Units } from '@/db/types';

/** Lengths are stored in cm; inches are only for display and input (spec §4.2). */
export const CM_PER_INCH = 2.54;

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function cmToIn(cm: number): number {
  return round1(cm / CM_PER_INCH);
}

export function inToCm(inches: number): number {
  return round1(inches * CM_PER_INCH);
}

/** Converts a length shown in `units` back to cm for storage. */
export function toCm(value: number, units: Units): number {
  return units === 'in' ? inToCm(value) : round1(value);
}

/** Converts a stored cm length to the number shown in `units`. */
export function fromCm(cm: number, units: Units): number {
  return units === 'in' ? cmToIn(cm) : round1(cm);
}
