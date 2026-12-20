import { similarColour } from './rules';
import type { Template, TemplateItem } from '@/data/templates';
import { DEFAULT_NEUTRALS } from '@/data/profileOptions';
import type { AgeBand } from './age';
import type { Fit, Section } from '@/db/types';

/**
 * Basic wardrobe list engine (spec §5). Pure functions, no AI.
 * Age only picks a template and default order; the user's own preferences override it.
 */

export interface ChecklistInput {
  section: Section;
  band: AgeBand | null;
  occasions: string[];
  /** Ordered style ids (not used to filter; reserved for ordering in later phases). */
  styles?: string[];
  colours: Partial<Record<string, 'like' | 'dislike' | 'explore'>>;
  /** Per fit category, the user's fit. */
  fits: Partial<Record<string, Fit>>;
  /** What the user already has (from 我的衣橱). */
  owned: { category: string; colours: string[]; formality?: number }[];
}

export interface TemplateChoice {
  template: Template;
  exact: boolean;
}

/** Picks the template that best matches section, age band and occasions. */
export function selectTemplate(templates: Template[], input: Pick<ChecklistInput, 'section' | 'band' | 'occasions'>): TemplateChoice {
  let best: { t: Template; score: number } | null = null;
  for (const t of templates) {
    let score = 0;
    if (t.section === input.section) score += 100;
    else if (t.section === 'any' || input.section === 'any') score += 40;
    if (input.band && t.ageBands.includes(input.band)) score += 20;
    score += 5 * t.occasions.filter((o) => input.occasions.includes(o)).length;
    if (!best || score > best.score) best = { t, score };
  }
  if (!best) throw new Error('No templates');
  const t = best.t;
  const exact = t.section === input.section && (!input.band || t.ageBands.includes(input.band));
  return { template: t, exact };
}

export interface ChecklistItem {
  item: TemplateItem;
  /** Colours after removing disliked ones; liked first. */
  colours: string[];
  /** True when a disliked colour was replaced by a neutral. */
  colourReplaced: boolean;
  fit: Fit;
  /** Already owned: no need to buy (spec §5.6). */
  owned: boolean;
}

export function chooseColours(template: string[], prefs: ChecklistInput['colours']): { colours: string[]; replaced: boolean } {
  const allowed = template.filter((c) => prefs[c] !== 'dislike');
  let replaced = false;
  const result = [...allowed];
  while (result.length < template.length) {
    const sub = DEFAULT_NEUTRALS.find((n) => prefs[n] !== 'dislike' && !result.includes(n));
    if (!sub) break;
    result.push(sub);
    replaced = true;
  }
  const rank = (c: string) => (prefs[c] === 'like' ? 0 : prefs[c] === 'explore' ? 1 : 2);
  return { colours: result.sort((a, b) => rank(a) - rank(b)), replaced };
}

export function isOwned(item: TemplateItem, colours: string[], owned: ChecklistInput['owned']): boolean {
  return owned.some(
    (o) =>
      o.category === item.catalog &&
      o.colours.some((c) => [...colours, ...(item.colours as string[])].some((x) => similarColour(c, x))) &&
      (o.formality === undefined || o.formality === item.formality),
  );
}

export function buildChecklist(template: Template, input: ChecklistInput, fitCategoryOf: (catalog: string) => string | undefined): ChecklistItem[] {
  return [...template.items]
    .sort((a, b) => a.priority - b.priority)
    .map((item) => {
      const { colours, replaced } = chooseColours(item.colours, input.colours);
      const fitCat = fitCategoryOf(item.catalog);
      const fit = (fitCat && input.fits[fitCat]) || (item.fit as Fit | undefined) || 'regular';
      return { item, colours, colourReplaced: replaced, fit, owned: isOwned(item, colours, input.owned) };
    });
}
