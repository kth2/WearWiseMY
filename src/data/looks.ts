import type { CatalogId, FabricId } from './catalog';
import type { Fit, Section as ProfileSection } from '@/db/types';
import { imagesFor } from './inspiration';
import type { OccasionId } from './profileOptions';

/**
 * Shop-the-look: for every inspiration style, the pieces that make the look (women and men),
 * and the shops that suit it. The app builds search links from these (no API, no scraping),
 * so it can point to the right kind of item in UNIQLO, Shopee and others, but it cannot name a
 * single product. Draft values for the user to review.
 */

export interface LookPiece {
  catalog: CatalogId;
  colour: string;
  fit: Fit;
  fabric: FabricId;
}

export interface Look {
  /** Empty for a menswear-only style (`only` in inspiration.ts). */
  women: LookPiece[];
  men: LookPiece[];
  /** Retailer ids from retailers.json, best first. */
  shops: string[];
  /** Style words added to marketplace searches (Shopee, Lazada, Taobao, Temu); brand sites don't need them. */
  marketWords?: { zh: string; en: string };
}

/** 'tshirt:white:relaxed:cotton' → piece. Keeps the table below short and easy to review. */
function p(spec: string): LookPiece {
  const [catalog, colour, fit, fabric] = spec.split(':') as [CatalogId, string, Fit, FabricId];
  return { catalog, colour, fit, fabric };
}
const ps = (...specs: string[]) => specs.map(p);

const JP = { zh: '日系', en: 'japanese style' };
const KR = { zh: '韩系', en: 'korean style' };
const CN = { zh: '新中式', en: 'chinese style' };

