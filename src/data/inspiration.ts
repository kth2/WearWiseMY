import type { MessageKey } from '@/i18n';
import { withBase } from '@/lib/basePath';
import registry from './inspirationRegistry.json';

/**
 * Inspiration library (1G). Every photo comes from a source whose licence allows use in an app,
 * and is listed in inspirationRegistry.json with its source page, photographer, licence and
 * download date (see docs/images.md). Photos are stored in public/inspiration/ as small WebP files.
 * The library is only for showing styles; it is never used as AI training data.
 */

export type Region = 'trend' | 'shaved' | 'jp' | 'kr' | 'cntw' | 'sea' | 'general';
/** What the source page title says (woman, man, couple…). The app never guesses this from the photo. */
export type ShownAs = 'women' | 'men' | 'mixed' | 'unspecified';

export interface InspirationImage {
  id: string;
  region: Region;
  style: string;
  file: string;
  width: number;
  height: number;
  source: 'pexels' | 'unsplash' | 'pixabay' | 'openverse' | 'wikimedia';
  sourcePage: string;
  originalImageUrl: string;
  photographer: string;
  license: string;
  licenseUrl: string;
  downloadDate: string;
  shownAs: ShownAs;
  modelRelease: string;
  checks: string;
}

export interface InspirationStyle {
  id: string;
  region: Region;
  title: MessageKey;
  /** English words for the Pinterest search link. */
  pinterestQuery: string;
  /** Chinese words for the Xiaohongshu search link. */
  xhsQuery: string;
  /** For the "trending now" styles: where the idea comes from. The page is only linked, nothing is copied from it. */
  trend?: { source: MessageKey; url: string };
  /** A style shown for one side only; the women's / men's switch is hidden and the other view leaves it out. */
  only?: 'men';
  /** Short dressing tips, with the articles they come from. */
  tips?: { title: MessageKey; items: MessageKey[]; sources: { name: string; url: string }[] };
}

const SHAVED_TIPS = {
  title: 'shavedTips.title',
  items: ['shavedTips.collar', 'shavedTips.colour', 'shavedTips.glasses', 'shavedTips.beard', 'shavedTips.hat'],
  sources: [
    { name: 'MR PORTER', url: 'https://www.mrporter.com/en-au/journal/grooming/style-out-baldness-hair-loss-close-shave-guide-1178782' },
    { name: 'The Fashionisto', url: 'https://www.thefashionisto.com/story/how-to-look-good-bald/' },
  ],
} satisfies InspirationStyle['tips'];

const PINTEREST_2026 = { source: 'inspiration.trend.pinterest', url: 'https://www.harpersbazaar.com.sg/fashion/news-trends/pinterest-predicts-2026-trends' } as const;
const STREET_2026 = { source: 'inspiration.trend.bazaar', url: 'https://www.harpersbazaar.com.sg/fashion/street-style/spring-summer-2026-street-style-trends' } as const;
const SUMMER_2026 = { source: 'inspiration.trend.smzdm', url: 'https://post.smzdm.com/p/a5r7nwkk/' } as const;

export const REGIONS: Region[] = ['trend', 'shaved', 'jp', 'kr', 'cntw', 'sea', 'general'];

export const REGION_LABEL: Record<Region, MessageKey> = {
  trend: 'inspiration.region.trend',
  shaved: 'inspiration.region.shaved',
  jp: 'inspiration.region.jp',
  kr: 'inspiration.region.kr',
  cntw: 'inspiration.region.cntw',
  sea: 'inspiration.region.sea',
  general: 'inspiration.region.general',
};

export const FALLBACK_IMAGE: Record<Region, string> = {
  trend: '/fallback/general.svg',
  shaved: '/fallback/general.svg',
  jp: '/fallback/jp.svg',
  kr: '/fallback/kr.svg',
  cntw: '/fallback/cntw.svg',
  sea: '/fallback/sea.svg',
  general: '/fallback/general.svg',
};

