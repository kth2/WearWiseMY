import { describe, expect, it } from 'vitest';
import {
  accessoryLimit,
  beltMatchesShoes,
  colourScore,
  combineScores,
  fitScore,
  generateOutfits,
  mainColourCount,
  meetsRequirement,
  missingForOccasion,
  necklaceSuits,
  needsOuter,
  occasionRule,
  passesDisliked,
  passesFormalShoes,
  passesFormalitySpread,
  passesMaxMain,
  passesMetal,
  passesOccasion,
  passesPattern,
  proportionScore,
  weatherScore,
  type OutfitContext,
  type OwnedItem,
} from '@/engine/outfits';
import { RULES, similarColour, withRule } from '@/engine/rules';
import { ITEM_META } from '@/data/wardrobe';
import { CATALOG_IDS } from '@/data/catalog';
import zh from '@/i18n/zh.json';

let next = 1;
const it_ = (category: string, colour: string, extra: Partial<OwnedItem> = {}): OwnedItem => ({ id: next++, category, colours: [colour], ...extra });

const ctx = (over: Partial<OutfitContext> = {}): OutfitContext => ({
  occasion: 'daily',
  disliked: [],
  fits: {},
  body: {},
  lastWorn: {},
  now: new Date('2026-12-20T08:00:00Z'),
  ...over,
});

