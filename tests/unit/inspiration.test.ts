import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { LOOKS } from '@/data/looks';
import { WearWiseDB, setDbForTests } from '@/db/schema';
import { STYLES as PROFILE_STYLES } from '@/data/profileOptions';
import { HERO, HOME_COVERS, IMAGES, MAGAZINES, REGIONS, SECTION_PHOTOS, STYLES, STYLE_PHOTOS, homeSlots, imageById, imagesFor, magazinesFor, pinterestSearchUrl, styleById, stylesFor, xhsSearchUrl } from '@/data/inspiration';
import { addPinterestLink, linksForStyle, parsePinterestUrl, removePinterestLink } from '@/features/inspiration/pinterest';
import { EXPORT_TABLES } from '@/features/data/backup';
import zh from '@/i18n/zh.json';
import en from '@/i18n/en.json';

const REQUIRED = [
  'id', 'region', 'style', 'file', 'width', 'height', 'source', 'sourcePage', 'originalImageUrl',
  'photographer', 'license', 'licenseUrl', 'downloadDate', 'shownAs', 'modelRelease', 'checks',
] as const;
const ALLOWED_LICENCES: Record<string, string> = { 'Pexels License': 'https://www.pexels.com/license/' };

describe('image asset registry', () => {
  it('records every required field for every photo', () => {
    expect(IMAGES.length).toBeGreaterThanOrEqual(50);
    for (const img of IMAGES) {
      for (const k of REQUIRED) expect(img[k], `${img.id}.${k}`).toBeTruthy();
      expect(img.downloadDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('uses only licences that allow use in an app', () => {
    for (const img of IMAGES) {
      expect(ALLOWED_LICENCES[img.license], img.id).toBe(img.licenseUrl);
      expect(img.source).toBe('pexels');
      expect(img.sourcePage).toMatch(/^https:\/\/www\.pexels\.com\/photo\/[a-z0-9-]+-\d+\/$/);
      expect(img.originalImageUrl).toMatch(/^https:\/\/images\.pexels\.com\/photos\/\d+\//);
    }
  });

  it('has only the registry fields, none describing age, ethnicity or body', () => {
    for (const img of IMAGES) expect(Object.keys(img).sort(), img.id).toEqual([...REQUIRED].sort());
  });

  it('keeps each photo as a small local file', () => {
    for (const img of IMAGES) {
      const f = path.resolve('public', img.file.replace(/^\//, ''));
      expect(existsSync(f), img.file).toBe(true);
      expect(statSync(f).size, img.file).toBeLessThan(120_000);
      expect(img.file).toMatch(/^\/inspiration\/[a-z-]+-\d+\.webp$/);
    }
  });

  it('has a small version of each photo for lists, and no leftovers', () => {
    for (const img of IMAGES) expect(statSync(path.resolve('public/inspiration/sm', path.basename(img.file))).size, img.file).toBeLessThan(60_000);
    expect(readdirSync('public/inspiration/sm').sort()).toEqual(IMAGES.map((i) => path.basename(i.file)).sort());
  });

  it('has unique ids and files, no repeated photo', () => {
    expect(new Set(IMAGES.map((i) => i.id)).size).toBe(IMAGES.length);
    expect(new Set(IMAGES.map((i) => i.file)).size).toBe(IMAGES.length);
  });
});

describe('styles', () => {
  it('covers every group with the requested styles, each with photos', () => {
    for (const r of REGIONS.filter((x) => x !== 'shaved')) expect(STYLES.filter((s) => s.region === r).length, r).toBeGreaterThanOrEqual(4);
    for (const s of STYLES) expect(imagesFor(s.id).length, s.id).toBeGreaterThanOrEqual(1);
    for (const img of IMAGES) expect(styleById(img.style)?.region, img.id).toBe(img.region);
  });

  it('includes photos of women and of men', () => {
    expect(IMAGES.some((i) => i.shownAs === 'women')).toBe(true);
    expect(IMAGES.some((i) => i.shownAs === 'men')).toBe(true);
  });

  it('every photo is labelled women, men or mixed', () => {
    for (const i of IMAGES) expect(['women', 'men', 'mixed'], i.id).toContain(i.shownAs);
  });

  it('the men view never shows a women-only photo, and the women view never shows a men-only photo', () => {
    for (const s of STYLES) {
      expect(imagesFor(s.id, 'men').some((i) => i.shownAs === 'women'), s.id).toBe(false);
      expect(imagesFor(s.id, 'women').some((i) => i.shownAs === 'men'), s.id).toBe(false);
    }
  });

  it('every style has photos for both women and men', () => {
    const missing = STYLES.flatMap((s) => (['women', 'men'] as const).filter((x) => (!s.only || s.only === x) && imagesFor(s.id, x).length === 0).map((x) => `${s.id}:${x}`));
    expect(missing).toEqual([]);
  });

  it('has a title in both languages for every style', () => {
    for (const s of STYLES) {
      expect((zh as Record<string, string>)[s.title], s.id).toBeTruthy();
      expect((en as Record<string, string>)[s.title], s.id).toBeTruthy();
    }
  });

  it('home shows one cover per group (shaved head has its own page only), mixing women and men', () => {
    for (const section of ['all', 'women', 'men'] as const) {
      const slots = homeSlots(section);
      expect(slots).toHaveLength(HOME_COVERS[section].length);
      expect(new Set(slots.map((s) => s.style.region)).size).toBe(REGIONS.length - 1);
      for (const s of slots) expect(s.image.style).toBe(s.style.id);
    }
    expect(homeSlots('all').some((s) => s.image.shownAs === 'men')).toBe(true);
  });

  it("shows only the chosen side's photos on the home, first-run and inspiration screens", () => {
    for (const side of ['women', 'men'] as const) {
      const shown = [...homeSlots(side).map((s) => s.image), imageById(HERO[side]), imageById(SECTION_PHOTOS[side]), ...Object.values(STYLE_PHOTOS).map((p) => imageById(p[side]))];
      for (const img of shown) expect([side, 'mixed'], img.id).toContain(img.shownAs);
    }
  });

  it('has a photo for every style the first-run screen asks about', () => {
    expect(Object.keys(STYLE_PHOTOS).sort()).toEqual([...PROFILE_STYLES].sort());
  });

  it('builds a Pinterest search link without an API', () => {
    const url = pinterestSearchUrl(styleById('kr-office')!, 'men');
    expect(url).toBe('https://www.pinterest.com/search/pins/?q=men%20korean%20office%20outfit');
  });

  it('builds a Xiaohongshu search link in Chinese for every style', () => {
    for (const s of STYLES) expect(s.xhsQuery, s.id).toMatch(/穿搭$/);
    expect(xhsSearchUrl(styleById('city-boy')!, 'men')).toBe(`https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent('cityboy穿搭 男')}`);
  });

  it('trending styles come first, say where the idea is from, and have pieces to shop', () => {
    expect(REGIONS[0]).toBe('trend');
    for (const s of STYLES) expect(Boolean(s.trend), s.id).toBe(s.region === 'trend');
    for (const s of STYLES.filter((x) => x.trend)) {
      expect(s.trend!.url, s.id).toMatch(/^https:\/\//);
      expect(LOOKS[s.id], s.id).toBeTruthy();
    }
  });

  it('shaved-head styles are menswear only: in the men and mixed views, never under women', () => {
    expect(stylesFor('shaved', 'women')).toEqual([]);
    for (const section of ['all', 'men'] as const) expect(stylesFor('shaved', section).map((s) => s.id)).toEqual(['bald-casual', 'bald-smart', 'bald-minimal']);
    for (const s of stylesFor('shaved')) {
      expect(imagesFor(s.id).length, s.id).toBeGreaterThanOrEqual(2);
      expect(imagesFor(s.id).every((i) => i.shownAs === 'men'), s.id).toBe(true);
      expect(s.tips!.items.length).toBeGreaterThan(0);
    }
  });

  it('links magazines for each side, without mixing them', () => {
    for (const m of MAGAZINES) expect(m.url).toMatch(/^https:\/\//);
    for (const side of ['women', 'men'] as const) {
      expect(magazinesFor(side).length).toBeGreaterThanOrEqual(3);
      expect(magazinesFor(side).every((m) => m.side === side)).toBe(true);
    }
    expect(magazinesFor('all')).toEqual(MAGAZINES);
  });
});

describe('Pinterest links', () => {
  it('accepts pins and boards and normalises them', () => {
    expect(parsePinterestUrl('https://www.pinterest.com/pin/123456789012/')).toEqual({ kind: 'pin', url: 'https://www.pinterest.com/pin/123456789012/' });
    expect(parsePinterestUrl('pinterest.com/pin/korean-outfit--987654321/')).toEqual({ kind: 'pin', url: 'https://www.pinterest.com/pin/987654321/' });
    expect(parsePinterestUrl('https://my.pinterest.com/someone/office-looks/?invite=1')).toEqual({ kind: 'board', url: 'https://www.pinterest.com/someone/office-looks/' });
  });

  it('accepts what the Pinterest app shares, including pin.it short links', () => {
    expect(parsePinterestUrl('https://pin.it/abc')).toEqual({ kind: 'short', url: 'https://pin.it/abc' });
    expect(parsePinterestUrl('Check out this Pin on Pinterest! https://pin.it/4XyZ9ab')).toEqual({ kind: 'short', url: 'https://pin.it/4XyZ9ab' });
    expect(parsePinterestUrl('看看这个 Pin https://www.pinterest.com/pin/123456789/?mt=login.')).toEqual({ kind: 'pin', url: 'https://www.pinterest.com/pin/123456789/' });
  });

  it('rejects other links with a reason', () => {
    expect(parsePinterestUrl('')).toEqual({ error: 'empty' });
    expect(parsePinterestUrl('https://example.com/pin/123456/')).toEqual({ error: 'notPinterest' });
    expect(parsePinterestUrl('https://evilpinterest.com/pin/123456/')).toEqual({ error: 'notPinterest' });
    expect(parsePinterestUrl('https://www.pinterest.com/search/pins/?q=x')).toEqual({ error: 'notPinOrBoard' });
    expect(parsePinterestUrl('https://www.pinterest.com/someone/')).toEqual({ error: 'notPinOrBoard' });
  });

  describe('saved on the device', () => {
    let db: WearWiseDB;
    let name: string;
    beforeEach(async () => {
      name = `pin-${crypto.randomUUID()}`;
      db = new WearWiseDB(name);
      await db.open();
      setDbForTests(db);
    });
    afterEach(async () => {
      setDbForTests(null);
      db.close();
      await Dexie.delete(name);
    });

    it('adds, refuses duplicates, removes, and is included in exports', async () => {
      expect(await addPinterestLink('kr-office', 'https://www.pinterest.com/pin/111111/')).toEqual({ kind: 'pin', url: 'https://www.pinterest.com/pin/111111/' });
      expect(await addPinterestLink('kr-office', 'pinterest.com/pin/111111')).toEqual({ error: 'duplicate' });
      expect(await addPinterestLink('kr-office', 'https://pin.it/x')).toEqual({ kind: 'short', url: 'https://pin.it/x' });
      const links = await linksForStyle('kr-office');
      expect(links).toHaveLength(2);
      await removePinterestLink(links[1]!.id!);
      await removePinterestLink(links[0]!.id!);
      expect(await linksForStyle('kr-office')).toHaveLength(0);
      expect(EXPORT_TABLES).toContain('pinterestLinks');
    });
  });
});
