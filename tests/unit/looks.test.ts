import { describe, expect, it } from 'vitest';
import { CATALOG, COLOUR_WORDS, FABRICS } from '@/data/catalog';
import { STYLES as PROFILE_STYLES } from '@/data/profileOptions';
import { FITS } from '@/data/profileOptions';
import { STYLES } from '@/data/inspiration';
import { DEFAULT_LOOKS, LOOKS, PROFILE_STYLE_LOOKS, SHAVED_LOOKS, lookCandidates, looksForToday, stylesWithHair } from '@/data/looks';
import { RETAILERS, retailersFor } from '@/engine/search';
import { pieceLinks, pieceQuery, pieceSpec } from '@/engine/lookShopping';
import { ITEM_META } from '@/data/wardrobe';
import zh from '@/i18n/zh.json';
import en from '@/i18n/en.json';

const retailer = (id: string) => RETAILERS.find((r) => r.id === id)!;

describe('looks data', () => {
  it('has a women and a men look for every inspiration style (men only where the style is menswear only)', () => {
    for (const s of STYLES) {
      const look = LOOKS[s.id];
      expect(look, s.id).toBeDefined();
      if (s.only) expect(look!.women, s.id).toEqual([]);
      else expect(look!.women.length, s.id).toBeGreaterThanOrEqual(3);
      expect(look!.men.length, s.id).toBeGreaterThanOrEqual(3);
      expect(look!.shops.length, s.id).toBeGreaterThanOrEqual(2);
    }
    expect(Object.keys(LOOKS).sort()).toEqual(STYLES.map((s) => s.id).sort());
  });

  it('uses only known items, colours, fits, fabrics and shops', () => {
    for (const [id, look] of Object.entries(LOOKS)) {
      for (const p of [...look.women, ...look.men]) {
        expect(CATALOG[p.catalog], `${id} ${p.catalog}`).toBeDefined();
        expect(ITEM_META[p.catalog], `${id} ${p.catalog}`).toBeDefined();
        expect(COLOUR_WORDS[p.colour], `${id} ${p.colour}`).toBeDefined();
        expect(FITS, `${id} ${p.fit}`).toContain(p.fit);
        expect(FABRICS as readonly string[], `${id} ${p.fabric}`).toContain(p.fabric);
        expect((zh as Record<string, string>)[`item.${p.catalog}`]).toBeTruthy();
        expect((en as Record<string, string>)[`item.${p.catalog}`]).toBeTruthy();
      }
      for (const shop of look.shops) expect(retailer(shop), `${id} ${shop}`).toBeDefined();
    }
  });

  it('maps every profile style to looks', () => {
    expect(Object.keys(PROFILE_STYLE_LOOKS).sort()).toEqual([...PROFILE_STYLES].sort());
    for (const ids of Object.values(PROFILE_STYLE_LOOKS)) for (const id of ids) expect(LOOKS[id], id).toBeDefined();
    for (const id of DEFAULT_LOOKS) expect(LOOKS[id], id).toBeDefined();
  });

  it('Japanese looks start with UNIQLO', () => {
    for (const id of ['jp-minimal', 'jp-casual', 'jp-office', 'tokyo-street']) expect(LOOKS[id]!.shops[0]).toBe('uniqlo');
  });
});

describe("today's look", () => {
  it('follows the profile styles in order, without repeats', () => {
    expect(lookCandidates(['japanese'])).toEqual(PROFILE_STYLE_LOOKS.japanese);
    const both = lookCandidates(['minimal', 'japanese']);
    expect(both.slice(0, PROFILE_STYLE_LOOKS.minimal!.length)).toEqual(PROFILE_STYLE_LOOKS.minimal);
    expect(new Set(both).size).toBe(both.length);
    expect(lookCandidates([])).toEqual(DEFAULT_LOOKS);
  });

  it('is the same all day and moves on with "another one"', () => {
    const morning = new Date(2026, 11, 20, 8);
    const night = new Date(2026, 11, 20, 23);
    const on = (d: Date) => looksForToday('daily', [], null, d);
    expect(new Set(on(morning)).size).toBe(on(morning).length);
    expect(on(morning)).toEqual(on(night));
    expect(on(new Date(2026, 11, 21, 8))[0]).toBe(on(morning)[1]);
  });

  it('shows the user\'s own styles for the occasion before the others, whatever the day', () => {
    for (let day = 1; day <= 7; day++) {
      const work = looksForToday('work', ['korean'], 'men', new Date(2026, 11, day));
      expect(work[0]).toBe('kr-office');
      expect(work).toContain('business');
    }
  });
});

