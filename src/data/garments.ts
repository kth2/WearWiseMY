import { withBase } from '@/lib/basePath';
import type { Section as ProfileSection } from '@/db/types';
import registry from './garmentRegistry.json';

/**
 * Photos of kinds of clothes (a white T-shirt, black loafers…), so lists show clothes and not only words.
 * They are style examples, never a product for sale. Same licence rules as the inspiration photos (docs/images.md).
 */
export interface GarmentImage {
  id: string;
  catalog: string;
  colour: string;
  /** 'any' when only the garment shows or it suits both; otherwise the side it may appear on. */
  side: 'any' | 'women' | 'men';
  file: string;
  width: number;
  height: number;
  source: 'pexels';
  sourcePage: string;
  originalImageUrl: string;
  photographer: string;
  license: string;
  licenseUrl: string;
  downloadDate: string;
  modelRelease: string;
  checks: string;
}

export const GARMENTS: GarmentImage[] = registry as GarmentImage[];

export type GarmentSide = 'women' | 'men' | 'all';

export const sideFromSection = (s: ProfileSection | undefined): GarmentSide => (s === 'menswear' ? 'men' : s === 'womenswear' ? 'women' : 'all');

/** Colours close enough that the photo reads as the right colour. */
const NEAR: Record<string, string[]> = {
  navy: ['blue'], blue: ['navy', 'lightBlue'], lightBlue: ['blue'], beige: ['khaki', 'white'], khaki: ['beige'],
  olive: ['green'], green: ['olive'], burgundy: ['red'], red: ['burgundy'],
};

export interface GarmentMatch {
  image: GarmentImage;
  /** False when the photo shows the kind of garment in another colour. */
  colourMatches: boolean;
}

/** The best photo for a garment. A photo of the other side is never used; null means there is none to show. */
export function garmentPhoto(catalog: string, colour: string | undefined, side: GarmentSide = 'all'): GarmentMatch | null {
  const usable = GARMENTS.filter((g) => g.catalog === catalog && (side === 'all' || g.side === 'any' || g.side === side));
  if (!usable.length) return null;
  const exact = usable.find((g) => g.colour === colour && g.side === side) ?? usable.find((g) => g.colour === colour);
  if (exact) return { image: exact, colourMatches: true };
  const near = usable.find((g) => (NEAR[colour ?? ''] ?? []).includes(g.colour));
  if (near) return { image: near, colourMatches: true };
  return { image: usable[0]!, colourMatches: !colour };
}

export const garmentSrc = (g: GarmentImage): string => withBase(g.file);