export const LOOKS: Record<string, Look> = {
  // Trending now
  'cool-blue': {
    women: ps('oxfordShirt:lightBlue:oversized:cotton', 'midiSkirt:white:regular:cotton', 'flats:white:regular:leather', 'toteBag:white:regular:canvas'),
    men: ps('oxfordShirt:lightBlue:relaxed:cotton', 'tshirt:white:regular:cotton', 'chino:beige:regular:stretchCotton', 'whiteSneakers:white:regular:canvas'),
    shops: ['uniqlo', 'padini', 'cottonon', 'shopee', 'taobao'],
    marketWords: { zh: '盐系 海蓝', en: 'light blue' },
  },
  softfit: {
    women: ps('blouse:beige:relaxed:linen', 'midiSkirt:beige:relaxed:cotton', 'flats:beige:regular:leather', 'toteBag:beige:regular:canvas'),
    men: ps('oxfordShirt:beige:relaxed:linen', 'wideTrousers:beige:relaxed:linen', 'tshirt:white:relaxed:cotton', 'loafers:brown:regular:leather'),
    shops: ['uniqlo', 'padini', 'hm', 'taobao', 'shopee'],
    marketWords: { zh: '垂感 简约', en: 'soft drape minimal' },
  },
  'city-boy': {
    women: ps('oxfordShirt:lightBlue:oversized:cotton', 'shorts:khaki:relaxed:cotton', 'whiteSneakers:white:regular:canvas', 'cap:navy:regular:cotton'),
    men: ps('overshirt:olive:oversized:cotton', 'tshirt:white:relaxed:cotton', 'wideTrousers:beige:relaxed:cotton', 'cap:navy:regular:cotton', 'whiteSneakers:white:regular:canvas'),
    shops: ['uniqlo', 'cottonon', 'taobao', 'shopee', 'pinduoduo'],
    marketWords: { zh: 'cityboy 日系', en: 'city boy' },
  },
  'quiet-luxury': {
    women: ps('blouse:white:regular:linen', 'trousers:beige:relaxed:linen', 'loafers:brown:regular:leather', 'belt:brown:regular:leather', 'toteBag:brown:regular:leather'),
    men: ps('polo:white:regular:cotton', 'trousers:beige:regular:linen', 'loafers:brown:regular:leather', 'belt:brown:regular:leather', 'watch:brown:regular:leather'),
    shops: ['uniqlo', 'padini', 'zara', 'hm', 'shopee'],
    marketWords: { zh: '老钱风', en: 'old money' },
  },
  'poet-core': {
    women: ps('blouse:white:relaxed:cotton', 'maxiSkirt:black:relaxed:polyester', 'loafers:black:regular:leather', 'glasses:black:regular:leather'),
    men: ps('oxfordShirt:white:relaxed:cotton', 'cardigan:beige:relaxed:cotton', 'trousers:brown:relaxed:cotton', 'glasses:black:regular:leather', 'loafers:brown:regular:leather'),
    shops: ['uniqlo', 'hm', 'taobao', 'shopee'],
    marketWords: { zh: '复古 学院', en: 'vintage academia' },
  },
  outdoor: {
    women: ps('lightJacket:green:relaxed:quickDry', 'joggers:beige:relaxed:quickDry', 'sportShoes:grey:regular:canvas', 'backpack:blue:regular:polyester', 'cap:black:regular:cotton'),
    men: ps('lightJacket:khaki:relaxed:quickDry', 'tshirt:black:regular:quickDry', 'joggers:khaki:relaxed:quickDry', 'sportShoes:grey:regular:canvas', 'cap:black:regular:cotton'),
    shops: ['decathlon', 'uniqlo', 'jdsports', 'shopee', 'taobao'],
    marketWords: { zh: '山系 户外', en: 'outdoor gorpcore' },
  },
  'power-suit': {
    women: ps('blazer:grey:oversized:polyester', 'tshirt:white:regular:cotton', 'wideTrousers:grey:relaxed:polyester', 'loafers:black:regular:leather', 'earrings:yellow:regular:leather'),
    men: ps('blazer:brown:oversized:polyester', 'tshirt:white:regular:cotton', 'wideTrousers:brown:relaxed:polyester', 'dressShoes:black:regular:leather'),
    shops: ['zara', 'hm', 'taobao', 'shopee', 'uniqlo'],
    marketWords: { zh: '廓形 复古', en: 'oversized vintage' },
  },
  'vintage-denim': {
    women: ps('lightJacket:lightBlue:relaxed:denim', 'tshirt:white:regular:cotton', 'jeans:blue:relaxed:denim', 'whiteSneakers:white:regular:canvas'),
    men: ps('lightJacket:blue:relaxed:denim', 'tshirt:white:regular:cotton', 'jeans:blue:relaxed:denim', 'whiteSneakers:white:regular:canvas'),
    shops: ['levis', 'cottonon', 'uniqlo', 'hm', 'shopee'],
    marketWords: { zh: '复古 水洗', en: 'vintage wash' },
  },
  resort: {
    women: ps('maxiDress:white:relaxed:linen', 'sandals:brown:regular:leather', 'toteBag:beige:regular:canvas', 'earrings:white:regular:leather'),
    men: ps('oxfordShirt:white:relaxed:linen', 'shorts:beige:regular:linen', 'sandals:brown:regular:leather', 'cap:beige:regular:cotton'),
    shops: ['cottonon', 'uniqlo', 'hm', 'padini', 'shopee'],
    marketWords: { zh: '海边度假', en: 'beach resort' },
  },
  // Shaved head (menswear only)
  'bald-casual': {
    women: [],
    men: ps('polo:black:regular:cotton', 'lightJacket:blue:regular:denim', 'jeans:blue:regular:denim', 'whiteSneakers:white:regular:canvas', 'glasses:black:regular:leather'),
    shops: ['uniqlo', 'levis', 'padini', 'cottonon', 'shopee'],
  },
  'bald-smart': {
    women: [],
    men: ps('blazer:black:regular:polyester', 'oxfordShirt:white:regular:cotton', 'trousers:black:regular:polyester', 'belt:black:regular:leather', 'dressShoes:black:regular:leather', 'glasses:grey:regular:leather'),
    shops: ['uniqlo', 'padini', 'zara', 'hm', 'shopee'],
  },
  'bald-minimal': {
    women: [],
    men: ps('oxfordShirt:black:relaxed:linen', 'wideTrousers:white:relaxed:linen', 'loafers:brown:regular:leather', 'watch:black:regular:leather'),
    shops: ['uniqlo', 'zara', 'hm', 'cottonon', 'shopee'],
    marketWords: { zh: '极简', en: 'minimalist' },
  },
  // Japan
  'tokyo-street': {
    women: ps('graphicTee:black:oversized:cotton', 'maxiSkirt:black:relaxed:polyester', 'whiteSneakers:white:regular:canvas', 'toteBag:black:regular:canvas'),
    men: ps('overshirt:black:oversized:cotton', 'tshirt:white:relaxed:cotton', 'wideTrousers:black:relaxed:cotton', 'whiteSneakers:white:regular:canvas'),
    shops: ['uniqlo', 'shopee', 'taobao', 'pinduoduo', 'hm'],
    marketWords: { zh: '日系街头', en: 'japanese streetwear' },
  },
  harajuku: {
    women: ps('graphicTee:pink:oversized:cotton', 'midiSkirt:black:regular:polyester', 'sportShoes:white:regular:canvas', 'backpack:black:regular:canvas'),
    men: ps('hoodie:purple:oversized:cotton', 'joggers:black:relaxed:cotton', 'sportShoes:white:regular:canvas', 'cap:black:regular:cotton'),
    shops: ['shopee', 'taobao', 'pinduoduo', 'temu', 'hm'],
    marketWords: { zh: '原宿风', en: 'harajuku style' },
  },
  'jp-minimal': {
    women: ps('tshirt:white:relaxed:cotton', 'wideTrousers:black:relaxed:linen', 'cardigan:beige:relaxed:cotton', 'flats:black:regular:leather'),
    men: ps('tshirt:black:relaxed:cotton', 'wideTrousers:black:relaxed:cotton', 'overshirt:grey:relaxed:linen', 'whiteSneakers:white:regular:leather'),
    shops: ['uniqlo', 'padini', 'shopee', 'taobao', 'pinduoduo'],
    marketWords: JP,
  },
  'jp-casual': {
    women: ps('blouse:beige:relaxed:cotton', 'wideTrousers:khaki:relaxed:cotton', 'whiteSneakers:white:regular:canvas', 'toteBag:beige:regular:canvas'),
    men: ps('overshirt:olive:relaxed:cotton', 'tshirt:white:regular:cotton', 'chino:beige:relaxed:cotton', 'whiteSneakers:white:regular:canvas'),
    shops: ['uniqlo', 'padini', 'shopee', 'taobao', 'pinduoduo'],
    marketWords: JP,
  },
  'jp-avant-garde': {
    women: ps('blouse:white:oversized:cotton', 'maxiSkirt:black:relaxed:polyester', 'lowHeels:black:regular:leather', 'earrings:black:regular:leather'),
    men: ps('overshirt:black:oversized:cotton', 'wideTrousers:black:oversized:cotton', 'dressShoes:black:regular:leather', 'necklace:black:regular:leather'),
    shops: ['taobao', 'pinduoduo', 'shopee', 'hm'],
    marketWords: { zh: '暗黑系 设计感', en: 'avant garde' },
  },
  'jp-office': {
    women: ps('blouse:white:regular:polyester', 'trousers:navy:regular:polyester', 'cardigan:navy:regular:cotton', 'flats:black:regular:leather'),
    men: ps('oxfordShirt:white:regular:cotton', 'trousers:grey:regular:polyester', 'blazer:navy:regular:polyester', 'dressShoes:black:regular:leather'),
    shops: ['uniqlo', 'padini', 'shopee'],
    marketWords: JP,
  },
  // Korea
  'kr-minimal': {
    women: ps('tshirt:white:regular:cotton', 'jeans:lightBlue:relaxed:denim', 'whiteSneakers:white:regular:leather', 'toteBag:black:regular:canvas'),
    men: ps('oxfordShirt:black:relaxed:cotton', 'chino:white:relaxed:cotton', 'whiteSneakers:white:regular:leather', 'watch:black:regular:leather'),
    shops: ['uniqlo', 'shopee', 'hm', 'taobao', 'pinduoduo'],
    marketWords: KR,
  },
  'kr-smart-casual': {
    women: ps('blazer:navy:relaxed:polyester', 'blouse:white:regular:polyester', 'midiSkirt:navy:regular:polyester', 'loafers:black:regular:leather'),
    men: ps('blazer:grey:relaxed:polyester', 'polo:navy:regular:cotton', 'trousers:grey:relaxed:polyester', 'loafers:black:regular:leather'),
    shops: ['shopee', 'uniqlo', 'hm', 'taobao', 'pinduoduo'],
    marketWords: KR,
  },
  'kr-street': {
    women: ps('hoodie:white:oversized:cotton', 'wideTrousers:grey:relaxed:cotton', 'sportShoes:white:regular:canvas', 'cap:white:regular:cotton'),
    men: ps('hoodie:navy:oversized:cotton', 'jeans:black:relaxed:denim', 'sportShoes:white:regular:canvas', 'backpack:black:regular:canvas'),
    shops: ['shopee', 'taobao', 'pinduoduo', 'hm', 'uniqlo'],
    marketWords: { zh: '韩系街头', en: 'korean streetwear' },
  },
  'kr-office': {
    women: ps('blazer:black:regular:polyester', 'blouse:white:regular:polyester', 'trousers:black:regular:polyester', 'lowHeels:black:regular:leather'),
    men: ps('blazer:black:slim:polyester', 'oxfordShirt:white:slim:cotton', 'trousers:black:slim:polyester', 'dressShoes:black:regular:leather'),
    shops: ['uniqlo', 'padini', 'shopee', 'hm'],
    marketWords: KR,
  },
  'kr-casual': {
    women: ps('oxfordShirt:lightBlue:oversized:cotton', 'wideTrousers:white:relaxed:cotton', 'loafers:black:regular:leather', 'toteBag:beige:regular:canvas'),
    men: ps('cardigan:grey:relaxed:cotton', 'tshirt:white:regular:cotton', 'jeans:blue:relaxed:denim', 'whiteSneakers:white:regular:canvas'),
    shops: ['shopee', 'uniqlo', 'hm', 'taobao', 'pinduoduo'],
    marketWords: KR,
  },
  // China · Taiwan
  'cn-contemporary': {
    women: ps('lightJacket:beige:relaxed:cotton', 'tshirt:white:regular:cotton', 'shorts:lightBlue:regular:denim', 'loafers:black:regular:leather'),
    men: ps('lightJacket:black:relaxed:polyester', 'tshirt:white:regular:cotton', 'trousers:black:relaxed:polyester', 'whiteSneakers:white:regular:leather'),
    shops: ['taobao', 'pinduoduo', 'shopee', 'uniqlo', 'padini'],
    marketWords: { zh: '高级感', en: 'chic' },
  },
  'cn-street': {
    women: ps('mandarinTop:navy:relaxed:cotton', 'wideTrousers:navy:relaxed:cotton', 'sportShoes:white:regular:canvas', 'cap:black:regular:cotton'),
    men: ps('lightJacket:purple:oversized:polyester', 'graphicTee:black:oversized:cotton', 'joggers:black:relaxed:cotton', 'sportShoes:white:regular:canvas'),
    shops: ['taobao', 'pinduoduo', 'shopee', 'temu'],
    marketWords: { zh: '国潮', en: 'streetwear' },
  },
  'cn-elegant': {
    women: ps('cheongsam:lightBlue:slim:polyester', 'lowHeels:white:regular:leather', 'earrings:white:regular:leather', 'necklace:white:regular:leather'),
    men: ps('mandarinTop:white:regular:linen', 'trousers:black:regular:polyester', 'loafers:black:regular:leather', 'watch:brown:regular:leather'),
    shops: ['taobao', 'pinduoduo', 'shopee', 'lazada'],
    marketWords: CN,
  },
  'cn-heritage': {
    women: ps('mandarinTop:green:regular:linen', 'maxiSkirt:white:relaxed:linen', 'flats:black:regular:leather', 'bracelet:green:regular:leather'),
    men: ps('mandarinTop:black:relaxed:linen', 'wideTrousers:black:relaxed:linen', 'loafers:black:regular:leather', 'bracelet:brown:regular:leather'),
    shops: ['taobao', 'pinduoduo', 'shopee', 'lazada'],
    marketWords: CN,
  },
  // Southeast Asia
  'my-everyday': {
    women: ps('shirtDress:lightBlue:relaxed:cotton', 'whiteSneakers:white:regular:canvas', 'toteBag:beige:regular:canvas', 'cap:white:regular:cotton'),
    men: ps('polo:white:regular:cotton', 'chino:khaki:regular:stretchCotton', 'whiteSneakers:white:regular:canvas', 'watch:black:regular:leather'),
    shops: ['padini', 'uniqlo', 'shopee', 'lazada'],
  },
  'sg-urban': {
    women: ps('blouse:white:relaxed:cotton', 'maxiSkirt:black:relaxed:polyester', 'flats:black:regular:leather', 'glasses:black:regular:leather'),
    men: ps('oxfordShirt:white:relaxed:linen', 'chino:black:slim:stretchCotton', 'loafers:brown:regular:leather', 'watch:black:regular:leather'),
    shops: ['uniqlo', 'hm', 'padini', 'shopee'],
  },
  'id-contemporary': {
    women: ps('blouse:pink:relaxed:cotton', 'maxiSkirt:brown:relaxed:cotton', 'sandals:black:regular:leather', 'toteBag:brown:regular:leather'),
    men: ps('batikShirt:navy:regular:cotton', 'chino:black:regular:stretchCotton', 'loafers:black:regular:leather', 'watch:brown:regular:leather'),
    shops: ['shopee', 'lazada', 'padini'],
    marketWords: { zh: '印尼蜡染', en: 'batik' },
  },
  'tropical-casual': {
    women: ps('blouse:yellow:relaxed:linen', 'shorts:white:regular:cotton', 'sandals:brown:regular:leather', 'toteBag:beige:regular:canvas'),
    men: ps('tshirt:green:relaxed:linen', 'chino:beige:relaxed:linen', 'sandals:brown:regular:leather', 'cap:beige:regular:cotton'),
    shops: ['uniqlo', 'padini', 'shopee', 'hm'],
  },
  'sea-smart-casual': {
    women: ps('blouse:white:regular:linen', 'trousers:beige:relaxed:linen', 'loafers:brown:regular:leather', 'watch:brown:regular:leather'),
    men: ps('oxfordShirt:lightBlue:regular:linen', 'chino:grey:regular:stretchCotton', 'loafers:brown:regular:leather', 'belt:brown:regular:leather'),
    shops: ['uniqlo', 'padini', 'shopee', 'lazada'],
  },
  modest: {
    women: ps('tunic:beige:relaxed:cotton', 'wideTrousers:black:relaxed:polyester', 'maxiSkirt:grey:relaxed:polyester', 'blazer:black:relaxed:polyester', 'flats:black:regular:leather'),
    men: ps('tunic:white:relaxed:cotton', 'trousers:black:relaxed:polyester', 'sandals:brown:regular:leather', 'watch:black:regular:leather'),
    shops: ['padini', 'uniqlo', 'shopee', 'lazada'],
    marketWords: { zh: '端庄', en: 'modest' },
  },
  // General
  casual: {
    women: ps('tshirt:grey:regular:cotton', 'jeans:lightBlue:relaxed:denim', 'lightJacket:beige:relaxed:cotton', 'whiteSneakers:white:regular:canvas'),
    men: ps('tshirt:grey:regular:cotton', 'jeans:navy:slim:denim', 'sportShoes:white:regular:canvas', 'cap:navy:regular:cotton'),
    shops: ['uniqlo', 'hm', 'padini', 'shopee'],
  },
  formal: {
    women: ps('blazer:black:regular:polyester', 'trousers:black:regular:polyester', 'blouse:white:regular:polyester', 'lowHeels:black:regular:leather'),
    men: ps('blazer:grey:regular:polyester', 'trousers:grey:regular:polyester', 'oxfordShirt:white:regular:cotton', 'dressShoes:black:regular:leather', 'belt:black:regular:leather'),
    shops: ['padini', 'uniqlo', 'hm', 'shopee'],
  },
  business: {
    women: ps('blazer:navy:regular:polyester', 'blouse:white:regular:polyester', 'trousers:navy:regular:polyester', 'loafers:black:regular:leather'),
    men: ps('blazer:beige:regular:polyester', 'oxfordShirt:white:regular:cotton', 'trousers:beige:regular:polyester', 'dressShoes:brown:regular:leather'),
    shops: ['uniqlo', 'padini', 'hm', 'shopee'],
  },
  sporty: {
    women: ps('hoodie:grey:relaxed:cotton', 'joggers:black:slim:quickDry', 'sportShoes:white:regular:canvas', 'cap:white:regular:cotton'),
    men: ps('tshirt:black:regular:quickDry', 'shorts:black:regular:quickDry', 'sportShoes:white:regular:canvas', 'cap:black:regular:cotton'),
    shops: ['uniqlo', 'hm', 'shopee', 'lazada'],
  },
  minimalist: {
    women: ps('tshirt:white:regular:cotton', 'wideTrousers:black:relaxed:polyester', 'blazer:black:relaxed:polyester', 'whiteSneakers:white:regular:leather'),
    men: ps('tshirt:white:regular:cotton', 'trousers:black:relaxed:cotton', 'overshirt:black:relaxed:cotton', 'loafers:black:regular:leather'),
    shops: ['uniqlo', 'padini', 'hm'],
  },
  elegant: {
    women: ps('maxiDress:black:regular:polyester', 'lowHeels:black:regular:leather', 'necklace:white:regular:leather', 'toteBag:black:regular:leather'),
    men: ps('blazer:navy:slim:polyester', 'oxfordShirt:white:slim:cotton', 'trousers:navy:slim:polyester', 'loafers:black:regular:leather'),
    shops: ['padini', 'hm', 'uniqlo', 'shopee'],
  },
};

