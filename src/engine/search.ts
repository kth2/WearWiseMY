import retailersData from '@/data/retailers.json';
import { CATALOG, catalogEntry, COLOUR_WORDS, FABRIC_WORDS, FIT_WORDS, GENDER_WORDS, type CatalogId } from '@/data/catalog';
import type { Section } from '@/db/types';

/**
 * Shopping search links (spec §6). No scraping, no API: we only build search URLs.
 * Keywords come in three tiers; "放宽搜索" moves to the next, looser tier.
 * Gender (when known) and category words are always kept.
 */

export type KeywordLang = 'zh' | 'en';
export const TIERS = ['precise', 'general', 'loose'] as const;
export type Tier = (typeof TIERS)[number];

export interface KeywordSource {
  catalog: CatalogId;
  colour?: string;
  fit?: string;
  fabric?: string;
}

function join(lang: KeywordLang, parts: (string | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export function keywords(src: KeywordSource, section: Section, lang: KeywordLang, tier: Tier): string {
  const gender = section === 'any' ? undefined : GENDER_WORDS[section][lang];
  const category = CATALOG[src.catalog].words[lang];
  const colour = src.colour ? COLOUR_WORDS[src.colour]?.[lang] : undefined;
  const fit = src.fit && src.fit !== 'regular' ? FIT_WORDS[src.fit]?.[lang] : undefined;
  const fabric = src.fabric ? FABRIC_WORDS[src.fabric as keyof typeof FABRIC_WORDS]?.[lang] : undefined;
  if (tier === 'precise') return join(lang, [gender, fit, category, colour, fabric]);
  if (tier === 'general') return join(lang, [gender, category, colour]);
  return join(lang, [gender, category]);
}

export function nextTier(tier: Tier): Tier {
  const i = TIERS.indexOf(tier);
  return TIERS[Math.min(i + 1, TIERS.length - 1)]!;
}

export interface Retailer {
  id: string;
  name: string;
  lang: KeywordLang;
  searchUrl: string;
  checked: string;
  categoryPages?: Partial<Record<'menswear' | 'womenswear', Partial<Record<'tops' | 'bottoms' | 'shirts', string>>>>;
  /** The brand's official store on a marketplace, as a backup link. */
  officialStore?: { name: string; url: string };
  /** The kinds of clothes this shop sells. Left out: everything. */
  only?: CatalogId[];
  /** The shop's own word for a kind; these shops find more with a short search. */
  words?: Partial<Record<CatalogId, string>>;
}

export const RETAILERS = retailersData.retailers as Retailer[];

const SHOES = new Set<string>(Object.entries(CATALOG).filter(([, e]) => e.sizeKind === 'shoes').map(([id]) => id));

/** The shops worth opening for a kind of clothes. For shoes, shoe and sports shops come first. */
export function retailersFor(catalog: CatalogId): Retailer[] {
  const sells = RETAILERS.filter((r) => !r.only || r.only.includes(catalog));
  return SHOES.has(catalog) ? [...sells.filter((r) => r.only), ...sells.filter((r) => !r.only)] : sells;
}

/** Search words for shops with a small range of their own: gender, their word for the kind, colour. */
export function shortQuery(retailer: Retailer, catalog: CatalogId, colour: string | undefined, section: Section): string {
  const gender = section === 'any' || catalogEntry(catalog).sizeKind === 'none' ? undefined : GENDER_WORDS[section].en;
  return join('en', [gender, retailer.words?.[catalog] ?? CATALOG[catalog].words.en, colour ? COLOUR_WORDS[colour]?.en : undefined]);
}

export const MAPS = retailersData.maps as { id: string; name: string; url: string; checked: string }[];
export const STORES = retailersData.stores as string[];

export function fillUrl(template: string, query: string): string {
  return template.replace('{q}', encodeURIComponent(query.trim()));
}

export function searchUrl(retailer: Retailer, query: string): string {
  return fillUrl(retailer.searchUrl, query);
}

/** Brand category page used as a fallback when the brand's own search is poor. */
export function categoryPage(retailer: Retailer, catalog: CatalogId, section: Section): string | null {
  const group = catalogEntry(catalog).uniqlo;
  if (!group || !retailer.categoryPages) return null;
  const sections: ('menswear' | 'womenswear')[] = section === 'any' ? ['menswear', 'womenswear'] : [section];
  for (const s of sections) {
    const url = retailer.categoryPages[s]?.[group];
    if (url) return url;
  }
  return null;
}

export function mapUrl(mapId: string, place: string): string | null {
  const m = MAPS.find((x) => x.id === mapId);
  return m ? fillUrl(m.url, place) : null;
}
