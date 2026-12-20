import type { FitCategory } from './profileOptions';

/**
 * Item kinds used by templates (spec §5.1, §9). Search words are written for how
 * sellers on each platform name things: Chinese for Taobao, English for the rest.
 */
export type SizeKind = 'top' | 'bottom' | 'dress' | 'shoes' | 'none';

export interface CatalogEntry {
  fitCategory?: FitCategory;
  sizeKind: SizeKind;
  /** Category words; zh for Taobao, en for Shopee/Lazada/Temu/brand sites. */
  words: { zh: string; en: string };
  /** Brand category pages used when a brand search is poor (UNIQLO / Padini). */
  uniqlo?: 'tops' | 'bottoms' | 'shirts';
}

export const CATALOG = {
  tshirt: { fitCategory: 'tshirt', sizeKind: 'top', words: { zh: '纯色圆领T恤', en: 'plain crew neck t-shirt' }, uniqlo: 'tops' },
  oxfordShirt: { fitCategory: 'shirt', sizeKind: 'top', words: { zh: '牛津纺衬衫', en: 'oxford shirt' }, uniqlo: 'shirts' },
  polo: { fitCategory: 'top', sizeKind: 'top', words: { zh: 'polo衫', en: 'polo shirt' }, uniqlo: 'shirts' },
  blouse: { fitCategory: 'shirt', sizeKind: 'top', words: { zh: '雪纺衬衫', en: 'blouse' }, uniqlo: 'tops' },
  overshirt: { fitCategory: 'shirt', sizeKind: 'top', words: { zh: '宽松衬衫外套', en: 'overshirt' }, uniqlo: 'shirts' },
  lightJacket: { fitCategory: 'outerwear', sizeKind: 'top', words: { zh: '薄款夹克', en: 'light jacket' }, uniqlo: 'tops' },
  cardigan: { fitCategory: 'outerwear', sizeKind: 'top', words: { zh: '薄开衫', en: 'light cardigan' }, uniqlo: 'tops' },
  chino: { fitCategory: 'trousers', sizeKind: 'bottom', words: { zh: '直筒休闲裤', en: 'straight chino' }, uniqlo: 'bottoms' },
  trousers: { fitCategory: 'trousers', sizeKind: 'bottom', words: { zh: '直筒西裤', en: 'straight trousers' }, uniqlo: 'bottoms' },
  jeans: { fitCategory: 'jeans', sizeKind: 'bottom', words: { zh: '直筒牛仔裤', en: 'straight jeans' }, uniqlo: 'bottoms' },
  shorts: { fitCategory: 'trousers', sizeKind: 'bottom', words: { zh: '休闲短裤', en: 'chino shorts' }, uniqlo: 'bottoms' },
  joggers: { fitCategory: 'trousers', sizeKind: 'bottom', words: { zh: '束脚运动裤', en: 'joggers' }, uniqlo: 'bottoms' },
  midiSkirt: { fitCategory: 'skirt', sizeKind: 'bottom', words: { zh: '中长半身裙', en: 'midi skirt' }, uniqlo: 'bottoms' },
  shirtDress: { fitCategory: 'top', sizeKind: 'dress', words: { zh: '衬衫连衣裙', en: 'shirt dress' } },
  whiteSneakers: { sizeKind: 'shoes', words: { zh: '小白鞋', en: 'white sneakers' } },
  loafers: { sizeKind: 'shoes', words: { zh: '乐福鞋', en: 'loafers' } },
  flats: { sizeKind: 'shoes', words: { zh: '平底鞋', en: 'flat shoes' } },
  lowHeels: { sizeKind: 'shoes', words: { zh: '低跟鞋', en: 'low heels' } },
  sandals: { sizeKind: 'shoes', words: { zh: '凉鞋', en: 'sandals' } },
  sportShoes: { sizeKind: 'shoes', words: { zh: '运动鞋', en: 'running shoes' } },
  belt: { sizeKind: 'none', words: { zh: '皮带', en: 'leather belt' } },
  watch: { sizeKind: 'none', words: { zh: '简约手表', en: 'minimalist watch' } },
  toteBag: { sizeKind: 'none', words: { zh: '托特包', en: 'tote bag' } },
  backpack: { sizeKind: 'none', words: { zh: '双肩包', en: 'backpack' } },
  cap: { sizeKind: 'none', words: { zh: '棒球帽', en: 'baseball cap' } },
  dressShoes: { sizeKind: 'shoes', words: { zh: '皮鞋', en: 'leather dress shoes' } },
  necklace: { sizeKind: 'none', words: { zh: '项链', en: 'necklace' } },
  earrings: { sizeKind: 'none', words: { zh: '耳环', en: 'earrings' } },
  ring: { sizeKind: 'none', words: { zh: '戒指', en: 'ring' } },
  bracelet: { sizeKind: 'none', words: { zh: '手链', en: 'bracelet' } },
  glasses: { sizeKind: 'none', words: { zh: '眼镜框', en: 'glasses frame' } },
  // Added for shop-the-look (after 1G).
  blazer: { fitCategory: 'outerwear', sizeKind: 'top', words: { zh: '西装外套', en: 'blazer' }, uniqlo: 'tops' },
  wideTrousers: { fitCategory: 'trousers', sizeKind: 'bottom', words: { zh: '阔腿裤', en: 'wide leg trousers' }, uniqlo: 'bottoms' },
  hoodie: { fitCategory: 'top', sizeKind: 'top', words: { zh: '连帽卫衣', en: 'hoodie' }, uniqlo: 'tops' },
  graphicTee: { fitCategory: 'tshirt', sizeKind: 'top', words: { zh: '印花T恤', en: 'graphic t-shirt' }, uniqlo: 'tops' },
  mandarinTop: { fitCategory: 'shirt', sizeKind: 'top', words: { zh: '新中式盘扣上衣', en: 'mandarin collar top' }, uniqlo: 'shirts' },
  cheongsam: { fitCategory: 'top', sizeKind: 'dress', words: { zh: '改良旗袍连衣裙', en: 'modern cheongsam dress' } },
  batikShirt: { fitCategory: 'shirt', sizeKind: 'top', words: { zh: '蜡染印花衬衫', en: 'batik shirt' }, uniqlo: 'shirts' },
  maxiDress: { fitCategory: 'top', sizeKind: 'dress', words: { zh: '长款连衣裙', en: 'maxi dress' } },
  maxiSkirt: { fitCategory: 'skirt', sizeKind: 'bottom', words: { zh: '长半身裙', en: 'maxi skirt' }, uniqlo: 'bottoms' },
  tunic: { fitCategory: 'top', sizeKind: 'top', words: { zh: '长款上衣', en: 'long tunic top' }, uniqlo: 'tops' },
} satisfies Record<string, CatalogEntry>;