/** Which inspiration styles fit each style the user picked in their profile (1B). */
export const PROFILE_STYLE_LOOKS: Record<string, string[]> = {
  casual: ['casual', 'jp-casual', 'kr-casual', 'tropical-casual', 'cool-blue', 'vintage-denim', 'resort', 'outdoor'],
  smartCasual: ['kr-smart-casual', 'sea-smart-casual', 'sg-urban', 'quiet-luxury', 'poet-core'],
  minimal: ['jp-minimal', 'kr-minimal', 'minimalist', 'softfit'],
  japanese: ['jp-casual', 'jp-minimal', 'tokyo-street', 'jp-office', 'harajuku', 'jp-avant-garde', 'city-boy'],
  korean: ['kr-casual', 'kr-minimal', 'kr-smart-casual', 'kr-office', 'kr-street'],
  office: ['jp-office', 'kr-office', 'business', 'sea-smart-casual', 'softfit', 'poet-core'],
  formal: ['formal', 'elegant', 'cn-elegant', 'power-suit'],
  traditional: ['cn-heritage', 'id-contemporary', 'modest', 'cn-elegant'],
};

/** Used when the user hasn't picked any style: Asian-first, with a hot-weather look. */
export const DEFAULT_LOOKS = ['jp-casual', 'kr-minimal', 'my-everyday', 'cn-contemporary', 'tropical-casual', 'sea-smart-casual', 'cool-blue', 'softfit'];