describe('shaved head, chosen in the profile', () => {
  const shaved = { length: ['shaved'] };

  it('adds its looks for menswear, before the usual ones and without dropping any', () => {
    const styles = stylesWithHair(['minimal'], 'menswear', shaved);
    expect(lookCandidates(styles)).toEqual([...SHAVED_LOOKS, ...PROFILE_STYLE_LOOKS.minimal!]);
    expect(lookCandidates(stylesWithHair([], 'menswear', shaved))).toEqual([...SHAVED_LOOKS, ...DEFAULT_LOOKS]);
    const work = looksForToday('work', styles, 'men', new Date(2026, 11, 23));
    expect(['bald-smart', 'bald-minimal']).toContain(work[0]);
    expect(work).toContain('business');
  });

  it('changes nothing for other hair, no answer, or other clothes', () => {
    expect(stylesWithHair(['minimal'], 'menswear', { length: ['short'] })).toEqual(['minimal']);
    expect(stylesWithHair(['minimal'], 'menswear', undefined)).toEqual(['minimal']);
    expect(stylesWithHair(['minimal'], 'womenswear', shaved)).toEqual(['minimal']);
    expect(stylesWithHair(['minimal'], 'any', shaved)).toEqual(['minimal']);
  });
});

describe('shop links for a piece', () => {
  const look = LOOKS['jp-minimal']!;
  const tee = look.men[0]!;

  it('keeps brand searches short and adds style words on marketplaces', () => {
    expect(pieceQuery(tee, 'men', retailer('uniqlo'), look)).toBe('men relaxed fit plain crew neck t-shirt black');
    expect(pieceQuery(tee, 'men', retailer('shopee'), look)).toBe('japanese style men relaxed fit plain crew neck t-shirt black cotton');
    expect(pieceQuery(tee, 'men', retailer('taobao'), look)).toBe('日系 男 宽松 纯色圆领T恤 黑色 纯棉');
  });

  it('leaves gender, fit and fabric out for accessories on English sites', () => {
    const watch = LOOKS['kr-minimal']!.men.find((p) => p.catalog === 'watch')!;
    expect(pieceQuery(watch, 'men', retailer('shopee'), LOOKS['kr-minimal']!)).toBe('korean style minimalist watch black');
  });

  it('links every shop that sells the piece, those that suit the look first, with UNIQLO category pages as backup', () => {
    const links = pieceLinks(tee, 'men', look);
    const ids = links.map((l) => l.retailer.id);
    expect(ids.slice(0, look.shops.length)).toEqual(look.shops);
    expect([...ids].sort()).toEqual(retailersFor('tshirt', 'menswear').map((r) => r.id).sort());
    expect(ids).toContain('jdsports');
    expect(ids).not.toContain('bata');
    expect(links[0]!.url).toBe('https://www.uniqlo.com/my/en/search?q=men%20relaxed%20fit%20plain%20crew%20neck%20t-shirt%20black');
    expect(links[0]!.fallback).toBe('https://www.uniqlo.com/my/en/men/tops');
  });

  it('puts shoe shops first for shoes, with short searches', () => {
    const shoes = { ...tee, catalog: 'whiteSneakers' as const, colour: 'white' };
    const links = pieceLinks(shoes, 'men', look);
    expect(links.slice(0, 4).map((l) => l.retailer.id)).toEqual(['jdsports', 'sportsdirect', 'bata', 'aldo']);
    expect(links[0]!.url).toBe('https://www.jdsports.my/search?q=men%20sneakers%20white');
  });

  it('builds a shopping-list spec with size hints from measurements', () => {
    const spec = pieceSpec('jp-minimal', 'men', tee, { chest: 96 }, { min: 30, max: 80 });
    expect(spec.itemKey).toBe('look:jp-minimal:men:tshirt:black');
    expect(spec.colours).toEqual(['black']);
    expect(spec.budgetMaxRm).toBe(80);
    expect(spec.sizeHints.length).toBeGreaterThan(0);
    expect(spec.keywords.en).toContain('men');
  });
});
