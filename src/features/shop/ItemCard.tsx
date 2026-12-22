'use client';

import Link from 'next/link';
import { useState } from 'react';
import { GarmentPhoto } from '@/components/GarmentPhoto';
import { garmentPhoto, sideFromSection } from '@/data/garments';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { labelKey } from '@/features/profile/labels';
import { RETAILERS, categoryPage, keywords, nextTier, retailersFor, searchUrl, shortQuery, type Retailer, type Tier } from '@/engine/search';
import { formatSizeHint, specText } from '@/engine/shoppingSpec';
import { catalogEntry, type CatalogId } from '@/data/catalog';
import type { KeywordOverride, Section } from '@/db/types';
import { kindName } from '@/features/wardrobe/names';
import { ShopLink } from './ShopLink';
import { addSearchFeedback, addToShoppingList, setKeywordOverride } from './repo';
import type { ChecklistRow } from './useChecklist';

interface Props {
  row: ChecklistRow;
  section: Section;
  override?: KeywordOverride;
  inList: boolean;
  feedback: number;
}

export function ItemCard({ row, section, override, inList, feedback }: Props) {
  const { t, lang, units } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const [open, setOpen] = useState(false);
  const [tier, setTier] = useState<Tier>('precise');
  const [lastRetailer, setLastRetailer] = useState('unknown');
  const [note, setNote] = useState<MessageKey | null>(null);
  const [copyText, setCopyText] = useState<string | null>(null);

  const { item, colours, fit, spec } = row;
  const catalog = item.catalog as CatalogId;
  const src = { catalog, colour: colours[0], fit, fabric: item.fabric };
  const kw = {
    zh: override?.zh ?? keywords(src, section, 'zh', tier),
    en: override?.en ?? keywords(src, section, 'en', tier),
  };
  const shops = retailersFor(catalog);
  // Words the user typed are used everywhere; otherwise small shops get their own short search.
  const queryFor = (r: Retailer) => (r.lang === 'zh' ? kw.zh : r.only && !override?.en ? shortQuery(r, catalog, tier === 'loose' ? undefined : colours[0], section) : kw.en);
  const sizeKind = catalogEntry(catalog).sizeKind;
  const testId = `item-${item.id}`;

  async function relax() {
    await setKeywordOverride(row.itemKey, 'zh', '');
    await setKeywordOverride(row.itemKey, 'en', '');
    setTier(nextTier(tier));
  }

  async function wrong() {
    await addSearchFeedback(row.itemKey, lastRetailer, RETAILERS.find((r) => r.id === lastRetailer)?.lang === 'zh' ? kw.zh : kw.en);
    await relax();
    setNote('shop.wrongThanks');
  }

  async function copy() {
    const text = specText({ ...spec, keywords: kw }, tt, units);
    setNote(null);
    try {
      await navigator.clipboard.writeText(text);
      setCopyText(null);
      setNote('shop.copied');
    } catch {
      setCopyText(text);
      setNote('shop.copyFailed');
    }
  }

  // Only facts the user can use; missing measurements are asked for once, at the top of the page.
  const hints = spec.sizeHints.filter((h) => h.kind !== 'missing' && h.kind !== 'none').map((h) => formatSizeHint(h, tt, units));
  const side = sideFromSection(section);
  const photoColour = colours.find((c) => garmentPhoto(catalog, c, side)?.colourMatches) ?? colours[0];

  return (
    <li id={testId} className="scroll-mt-4 rounded-2xl bg-card p-3" data-testid={testId}>
      <button type="button" className="flex w-full items-start gap-3 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
        <GarmentPhoto catalog={catalog} colour={photoColour} side={side} swatch={false} className="h-24 w-24" />
        <span className="min-w-0 flex-1 py-0.5">
          <span className="flex items-start justify-between gap-2">
            <span className="font-semibold text-ink">
              {kindName(tt, catalog)}
              {item.qty > 1 ? <span className="ml-1 font-normal text-muted">{t('shop.qty', { n: item.qty })}</span> : null}
            </span>
            {row.owned ? <span className="badge shrink-0" data-testid="owned">{t('shop.owned')}</span> : inList ? <span className="badge shrink-0">{t('shop.inListShort')}</span> : null}
          </span>
          <span className="mt-1 flex flex-wrap gap-x-2 text-sm text-muted">
            {colours.map((c) => (
              <span key={c} data-testid="colour">{t(labelKey('colour', c))}</span>
            ))}
            {fit === 'regular' ? null : <span>{t(labelKey('fit', fit))}</span>}
          </span>
          <span className="mt-1 block text-sm leading-snug text-muted">{item.reason[lang === 'zh' ? 'zh' : 'en']}</span>
          <span className="mt-1.5 block text-sm font-semibold text-accent">{open ? t('shop.hide') : t('shop.details')}</span>
        </span>
      </button>
      {hints.length ? (
        <ul className="mt-2 flex flex-wrap gap-2 text-xs text-ink" data-testid="size-hints">
          {hints.map((h) => (
            <li key={h} className="rounded-lg bg-soft px-2 py-1">{h}</li>
          ))}
        </ul>
      ) : null}

      {open ? (
        <div className="mt-3 border-t border-line pt-3">
          {row.colourReplaced ? <p className="mb-2 text-xs text-muted">{t('shop.colourReplaced')}</p> : null}
          <div className="grid grid-cols-2 gap-2">
            {shops.map((r) => (
              <ShopLink
                key={r.id}
                href={searchUrl(r, queryFor(r))}
                onOpen={() => setLastRetailer(r.id)}
                className="flex min-h-11 items-center justify-between gap-1 rounded-xl bg-soft px-3 text-sm font-semibold text-accent"
                testId={`link-${r.id}`}
              >
                <span>{r.name}</span>
                <span aria-hidden="true">↗</span>
              </ShopLink>
            ))}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4">
            {shops.map((r) => {
              const url = categoryPage(r, catalog, section);
              return url ? (
                <a key={r.id} href={url} target="_blank" rel="noopener noreferrer" className="min-h-11 py-3 text-xs text-accent underline" data-testid={`category-${r.id}`}>
                  {t('shop.categoryPage', { name: r.name })}
                </a>
              ) : null;
            })}
            {shops.filter((r) => r.officialStore).map((r) => (
              <a key={`${r.id}-store`} href={r.officialStore!.url} target="_blank" rel="noopener noreferrer" className="min-h-11 py-3 text-xs text-accent underline" data-testid={`store-${r.id}`}>
                {t('shop.officialStore', { name: r.officialStore!.name })}
              </a>
            ))}
          </div>

          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" className="btn-primary text-sm" disabled={inList} onClick={() => void addToShoppingList({ ...spec, keywords: kw })}>
              {inList ? t('shop.inList') : t('shop.addToList')}
            </button>
            {sizeKind !== 'none' ? (
              <Link href={`/shop/size/?kind=${sizeKind === 'dress' ? 'top' : sizeKind}`} className="btn-secondary text-sm" data-testid="check-size">
                {t('size.open')}
              </Link>
            ) : null}
          </div>

          <details className="mt-2">
            <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted">{t('shop.tune')}</summary>
            <p className="text-xs text-muted" data-testid="tier">{t('shop.tierNow', { tier: t(`shop.tier.${tier}` as MessageKey) })}</p>
            {(['en', 'zh'] as const).map((l) => (
              <label key={l} className="mt-2 block">
                <span className="text-xs text-muted">{t(l === 'zh' ? 'shop.keywordsZh' : 'shop.keywordsEn')}</span>
                <input
                  key={`${l}-${tier}-${override?.[l] ?? ''}`}
                  defaultValue={kw[l]}
                  onBlur={(e) => {
                    if (e.target.value.trim() !== kw[l]) void setKeywordOverride(row.itemKey, l, e.target.value);
                  }}
                  data-testid={`kw-${l}`}
                  className="input mt-1 block w-full"
                />
              </label>
            ))}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-secondary text-sm" onClick={() => void relax()} disabled={tier === 'loose' && !override}>
                {t('shop.relax')}
              </button>
              <button type="button" className="btn-secondary text-sm" onClick={() => void wrong()}>
                {t('shop.wrongResults')}
              </button>
              <button type="button" className="btn-secondary text-sm" onClick={() => void copy()}>
                {t('shop.copySpec')}
              </button>
              {override || tier !== 'precise' ? (
                <button
                  type="button"
                  className="min-h-11 px-2 text-sm text-muted underline"
                  onClick={() => {
                    void setKeywordOverride(row.itemKey, 'zh', '').then(() => setKeywordOverride(row.itemKey, 'en', ''));
                    setTier('precise');
                  }}
                >
                  {t('shop.resetKeywords')}
                </button>
              ) : null}
            </div>
            {feedback > 0 ? <p className="mt-2 text-xs text-muted">{t('shop.feedbackCount', { count: feedback })}</p> : null}
          </details>
        </div>
      ) : null}
      {note ? (
        <p role="status" className="mt-2 text-xs text-accent">
          {t(note)}
        </p>
      ) : null}
      {copyText ? <textarea readOnly value={copyText} rows={8} className="mt-2 w-full rounded-xl border border-line bg-paper p-2 text-xs" /> : null}
    </li>
  );
}