export type CatalogId = keyof typeof CATALOG;

export function catalogEntry(id: CatalogId): CatalogEntry {
  return CATALOG[id];
}
export const CATALOG_IDS = Object.keys(CATALOG) as CatalogId[];

export const COLOUR_WORDS: Record<string, { zh: string; en: string }> = {
  black: { zh: '黑色', en: 'black' }, white: { zh: '白色', en: 'white' }, grey: { zh: '灰色', en: 'grey' },
  navy: { zh: '藏青', en: 'navy' }, khaki: { zh: '卡其', en: 'khaki' }, beige: { zh: '米色', en: 'beige' },
  brown: { zh: '棕色', en: 'brown' }, olive: { zh: '橄榄绿', en: 'olive' }, blue: { zh: '蓝色', en: 'blue' },
  lightBlue: { zh: '浅蓝', en: 'light blue' }, green: { zh: '绿色', en: 'green' }, red: { zh: '红色', en: 'red' },
  burgundy: { zh: '酒红', en: 'burgundy' }, pink: { zh: '粉色', en: 'pink' }, yellow: { zh: '黄色', en: 'yellow' },
  orange: { zh: '橙色', en: 'orange' }, purple: { zh: '紫色', en: 'purple' },
};

export const FABRICS = ['cotton', 'linen', 'quickDry', 'stretchCotton', 'denim', 'leather', 'canvas', 'polyester'] as const;
export type FabricId = (typeof FABRICS)[number];
export const FABRIC_WORDS: Record<FabricId, { zh: string; en: string }> = {
  cotton: { zh: '纯棉', en: 'cotton' }, linen: { zh: '亚麻', en: 'linen' }, quickDry: { zh: '速干', en: 'quick dry' },
  stretchCotton: { zh: '弹力棉', en: 'stretch cotton' }, denim: { zh: '牛仔布', en: 'denim' }, leather: { zh: '真皮', en: 'leather' },
  canvas: { zh: '帆布', en: 'canvas' }, polyester: { zh: '聚酯', en: 'polyester' },
};

export const FIT_WORDS: Record<string, { zh: string; en: string }> = {
  slim: { zh: '修身', en: 'slim fit' }, regular: { zh: '标准版', en: 'regular fit' },
  relaxed: { zh: '宽松', en: 'relaxed fit' }, oversized: { zh: 'oversize', en: 'oversized' },
};

export const GENDER_WORDS = { menswear: { zh: '男', en: 'men' }, womenswear: { zh: '女', en: 'women' } } as const;
