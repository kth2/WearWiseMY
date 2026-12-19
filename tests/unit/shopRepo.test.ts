import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { WearWiseDB, setDbForTests } from '@/db/schema';
import * as shop from '@/features/shop/repo';
import { buildSpec } from '@/engine/shoppingSpec';
import { buildChecklist, selectTemplate } from '@/engine/checklist';
import { TEMPLATES } from '@/data/templates';
import { catalogEntry, type CatalogId } from '@/data/catalog';

let db: WearWiseDB;
let name: string;

beforeEach(async () => {
  name = `shop-${crypto.randomUUID()}`;
  db = new WearWiseDB(name);
  await db.open();
  setDbForTests(db);
});

afterEach(async () => {
  setDbForTests(null);
  db.close();
  await Dexie.delete(name);
});

const spec = (key: string, catalog: CatalogId = 'jeans') =>
  buildSpec({ itemKey: key, catalog, qty: 1, colours: ['navy'], fit: 'regular', fabric: 'denim', formality: 2, sizeHints: [], section: 'menswear' });

describe('shopping list', () => {
  it('adds once, orders by priority and can move items', async () => {
    const a = await shop.addToShoppingList(spec('t:a'));
    const b = await shop.addToShoppingList(spec('t:b'));
    expect(await shop.addToShoppingList(spec('t:a'))).toBe(a);
    expect((await shop.shoppingList()).map((i) => i.id)).toEqual([a, b]);
    await shop.moveShoppingItem(b, -1);
    expect((await shop.shoppingList()).map((i) => i.id)).toEqual([b, a]);
  });

  it('target price is validated', async () => {
    const a = await shop.addToShoppingList(spec('t:a'));
    await shop.setTargetPrice(a, 89);
    expect((await db.shoppingList.get(a))?.targetPriceRm).toBe(89);
    await expect(shop.setTargetPrice(a, -1)).rejects.toThrow();
  });

  it('marking bought records price and platform and adds it to the wardrobe, so the list says no need to buy', async () => {
    const id = await shop.addToShoppingList(spec('menswear-35-44-daily-work:jeans'));
    await shop.markBought(id, { actualPriceRm: 79.9, platform: 'Shopee' });
    const item = await db.shoppingList.get(id);
    expect(item).toMatchObject({ status: 'bought', actualPriceRm: 79.9, platform: 'Shopee' });
    const owned = await db.wardrobeItems.toArray();
    expect(owned).toHaveLength(1);
    expect(owned[0]).toMatchObject({ category: 'jeans', colours: ['navy'], formality: 2 });

    const tpl = selectTemplate(TEMPLATES, { section: 'menswear', band: '35-44', occasions: ['work'] }).template;
    const list = buildChecklist(tpl, { section: 'menswear', band: '35-44', occasions: [], colours: {}, fits: {}, owned }, (c) => catalogEntry(c as CatalogId).fitCategory);
    expect(list.find((r) => r.item.id === 'jeans')!.owned).toBe(true);
    // Marking twice does not add a second wardrobe item.
    await shop.markBought(id, {});
    expect(await db.wardrobeItems.count()).toBe(1);
  });
});

describe('keywords and feedback', () => {
  it('stores edited keywords and clears them', async () => {
    await shop.setKeywordOverride('k', 'en', ' men chino ');
    expect(await db.keywordOverrides.get('k')).toEqual({ itemKey: 'k', en: 'men chino', zh: undefined });
    await shop.setKeywordOverride('k', 'en', '');
    expect(await db.keywordOverrides.get('k')).toBeUndefined();
  });

  it('records wrong-result feedback locally', async () => {
    await shop.addSearchFeedback('k', 'shopee', 'men chino');
    await shop.addSearchFeedback('k', 'lazada', 'men chino');
    expect(await shop.feedbackCount('k')).toBe(2);
  });
});
