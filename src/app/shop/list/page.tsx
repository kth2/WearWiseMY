'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { labelKey } from '@/features/profile/labels';
import { GarmentPhoto } from '@/components/GarmentPhoto';
import { sideFromSection } from '@/data/garments';
import { kindName } from '@/features/wardrobe/names';
import { parseNumber } from '@/features/profile/ui';
import { markBought, moveShoppingItem, removeShoppingItem, setTargetPrice, shoppingList } from '@/features/shop/repo';
import { formatSizeHint, type ShoppingSpec } from '@/engine/shoppingSpec';
import { RETAILERS } from '@/engine/search';
import type { ShoppingListItem } from '@/db/types';

function Row({ item, first, last }: { item: ShoppingListItem; first: boolean; last: boolean }) {
  const { t, lang, units, profile } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const spec = item.spec as unknown as ShoppingSpec;
  const [buying, setBuying] = useState(false);
  const [paid, setPaid] = useState('');
  const [platform, setPlatform] = useState('');
  const [error, setError] = useState(false);
  const id = item.id!;
  const bought = item.status === 'bought';

  async function confirm() {
    const n = parseNumber(paid);
    if (n !== undefined && (!Number.isFinite(n) || n < 0)) {
      setError(true);
      return;
    }
    await markBought(id, { actualPriceRm: n, platform: platform || undefined });
    setBuying(false);
  }

  return (
    <li className="rounded-2xl bg-card p-4" data-testid="list-item">
      <div className="flex items-start justify-between gap-3">
        <GarmentPhoto catalog={spec.catalog} colour={spec.colours[0]} side={sideFromSection(profile?.section)} swatch={false} className="h-20 w-20" />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-ink">{kindName(tt, spec.catalog)}</h3>
          <p className="text-xs text-muted">
            {spec.colours.map((c) => t(labelKey('colour', c))).join(t('common.listSep'))} · {t(labelKey('fit', spec.fit))}
          </p>
          <ul className="text-xs text-muted">
            {spec.sizeHints.filter((h) => h.kind === 'range' || h.kind === 'foot').map((h, i) => (
              <li key={i}>{formatSizeHint(h, tt, units)}</li>
            ))}
          </ul>
        </div>
        {bought ? (
          <span className="badge shrink-0">{t('list.bought')}</span>
        ) : (
          <span className="flex shrink-0">
            <button type="button" aria-label={t('list.moveUp')} disabled={first} onClick={() => void moveShoppingItem(id, -1)} className="h-11 w-11 text-muted disabled:opacity-30">
              ↑
            </button>
            <button type="button" aria-label={t('list.moveDown')} disabled={last} onClick={() => void moveShoppingItem(id, 1)} className="h-11 w-11 text-muted disabled:opacity-30">
              ↓
            </button>
          </span>
        )}
      </div>

      {bought ? (
        <p className="mt-2 text-xs text-muted">
          {[item.actualPriceRm !== undefined ? `RM${item.actualPriceRm}` : '', item.platform ?? '', t('list.boughtNote')].filter(Boolean).join(' · ')}
        </p>
      ) : (
        <>
          <label className="mt-3 block">
            <span className="text-xs text-muted">{t('list.target')}</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              defaultValue={item.targetPriceRm ?? ''}
              onBlur={(e) => {
                const n = parseNumber(e.target.value);
                if (n === undefined || (Number.isFinite(n) && n >= 0)) void setTargetPrice(id, n);
              }}
              data-testid="target-price"
              className="mt-1 block min-h-11 w-32 rounded-xl border border-line bg-paper px-3"
            />
          </label>
          {buying ? (
            <div className="mt-3 space-y-2">
              <label className="block">
                <span className="text-xs text-muted">{t('list.actualPrice')}</span>
                <input type="number" inputMode="decimal" min={0} value={paid} onChange={(e) => setPaid(e.target.value)} data-testid="paid" className="mt-1 block min-h-11 w-32 rounded-xl border border-line bg-paper px-3" />
              </label>
              <label className="block">
                <span className="text-xs text-muted">{t('list.platform')}</span>
                <select value={platform} onChange={(e) => setPlatform(e.target.value)} data-testid="platform" className="mt-1 block min-h-11 rounded-xl border border-line bg-paper px-3 text-sm">
                  <option value="">—</option>
                  {RETAILERS.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                  <option value={t('list.platformOther')}>{t('list.platformOther')}</option>
                </select>
              </label>
              {error ? <p role="alert" className="text-xs text-like">{t('list.priceError')}</p> : null}
              <button type="button" className="btn-primary" onClick={() => void confirm()}>
                {t('list.confirmBought')}
              </button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <button type="button" className="btn-secondary text-sm" onClick={() => setBuying(true)}>
                {t('list.markBought')}
              </button>
              <button type="button" className="min-h-11 px-3 text-sm text-muted underline" onClick={() => void removeShoppingItem(id)}>
                {t('list.remove')}
              </button>
            </div>
          )}
        </>
      )}
    </li>
  );
}

export default function ShoppingListPage() {
  const { t } = useI18n();
  const items = useLiveQuery(() => shoppingList(), []);
  if (!items) return null;
  const wanted = items.filter((i) => i.status === 'wanted');
  const bought = items.filter((i) => i.status === 'bought');
  return (
    <main>
      <PageHeader title={t('list.title')} backHref="/shop/" />
      <div className="px-5 pb-8">
        {items.length === 0 ? (
          <div className="rounded-3xl bg-card p-5">
            <p className="leading-relaxed text-ink">{t('list.empty')}</p>
            <Link href="/" className="btn-primary mt-4 inline-block">
              {t('list.emptyGo')}
            </Link>
          </div>
        ) : null}
        <ol className="space-y-3">
          {wanted.map((i, idx) => (
            <Row key={i.id} item={i} first={idx === 0} last={idx === wanted.length - 1} />
          ))}
        </ol>
        {bought.length ? (
          <>
            <h2 className="mt-6 font-display text-lg text-ink">{t('list.bought')}</h2>
            <ol className="mt-2 space-y-3">
              {bought.map((i) => (
                <Row key={i.id} item={i} first last />
              ))}
            </ol>
          </>
        ) : null}
      </div>
    </main>
  );
}
