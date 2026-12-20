import type { CatalogId } from './catalog';

/**
 * How each catalog item takes part in an outfit (spec §8, §9).
 * Default formality is used when the user did not set one (1 = most casual, 5 = most formal).
 */
export type Slot = 'top' | 'bottom' | 'onePiece' | 'outer' | 'shoes' | 'belt' | 'watch' | 'jewelry' | 'bag' | 'headwear' | 'eyewear';

export interface ItemMeta {
  slot: Slot;
  formality: number;
  /** Has a collar (shirts, polos, shirt dresses). */
  collared?: boolean;
  /** Full-length bottom or long dress. */
  long?: boolean;
  /** Closed leather shoes suitable for formal occasions. */
  leatherShoes?: boolean;
  sportShoes?: boolean;
  closedShoes?: boolean;
}

export const ITEM_META: Record<CatalogId, ItemMeta> = {
  tshirt: { slot: 'top', formality: 1 },
  oxfordShirt: { slot: 'top', formality: 3, collared: true },
  polo: { slot: 'top', formality: 2, collared: true },
  blouse: { slot: 'top', formality: 3 },
  overshirt: { slot: 'outer', formality: 2 },
  lightJacket: { slot: 'outer', formality: 3 },
  cardigan: { slot: 'outer', formality: 2 },
  chino: { slot: 'bottom', formality: 3, long: true },
  trousers: { slot: 'bottom', formality: 4, long: true },
  jeans: { slot: 'bottom', formality: 2, long: true },
  shorts: { slot: 'bottom', formality: 1 },
  joggers: { slot: 'bottom', formality: 1, long: true },
  midiSkirt: { slot: 'bottom', formality: 3, long: true },
  shirtDress: { slot: 'onePiece', formality: 3, collared: true, long: true },
  whiteSneakers: { slot: 'shoes', formality: 2, closedShoes: true },
  loafers: { slot: 'shoes', formality: 4, leatherShoes: true, closedShoes: true },
  dressShoes: { slot: 'shoes', formality: 5, leatherShoes: true, closedShoes: true },
  flats: { slot: 'shoes', formality: 3, closedShoes: true },
  lowHeels: { slot: 'shoes', formality: 4, leatherShoes: true, closedShoes: true },
  sandals: { slot: 'shoes', formality: 1 },
  sportShoes: { slot: 'shoes', formality: 1, sportShoes: true, closedShoes: true },
  belt: { slot: 'belt', formality: 3 },
  watch: { slot: 'watch', formality: 3 },
  toteBag: { slot: 'bag', formality: 2 },
  backpack: { slot: 'bag', formality: 1 },
  cap: { slot: 'headwear', formality: 1 },
  necklace: { slot: 'jewelry', formality: 3 },
  earrings: { slot: 'jewelry', formality: 3 },
  ring: { slot: 'jewelry', formality: 3 },
  bracelet: { slot: 'jewelry', formality: 3 },
  glasses: { slot: 'eyewear', formality: 3 },
  blazer: { slot: 'outer', formality: 4 },
  wideTrousers: { slot: 'bottom', formality: 3, long: true },
  hoodie: { slot: 'top', formality: 1 },
  graphicTee: { slot: 'top', formality: 1 },
  mandarinTop: { slot: 'top', formality: 3, collared: true },
  cheongsam: { slot: 'onePiece', formality: 4, long: true },
  batikShirt: { slot: 'top', formality: 3, collared: true },
  maxiDress: { slot: 'onePiece', formality: 3, long: true },
  maxiSkirt: { slot: 'bottom', formality: 3, long: true },
  tunic: { slot: 'top', formality: 2 },
};

/** Order the wardrobe page and the add screen use. */
export const SLOTS: Slot[] = ['top', 'bottom', 'onePiece', 'outer', 'shoes', 'belt', 'watch', 'jewelry', 'bag', 'headwear', 'eyewear'];

export const PATTERNS = ['solid', 'stripe', 'check', 'print', 'dots'] as const;
export type PatternId = (typeof PATTERNS)[number];
export const METALS = ['gold', 'silver', 'roseGold'] as const;
export type MetalId = (typeof METALS)[number];
export const NECKLINES = ['crew', 'v', 'collar'] as const;
export type NecklineId = (typeof NECKLINES)[number];
export const NECKLACE_LENGTHS = ['short', 'medium', 'long'] as const;
export type NecklaceLengthId = (typeof NECKLACE_LENGTHS)[number];

/** Slots where metal colour matters (spec §9.2). */
export const METAL_SLOTS: Slot[] = ['watch', 'jewelry', 'belt', 'eyewear'];
