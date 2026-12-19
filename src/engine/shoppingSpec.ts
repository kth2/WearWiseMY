import { CATALOG, type CatalogId } from '@/data/catalog';
import type { Fit, Section, Units } from '@/db/types';
import { keywords, type Tier } from './search';
import type { SizeHint } from './sizing';
import { fromCm } from './units';

/** A shopping spec for one item (spec §6.1). Never contains the date of birth. */
export interface ShoppingSpec {
  itemKey: string;
  catalog: CatalogId;
  qty: number;
  colours: string[];
  fit: Fit;
  fabric: string;
  formality: number;
  sizeHints: SizeHint[];
  budgetMinRm?: number;
  budgetMaxRm?: number;
  keywords: { zh: string; en: string };
}

export function buildSpec(args: {
  itemKey: string;
  catalog: CatalogId;
  qty: number;
  colours: string[];
  fit: Fit;
  fabric: string;
  formality: number;
  sizeHints: SizeHint[];
  section: Section;
  budgetMinRm?: number;
  budgetMaxRm?: number;
  tier?: Tier;
}): ShoppingSpec {
  const src = { catalog: args.catalog, colour: args.colours[0], fit: args.fit, fabric: args.fabric };
  const tier = args.tier ?? 'precise';
  return {
    itemKey: args.itemKey,
    catalog: args.catalog,
    qty: args.qty,
    colours: args.colours,
    fit: args.fit,
    fabric: args.fabric,
    formality: args.formality,
    sizeHints: args.sizeHints,
    budgetMinRm: args.budgetMinRm,
    budgetMaxRm: args.budgetMaxRm,
    keywords: { zh: keywords(src, args.section, 'zh', tier), en: keywords(src, args.section, 'en', tier) },
  };
}

type T = (key: string, vars?: Record<string, string | number>) => string;

export function formatSizeHint(h: SizeHint, t: T, units: Units): string {
  const unit = units === 'in' ? 'in' : 'cm';
  switch (h.kind) {
    case 'range':
      return t('size.range', { measure: t(`size.measure.${h.measure}`), min: fromCm(h.minCm, units), max: fromCm(h.maxCm, units), unit });
    case 'foot':
      return t('size.foot', { foot: fromCm(h.footCm, units), unit });
    case 'missing':
      return t('size.missing', { needs: h.needs.map((m) => t(`measure.${m}`)).join(t('common.listSep')) });
    default:
      return t('size.none');
  }
}

/** Plain text to paste into Claude or another AI, or a shop's chat (plan 1C). */
export function specText(spec: ShoppingSpec, t: T, units: Units): string {
  const lines = [
    `${t('spec.item')}: ${t(`item.${spec.catalog}`)}${spec.qty > 1 ? ` ×${spec.qty}` : ''}`,
    `${t('spec.colours')}: ${spec.colours.map((c) => t(`colour.${c}`)).join(t('common.listSep'))}`,
    `${t('spec.fit')}: ${t(`fit.${spec.fit}`)}`,
    `${t('spec.fabric')}: ${t(`fabric.${spec.fabric}`)}`,
    ...spec.sizeHints.filter((h) => h.kind !== 'none').map((h) => `${t('spec.size')}: ${formatSizeHint(h, t, units)}`),
  ];
  if (spec.budgetMinRm !== undefined || spec.budgetMaxRm !== undefined) {
    lines.push(`${t('spec.budget')}: RM${spec.budgetMinRm ?? 0}–${spec.budgetMaxRm ?? '…'}`);
  }
  lines.push(`${t('spec.keywordsZh')}: ${spec.keywords.zh}`, `${t('spec.keywordsEn')}: ${spec.keywords.en}`);
  lines.push(t('spec.disclaimer'));
  return lines.join('\n');
}

export const catalogSizeKind = (c: CatalogId) => CATALOG[c].sizeKind;
