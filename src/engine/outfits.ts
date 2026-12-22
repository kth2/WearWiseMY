import { CATALOG, catalogEntry, type CatalogId } from '@/data/catalog';
import { ITEM_META, type ItemMeta, type Slot } from '@/data/wardrobe';
import type { Fit } from '@/db/types';
import { checkRow, type Body, type GarmentKind } from './sizeCheck';
import { RULES, rule, similarColour, DIMENSIONS_ORDER, type Dimension, type OccasionRule, type Requirement, type RuleSet } from './rules';

/**
 * Outfit engine (spec §5.4, §5.5, §8.3, §8.4, §9). Pure functions, no AI.
 * Only uses what the user owns. Hard rules remove a combination; the score only
 * says how well the known rules match, never whether it looks good.
 */

export interface OwnedItem {
  id: number;
  category: string;
  photoId?: number;
  colours: string[];
  pattern?: string;
  fabric?: string;
  formality?: number;
  fit?: Fit;
  metal?: string;
  neckline?: string;
  necklaceLength?: string;
  garmentMeasurements?: Record<string, number>;
}

export interface Weather {
  tempC: number;
  rain: boolean;
}

export interface OutfitContext {
  occasion: string;
  disliked: string[];
  /** Fit preference by fit category (spec §4.3). */
  fits: Partial<Record<string, Fit>>;
  body: Body;
  weather?: Weather;
  /** The user says they will be in air-con today. */
  aircon?: boolean;
  /** The user said they wear hats (self-selected in the profile). */
  wearsHat?: boolean;
  /** itemId -> ISO time last worn. */
  lastWorn: Record<number, string>;
  now: Date;
}

export interface Outfit {
  items: OwnedItem[];
  /** 0–100, normalised over known dimensions only. */
  score: number;
  dims: Partial<Record<Dimension, number>>;
  known: Dimension[];
  missing: Dimension[];
  /** Ids of rules from rules.json this outfit follows. */
  rules: string[];
  /** Items worn within the "recent" window. */
  recentIds: number[];
}

export interface Missing {
  need: Requirement | 'top' | 'bottom' | 'shoes' | 'formality';
  suggestions: string[];
}

export function metaOf(item: OwnedItem): ItemMeta | undefined {
  return ITEM_META[item.category as CatalogId];
}
export const slotOf = (item: OwnedItem): Slot | undefined => metaOf(item)?.slot;
export const formalityOf = (item: OwnedItem): number => item.formality ?? metaOf(item)?.formality ?? 3;
const mainColour = (item: OwnedItem): string => item.colours[0] ?? '';
const patterned = (item: OwnedItem) => !!item.pattern && item.pattern !== 'solid';

export function occasionRule(occasion: string, set: RuleSet = RULES): OccasionRule {
  return (set.occasions[occasion] ?? set.occasions.daily)!;
}
const isFormal = (occ: OccasionRule, set: RuleSet) => occ.target >= set.formalTarget;

// ---------- hard rules (each one testable on its own) ----------

/** colour.maxMain: distinct main colours, black/white/grey not counted. */
export function mainColourCount(clothes: OwnedItem[], set: RuleSet = RULES): number {
  return new Set(clothes.map(mainColour).filter((c) => !set.colours.notCounted.includes(c))).size;
}
export function passesMaxMain(clothes: OwnedItem[], set: RuleSet = RULES): boolean {
  const r = rule(set, 'colour.maxMain');
  return !r || mainColourCount(clothes, set) <= (r.max as number);
}

/** colour.avoidDisliked: the item's main colour is not one the user dislikes. */
export function passesDisliked(item: OwnedItem, disliked: string[], set: RuleSet = RULES): boolean {
  return !rule(set, 'colour.avoidDisliked') || !disliked.includes(mainColour(item));
}

/** formality.maxSpread */
export function passesFormalitySpread(clothes: OwnedItem[], set: RuleSet = RULES): boolean {
  const r = rule(set, 'formality.maxSpread');
  if (!r || clothes.length === 0) return true;
  const f = clothes.map(formalityOf);
  return Math.max(...f) - Math.min(...f) <= (r.max as number);
}

/** pattern.maxOne */
export function passesPattern(clothes: OwnedItem[], set: RuleSet = RULES): boolean {
  return !rule(set, 'pattern.maxOne') || clothes.filter(patterned).length <= 1;
}

