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

type ShopSection = 'menswear' | 'womenswear';

/** Clothing shops, sports and shoe shops, online marketplaces. */
export const SHOP_GROUPS = ['clothes', 'sport', 'market'] as const;
export type ShopGroup = (typeof SHOP_GROUPS)[number];

export interface Retailer {
  id: string;
  name: string;
  lang: KeywordLang;
  group: ShopGroup;
  searchUrl: string;
  checked: string;
  categoryPages?: Partial<Record<ShopSection, Partial<Record<'tops' | 'bottoms' | 'shirts', string>>>>;
  /** The brand's official store on a marketplace, as a backup link. */
  officialStore?: { name: string; url: string };
  /** The kinds of clothes this shop sells. Left out: everything. */
  only?: CatalogId[];
  /** The shop's own word for a kind; these shops find more with a short search. */
  words?: Partial<Record<CatalogId, string>>;
  /** Leave the colour out of the search: the range is small. */
  noColour?: boolean;
  /** Added to the link to show men's or women's clothes, instead of a word in the search. */
  sectionParam?: Record<ShopSection, string>;
  /** The shop's own page for a kind of clothes, opened instead of a search. */
  kindPages?: Record<ShopSection, Partial<Record<CatalogId, string>>>;
}

export const RETAILERS = retailersData.retailers as Retailer[];

const SHOES = new Set<string>(Object.entries(CATALOG).filter(([, e]) => e.sizeKind === 'shoes').map(([id]) => id));

const sectionsOf = (section: Section): ShopSection[] => (section === 'any' ? ['menswear', 'womenswear'] : [section]);

function kindPage(retailer: Retailer, catalog: CatalogId, section: Section): string | undefined {
  return sectionsOf(section).map((s) => retailer.kindPages?.[s][catalog]).find(Boolean);
}

/** The shops worth opening for a kind of clothes. For shoes, shoe and sports shops come first. */
export function retailersFor(catalog: CatalogId, section: Section = 'any'): Retailer[] {
  const sells = RETAILERS.filter((r) => (r.kindPages ? kindPage(r, catalog, section) : !r.only || r.only.includes(catalog)));
  return SHOES.has(catalog) ? [...sells.filter((r) => r.group === 'sport'), ...sells.filter((r) => r.group !== 'sport')] : sells;
}

/** Shops under their headings, keeping the order they come in. For shoes, shoe and sports shops are the first group. */
export function groupShops<T>(items: T[], retailer: (item: T) => Retailer, catalog: CatalogId): { group: ShopGroup; items: T[] }[] {
  const order: ShopGroup[] = SHOES.has(catalog) ? ['sport', 'clothes', 'market'] : [...SHOP_GROUPS];
  return order.map((group) => ({ group, items: items.filter((i) => retailer(i).group === group) })).filter((g) => g.items.length);
}

/** Search words for shops with a small range of their own: gender, their word for the kind, colour. */
export function shortQuery(retailer: Retailer, catalog: CatalogId, colour: string | undefined, section: Section): string {
  const gender = section === 'any' || retailer.sectionParam || catalogEntry(catalog).sizeKind === 'none' ? undefined : GENDER_WORDS[section].en;
  return join('en', [gender, retailer.words?.[catalog] ?? CATALOG[catalog].words.en, colour && !retailer.noColour ? COLOUR_WORDS[colour]?.en : undefined]);
}

export const MAPS = retailersData.maps as { id: string; name: string; url: string; checked: string }[];
export const STORES = retailersData.stores as string[];

export function fillUrl(template: string, query: string): string {
  return template.replace('{q}', encodeURIComponent(query.trim()));
}

export function searchUrl(retailer: Retailer, query: string): string {
  return fillUrl(retailer.searchUrl, query);
}

/** The link for one kind of clothes at one shop: the shop's own page for it when there is one, else a search. */
export function shopUrl(retailer: Retailer, catalog: CatalogId, section: Section, query: string): string {
  const page = kindPage(retailer, catalog, section);
  if (page) return page;
  return searchUrl(retailer, query) + (section === 'any' ? '' : (retailer.sectionParam?.[section] ?? ''));
}

/** Brand category page used as a fallback when the brand's own search is poor. */
export function categoryPage(retailer: Retailer, catalog: CatalogId, section: Section): string | null {
  const group = catalogEntry(catalog).uniqlo;
  if (!group || !retailer.categoryPages) return null;
  for (const s of sectionsOf(section)) {
    const url = retailer.categoryPages[s]?.[group];
    if (url) return url;
  }
  return null;
}

export function mapUrl(mapId: string, place: string): string | null {
  const m = MAPS.find((x) => x.id === mapId);
  return m ? fillUrl(m.url, place) : null;
}