export const STYLES: InspirationStyle[] = [
  // Trending in 2026. Ideas from Xiaohongshu, magazines and Pinterest (docs/images.md); the photos are ours from Pexels.
  { id: 'cool-blue', region: 'trend', title: 'inspiration.style.coolBlue', pinterestQuery: 'cool blue shirt outfit summer', xhsQuery: '盐系海蓝穿搭', trend: SUMMER_2026 },
  { id: 'softfit', region: 'trend', title: 'inspiration.style.softfit', pinterestQuery: 'soft neutral minimal outfit linen', xhsQuery: 'softfit穿搭', trend: { source: 'inspiration.trend.xhs', url: 'https://www.sohu.com/a/1052342410_121340436' } },
  { id: 'city-boy', region: 'trend', title: 'inspiration.style.cityBoy', pinterestQuery: 'city boy outfit japanese', xhsQuery: 'cityboy穿搭', trend: { source: 'inspiration.trend.popeye', url: 'https://popeyemagazine.jp/' } },
  { id: 'quiet-luxury', region: 'trend', title: 'inspiration.style.quietLuxury', pinterestQuery: 'old money outfit summer', xhsQuery: '老钱风穿搭', trend: SUMMER_2026 },
  { id: 'poet-core', region: 'trend', title: 'inspiration.style.poetCore', pinterestQuery: 'poetcore outfit', xhsQuery: '知识分子风穿搭', trend: PINTEREST_2026 },
  { id: 'outdoor', region: 'trend', title: 'inspiration.style.outdoor', pinterestQuery: 'gorpcore outfit', xhsQuery: '山系穿搭', trend: { source: 'inspiration.trend.hypebeast', url: 'https://hypebeast.com/search?s=gorpcore' } },
  { id: 'power-suit', region: 'trend', title: 'inspiration.style.powerSuit', pinterestQuery: '80s oversized suit outfit', xhsQuery: '廓形西装穿搭', trend: PINTEREST_2026 },
  { id: 'vintage-denim', region: 'trend', title: 'inspiration.style.vintageDenim', pinterestQuery: 'vintage double denim outfit', xhsQuery: '复古牛仔穿搭', trend: STREET_2026 },
  { id: 'resort', region: 'trend', title: 'inspiration.style.resort', pinterestQuery: 'beach resort linen outfit', xhsQuery: '海边度假穿搭', trend: STREET_2026 },
  // Shaved head, menswear only (asked for by the user). Photos are chosen by what the source page says or shows.
  { id: 'bald-casual', region: 'shaved', title: 'inspiration.style.baldCasual', pinterestQuery: 'bald asian man casual outfit', xhsQuery: '光头穿搭', only: 'men', tips: SHAVED_TIPS },
  { id: 'bald-smart', region: 'shaved', title: 'inspiration.style.baldSmart', pinterestQuery: 'bald asian man suit', xhsQuery: '光头西装穿搭', only: 'men', tips: SHAVED_TIPS },
  { id: 'bald-minimal', region: 'shaved', title: 'inspiration.style.baldMinimal', pinterestQuery: 'bald asian man minimalist outfit', xhsQuery: '光头黑白穿搭', only: 'men', tips: SHAVED_TIPS },
  { id: 'tokyo-street', region: 'jp', title: 'inspiration.style.tokyoStreet', pinterestQuery: 'tokyo street fashion outfit', xhsQuery: '东京街头穿搭' },
  { id: 'harajuku', region: 'jp', title: 'inspiration.style.harajuku', pinterestQuery: 'harajuku fashion outfit', xhsQuery: '原宿风穿搭' },
  { id: 'jp-minimal', region: 'jp', title: 'inspiration.style.jpMinimal', pinterestQuery: 'japanese minimalist outfit', xhsQuery: '日系极简穿搭' },
  { id: 'jp-casual', region: 'jp', title: 'inspiration.style.jpCasual', pinterestQuery: 'japanese casual outfit', xhsQuery: '日系休闲穿搭' },
  { id: 'jp-avant-garde', region: 'jp', title: 'inspiration.style.jpAvantGarde', pinterestQuery: 'japanese avant garde fashion', xhsQuery: '山本耀司风穿搭' },
  { id: 'jp-office', region: 'jp', title: 'inspiration.style.jpOffice', pinterestQuery: 'japanese office outfit', xhsQuery: '日系通勤穿搭' },
  { id: 'kr-minimal', region: 'kr', title: 'inspiration.style.krMinimal', pinterestQuery: 'korean minimalist outfit', xhsQuery: '韩系极简穿搭' },
  { id: 'kr-smart-casual', region: 'kr', title: 'inspiration.style.krSmartCasual', pinterestQuery: 'korean smart casual outfit', xhsQuery: '韩系轻熟穿搭' },
  { id: 'kr-street', region: 'kr', title: 'inspiration.style.krStreet', pinterestQuery: 'korean streetwear outfit', xhsQuery: '韩系街头穿搭' },
  { id: 'kr-office', region: 'kr', title: 'inspiration.style.krOffice', pinterestQuery: 'korean office outfit', xhsQuery: '韩系通勤穿搭' },
  { id: 'kr-casual', region: 'kr', title: 'inspiration.style.krCasual', pinterestQuery: 'korean casual outfit', xhsQuery: '韩系休闲穿搭' },
  { id: 'cn-contemporary', region: 'cntw', title: 'inspiration.style.cnContemporary', pinterestQuery: 'chinese contemporary fashion outfit', xhsQuery: '中国设计师风格穿搭' },
  { id: 'cn-street', region: 'cntw', title: 'inspiration.style.cnStreet', pinterestQuery: 'chinese urban streetwear outfit', xhsQuery: '国潮街头穿搭' },
  { id: 'cn-elegant', region: 'cntw', title: 'inspiration.style.cnElegant', pinterestQuery: 'elegant chinese fashion outfit', xhsQuery: '中式优雅穿搭' },
  { id: 'cn-heritage', region: 'cntw', title: 'inspiration.style.cnHeritage', pinterestQuery: 'modern chinese style outfit new chinese style', xhsQuery: '新中式穿搭' },
  { id: 'my-everyday', region: 'sea', title: 'inspiration.style.myEveryday', pinterestQuery: 'malaysia everyday outfit', xhsQuery: '马来西亚穿搭' },
  { id: 'sg-urban', region: 'sea', title: 'inspiration.style.sgUrban', pinterestQuery: 'singapore street style outfit', xhsQuery: '新加坡穿搭' },
  { id: 'id-contemporary', region: 'sea', title: 'inspiration.style.idContemporary', pinterestQuery: 'indonesian contemporary batik outfit', xhsQuery: '蜡染穿搭' },
  { id: 'tropical-casual', region: 'sea', title: 'inspiration.style.tropicalCasual', pinterestQuery: 'tropical casual outfit hot weather', xhsQuery: '热带度假穿搭' },
  { id: 'sea-smart-casual', region: 'sea', title: 'inspiration.style.seaSmartCasual', pinterestQuery: 'smart casual outfit hot weather', xhsQuery: '夏天通勤穿搭' },
  { id: 'modest', region: 'sea', title: 'inspiration.style.modest', pinterestQuery: 'modest fashion outfit', xhsQuery: '头巾穿搭' },
  { id: 'casual', region: 'general', title: 'inspiration.style.casual', pinterestQuery: 'casual outfit', xhsQuery: '美式休闲穿搭' },
  { id: 'formal', region: 'general', title: 'inspiration.style.formal', pinterestQuery: 'formal outfit', xhsQuery: '正装穿搭' },
  { id: 'business', region: 'general', title: 'inspiration.style.business', pinterestQuery: 'business outfit', xhsQuery: '商务穿搭' },
  { id: 'sporty', region: 'general', title: 'inspiration.style.sporty', pinterestQuery: 'sporty outfit athleisure', xhsQuery: '运动风穿搭' },
  { id: 'minimalist', region: 'general', title: 'inspiration.style.minimalist', pinterestQuery: 'minimalist outfit', xhsQuery: '极简穿搭' },
  { id: 'elegant', region: 'general', title: 'inspiration.style.elegant', pinterestQuery: 'elegant outfit', xhsQuery: '优雅穿搭' },
];