export function meetsRequirement(req: Requirement, clothes: OwnedItem[]): boolean {
  return clothes.some((i) => {
    const m = metaOf(i);
    if (!m) return false;
    switch (req) {
      case 'collaredTop':
        return (m.slot === 'top' || m.slot === 'onePiece') && (!!m.collared || i.neckline === 'collar');
      case 'longBottom':
        return (m.slot === 'bottom' || m.slot === 'onePiece') && !!m.long;
      case 'leatherShoes':
        return m.slot === 'shoes' && !!m.leatherShoes;
      case 'sportShoes':
        return m.slot === 'shoes' && !!m.sportShoes;
      case 'closedShoes':
        return m.slot === 'shoes' && !!m.closedShoes;
    }
  });
}

/** occasion.requirements: average formality within the occasion's range and every must-have present. */
export function passesOccasion(clothes: OwnedItem[], occ: OccasionRule, set: RuleSet = RULES): boolean {
  if (!rule(set, 'occasion.requirements')) return true;
  const avg = clothes.reduce((s, i) => s + formalityOf(i), 0) / clothes.length;
  return avg >= occ.min && avg <= occ.max && occ.require.every((r) => meetsRequirement(r, clothes));
}

/** shoes.formalDark: formal occasions need dark leather shoes. */
export function passesFormalShoes(shoes: OwnedItem | undefined, occ: OccasionRule, set: RuleSet = RULES): boolean {
  const r = rule(set, 'shoes.formalDark');
  if (!r || !isFormal(occ, set)) return true;
  if (!shoes) return false;
  return !!metaOf(shoes)?.leatherShoes && (r.darkColours as string[]).includes(mainColour(shoes));
}

/** accessory.beltMatchesShoes */
export function beltMatchesShoes(belt: OwnedItem, shoes: OwnedItem | undefined, set: RuleSet = RULES): boolean {
  if (!rule(set, 'accessory.beltMatchesShoes')) return true;
  return !!shoes && similarColour(mainColour(belt), mainColour(shoes), set);
}

/** accessory.metalUniform: at most one metal tone among items that have one. */
export function passesMetal(items: OwnedItem[], set: RuleSet = RULES): boolean {
  if (!rule(set, 'accessory.metalUniform')) return true;
  return new Set(items.map((i) => i.metal).filter(Boolean)).size <= 1;
}

/** accessory.count: how many watches and jewellery pieces this occasion takes. */
export function accessoryLimit(occ: OccasionRule, set: RuleSet = RULES): number {
  const r = rule(set, 'accessory.count');
  if (!r) return 99;
  return (isFormal(occ, set) ? r.formal : r.daily) as number;
}

/** accessory.necklineNecklace: crew neck takes a short chain, V-neck a medium or long one. */
export function necklaceSuits(necklace: OwnedItem, top: OwnedItem | undefined, set: RuleSet = RULES): boolean {
  if (!rule(set, 'accessory.necklineNecklace') || !top || !necklace.necklaceLength) return true;
  if (top.neckline === 'crew') return necklace.necklaceLength === 'short';
  if (top.neckline === 'v') return necklace.necklaceLength === 'medium' || necklace.necklaceLength === 'long';
  return true;
}

/** climate.outerOnlyWhenNeeded */
export function needsOuter(ctx: OutfitContext, set: RuleSet = RULES): boolean {
  const r = rule(set, 'climate.outerOnlyWhenNeeded');
  if (!r) return false;
  return !!ctx.aircon || (!!ctx.weather && ctx.weather.tempC < (r.coolC as number));
}

// ---------- scores (each 0–1, or undefined when unknown) ----------

const lightness = (c: string, set: RuleSet) => set.colours.lightness[c] ?? 0.5;

export function colourScore(top: OwnedItem | undefined, bottom: OwnedItem | undefined, clothes: OwnedItem[], set: RuleSet = RULES): number {
  if (!top || !bottom) return 1;
  const neutral = (i: OwnedItem) => set.colours.neutrals.includes(mainColour(i));
  if (clothes.every(neutral)) return 1;
  let s = 0.8;
  if (rule(set, 'colour.lightTopDarkBottom') && lightness(mainColour(top), set) > lightness(mainColour(bottom), set)) s = 1;
  if (rule(set, 'colour.neutralPairs') && (neutral(top) || neutral(bottom))) s = Math.max(s, 0.9);
  return s;
}