/** Added to the user's styles when they chose menswear and "光头" themselves in their profile; it only adds looks. */
const SHAVED = 'shavedHead';
export const SHAVED_LOOKS = ['bald-casual', 'bald-minimal', 'bald-smart'];
const SHAVED_OCCASIONS: Partial<Record<OccasionId, string[]>> = {
  work: ['bald-smart', 'bald-minimal'],
  interview: ['bald-smart'],
  wedding: ['bald-smart'],
  dining: ['bald-minimal', 'bald-smart'],
};

export function isShavedMenswear(section: ProfileSection | undefined, hair: Record<string, string[]> | undefined): boolean {
  return section === 'menswear' && !!hair?.length?.includes('shaved');
}

/** The profile's styles, plus the shaved-head looks when they apply. */
export function stylesWithHair(profileStyles: string[], section: ProfileSection | undefined, hair: Record<string, string[]> | undefined): string[] {
  return isShavedMenswear(section, hair) ? [SHAVED, ...profileStyles] : profileStyles;
}

/** Today's suggested styles: the user's picks in order of importance, each expanded to its looks, without repeats. */
export function lookCandidates(profileStyles: string[]): string[] {
  if (profileStyles.includes(SHAVED)) return [...SHAVED_LOOKS, ...lookCandidates(profileStyles.filter((s) => s !== SHAVED))];
  const out: string[] = [];
  for (const s of profileStyles) for (const id of PROFILE_STYLE_LOOKS[s] ?? []) if (!out.includes(id)) out.push(id);
  return out.length ? out : DEFAULT_LOOKS;
}