export const IMAGES: InspirationImage[] = registry as InspirationImage[];

export function styleById(id: string | null | undefined): InspirationStyle | undefined {
  return STYLES.find((s) => s.id === id);
}

export type Section = 'all' | 'women' | 'men';

/**
 * Photos for one style. The 'women' / 'men' views are strict: only photos labelled for that side,
 * plus photos that show both ('mixed'). A photo is never used to fill the other side's view.
 */
export function imagesFor(styleId: string, section: Section = 'all'): InspirationImage[] {
  return IMAGES.filter((img) => img.style === styleId && (section === 'all' || img.shownAs === section || img.shownAs === 'mixed'));
}

/** The styles of a group in the chosen view. */
export function stylesFor(region: Region, section: Section = 'all'): InspirationStyle[] {
  return STYLES.filter((s) => s.region === region && (!s.only || section === 'all' || section === s.only));
}

/** Which side to show by default: the profile's choice, or everything when it is 'any'. */
export function sectionFromProfile(profileSection: string | undefined): Section {
  return profileSection === 'menswear' ? 'men' : profileSection === 'womenswear' ? 'women' : 'all';
}

export function imageSrc(img: InspirationImage): string {
  return withBase(img.file);
}

/** The 480px version for lists and grids (scripts/make-thumbs.py), about a third of the full photo's size. */
export function smallImageSrc(img: InspirationImage): string {
  return withBase(img.file.replace('/inspiration/', '/inspiration/sm/'));
}

export function fallbackSrc(region: Region): string {
  return withBase(FALLBACK_IMAGE[region]);
}

/** Pinterest search for a style, opened on Pinterest itself (no API, nothing copied). */
export function pinterestSearchUrl(style: InspirationStyle, sectionWord = ''): string {
  const q = `${sectionWord ? `${sectionWord} ` : ''}${style.pinterestQuery}`;
  return `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`;
}

const XHS_SECTION: Record<Section, string> = { all: '', women: ' 女', men: ' 男' };

/** Xiaohongshu search for a style; on a phone ShopLink opens it in the Xiaohongshu app (no API, nothing copied). */
export function xhsSearchUrl(style: InspirationStyle, section: Section = 'all'): string {
  return `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(style.xhsQuery + XHS_SECTION[section])}`;
}