const VERDICT_SCORE = { fit: 1, loose: 0.6, tight: 0.3 } as const;

export function fitScore(base: OwnedItem[], ctx: Pick<OutfitContext, 'fits' | 'body'>): number | undefined {
  const scores: number[] = [];
  for (const item of base) {
    if (!item.garmentMeasurements) continue;
    if (!(item.category in CATALOG)) continue;
    const entry = catalogEntry(item.category as CatalogId);
    const kind: GarmentKind = entry.sizeKind === 'bottom' ? 'bottom' : 'top';
    const fit = item.fit ?? (entry.fitCategory ? ctx.fits[entry.fitCategory] : undefined) ?? 'regular';
    const r = checkRow(kind, { label: '', values: item.garmentMeasurements }, 'circumference', fit, ctx.body);
    if (r.verdict !== 'unknown') scores.push(VERDICT_SCORE[r.verdict]);
  }
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : undefined;
}

const LOOSE: Fit[] = ['relaxed', 'oversized'];
export function proportionScore(top: OwnedItem | undefined, bottom: OwnedItem | undefined, onePiece: OwnedItem | undefined): number | undefined {
  if (onePiece) return onePiece.fit ? 1 : undefined;
  if (!top?.fit || !bottom?.fit) return undefined;
  if (LOOSE.includes(top.fit) && LOOSE.includes(bottom.fit)) return 0.6;
  if (top.fit === 'slim' && bottom.fit === 'slim') return 0.85;
  return 1;
}

export function occasionScore(clothes: OwnedItem[], occ: OccasionRule): number {
  const avg = clothes.reduce((s, i) => s + formalityOf(i), 0) / clothes.length;
  return Math.max(0, 1 - Math.abs(avg - occ.target) / 4);
}

export function weatherScore(clothes: OwnedItem[], ctx: Pick<OutfitContext, 'weather' | 'aircon'>, set: RuleSet = RULES): number | undefined {
  const w = ctx.weather;
  if (!w) return undefined;
  const breathable = rule(set, 'climate.breathable');
  const outer = rule(set, 'climate.outerOnlyWhenNeeded');
  const body = clothes.filter((i) => slotOf(i) !== 'shoes');
  let s = 1;
  if (breathable && w.tempC >= (breathable.hotC as number)) {
    const fabrics = breathable.fabrics as string[];
    s = body.reduce((a, i) => a + (i.fabric === undefined ? 0.5 : fabrics.includes(i.fabric) ? 1 : 0), 0) / Math.max(1, body.length);
    if (!ctx.aircon && body.some((i) => slotOf(i) === 'outer')) s *= 0.7;
  } else if (outer && w.tempC < (outer.coolC as number)) {
    s = body.some((i) => slotOf(i) === 'outer') ? 1 : 0.7;
  }
  const shoes = clothes.find((i) => slotOf(i) === 'shoes');
  if (w.rain && shoes && (shoes.category === 'sandals' || shoes.fabric === 'canvas')) s *= 0.8;
  return s;
}

/** Weighted mean over known dimensions only; a missing one is never counted as 0 (spec §5.5). */
export function combineScores(dims: Partial<Record<Dimension, number>>, set: RuleSet = RULES): { score: number; known: Dimension[]; missing: Dimension[] } {
  const known = DIMENSIONS_ORDER.filter((d) => dims[d] !== undefined);
  const missing = DIMENSIONS_ORDER.filter((d) => dims[d] === undefined);
  const wsum = known.reduce((s, d) => s + set.weights[d], 0);
  const score = wsum === 0 ? 0 : known.reduce((s, d) => s + set.weights[d] * dims[d]!, 0) / wsum;
  return { score: Math.round(score * 100), known, missing };
}

// ---------- generation ----------

function isRecent(id: number, ctx: OutfitContext, set: RuleSet): boolean {
  const r = rule(set, 'wear.preferNotRecent');
  const at = ctx.lastWorn[id];
  if (!r || !at) return false;
  return ctx.now.getTime() - new Date(at).getTime() < (r.days as number) * 86_400_000;
}

const BELT_BOTTOMS = new Set(['chino', 'trousers', 'jeans', 'shorts']);

