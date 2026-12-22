import { describe, expect, it } from 'vitest';
import { RETAILERS, MAPS, categoryPage, keywords, nextTier, retailersFor, searchUrl, shortQuery, fillUrl } from '@/engine/search';
import { CATALOG_IDS } from '@/data/catalog';

const src = { catalog: 'chino' as const, colour: 'navy', fit: 'slim', fabric: 'stretchCotton' };

describe('keywords', () => {
  it('three tiers, always with gender and category', () => {
    expect(keywords(src, 'menswear', 'en', 'precise')).toBe('men slim fit straight chino navy stretch cotton');
    expect(keywords(src, 'menswear', 'en', 'general')).toBe('men straight chino navy');
    expect(keywords(src, 'menswear', 'en', 'loose')).toBe('men straight chino');
    expect(keywords(src, 'womenswear', 'zh', 'precise')).toBe('女 修身 直筒休闲裤 藏青 弹力棉');
    expect(keywords(src, 'womenswear', 'zh', 'loose')).toBe('女 直筒休闲裤');
  });

  it('omits gender when the section is any, and regular fit words', () => {
    expect(keywords({ ...src, fit: 'regular' }, 'any', 'en', 'precise')).toBe('straight chino navy stretch cotton');
  });

  it('relaxes tier by tier and stops at loose', () => {
    expect(nextTier('precise')).toBe('general');
    expect(nextTier('general')).toBe('loose');
    expect(nextTier('loose')).toBe('loose');
  });
});

describe('search links', () => {
  const by = (id: string) => RETAILERS.find((r) => r.id === id)!;

  it('covers Shopee, Lazada, Taobao, Temu and brand sites', () => {
    expect(RETAILERS.map((r) => r.id)).toEqual(expect.arrayContaining(['shopee', 'lazada', 'taobao', 'temu', 'uniqlo', 'padini', 'hm']));
    for (const r of RETAILERS) expect(r.searchUrl).toMatch(/^https:\/\/.+\{q\}/);
  });

  it('encodes English keywords', () => {
    expect(searchUrl(by('shopee'), 'men chino navy')).toBe('https://shopee.com.my/search?keyword=men%20chino%20navy');
    expect(searchUrl(by('lazada'), 'H&M top')).toBe('https://www.lazada.com.my/catalog/?q=H%26M%20top');
  });

  it('encodes Chinese keywords as UTF-8', () => {
    const url = searchUrl(by('taobao'), '男 直筒休闲裤');
    expect(url).toBe('https://s.taobao.com/search?q=%E7%94%B7%20%E7%9B%B4%E7%AD%92%E4%BC%91%E9%97%B2%E8%A3%A4');
    expect(decodeURIComponent(new URL(url).searchParams.get('q')!)).toBe('男 直筒休闲裤');
  });

  it('shops with a small range are only offered for what they sell', () => {
    for (const r of RETAILERS) for (const c of r.only ?? []) expect(CATALOG_IDS).toContain(c);
    expect(retailersFor('loafers').map((r) => r.id).slice(0, 2)).toEqual(['bata', 'aldo']);
    expect(retailersFor('blazer').some((r) => r.only)).toBe(false);
    expect(shortQuery(by('jdsports'), 'tshirt', 'black', 'womenswear')).toBe('women t-shirt black');
    expect(shortQuery(by('jdsports'), 'cap', 'black', 'menswear')).toBe('cap black');
  });

  it('uses Chinese only for Taobao', () => {
    expect(RETAILERS.filter((r) => r.lang === 'zh').map((r) => r.id)).toEqual(['taobao', 'pinduoduo']);
  });

  it('brand category pages as fallback', () => {
    expect(categoryPage(by('uniqlo'), 'chino', 'menswear')).toBe('https://www.uniqlo.com/my/en/men/bottoms');
    expect(categoryPage(by('uniqlo'), 'tshirt', 'womenswear')).toBe('https://www.uniqlo.com/my/en/women/tops');
    expect(categoryPage(by('padini'), 'polo', 'menswear')).toBe('https://www.padini.com/men.html');
    expect(categoryPage(by('shopee'), 'chino', 'menswear')).toBeNull();
    expect(categoryPage(by('uniqlo'), 'belt', 'menswear')).toBeNull();
  });

  it('Padini has a Lazada official store as a backup link', () => {
    expect(by('padini').officialStore?.url).toBe('https://www.lazada.com.my/shop/padini');
  });

  it('map links for nearby stores', () => {
    expect(MAPS.map((m) => m.id)).toEqual(['googleMaps', 'waze']);
    expect(fillUrl(MAPS[0]!.url, 'UNIQLO near me')).toBe('https://www.google.com/maps/search/?api=1&query=UNIQLO%20near%20me');
  });
});
