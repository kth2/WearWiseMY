import type { MessageKey } from '@/i18n';
import { withBase } from '@/lib/basePath';
import registry from './inspirationRegistry.json';

/**
 * Inspiration library (1G). Every photo comes from a source whose licence allows use in an app,
 * and is listed in inspirationRegistry.json with its source page, photographer, licence and
 * download date (see docs/images.md). Photos are stored in public/inspiration/ as small WebP files.
 * The library is only for showing styles; it is never used as AI training data.
 */

export type Region = 'jp' | 'kr' | 'cntw' | 'sea' | 'general';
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
}

export const REGIONS: Region[] = ['jp', 'kr', 'cntw', 'sea', 'general'];

export const REGION_LABEL: Record<Region, MessageKey> = {
  jp: 'inspiration.region.jp',
  kr: 'inspiration.region.kr',
  cntw: 'inspiration.region.cntw',
  sea: 'inspiration.region.sea',
  general: 'inspiration.region.general',
};

export const FALLBACK_IMAGE: Record<Region, string> = {
  jp: '/fallback/jp.svg',
  kr: '/fallback/kr.svg',
  cntw: '/fallback/cntw.svg',
  sea: '/fallback/sea.svg',
  general: '/fallback/general.svg',
};

export const STYLES: InspirationStyle[] = [
  { id: 'tokyo-street', region: 'jp', title: 'inspiration.style.tokyoStreet', pinterestQuery: 'tokyo street fashion outfit' },
  { id: 'harajuku', region: 'jp', title: 'inspiration.style.harajuku', pinterestQuery: 'harajuku fashion outfit' },
  { id: 'jp-minimal', region: 'jp', title: 'inspiration.style.jpMinimal', pinterestQuery: 'japanese minimalist outfit' },
  { id: 'jp-casual', region: 'jp', title: 'inspiration.style.jpCasual', pinterestQuery: 'japanese casual outfit' },
  { id: 'jp-avant-garde', region: 'jp', title: 'inspiration.style.jpAvantGarde', pinterestQuery: 'japanese avant garde fashion' },
  { id: 'jp-office', region: 'jp', title: 'inspiration.style.jpOffice', pinterestQuery: 'japanese office outfit' },
  { id: 'kr-minimal', region: 'kr', title: 'inspiration.style.krMinimal', pinterestQuery: 'korean minimalist outfit' },
  { id: 'kr-smart-casual', region: 'kr', title: 'inspiration.style.krSmartCasual', pinterestQuery: 'korean smart casual outfit' },
  { id: 'kr-street', region: 'kr', title: 'inspiration.style.krStreet', pinterestQuery: 'korean streetwear outfit' },
  { id: 'kr-office', region: 'kr', title: 'inspiration.style.krOffice', pinterestQuery: 'korean office outfit' },
  { id: 'kr-casual', region: 'kr', title: 'inspiration.style.krCasual', pinterestQuery: 'korean casual outfit' },
  { id: 'cn-contemporary', region: 'cntw', title: 'inspiration.style.cnContemporary', pinterestQuery: 'chinese contemporary fashion outfit' },
  { id: 'cn-street', region: 'cntw', title: 'inspiration.style.cnStreet', pinterestQuery: 'chinese urban streetwear outfit' },
  { id: 'cn-elegant', region: 'cntw', title: 'inspiration.style.cnElegant', pinterestQuery: 'elegant chinese fashion outfit' },
  { id: 'cn-heritage', region: 'cntw', title: 'inspiration.style.cnHeritage', pinterestQuery: 'modern chinese style outfit new chinese style' },
  { id: 'my-everyday', region: 'sea', title: 'inspiration.style.myEveryday', pinterestQuery: 'malaysia everyday outfit' },
  { id: 'sg-urban', region: 'sea', title: 'inspiration.style.sgUrban', pinterestQuery: 'singapore street style outfit' },
  { id: 'id-contemporary', region: 'sea', title: 'inspiration.style.idContemporary', pinterestQuery: 'indonesian contemporary batik outfit' },
  { id: 'tropical-casual', region: 'sea', title: 'inspiration.style.tropicalCasual', pinterestQuery: 'tropical casual outfit hot weather' },
  { id: 'sea-smart-casual', region: 'sea', title: 'inspiration.style.seaSmartCasual', pinterestQuery: 'smart casual outfit hot weather' },
  { id: 'modest', region: 'sea', title: 'inspiration.style.modest', pinterestQuery: 'modest fashion outfit' },
  { id: 'casual', region: 'general', title: 'inspiration.style.casual', pinterestQuery: 'casual outfit' },
  { id: 'formal', region: 'general', title: 'inspiration.style.formal', pinterestQuery: 'formal outfit' },
  { id: 'business', region: 'general', title: 'inspiration.style.business', pinterestQuery: 'business outfit' },
  { id: 'sporty', region: 'general', title: 'inspiration.style.sporty', pinterestQuery: 'sporty outfit athleisure' },
  { id: 'minimalist', region: 'general', title: 'inspiration.style.minimalist', pinterestQuery: 'minimalist outfit' },
  { id: 'elegant', region: 'general', title: 'inspiration.style.elegant', pinterestQuery: 'elegant outfit' },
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

/** Which side to show by default: the profile's choice, or everything when it is 'any'. */
export function sectionFromProfile(profileSection: string | undefined): Section {
  return profileSection === 'menswear' ? 'men' : profileSection === 'womenswear' ? 'women' : 'all';
}

export function imageSrc(img: InspirationImage): string {
  return withBase(img.file);
}

export function fallbackSrc(region: Region): string {
  return withBase(FALLBACK_IMAGE[region]);
}

/** Pinterest search for a style, opened on Pinterest itself (no API, nothing copied). */
export function pinterestSearchUrl(style: InspirationStyle, sectionWord = ''): string {
  const q = `${sectionWord ? `${sectionWord} ` : ''}${style.pinterestQuery}`;
  return `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`;
}

export interface HomeSlot {
  style: InspirationStyle;
  image: InspirationImage;
}

/** One cover per region for the home screen; these five photos are kept for offline use. */
export const HOME_COVERS: { styleId: string; imageId: string }[] = [
  { styleId: 'jp-minimal', imageId: 'pexels-15353293' },
  { styleId: 'kr-office', imageId: 'pexels-8460428' },
  { styleId: 'cn-heritage', imageId: 'pexels-33049852' },
  { styleId: 'my-everyday', imageId: 'pexels-38698481' },
  { styleId: 'minimalist', imageId: 'pexels-30005113' },
];

export function homeSlots(): HomeSlot[] {
  return HOME_COVERS.map(({ styleId, imageId }) => ({
    style: styleById(styleId)!,
    image: IMAGES.find((i) => i.id === imageId)!,
  }));
}

/** Cover photo for a style card: the first photo in the registry for that style. */
export function coverFor(styleId: string): InspirationImage | undefined {
  return IMAGES.find((i) => i.style === styleId);
}
