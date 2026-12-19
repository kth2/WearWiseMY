import { z } from 'zod';
import { getDb } from '@/db/schema';
import { nowIso } from '@/db/profileStore';
import type { ShoppingListItem } from '@/db/types';
import type { ShoppingSpec } from '@/engine/shoppingSpec';

/** Device-only storage for 1C: keyword edits, "结果不对" feedback and the shopping list (spec §6.5). */

export async function setKeywordOverride(itemKey: string, lang: 'zh' | 'en', text: string): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.keywordOverrides, async () => {
    const cur = (await db.keywordOverrides.get(itemKey)) ?? { itemKey };
    const clean = text.trim();
    const next = { ...cur, [lang]: clean || undefined };
    if (!next.zh && !next.en) await db.keywordOverrides.delete(itemKey);
    else await db.keywordOverrides.put(next);
  });
}

export async function addSearchFeedback(itemKey: string, retailer: string, query: string): Promise<void> {
  await getDb().searchFeedback.add({ itemKey, retailer, query, createdAt: nowIso() });
}

export async function feedbackCount(itemKey: string): Promise<number> {
  return getDb().searchFeedback.where('itemKey').equals(itemKey).count();
}

export async function addToShoppingList(spec: ShoppingSpec): Promise<number> {
  const db = getDb();
  return db.transaction('rw', db.shoppingList, async () => {
    const existing = (await db.shoppingList.toArray()).find((i) => i.itemKey === spec.itemKey && i.status === 'wanted');
    if (existing?.id !== undefined) return existing.id;
    const max = (await db.shoppingList.toArray()).reduce((m, i) => Math.max(m, i.priority), 0);
    return (await db.shoppingList.add({
      itemKey: spec.itemKey,
      spec: spec as unknown as Record<string, unknown>,
      priority: max + 1,
      status: 'wanted',
    })) as number;
  });
}

export async function shoppingList(): Promise<ShoppingListItem[]> {
  return getDb().shoppingList.orderBy('priority').toArray();
}

/** Swap priority with the neighbour above (-1) or below (+1) among wanted items. */
export async function moveShoppingItem(id: number, dir: -1 | 1): Promise<void> {
  const db = getDb();
  await db.transaction('rw', db.shoppingList, async () => {
    const wanted = (await db.shoppingList.orderBy('priority').toArray()).filter((i) => i.status === 'wanted');
    const i = wanted.findIndex((x) => x.id === id);
    const j = i + dir;
    const a = wanted[i];
    const b = wanted[j];
    if (!a || !b) return;
    await db.shoppingList.update(a.id!, { priority: b.priority });
    await db.shoppingList.update(b.id!, { priority: a.priority });
  });
}

const price = z.number().finite().min(0).max(1_000_000);

export async function setTargetPrice(id: number, value: number | undefined): Promise<void> {
  if (value !== undefined) price.parse(value);
  await getDb().shoppingList.update(id, { targetPriceRm: value });
}

/** Marks an item bought and adds it to 我的衣橱 (spec §6.5). */
export async function markBought(id: number, details: { actualPriceRm?: number; platform?: string }): Promise<void> {
  if (details.actualPriceRm !== undefined) price.parse(details.actualPriceRm);
  const db = getDb();
  await db.transaction('rw', db.shoppingList, db.wardrobeItems, async () => {
    const item = await db.shoppingList.get(id);
    if (!item || item.status === 'bought') return;
    const spec = item.spec as unknown as ShoppingSpec;
    const purchasedAt = nowIso();
    await db.shoppingList.update(id, { status: 'bought', actualPriceRm: details.actualPriceRm, platform: details.platform, purchasedAt });
    await db.wardrobeItems.add({
      category: spec.catalog,
      colours: spec.colours.slice(0, 1),
      fabric: spec.fabric,
      formality: spec.formality,
      priceRm: details.actualPriceRm,
      purchasedAt,
      createdAt: purchasedAt,
    });
  });
}

export async function removeShoppingItem(id: number): Promise<void> {
  await getDb().shoppingList.delete(id);
}
