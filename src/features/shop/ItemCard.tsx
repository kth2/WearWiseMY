'use client';

import { ShopLink } from './ShopLink';
import Link from 'next/link';
import { useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { COLOUR_HEX } from '@/data/profileOptions';
import { labelKey } from '@/features/profile/labels';
import { RETAILERS, categoryPage, keywords, nextTier, searchUrl, type Tier } from '@/engine/search';
import { formatSizeHint, specText } from '@/engine/shoppingSpec';
import { catalogEntry, type CatalogId } from '@/data/catalog';
import type { KeywordOverride, Section } from '@/db/types';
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
  const { t, lang, units, profile } = useI18n();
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
  const name = t(labelKey('item', catalog));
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

  const budget =
    profile?.budgetMinRm !== undefined || profile?.budgetMaxRm !== undefined
      ? t('shop.budget', { min: profile?.budgetMinRm ?? 0, max: profile?.budgetMaxRm ?? '…' })
      : t('shop.budgetNone');

  return (
    <li id={testId} className={`scroll-mt-4 rounded-xl bg-card p-4 ${row.owned ? 'opacity-70' : ''}`} data-testid={testId}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">#{item.priority}</p>
          <h3 className="font-serif text-lg text-ink">
            {name}
            {item.qty > 1 ? <span className="ml-1 text-sm text-muted">×{item.qty}</span> : null}
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted">
            {colours.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5" data-testid="colour">
                <span aria-hidden="true" className="h-3 w-3 rounded-full border border-line" style={{ background: COLOUR_HEX[c as keyof typeof COLOUR_HEX] }} />
                {t(labelKey('colour', c))}
              </span>
            ))}
            <span>· {t(labelKey('fit', fit))}</span>
            <span>· {t(labelKey('fabric', item.fabric))}</span>
          </p>
        </div>
        {row.owned ? <span className="badge shrink-0" data-testid="owned">{t('shop.owned')}</span> : null}
      </div>
      <p className="mt-2 text-sm text-ink">{item.reason[lang === 'zh' ? 'zh' : 'en']}</p>
      {row.colourReplaced ? <p className="mt-1 text-xs text-accent">{t('shop.colourReplaced')}</p> : null}
      <ul className="mt-2 space-y-0.5 text-xs text-muted" data-testid="size-hints">
        {spec.sizeHints.map((h, i) => (
          <li key={i}>{formatSizeHint(h, tt, units)}</li>
        ))}
        <li>{budget}</li>
      </ul>

      <button type="button" className="mt-2 min-h-11 text-sm text-accent" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? t('shop.hide') : t('shop.details')}
      </button>

      {open ? (
        <div className="mt-2 border-t border-line pt-3">
          <p className="text-xs font-semibold text-ink">{t('shop.keywords')}</p>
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
                className="mt-1 block min-h-11 w-full rounded-md border border-line bg-paper px-3 text-sm"
              />
            </label>
          ))}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="min-h-11 rounded-full border border-line px-3 text-sm" onClick={() => void relax()} disabled={tier === 'loose' && !override}>
              {t('shop.relax')}
            </button>
            <button type="button" className="min-h-11 rounded-full border border-line px-3 text-sm" onClick={() => void wrong()}>
              {t('shop.wrongResults')}
            </button>
            {override || tier !== 'precise' ? (
              <button
                type="button"
                className="min-h-11 px-2 text-xs text-muted underline"
                onClick={() => {
                  void setKeywordOverride(row.itemKey, 'zh', '').then(() => setKeywordOverride(row.itemKey, 'en', ''));
                  setTier('precise');
                }}
              >
                {t('shop.resetKeywords')}
              </button>
            ) : null}
          </div>
          {feedback > 0 ? <p className="mt-1 text-xs text-muted">{t('shop.feedbackCount', { count: feedback })}</p> : null}

          <p className="mt-4 text-xs font-semibold text-ink">{t('shop.search')}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {RETAILERS.map((r) => (
              <ShopLink
                key={r.id}
                href={searchUrl(r, r.lang === 'zh' ? kw.zh : kw.en)}
                onOpen={() => setLastRetailer(r.id)}
                className="flex min-h-11 items-center justify-center rounded-full bg-ink px-3 text-sm text-paper"
                testId={`link-${r.id}`}
              >
                {r.name}
              </ShopLink>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3">
            {RETAILERS.map((r) => {
              const url = categoryPage(r, catalog, section);
              return url ? (
                <a key={r.id} href={url} target="_blank" rel="noopener noreferrer" className="min-h-11 py-3 text-xs text-accent underline" data-testid={`category-${r.id}`}>
                  {t('shop.categoryPage', { name: r.name })}
                </a>
              ) : null;
            })}
            {RETAILERS.filter((r) => r.officialStore).map((r) => (
              <a key={`${r.id}-store`} href={r.officialStore!.url} target="_blank" rel="noopener noreferrer" className="min-h-11 py-3 text-xs text-accent underline" data-testid={`store-${r.id}`}>
                {t('shop.officialStore', { name: r.officialStore!.name })}
              </a>
            ))}
          </div>
          <p className="mt-1 text-xs text-muted">{t('shop.platformNote')}</p>
          {sizeKind !== 'none' ? (
            <Link href={`/shop/size/?kind=${sizeKind === 'dress' ? 'top' : sizeKind}`} className="mt-2 inline-block min-h-11 py-3 text-sm text-accent underline" data-testid="check-size">
              {t('size.open')}
            </Link>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="min-h-11 rounded-full border border-ink px-3 text-sm" onClick={() => void copy()}>
              {t('shop.copySpec')}
            </button>
            <button
              type="button"
              className="min-h-11 rounded-full border border-ink px-3 text-sm disabled:opacity-50"
              disabled={inList}
              onClick={() => void addToShoppingList({ ...spec, keywords: kw })}
            >
              {inList ? t('shop.inList') : t('shop.addToList')}
            </button>
          </div>
        </div>
      ) : null}
      {note ? (
        <p role="status" className="mt-2 text-xs text-accent">
          {t(note)}
        </p>
      ) : null}
      {copyText ? <textarea readOnly value={copyText} rows={8} className="mt-2 w-full rounded-md border border-line bg-paper p-2 text-xs" /> : null}
    </li>
  );
}