describe('rules.json', () => {
  it('every rule has an id, a switch and text in both languages', () => {
    for (const r of RULES.rules) {
      expect(r.id).toMatch(/^[a-z]+\.[a-zA-Z]+$/);
      expect(typeof r.enabled).toBe('boolean');
      expect(r.text.zh.length).toBeGreaterThan(0);
      expect(r.text.en.length).toBeGreaterThan(0);
    }
  });
  it('weights add up to 1 and every occasion is defined', () => {
    expect(Object.values(RULES.weights).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    for (const o of ['daily', 'work', 'dining', 'wedding', 'festive', 'interview', 'sport']) expect(RULES.occasions[o]).toBeDefined();
  });
  it('every catalog item has outfit meta and an i18n name', () => {
    for (const id of CATALOG_IDS) {
      expect(ITEM_META[id]).toBeDefined();
      expect((zh as Record<string, string>)[`item.${id}`]).toBeDefined();
    }
  });
  it('suggestions point at catalog items', () => {
    for (const list of Object.values(RULES.suggestions)) for (const c of list) expect(CATALOG_IDS).toContain(c);
  });
});

describe('colour.maxMain', () => {
  it('black, white and grey do not count', () => {
    const clothes = [it_('tshirt', 'white'), it_('jeans', 'black'), it_('whiteSneakers', 'grey')];
    expect(mainColourCount(clothes)).toBe(0);
    expect(passesMaxMain(clothes)).toBe(true);
  });
  it('a fourth main colour fails, unless the rule is off', () => {
    const clothes = [it_('tshirt', 'red'), it_('chino', 'khaki'), it_('lightJacket', 'olive'), it_('loafers', 'brown')];
    expect(passesMaxMain(clothes)).toBe(false);
    expect(passesMaxMain(clothes, withRule(RULES, 'colour.maxMain', false))).toBe(true);
  });
});

describe('colour.avoidDisliked', () => {
  it('drops items whose main colour is disliked', () => {
    expect(passesDisliked(it_('tshirt', 'navy'), ['navy'])).toBe(false);
    expect(passesDisliked(it_('tshirt', 'white'), ['navy'])).toBe(true);
    expect(passesDisliked(it_('tshirt', 'navy'), ['navy'], withRule(RULES, 'colour.avoidDisliked', false))).toBe(true);
  });
  it('outfits never use a disliked colour', () => {
    const items = [it_('tshirt', 'navy'), it_('tshirt', 'white'), it_('jeans', 'blue'), it_('whiteSneakers', 'white')];
    const outfits = generateOutfits(items, ctx({ disliked: ['navy'] }));
    expect(outfits.length).toBe(1);
    expect(outfits[0]!.items.some((i) => i.colours[0] === 'navy')).toBe(false);
    expect(outfits[0]!.rules).toContain('colour.avoidDisliked');
  });
});

describe('colour.lightTopDarkBottom and colour.neutralPairs', () => {
  it('lighter top over darker bottom scores 1', () => {
    const top = it_('tshirt', 'yellow');
    const bottom = it_('jeans', 'blue');
    expect(colourScore(top, bottom, [top, bottom])).toBe(1);
    const a = [it_('tshirt', 'blue'), it_('chino', 'yellow')];
    expect(colourScore(a[0], a[1], a)).toBe(0.8);
  });
  it('a neutral half lifts the score; all-neutral is 1', () => {
    const r = [it_('tshirt', 'red'), it_('chino', 'khaki')];
    expect(colourScore(r[0], r[1], r)).toBe(0.9);
    const n = [it_('tshirt', 'white'), it_('chino', 'navy')];
    expect(colourScore(n[0], n[1], n)).toBe(1);
  });
  it('switching the rule off removes the bonus', () => {
    const set = withRule(RULES, 'colour.lightTopDarkBottom', false);
    const y = [it_('tshirt', 'yellow'), it_('jeans', 'blue')];
    expect(colourScore(y[0], y[1], y, set)).toBe(0.8);
  });
});

describe('formality.maxSpread', () => {
  it('allows a spread of 2, not 3', () => {
    expect(passesFormalitySpread([it_('tshirt', 'white'), it_('chino', 'khaki')])).toBe(true); // 1, 3
    expect(passesFormalitySpread([it_('tshirt', 'white'), it_('trousers', 'black')])).toBe(false); // 1, 4
    expect(passesFormalitySpread([it_('tshirt', 'white', { formality: 2 }), it_('trousers', 'black')])).toBe(true);
  });
});

describe('pattern.maxOne', () => {
  it('two patterned pieces fail', () => {
    expect(passesPattern([it_('tshirt', 'white', { pattern: 'stripe' }), it_('chino', 'khaki')])).toBe(true);
    expect(passesPattern([it_('tshirt', 'white', { pattern: 'stripe' }), it_('chino', 'khaki', { pattern: 'check' })])).toBe(false);
    expect(passesPattern([it_('tshirt', 'white', { pattern: 'solid' }), it_('chino', 'khaki', { pattern: 'solid' })])).toBe(true);
  });
});

describe('climate.breathable', () => {
  it('in the heat, cotton and linen score higher than polyester; unknown fabric counts half', () => {
    const hot = { weather: { tempC: 32, rain: false } };
    expect(weatherScore([it_('tshirt', 'white', { fabric: 'cotton' }), it_('chino', 'khaki', { fabric: 'linen' })], hot)).toBe(1);
    expect(weatherScore([it_('tshirt', 'white', { fabric: 'polyester' }), it_('chino', 'khaki', { fabric: 'cotton' })], hot)).toBe(0.5);
    expect(weatherScore([it_('tshirt', 'white'), it_('chino', 'khaki')], hot)).toBe(0.5);
  });
  it('without weather the dimension is unknown, never 0', () => {
    expect(weatherScore([it_('tshirt', 'white')], {})).toBeUndefined();
  });
  it('rain lowers sandals', () => {
    const s = weatherScore([it_('tshirt', 'white', { fabric: 'cotton' }), it_('sandals', 'brown')], { weather: { tempC: 30, rain: true } });
    expect(s).toBeCloseTo(0.8);
  });
});

describe('climate.outerOnlyWhenNeeded', () => {
  const items = () => [it_('tshirt', 'white'), it_('chino', 'khaki'), it_('whiteSneakers', 'white'), it_('cardigan', 'grey')];
  it('no jacket on a normal hot day', () => {
    expect(needsOuter(ctx())).toBe(false);
    expect(generateOutfits(items(), ctx())[0]!.items.some((i) => i.category === 'cardigan')).toBe(false);
  });
  it('adds the jacket for air-con or cool weather', () => {
    expect(needsOuter(ctx({ aircon: true }))).toBe(true);
    expect(needsOuter(ctx({ weather: { tempC: 22, rain: false } }))).toBe(true);
    const o = generateOutfits(items(), ctx({ aircon: true }))[0]!;
    expect(o.items.some((i) => i.category === 'cardigan')).toBe(true);
    expect(o.rules).toContain('climate.outerOnlyWhenNeeded');
  });
});

describe('occasion.requirements', () => {
  it('wedding needs a collared top, long bottom and leather shoes', () => {
    const occ = occasionRule('wedding');
    const ok = [it_('oxfordShirt', 'white'), it_('trousers', 'navy'), it_('loafers', 'black')];
    expect(passesOccasion(ok, occ)).toBe(true);
    expect(passesOccasion([it_('tshirt', 'white', { formality: 3 }), it_('trousers', 'navy'), it_('loafers', 'black')], occ)).toBe(false);
    expect(passesOccasion([it_('oxfordShirt', 'white'), it_('trousers', 'navy'), it_('whiteSneakers', 'white', { formality: 4 })], occ)).toBe(false);
  });
  it('a tee marked with a collar neckline counts as collared', () => {
    expect(meetsRequirement('collaredTop', [it_('tshirt', 'white', { neckline: 'collar' })])).toBe(true);
  });
  it('daily is too casual for formal pieces on average', () => {
    expect(passesOccasion([it_('oxfordShirt', 'white', { formality: 5 }), it_('trousers', 'black', { formality: 5 })], occasionRule('daily'))).toBe(false);
  });
  it('sport needs sports shoes', () => {
    expect(passesOccasion([it_('tshirt', 'white'), it_('joggers', 'black'), it_('sportShoes', 'grey')], occasionRule('sport'))).toBe(true);
    expect(passesOccasion([it_('tshirt', 'white'), it_('joggers', 'black'), it_('sandals', 'black')], occasionRule('sport'))).toBe(false);
  });
});

describe('shoes.formalDark', () => {
  const occ = occasionRule('interview');
  it('formal occasions need dark leather shoes', () => {
    expect(passesFormalShoes(it_('loafers', 'black'), occ)).toBe(true);
    expect(passesFormalShoes(it_('loafers', 'white'), occ)).toBe(false);
    expect(passesFormalShoes(it_('whiteSneakers', 'black'), occ)).toBe(false);
    expect(passesFormalShoes(undefined, occ)).toBe(false);
  });
  it('daily does not care', () => {
    expect(passesFormalShoes(it_('sandals', 'white'), occasionRule('daily'))).toBe(true);
  });
});

describe('accessory rules', () => {
  it('accessory.beltMatchesShoes: same colour family', () => {
    expect(beltMatchesShoes(it_('belt', 'brown'), it_('loafers', 'brown'))).toBe(true);
    expect(beltMatchesShoes(it_('belt', 'navy'), it_('loafers', 'blue'))).toBe(true);
    expect(beltMatchesShoes(it_('belt', 'black'), it_('loafers', 'brown'))).toBe(false);
  });
  it('accessory.metalUniform: one metal tone', () => {
    expect(passesMetal([it_('watch', 'black', { metal: 'silver' }), it_('ring', 'grey', { metal: 'silver' })])).toBe(true);
    expect(passesMetal([it_('watch', 'black', { metal: 'gold' }), it_('ring', 'grey', { metal: 'silver' })])).toBe(false);
  });
  it('accessory.count: 2 for daily, 3 for formal', () => {
    expect(accessoryLimit(occasionRule('daily'))).toBe(2);
    expect(accessoryLimit(occasionRule('wedding'))).toBe(3);
  });
  it('accessory.necklineNecklace', () => {
    const short = it_('necklace', 'grey', { necklaceLength: 'short' });
    const long = it_('necklace', 'grey', { necklaceLength: 'long' });
    expect(necklaceSuits(short, it_('tshirt', 'white', { neckline: 'crew' }))).toBe(true);
    expect(necklaceSuits(long, it_('tshirt', 'white', { neckline: 'crew' }))).toBe(false);
    expect(necklaceSuits(long, it_('tshirt', 'white', { neckline: 'v' }))).toBe(true);
    expect(necklaceSuits(short, it_('tshirt', 'white', { neckline: 'v' }))).toBe(false);
  });
  it('outfits pick a matching belt and keep metals uniform within the limit', () => {
    const items = [
      it_('oxfordShirt', 'white'),
      it_('chino', 'navy'),
      it_('loafers', 'brown'),
      it_('belt', 'black'),
      it_('belt', 'brown', { metal: 'silver' }),
      it_('watch', 'black', { metal: 'gold' }),
      it_('watch', 'grey', { metal: 'silver' }),
      it_('bracelet', 'grey', { metal: 'silver' }),
      it_('ring', 'grey', { metal: 'silver' }),
    ];
    const o = generateOutfits(items, ctx({ occasion: 'work' }))[0]!;
    const cats = o.items.map((i) => `${i.category}:${i.colours[0]}`);
    expect(cats).toContain('belt:brown');
    expect(cats).not.toContain('belt:black');
    expect(new Set(o.items.map((i) => i.metal).filter(Boolean))).toEqual(new Set(['silver']));
    expect(o.items.filter((i) => ['watch', 'bracelet', 'ring'].includes(i.category)).length).toBe(2);
    expect(o.rules).toEqual(expect.arrayContaining(['accessory.beltMatchesShoes', 'accessory.metalUniform', 'accessory.count']));
  });
});

describe('headwear.ifYouWearOne', () => {
  const items = () => [it_('tshirt', 'white'), it_('jeans', 'blue'), it_('whiteSneakers', 'white'), it_('cap', 'black')];
  it('adds the cap only for people who said they wear hats, on casual days', () => {
    expect(generateOutfits(items(), ctx())[0]!.items.some((i) => i.category === 'cap')).toBe(false);
    const o = generateOutfits(items(), ctx({ wearsHat: true }))[0]!;
    expect(o.items.some((i) => i.category === 'cap')).toBe(true);
    expect(o.rules).toContain('headwear.ifYouWearOne');
  });
});

describe('wear.preferNotRecent', () => {
  it('prefers the top not worn in the last 3 days', () => {
    const worn = it_('tshirt', 'white');
    const fresh = it_('tshirt', 'grey');
    const items = [worn, fresh, it_('jeans', 'blue'), it_('whiteSneakers', 'white')];
    const outfits = generateOutfits(items, ctx({ lastWorn: { [worn.id]: '2026-12-19T08:00:00Z' } }));
    expect(outfits[0]!.items).toContainEqual(fresh);
    expect(outfits[0]!.rules).toContain('wear.preferNotRecent');
    expect(outfits[1]!.recentIds).toEqual([worn.id]);
  });
});

describe('scoring (spec §5.5)', () => {
  it('normalises over known dimensions only', () => {
    // (0.25 × 1 + 0.15 × 0.5) / 0.4 = 0.8125
    expect(combineScores({ colour: 1, occasion: 0.5 })).toEqual({ score: 81, known: ['colour', 'occasion'], missing: ['fit', 'proportion', 'weather'] });
    // If missing dimensions were counted as 0 this would be 25, not 63.
    expect(combineScores({ colour: 1, occasion: 0 }).score).toBe(Math.round((0.25 / 0.4) * 100));
  });
  it('fit uses garment measurements and the body; unknown without them', () => {
    const tee = it_('tshirt', 'white', { garmentMeasurements: { chest: 108 } });
    expect(fitScore([tee], { fits: { tshirt: 'regular' }, body: { chest: 96 } })).toBe(1);
    expect(fitScore([tee], { fits: { tshirt: 'regular' }, body: {} })).toBeUndefined();
    expect(fitScore([it_('tshirt', 'white')], { fits: {}, body: { chest: 96 } })).toBeUndefined();
    expect(fitScore([it_('tshirt', 'white', { garmentMeasurements: { chest: 98 } })], { fits: {}, body: { chest: 96 } })).toBe(0.3);
  });
  it('proportion needs the fit of both pieces', () => {
    expect(proportionScore(it_('tshirt', 'white'), it_('jeans', 'blue'), undefined)).toBeUndefined();
    expect(proportionScore(it_('tshirt', 'white', { fit: 'oversized' }), it_('jeans', 'blue', { fit: 'relaxed' }), undefined)).toBe(0.6);
    expect(proportionScore(it_('tshirt', 'white', { fit: 'oversized' }), it_('jeans', 'blue', { fit: 'slim' }), undefined)).toBe(1);
  });
  it('an outfit lists known and missing dimensions', () => {
    const o = generateOutfits([it_('tshirt', 'white'), it_('jeans', 'blue'), it_('whiteSneakers', 'white')], ctx())[0]!;
    expect(o.known).toEqual(['colour', 'occasion']);
    expect(o.missing).toEqual(['fit', 'proportion', 'weather']);
    expect(o.score).toBeGreaterThan(0);
  });
});

describe('generateOutfits', () => {
  it('only uses the user\'s own items and gives up to 3 with different bases', () => {
    const items = [
      it_('tshirt', 'white'), it_('tshirt', 'grey'), it_('polo', 'navy'),
      it_('jeans', 'blue'), it_('chino', 'khaki'), it_('shorts', 'beige'),
      it_('whiteSneakers', 'white'),
    ];
    const ids = new Set(items.map((i) => i.id));
    const outfits = generateOutfits(items, ctx());
    expect(outfits).toHaveLength(3);
    for (const o of outfits) for (const i of o.items) expect(ids.has(i.id)).toBe(true);
    const bases = outfits.map((o) => o.items.filter((i) => ['tshirt', 'polo', 'jeans', 'chino', 'shorts'].includes(i.category)).map((i) => i.id).join('+'));
    expect(new Set(bases).size).toBe(3);
  });
  it('a dress is a whole base', () => {
    const o = generateOutfits([it_('shirtDress', 'navy'), it_('flats', 'black')], ctx({ occasion: 'work' }));
    expect(o[0]!.items.map((i) => i.category)).toEqual(['shirtDress', 'flats']);
  });
  it('nothing for an empty wardrobe', () => {
    expect(generateOutfits([], ctx())).toEqual([]);
  });
});

describe('missingForOccasion (spec §8.4)', () => {
  it('lists only what is missing for a wedding, with shopping suggestions', () => {
    const items = [it_('tshirt', 'white'), it_('jeans', 'blue'), it_('whiteSneakers', 'white')];
    const m = missingForOccasion(items, ctx({ occasion: 'wedding' }));
    expect(m.map((x) => x.need)).toEqual(['collaredTop', 'leatherShoes']);
    expect(m[0]!.suggestions).toContain('oxfordShirt');
  });
  it('light-coloured leather shoes still miss dark leather shoes', () => {
    const items = [it_('oxfordShirt', 'white'), it_('trousers', 'navy'), it_('loafers', 'white')];
    expect(missingForOccasion(items, ctx({ occasion: 'interview' })).map((x) => x.need)).toEqual(['leatherShoes']);
  });
  it('empty wardrobe needs top, bottom and shoes', () => {
    expect(missingForOccasion([], ctx()).map((x) => x.need)).toEqual(['top', 'bottom', 'shoes']);
  });
  it('nothing missing when an outfit works', () => {
    expect(missingForOccasion([it_('tshirt', 'white'), it_('jeans', 'blue'), it_('whiteSneakers', 'white')], ctx())).toEqual([]);
  });
});

describe('similarColour (不用买)', () => {
  it('same family counts as similar', () => {
    expect(similarColour('navy', 'blue')).toBe(true);
    expect(similarColour('khaki', 'beige')).toBe(true);
    expect(similarColour('navy', 'khaki')).toBe(false);
  });
});
