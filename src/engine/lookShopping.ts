import { CATALOG, COLOUR_WORDS, FABRIC_WORDS, FIT_WORDS, GENDER_WORDS } from '@/data/catalog';
import type { Look, LookPiece } from '@/data/looks';
import type { MeasurementType } from '@/db/types';
import { categoryPage, retailersFor, shopUrl, shortQuery, type Retailer } from './search';
import { buildSpec, type ShoppingSpec } from './shoppingSpec';
import { sizeHints } from './sizing';

/** Brand sites search their own range, so style words only add noise there. */
const BRANDS = new Set(['uniqlo', 'hm', 'padini']);

export type LookSection = 'women' | 'men';

export const toSection = (s: LookSection): 'womenswear' | 'menswear' => (s === 'women' ? 'womenswear' : 'menswear');

/** Search words for one piece at one shop. */
export function pieceQuery(piece: LookPiece, section: LookSection, retailer: Retailer, look: Look): string {
  if (retailer.only) return shortQuery(retailer, piece.catalog, piece.colour, toSection(section));
  const lang = retailer.lang;
  const entry = CATALOG[piece.catalog];
  const accessory = entry.sizeKind === 'none';
  const gender = accessory && retailer.lang !== 'zh' ? undefined : GENDER_WORDS[toSection(section)][lang];
  const category = entry.words[lang];
  const colour = COLOUR_WORDS[piece.colour]?.[lang];
  const fit = !accessory && (piece.fit === 'oversized' || piece.fit === 'slim' || piece.fit === 'relaxed') ? FIT_WORDS[piece.fit]?.[lang] : undefined;
  if (BRANDS.has(retailer.id)) return [gender, fit, category, colour].filter(Boolean).join(' ');
  const style = look.marketWords?.[lang];
  const fabric = accessory || piece.fabric === 'polyester' ? undefined : FABRIC_WORDS[piece.fabric]?.[lang];
  return [style, gender, fit, category, colour, fabric].filter(Boolean).join(' ');
}

export interface PieceLink {
  retailer: Retailer;
  url: string;
  /** Brand category page to try when the brand's own search shows nothing useful. */
  fallback: string | null;
}

export function pieceLinks(piece: LookPiece, section: LookSection, look: Look): PieceLink[] {
  const all = retailersFor(piece.catalog, toSection(section));
  // Every shop is offered: first the specialists for this piece, then those that suit the look, then the rest.
  const shoes = CATALOG[piece.catalog].sizeKind === 'shoes';
  const rank = (r: Retailer) => (shoes && r.group === 'sport' ? -1 : look.shops.includes(r.id) ? look.shops.indexOf(r.id) : look.shops.length);
  return [...all]
    .sort((a, b) => rank(a) - rank(b))
    .map((retailer) => ({
      retailer,
      url: shopUrl(retailer, piece.catalog, toSection(section), pieceQuery(piece, section, retailer, look)),
      fallback: categoryPage(retailer, piece.catalog, toSection(section)),
    }));
}

export function lookItemKey(styleId: string, section: LookSection, piece: LookPiece): string {
  return `look:${styleId}:${section}:${piece.catalog}:${piece.colour}`;
}

/** A shopping-list spec for one piece, with size hints from the user's own measurements when they have them. */
export function pieceSpec(
  styleId: string,
  section: LookSection,
  piece: LookPiece,
  latest: Partial<Record<MeasurementType, number>>,
  budget: { min?: number; max?: number } = {},
): ShoppingSpec {
  const entry = CATALOG[piece.catalog];
  return buildSpec({
    itemKey: lookItemKey(styleId, section, piece),
    catalog: piece.catalog,
    qty: 1,
    colours: [piece.colour],
    fit: piece.fit,
    fabric: piece.fabric,
    formality: 3,
    sizeHints: sizeHints(entry.sizeKind, piece.fit, latest),
    section: toSection(section),
    budgetMinRm: budget.min,
    budgetMaxRm: budget.max,
  });
}