/** Looks that suit each occasion; an everyday outing simply follows the user's styles. */
export const OCCASION_LOOKS: Partial<Record<OccasionId, string[]>> = {
  work: ['jp-office', 'kr-office', 'business', 'sea-smart-casual'],
  interview: ['business', 'kr-office', 'jp-office'],
  wedding: ['elegant', 'formal', 'cn-elegant'],
  festive: ['cn-heritage', 'modest', 'id-contemporary', 'elegant'],
  dining: ['kr-smart-casual', 'elegant', 'sea-smart-casual', 'quiet-luxury'],
  sport: ['sporty', 'outdoor', 'kr-street', 'cn-street'],
};

export type LookSide = 'women' | 'men';

export const lookSide = (section: ProfileSection | undefined): LookSide | null => (section === 'menswear' ? 'men' : section === 'womenswear' ? 'women' : null);

const hasPhoto = (styleId: string, side: LookSide) => imagesFor(styleId, side).length > 0;

/**
 * Looks for an occasion: those that match the user's styles first, then the rest for that occasion.
 * Looks with no photo for the user's side go last, so the picture always fits the person.
 */
export function looksForOccasion(occasion: OccasionId, profileStyles: string[], side: LookSide | null): string[] {
  const mine = lookCandidates(profileStyles);
  const usual = OCCASION_LOOKS[occasion];
  const fit = usual && profileStyles.includes(SHAVED) ? [...(SHAVED_OCCASIONS[occasion] ?? []), ...usual] : usual;
  const ordered = fit ? [...fit.filter((s) => mine.includes(s)), ...fit.filter((s) => !mine.includes(s))] : mine;
  return side ? [...ordered.filter((s) => hasPhoto(s, side)), ...ordered.filter((s) => !hasPhoto(s, side))] : ordered;
}

/**
 * The order of looks on the home screen: a different one each day from those that match the user's styles,
 * then ("换一套") the rest of those, then the others for the occasion.
 */
export function looksForToday(occasion: OccasionId, profileStyles: string[], side: LookSide | null, date: Date): string[] {
  const all = looksForOccasion(occasion, profileStyles, side);
  const mine = lookCandidates(profileStyles);
  const matching = profileStyles.length ? all.filter((s) => mine.includes(s) && (!side || hasPhoto(s, side))) : all;
  const first = matching.length ? matching : all;
  const start = dayNumber(date) % first.length;
  return [...first.slice(start), ...first.slice(0, start), ...all.filter((s) => !first.includes(s))];
}

/** Which side a look is shown for. With "no preference" the two sides take turns. */
export function sideForLook(section: ProfileSection | undefined, styleId: string, turn: number): LookSide {
  const own = lookSide(section);
  if (own) return own;
  const next: LookSide = turn % 2 ? 'men' : 'women';
  return hasPhoto(styleId, next) ? next : next === 'women' ? 'men' : 'women';
}

export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}
