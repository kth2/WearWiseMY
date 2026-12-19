import type { MeasurementType } from '@/db/types';

/**
 * Simple line figure with the measured line highlighted. Status: 仅示范 (demo drawing).
 * Coordinates are in a 120×240 box.
 */
const FIGURE = 'M60 18a12 12 0 1 1 0 .1M60 32v8M38 44h44l6 56-8 2-5-40v40l4 70h-12l-7-60-7 60H41l4-70V62l-5 40-8-2 6-56z';

const MARKS: Record<MeasurementType, { d: string; ellipse?: boolean }> = {
  height: { d: 'M100 6v226M95 6h10M95 232h10' },
  chest: { d: 'M36 62c0 6 48 6 48 0', ellipse: true },
  waist: { d: 'M40 92c0 5 40 5 40 0', ellipse: true },
  hip: { d: 'M39 110c0 6 42 6 42 0', ellipse: true },
  shoulder: { d: 'M38 44h44M38 40v8M82 40v8' },
  inseam: { d: 'M60 112v100' },
  weight: { d: 'M30 232h60M40 226h40v6H40z' },
  footLength: { d: 'M42 230h14M70 230h14' },
  fingerCircumference: { d: 'M88 104a4 4 0 1 0 0 .1' },
};

export function MeasureDiagram({ type, label }: { type: MeasurementType; label: string }) {
  const mark = MARKS[type];
  return (
    <svg viewBox="0 0 120 240" role="img" aria-label={label} className="h-28 w-14 shrink-0">
      <path d={FIGURE} fill="none" stroke="#5b564f" strokeWidth="1.5" strokeLinejoin="round" />
      <path d={mark.d} fill="none" stroke="#a8322a" strokeWidth="3" strokeLinecap="round" strokeDasharray={mark.ellipse ? '4 3' : undefined} />
    </svg>
  );
}
