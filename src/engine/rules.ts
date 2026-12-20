import rulesJson from '@/data/rules.json';

/** Typed view of src/data/rules.json (spec §5.4–5.5). */
export type Dimension = 'colour' | 'fit' | 'proportion' | 'occasion' | 'weather';
export const DIMENSIONS_ORDER: Dimension[] = ['colour', 'fit', 'proportion', 'occasion', 'weather'];

export type Requirement = 'collaredTop' | 'longBottom' | 'leatherShoes' | 'sportShoes' | 'closedShoes';

export interface RuleDef {
  id: string;
  enabled: boolean;
  text: { zh: string; en: string };
  [param: string]: unknown;
}

export interface OccasionRule {
  min: number;
  max: number;
  target: number;
  require: Requirement[];
}

export interface RuleSet {
  weights: Record<Dimension, number>;
  colours: { neutrals: string[]; notCounted: string[]; lightness: Record<string, number>; families: string[][] };
  rules: RuleDef[];
  occasions: Record<string, OccasionRule>;
  formalTarget: number;
  suggestions: Record<string, string[]>;
}

export const RULES = rulesJson as unknown as RuleSet;

export function rule(set: RuleSet, id: string): RuleDef | undefined {
  const r = set.rules.find((x) => x.id === id);
  return r && r.enabled ? r : undefined;
}

/** Returns a copy with one rule switched on or off (used by tests and future settings). */
export function withRule(set: RuleSet, id: string, enabled: boolean): RuleSet {
  return { ...set, rules: set.rules.map((r) => (r.id === id ? { ...r, enabled } : r)) };
}

/** Same colour or in the same family (navy/blue, khaki/beige, …). */
export function similarColour(a: string, b: string, set: RuleSet = RULES): boolean {
  if (a === b) return true;
  return set.colours.families.some((f) => f.includes(a) && f.includes(b));
}