export interface Magazine {
  name: string;
  url: string;
  side: Section;
}

/** Fashion sections of magazines (opened 2026-12-23); only linked, their photos are copyrighted. */
export const MAGAZINES: Magazine[] = [
  { name: 'Vogue Taiwan', url: 'https://www.vogue.com.tw/fashion', side: 'women' },
  { name: 'ELLE Taiwan', url: 'https://www.elle.com/tw/fashion/', side: 'women' },
  { name: "Harper's BAZAAR Singapore", url: 'https://www.harpersbazaar.com.sg/fashion', side: 'women' },
  { name: 'Her World', url: 'https://www.herworld.com/style/fashion', side: 'women' },
  { name: 'GQ Taiwan', url: 'https://www.gq.com.tw/fashion', side: 'men' },
  { name: "Men's Folio", url: 'https://www.mens-folio.com/', side: 'men' },
  { name: 'Hypebeast', url: 'https://hypebeast.com/fashion', side: 'men' },
  { name: 'POPEYE', url: 'https://popeyemagazine.jp/', side: 'men' },
];

export function magazinesFor(section: Section): Magazine[] {
  return section === 'all' ? MAGAZINES : MAGAZINES.filter((m) => m.side === section);
}

export interface HomeSlot {
  style: InspirationStyle;
  image: InspirationImage;
}

type Cover = { styleId: string; imageId: string };

/**
 * One cover per group for the home screen, for each choice of clothes; these photos are kept for offline use
 * (scripts/build-sw.mjs reads the imageId values). The men's list has men only, the women's list women only.
 */
export const HOME_COVERS: Record<Section, Cover[]> = {
  all: [
    { styleId: 'cool-blue', imageId: 'pexels-36416931' },
    { styleId: 'jp-minimal', imageId: 'pexels-15353293' },
    { styleId: 'kr-office', imageId: 'pexels-8460428' },
    { styleId: 'cn-heritage', imageId: 'pexels-34003062' },
    { styleId: 'my-everyday', imageId: 'pexels-3015690' },
    { styleId: 'minimalist', imageId: 'pexels-4434394' },
  ],
  women: [
    { styleId: 'cool-blue', imageId: 'pexels-36416931' },
    { styleId: 'kr-casual', imageId: 'pexels-34586553' },
    { styleId: 'jp-minimal', imageId: 'pexels-15353293' },
    { styleId: 'cn-heritage', imageId: 'pexels-34003062' },
    { styleId: 'my-everyday', imageId: 'pexels-16791973' },
    { styleId: 'minimalist', imageId: 'pexels-4434394' },
  ],
  men: [
    { styleId: 'cool-blue', imageId: 'pexels-37450163' },
    { styleId: 'kr-casual', imageId: 'pexels-31188620' },
    { styleId: 'tokyo-street', imageId: 'pexels-5905734' },
    { styleId: 'cn-heritage', imageId: 'pexels-35933141' },
    { styleId: 'my-everyday', imageId: 'pexels-3015690' },
    { styleId: 'minimalist', imageId: 'pexels-30005113' },
  ],
};

export const imageById = (id: string): InspirationImage => IMAGES.find((i) => i.id === id)!;

export function homeSlots(section: Section = 'all'): HomeSlot[] {
  return HOME_COVERS[section].map(({ styleId, imageId }) => ({ style: styleById(styleId)!, image: imageById(imageId) }));
}

/** Large photo at the top of the inspiration page. */
export const HERO: Record<Section, string> = { all: 'pexels-34586553', women: 'pexels-34586553', men: 'pexels-5905734' };

/** Photos for the first-run questions: which clothes, and which looks (by profile style). */
export const SECTION_PHOTOS = { women: 'pexels-34586553', men: 'pexels-31188620' } as const;
export const STYLE_PHOTOS: Record<string, { women: string; men: string }> = {
  casual: { women: 'pexels-18904213', men: 'pexels-27258017' },
  smartCasual: { women: 'pexels-37830403', men: 'pexels-8052285' },
  minimal: { women: 'pexels-17542830', men: 'pexels-30005113' },
  japanese: { women: 'pexels-2605991', men: 'pexels-5905734' },
  korean: { women: 'pexels-10361742', men: 'pexels-20567766' },
  office: { women: 'pexels-7578695', men: 'pexels-8460428' },
  formal: { women: 'pexels-15255699', men: 'pexels-26820703' },
  traditional: { women: 'pexels-39771682', men: 'pexels-35933141' },
};

/** The photo that stands for a style on a large card: an upright one if there is one, always from the chosen side. */
export function coverFor(styleId: string, section: Section = 'all'): InspirationImage | undefined {
  const imgs = imagesFor(styleId, section);
  return imgs.find((i) => i.height > i.width * 1.2) ?? imgs[0];
}