function pickAccessories(pool: OwnedItem[], top: OwnedItem | undefined, bottom: OwnedItem | undefined, shoes: OwnedItem | undefined, occ: OccasionRule, ctx: OutfitContext, set: RuleSet): OwnedItem[] {
  const fresh = (a: OwnedItem, b: OwnedItem) => Number(isRecent(a.id, ctx, set)) - Number(isRecent(b.id, ctx, set)) || Math.abs(formalityOf(a) - occ.target) - Math.abs(formalityOf(b) - occ.target);
  const chosen: OwnedItem[] = [];
  if (bottom && BELT_BOTTOMS.has(bottom.category)) {
    const belt = pool.filter((i) => slotOf(i) === 'belt' && beltMatchesShoes(i, shoes, set)).sort(fresh)[0];
    if (belt) chosen.push(belt);
  }
  const limit = accessoryLimit(occ, set);
  let count = 0;
  for (const a of pool.filter((i) => slotOf(i) === 'watch' || slotOf(i) === 'jewelry').sort(fresh)) {
    if (count >= limit) break;
    if (chosen.some((c) => c.category === a.category)) continue;
    if (!passesMetal([...chosen, a], set)) continue;
    if (a.category === 'necklace' && !necklaceSuits(a, top, set)) continue;
    chosen.push(a);
    count++;
  }
  if (ctx.wearsHat && rule(set, 'headwear.ifYouWearOne') && !isFormal(occ, set) && occ.target <= 2) {
    const hat = pool.filter((i) => slotOf(i) === 'headwear').sort(fresh)[0];
    if (hat) chosen.push(hat);
  }
  return chosen;
}

function followedRules(o: { top?: OwnedItem; bottom?: OwnedItem; shoes?: OwnedItem; clothes: OwnedItem[]; accessories: OwnedItem[]; recent: number }, occ: OccasionRule, ctx: OutfitContext, set: RuleSet): string[] {
  const ids: string[] = ['colour.maxMain', 'formality.maxSpread', 'pattern.maxOne', 'occasion.requirements'];
  if (ctx.disliked.length) ids.push('colour.avoidDisliked');
  if (o.clothes.some((i) => set.colours.neutrals.includes(mainColour(i)))) ids.push('colour.neutralPairs');
  if (o.top && o.bottom && lightness(mainColour(o.top), set) > lightness(mainColour(o.bottom), set)) ids.push('colour.lightTopDarkBottom');
  const br = rule(set, 'climate.breathable');
  if (ctx.weather && br && ctx.weather.tempC >= (br.hotC as number) && o.clothes.filter((i) => slotOf(i) !== 'shoes').every((i) => (br.fabrics as string[]).includes(i.fabric ?? ''))) ids.push('climate.breathable');
  if (o.clothes.some((i) => slotOf(i) === 'outer')) ids.push('climate.outerOnlyWhenNeeded');
  if (isFormal(occ, set) && o.shoes) ids.push('shoes.formalDark');
  if (o.accessories.some((i) => slotOf(i) === 'belt')) ids.push('accessory.beltMatchesShoes');
  if (o.accessories.some((i) => i.metal)) ids.push('accessory.metalUniform');
  if (o.accessories.some((i) => slotOf(i) === 'watch' || slotOf(i) === 'jewelry')) ids.push('accessory.count');
  if (o.accessories.some((i) => i.category === 'necklace')) ids.push('accessory.necklineNecklace');
  if (o.accessories.some((i) => slotOf(i) === 'headwear')) ids.push('headwear.ifYouWearOne');
  if (o.recent === 0 && rule(set, 'wear.preferNotRecent')) ids.push('wear.preferNotRecent');
  return ids.filter((id) => rule(set, id));
}

