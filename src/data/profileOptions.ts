import type { Fit, MeasurementType, Section } from '@/db/types';

/**
 * Profile option lists (spec §4.2–4.6 and the 1B body/hair addition).
 * Labels live in src/i18n/*.json under the keys built by the helpers below;
 * a unit test checks that every key exists in both languages.
 */

export const SECTIONS: Section[] = ['menswear', 'womenswear', 'any'];

// §4.4: all styles are open to everyone, whatever the age or section.
export const STYLES = ['casual', 'smartCasual', 'minimal', 'japanese', 'korean', 'office', 'formal', 'traditional'] as const;
export type StyleId = (typeof STYLES)[number];

// §4.5
export const COLOURS = [
  'black', 'white', 'grey', 'navy', 'khaki', 'beige', 'brown', 'olive', 'blue', 'lightBlue',
  'green', 'red', 'burgundy', 'pink', 'yellow', 'orange', 'purple',
] as const;
export type ColourId = (typeof COLOURS)[number];
export const DEFAULT_NEUTRALS: ColourId[] = ['black', 'white', 'grey', 'navy', 'khaki', 'beige'];
export const COLOUR_HEX: Record<ColourId, string> = {
  black: '#1c1a17', white: '#ffffff', grey: '#8c8c8c', navy: '#1f2f4f', khaki: '#b9a57a', beige: '#e3d5bb',
  brown: '#6b4a2f', olive: '#6b6b3a', blue: '#2f5fa7', lightBlue: '#a9c6e8', green: '#3f7a4f', red: '#b3302b',
  burgundy: '#6e1f2c', pink: '#eab2bd', yellow: '#e8c547', orange: '#dd7a32', purple: '#6c4a8c',
};

// §4.6
export const OCCASIONS = ['daily', 'work', 'dining', 'wedding', 'festive', 'interview', 'sport'] as const;
export type OccasionId = (typeof OCCASIONS)[number];

// §4.3: per-category fit, default regular, no global fit.
export const FIT_CATEGORIES = ['top', 'tshirt', 'shirt', 'trousers', 'jeans', 'skirt', 'outerwear'] as const;
export type FitCategory = (typeof FIT_CATEGORIES)[number];
export const FITS: Fit[] = ['slim', 'regular', 'relaxed', 'oversized'];
export const DEFAULT_FIT: Fit = 'regular';

// §4.2: stored in cm (kg for weight). Ranges outside these are rejected as unreasonable.
export type MeasurementNeed = 'required' | 'suggested' | 'optional';
export interface MeasurementSpec {
  type: MeasurementType;
  need: MeasurementNeed;
  kind: 'length' | 'weight';
  min: number;
  max: number;
}
export const MEASUREMENTS: MeasurementSpec[] = [
  { type: 'height', need: 'required', kind: 'length', min: 120, max: 220 },
  { type: 'chest', need: 'required', kind: 'length', min: 40, max: 200 },
  { type: 'waist', need: 'required', kind: 'length', min: 40, max: 200 },
  { type: 'hip', need: 'required', kind: 'length', min: 40, max: 200 },
  { type: 'shoulder', need: 'suggested', kind: 'length', min: 25, max: 70 },
  { type: 'inseam', need: 'suggested', kind: 'length', min: 50, max: 110 },
  { type: 'weight', need: 'optional', kind: 'weight', min: 30, max: 250 },
  { type: 'footLength', need: 'optional', kind: 'length', min: 15, max: 35 },
  // 40–80 mm finger circumference, stored in cm like other lengths.
  { type: 'fingerCircumference', need: 'optional', kind: 'length', min: 4, max: 8 },
];
export const MEASUREMENT_BY_TYPE = Object.fromEntries(MEASUREMENTS.map((m) => [m.type, m])) as Record<MeasurementType, MeasurementSpec>;

// Body and hair: self-selected, optional, never inferred, never judged, never restrict styles.
export interface OptionGroup {
  id: string;
  multi: boolean;
  options: string[];
}

export const BODY_GROUPS: OptionGroup[] = [
  { id: 'silhouette', multi: false, options: ['shouldersWider', 'balancedDefinedWaist', 'balancedStraight', 'hipsWider', 'fullerMiddle', 'broadOverall', 'slimLong'] },
  { id: 'proportion', multi: false, options: ['longerTorso', 'balanced', 'longerLegs'] },
  { id: 'shoulders', multi: false, options: ['narrow', 'average', 'broad', 'sloped', 'square'] },
  { id: 'neck', multi: false, options: ['shorter', 'average', 'longer'] },
  { id: 'arms', multi: false, options: ['slimmer', 'average', 'fuller'] },
  { id: 'chest', multi: false, options: ['flatter', 'average', 'fuller', 'broadBack'] },
  { id: 'belly', multi: false, options: ['flat', 'slight', 'noticeable'] },
  { id: 'legs', multi: true, options: ['fullerThighs', 'fullerCalves', 'slimLegs', 'slightlyCurved'] },
];

export const HAIR_GROUPS: OptionGroup[] = [
  { id: 'length', multi: false, options: ['shaved', 'buzz', 'short', 'shortMedium', 'medium', 'long', 'waistLength'] },
  { id: 'density', multi: true, options: ['normal', 'thin', 'thinCrown', 'recedingHairline', 'mShapedHairline', 'thinTemples'] },
  { id: 'texture', multi: false, options: ['straight', 'naturalCurl', 'permed', 'coarse', 'fine'] },
  { id: 'styling', multi: true, options: ['sidePart', 'middlePart', 'slickedBack', 'fringe', 'textured', 'ponytail', 'bun', 'braids', 'locs'] },
  { id: 'colour', multi: false, options: ['black', 'darkBrown', 'lightBrown', 'dyedLight', 'grey', 'highlights'] },
  { id: 'headwear', multi: true, options: ['hat', 'headscarf', 'headband', 'glasses'] },
  { id: 'facialHair', multi: false, options: ['none', 'stubble', 'fullBeard', 'goatee', 'moustache'] },
];

/** Every group can be answered with "not sure". */
export const UNSURE = 'unsure';
