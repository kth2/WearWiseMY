'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { getDb } from '@/db/schema';
import { TEMPLATES } from '@/data/templates';
import { CATALOG, catalogEntry, type CatalogId } from '@/data/catalog';
import { ageBand, currentAge } from '@/engine/age';
import { buildChecklist, selectTemplate } from '@/engine/checklist';
import { sizeHints } from '@/engine/sizing';
import { buildSpec, type ShoppingSpec } from '@/engine/shoppingSpec';
import type { ChecklistItem, TemplateChoice } from '@/engine/checklist';
import type { KeywordOverride, MeasurementType, Profile, ShoppingListItem } from '@/db/types';
import { getColours, getFits, getOccasions, latestMeasurements } from '@/features/profile/repo';

export interface ChecklistRow extends ChecklistItem {
  itemKey: string;
  spec: ShoppingSpec;
}

export interface ChecklistData {
  profile: Profile;
  choice: TemplateChoice;
  rows: ChecklistRow[];
  overrides: Record<string, KeywordOverride>;
  list: ShoppingListItem[];
  feedback: Record<string, number>;
}

/** Reads everything the list needs from the device and runs the pure engine. */
export function useChecklist(): ChecklistData | undefined {
  return useLiveQuery(async () => {
    const db = getDb();
    const profile = await db.profile.get('me');
    if (!profile) return undefined;
    const [latest, fits, colours, occasions, owned, overrides, list, feedback] = await Promise.all([
      latestMeasurements(),
      getFits(),
      getColours(),
      getOccasions(),
      db.wardrobeItems.toArray(),
      db.keywordOverrides.toArray(),
      db.shoppingList.orderBy('priority').toArray(),
      db.searchFeedback.toArray(),
    ]);
    const age = currentAge(profile);
    const band = age === null ? null : ageBand(age);
    const choice = selectTemplate(TEMPLATES, { section: profile.section, band, occasions });
    const items = buildChecklist(
      choice.template,
      { section: profile.section, band, occasions, colours, fits, owned },
      (c) => (c in CATALOG ? catalogEntry(c as CatalogId).fitCategory : undefined),
    );
    const latestValues = Object.fromEntries(Object.entries(latest).map(([k, m]) => [k, m!.value])) as Partial<Record<MeasurementType, number>>;
    const rows: ChecklistRow[] = items.map((ci) => {
      const itemKey = `${choice.template.id}:${ci.item.id}`;
      const catalog = ci.item.catalog as CatalogId;
      return {
        ...ci,
        itemKey,
        spec: buildSpec({
          itemKey,
          catalog,
          qty: ci.item.qty,
          colours: ci.colours,
          fit: ci.fit,
          fabric: ci.item.fabric,
          formality: ci.item.formality,
          sizeHints: sizeHints(CATALOG[catalog].sizeKind, ci.fit, latestValues),
          section: profile.section,
          budgetMinRm: profile.budgetMinRm,
          budgetMaxRm: profile.budgetMaxRm,
        }),
      };
    });
    const fb: Record<string, number> = {};
    for (const f of feedback) fb[f.itemKey] = (fb[f.itemKey] ?? 0) + 1;
    return { profile, choice, rows, overrides: Object.fromEntries(overrides.map((o) => [o.itemKey, o])), list, feedback: fb };
  }, []);
}
