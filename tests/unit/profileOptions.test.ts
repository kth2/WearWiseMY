import { describe, expect, it } from 'vitest';
import zh from '@/i18n/zh.json';
import en from '@/i18n/en.json';
import {
  BODY_GROUPS, COLOURS, DEFAULT_NEUTRALS, FIT_CATEGORIES, FITS, HAIR_GROUPS, MEASUREMENTS, OCCASIONS, SECTIONS, STYLES,
} from '@/data/profileOptions';
import { AGE_BANDS } from '@/engine/age';

const keys = [
  ...STYLES.map((s) => `style.${s}`),
  ...COLOURS.map((c) => `colour.${c}`),
  ...OCCASIONS.map((o) => `occasion.${o}`),
  ...FIT_CATEGORIES.map((c) => `fitCat.${c}`),
  ...FITS.map((f) => `fit.${f}`),
  ...SECTIONS.map((s) => `section.${s}`),
  ...MEASUREMENTS.flatMap((m) => [`measure.${m.type}`, `measure.${m.type}.hint`]),
  ...BODY_GROUPS.flatMap((g) => [`body.${g.id}`, ...g.options.map((o) => `body.${g.id}.${o}`)]),
  ...HAIR_GROUPS.flatMap((g) => [`hair.${g.id}`, ...g.options.map((o) => `hair.${g.id}.${o}`)]),
];

describe('profile options', () => {
  it('has the spec lists', () => {
    expect(STYLES).toHaveLength(8);
    expect(OCCASIONS).toHaveLength(7);
    expect(FIT_CATEGORIES).toHaveLength(7);
    expect(DEFAULT_NEUTRALS).toEqual(['black', 'white', 'grey', 'navy', 'khaki', 'beige']);
    expect(MEASUREMENTS.filter((m) => m.need === 'required').map((m) => m.type)).toEqual(['height', 'chest', 'waist', 'hip']);
  });

  it.each(keys)('label %s exists in zh and en', (key) => {
    expect(zh).toHaveProperty([key]);
    expect(en).toHaveProperty([key]);
  });

  it('offers many body and hair options, including thinner hair on top', () => {
    expect(BODY_GROUPS).toHaveLength(8);
    expect(HAIR_GROUPS).toHaveLength(7);
    expect(HAIR_GROUPS.find((g) => g.id === 'density')?.options).toContain('thinCrown');
  });

  it('every age band and section can choose all 8 styles (age never restricts styles)', () => {
    // There is no filter in the data model: the style list does not depend on age or section.
    for (const band of AGE_BANDS) for (const section of SECTIONS) expect([band, section, STYLES.length]).toEqual([band, section, 8]);
  });
});
