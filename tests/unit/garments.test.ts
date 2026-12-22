import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { CATALOG_IDS } from '@/data/catalog';
import { COLOURS } from '@/data/profileOptions';
import { GARMENTS, garmentPhoto } from '@/data/garments';

const FIELDS = [
  'id', 'catalog', 'colour', 'side', 'file', 'width', 'height', 'source', 'sourcePage', 'originalImageUrl',
  'photographer', 'license', 'licenseUrl', 'downloadDate', 'modelRelease', 'checks',
];

describe('garment photos', () => {
  it('records source, photographer and licence for every photo, and nothing about people', () => {
    for (const g of GARMENTS) {
      expect(Object.keys(g).sort(), g.id).toEqual([...FIELDS].sort());
      expect(g.license).toBe('Pexels License');
      expect(g.licenseUrl).toBe('https://www.pexels.com/license/');
      expect(g.sourcePage).toMatch(/^https:\/\/www\.pexels\.com\/photo\/[a-z0-9-]+-\d+\/$/);
      expect(g.photographer.trim()).not.toBe('');
      expect(CATALOG_IDS as string[]).toContain(g.catalog);
      expect(COLOURS as readonly string[]).toContain(g.colour);
    }
    expect(new Set(GARMENTS.map((g) => g.id)).size).toBe(GARMENTS.length);
  });

  it('keeps every photo as a small local file, with no unregistered files', () => {
    for (const g of GARMENTS) {
      const f = path.resolve('public', g.file.replace(/^\//, ''));
      expect(existsSync(f), g.file).toBe(true);
      expect(statSync(f).size, g.file).toBeLessThan(60_000);
    }
    expect(readdirSync('public/items').sort()).toEqual(GARMENTS.map((g) => path.basename(g.file)).sort());
  });

  it('has a photo of every kind of garment', () => {
    for (const c of CATALOG_IDS) expect(garmentPhoto(c, undefined), c).not.toBeNull();
  });

  it("never shows the other side's photo", () => {
    for (const c of CATALOG_IDS)
      for (const colour of COLOURS) {
        expect(garmentPhoto(c, colour, 'men')?.image.side).not.toBe('women');
        expect(garmentPhoto(c, colour, 'women')?.image.side).not.toBe('men');
      }
    expect(garmentPhoto('midiSkirt', 'navy', 'men')).toBeNull();
  });

  it('prefers the right colour and says when the photo is another colour', () => {
    expect(garmentPhoto('tshirt', 'black', 'men')).toMatchObject({ colourMatches: true, image: { colour: 'black' } });
    expect(garmentPhoto('cardigan', 'beige', 'women')).toMatchObject({ colourMatches: false });
  });
});
