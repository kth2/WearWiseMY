import { ITEM_META, SLOTS, type Slot } from '@/data/wardrobe';
import type { CatalogId } from '@/data/catalog';
import type { WardrobeItem, WearLogEntry } from '@/db/types';

/** Wardrobe statistics (spec §8.2, §8.5). Pure. */

export interface ItemStats {
  itemId: number;
  wears: number;
  wearsLast30: number;
  lastWornAt?: string;
  /** Price divided by wears; undefined without a price or a wear. */
  costPerWearRm?: number;
}

export interface WardrobeStats {
  bySlot: Partial<Record<Slot, number>>;
  total: number;
  items: Record<number, ItemStats>;
  /** Worn at least twice in the last 30 days, most worn first (max 5). */
  often: number[];
  /** Not worn for 60 days, or never worn and added over 30 days ago. */
  longUnworn: number[];
}

const DAY = 86_400_000;

export function itemStats(item: WardrobeItem, log: WearLogEntry[], now: Date): ItemStats {
  const mine = log.filter((l) => l.itemId === item.id).sort((a, b) => b.wornAt.localeCompare(a.wornAt));
  const wears = mine.length;
  const wearsLast30 = mine.filter((l) => now.getTime() - new Date(l.wornAt).getTime() <= 30 * DAY).length;
  return {
    itemId: item.id!,
    wears,
    wearsLast30,
    lastWornAt: mine[0]?.wornAt,
    costPerWearRm: item.priceRm !== undefined && wears > 0 ? Math.round((item.priceRm / wears) * 100) / 100 : undefined,
  };
}

export function wardrobeStats(items: WardrobeItem[], log: WearLogEntry[], now: Date): WardrobeStats {
  const bySlot: Partial<Record<Slot, number>> = {};
  const stats: Record<number, ItemStats> = {};
  for (const item of items) {
    const slot = ITEM_META[item.category as CatalogId]?.slot;
    if (slot) bySlot[slot] = (bySlot[slot] ?? 0) + 1;
    stats[item.id!] = itemStats(item, log, now);
  }
  const often = Object.values(stats)
    .filter((s) => s.wearsLast30 >= 2)
    .sort((a, b) => b.wearsLast30 - a.wearsLast30 || a.itemId - b.itemId)
    .slice(0, 5)
    .map((s) => s.itemId);
  const longUnworn = items
    .filter((i) => {
      const s = stats[i.id!];
      if (s?.lastWornAt) return now.getTime() - new Date(s.lastWornAt).getTime() > 60 * DAY;
      return now.getTime() - new Date(i.createdAt).getTime() > 30 * DAY;
    })
    .map((i) => i.id!);
  return { bySlot: Object.fromEntries(SLOTS.filter((s) => bySlot[s]).map((s) => [s, bySlot[s]])), total: items.length, items: stats, often, longUnworn };
}

/** itemId -> last worn ISO time, for the outfit engine. */
export function lastWornMap(log: WearLogEntry[]): Record<number, string> {
  const out: Record<number, string> = {};
  for (const l of log) {
    const prev = out[l.itemId];
    if (!prev || l.wornAt > prev) out[l.itemId] = l.wornAt;
  }
  return out;
}
