'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { COLOUR_HEX } from '@/data/profileOptions';
import { LOOKS, type LookPiece } from '@/data/looks';
import type { InspirationStyle } from '@/data/inspiration';
import { labelKey } from '@/features/profile/labels';
import { latestMeasurements } from '@/features/profile/repo';
import { addToShoppingList } from '@/features/shop/repo';
import { getDb } from '@/db/schema';
import { ShopLink } from '@/features/shop/ShopLink';
import { lookItemKey, pieceLinks, pieceSpec, type LookSection } from '@/engine/lookShopping';

/**
 * "买这个造型": the pieces of a style, each with shop search links and an add-to-list button.
 * With `pieces` (from AI 认图) those pieces are shown instead of the style's own list.
 */
export function ShopTheLook({
  style,
  section,
  onSection,
  pieces: given,
  heading,
  intro,
  id = 'shop',
}: {
  style: InspirationStyle;
  section: LookSection;
  onSection?: (s: LookSection) => void;
  pieces?: LookPiece[];
  /** Replaces the heading and intro (already translated). */
  heading?: string;
  intro?: string;
  /** Section id; only the style page uses the default #shop. */
  id?: string;
}) {
  const { t, profile } = useI18n();
  const look = LOOKS[style.id];
  const data = useLiveQuery(async () => ({ latest: await latestMeasurements(), list: await getDb().shoppingList.toArray() }), []);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    // Coming from "去买这个造型": the section renders after the page loads, so scroll to it ourselves.
    if (window.location.hash === '#shop') document.getElementById('shop')?.scrollIntoView();
  }, []);
  if (!look) return null;
  const pieces = given ?? look[section];
  const latest = Object.fromEntries(Object.entries(data?.latest ?? {}).map(([k, m]) => [k, m!.value]));
  const inList = new Set((data?.list ?? []).filter((i) => i.status === 'wanted').map((i) => i.itemKey));

  async function add(index: number) {
    const piece = pieces[index]!;
    await addToShoppingList(pieceSpec(style.id, section, piece, latest, { min: profile?.budgetMinRm, max: profile?.budgetMaxRm }));
    setAdded(true);
  }

  return (
    <section id={id} className="mx-5 mt-6 scroll-mt-4 rounded-xl bg-card p-4" aria-labelledby={`${id}-heading`} data-testid="shop-the-look">
      <p className="eyebrow">{t('look.eyebrow')}</p>
      <h2 id={`${id}-heading`} className="font-serif text-xl text-ink">
        {heading ?? t(given ? 'analyze.shopTitle' : 'look.title')}
      </h2>
      <p className="mt-1 text-xs text-muted">{intro ?? t(given ? 'analyze.shopIntro' : 'look.intro')}</p>
      {onSection ? (
        <div className="mt-3 flex gap-2" role="group" aria-label={t('inspiration.filterSection')}>
          {(['women', 'men'] as const).map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={section === s} onClick={() => onSection(s)}>
              {t(`inspiration.section.${s}`)}
            </button>
          ))}
        </div>
      ) : null}
      <ol className="mt-4 space-y-4">
        {pieces.map((piece, i) => {
          const key = lookItemKey(style.id, section, piece);
          const links = pieceLinks(piece, section, look);
          return (
            <li key={key} className="border-t border-line pt-3" data-testid="look-piece">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-serif text-base text-ink">{t(labelKey('item', piece.catalog))}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted">
                    <span aria-hidden="true" className="h-3 w-3 rounded-full border border-line" style={{ background: COLOUR_HEX[piece.colour as keyof typeof COLOUR_HEX] }} />
                    {t(labelKey('colour', piece.colour))} · {t(labelKey('fit', piece.fit))}
                  </p>
                </div>
                {inList.has(key) ? (
                  <span className="badge shrink-0" data-testid="in-list">{t('look.inList')}</span>
                ) : (
                  <button type="button" className="shrink-0 text-xs text-accent underline min-h-11" onClick={() => void add(i)} data-testid="look-add">
                    {t('look.add')}
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {links.map((l) => (
                  <ShopLink key={l.retailer.id} href={l.url} className="chip" testId={`look-link-${l.retailer.id}`}>
                    {l.retailer.name} ↗
                  </ShopLink>
                ))}
              </div>
              {links.some((l) => l.fallback) ? (
                <p className="mt-1 text-xs text-muted">
                  {t('look.categoryHint')}{' '}
                  {links
                    .filter((l) => l.fallback)
                    .map((l) => (
                      <a key={l.retailer.id} href={l.fallback!} target="_blank" rel="noopener noreferrer" className="mr-2 text-accent underline">
                        {t('look.categoryPage', { shop: l.retailer.name })}
                      </a>
                    ))}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
      {added ? (
        <p className="mt-3 text-xs text-muted" role="status">
          {t('look.added')}{' '}
          <Link href="/shop/list/" className="text-accent underline">
            {t('look.openList')}
          </Link>
        </p>
      ) : null}
      <p className="mt-3 text-xs text-muted">{t('look.note')}</p>
    </section>
  );
}