/** Up to `count` outfits from the user's own items, best first, each with a different base. */
export function generateOutfits(items: OwnedItem[], ctx: OutfitContext, set: RuleSet = RULES, count = 3): Outfit[] {
  const occ = occasionRule(ctx.occasion, set);
  const pool = items.filter((i) => metaOf(i) && i.colours.length > 0 && passesDisliked(i, ctx.disliked, set));
  const bySlot = (s: Slot) => pool.filter((i) => slotOf(i) === s);
  const bases: { top?: OwnedItem; bottom?: OwnedItem; onePiece?: OwnedItem }[] = [
    ...bySlot('onePiece').map((onePiece) => ({ onePiece })),
    ...bySlot('top').flatMap((top) => bySlot('bottom').map((bottom) => ({ top, bottom }))),
  ];
  const shoesList: (OwnedItem | undefined)[] = bySlot('shoes').length ? bySlot('shoes') : [undefined];
  const outers: (OwnedItem | undefined)[] = needsOuter(ctx, set) && bySlot('outer').length ? bySlot('outer') : rule(set, 'climate.outerOnlyWhenNeeded') ? [undefined] : [undefined, ...bySlot('outer')];

  const candidates: (Outfit & { rank: number; baseKey: string; top?: number; bottom?: number })[] = [];
  for (const b of bases) {
    for (const shoes of shoesList) {
      for (const outer of outers) {
        const base = [b.onePiece, b.top, b.bottom].filter(Boolean) as OwnedItem[];
        const clothes = [...base, ...(outer ? [outer] : []), ...(shoes ? [shoes] : [])];
        if (!passesMaxMain(clothes, set) || !passesFormalitySpread(clothes, set) || !passesPattern(clothes, set)) continue;
        if (!passesOccasion(clothes, occ, set) || !passesFormalShoes(shoes, occ, set)) continue;
        const accessories = pickAccessories(pool, b.top ?? b.onePiece, b.bottom, shoes, occ, ctx, set);
        const all = [...clothes, ...accessories];
        const recentIds = all.filter((i) => isRecent(i.id, ctx, set)).map((i) => i.id);
        const dims: Partial<Record<Dimension, number>> = {
          colour: colourScore(b.top, b.bottom, clothes, set),
          fit: fitScore(base, ctx),
          proportion: proportionScore(b.top, b.bottom, b.onePiece),
          occasion: occasionScore(clothes, occ),
          weather: weatherScore(clothes, ctx, set),
        };
        const { score, known, missing } = combineScores(dims, set);
        candidates.push({
          items: all,
          score,
          dims,
          known,
          missing,
          recentIds,
          rules: followedRules({ top: b.top, bottom: b.bottom, shoes, clothes, accessories, recent: recentIds.length }, occ, ctx, set),
          rank: score - recentIds.length * 5,
          baseKey: base.map((i) => i.id).join('+'),
          top: b.top?.id ?? b.onePiece?.id,
          bottom: b.bottom?.id,
        });
      }
    }
  }
  candidates.sort((a, b) => b.rank - a.rank || a.baseKey.localeCompare(b.baseKey));
  const picked: typeof candidates = [];
  // First pass: different top and different bottom; second pass: any different base.
  for (const c of candidates) {
    if (picked.length >= count) break;
    if (picked.some((p) => p.baseKey === c.baseKey || (c.top !== undefined && p.top === c.top) || (c.bottom !== undefined && p.bottom === c.bottom))) continue;
    picked.push(c);
  }
  for (const c of candidates) {
    if (picked.length >= count) break;
    if (!picked.some((p) => p.baseKey === c.baseKey)) picked.push(c);
  }
  return picked.map(({ items: i, score, dims, known, missing, rules, recentIds }) => ({ items: i, score, dims, known, missing, rules, recentIds }));
}

/** When no outfit works for the occasion, what is missing (spec §8.4). */
export function missingForOccasion(items: OwnedItem[], ctx: OutfitContext, set: RuleSet = RULES): Missing[] {
  const occ = occasionRule(ctx.occasion, set);
  const pool = items.filter((i) => metaOf(i) && passesDisliked(i, ctx.disliked, set));
  const has = (s: Slot) => pool.some((i) => slotOf(i) === s);
  const out: Missing['need'][] = [];
  if (!has('onePiece')) {
    if (!has('top')) out.push('top');
    if (!has('bottom')) out.push('bottom');
  }
  if (!has('shoes')) out.push('shoes');
  for (const r of occ.require) if (!meetsRequirement(r, pool)) out.push(r);
  if (isFormal(occ, set) && !out.includes('leatherShoes') && !pool.some((i) => passesFormalShoes(i, occ, set) && slotOf(i) === 'shoes')) out.push('leatherShoes');
  if (out.length === 0 && generateOutfits(items, ctx, set, 1).length === 0) out.push('formality');
  return out.map((need) => ({ need, suggestions: set.suggestions[need] ?? [] }));
}
