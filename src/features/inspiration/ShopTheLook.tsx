'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { GarmentPhoto } from '@/components/GarmentPhoto';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { LOOKS, type LookPiece } from '@/data/looks';
import { coverFor, type InspirationStyle } from '@/data/inspiration';
import { InspoImage } from './InspoImage';
import { labelKey } from '@/features/profile/labels';
import { latestMeasurements } from '@/features/profile/repo';
import { addToShoppingList } from '@/features/shop/repo';
import { getDb } from '@/db/schema';
import { ShopLink } from '@/features/shop/ShopLink';
import { kindName } from '@/features/wardrobe/names';
import { lookItemKey, pieceLinks, pieceSpec, type LookSection } from '@/engine/lookShopping';

/**
 * "买这个造型": the pieces of a style, each with shop search links and an add-to-list button.
 * With `pieces` (from AI 认图 or 为我推荐) those pieces are shown instead of the style's own list.
 * Shops stay folded until a piece is tapped, so the outfit reads as clothes and not as a wall of links.
 */
export function ShopTheLook({
  style,
  section,
  onSection,
  pieces: given,
  heading,
  intro,
  id = 'shop',
  withPhoto,
  openFirst = true,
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
  /** Shows the style's photo above the pieces. */
  withPhoto?: boolean;
  openFirst?: boolean;
}) {
  const { t, lang, profile } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const look = LOOKS[style.id];
  const data = useLiveQuery(async () => ({ latest: await latestMeasurements(), list: await getDb().shoppingList.toArray() }), []);
  const [added, setAdded] = useState(false);
  const [open, setOpen] = useState<string | null>(openFirst ? '0' : null);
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

  const cover = withPhoto ? coverFor(style.id, section) : undefined;

  return (
    <section id={id} className="mx-5 mt-6 scroll-mt-4 overflow-hidden rounded-3xl bg-card" aria-labelledby={`${id}-heading`} data-testid="shop-the-look">
      {cover ? <InspoImage image={cover} alt={t('todayLook.photoAlt', { style: t(style.title) })} className="aspect-[5/4] w-full bg-soft object-cover object-[50%_25%]" /> : null}
      <div className="p-4">
        <h2 id={`${id}-heading`} className="font-display text-xl text-ink">
          {heading ?? t(given ? 'analyze.shopTitle' : 'look.title')}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{intro ?? t(given ? 'analyze.shopIntro' : 'look.intro')}</p>
        {onSection ? (
          <div className="mt-3 flex gap-2" role="group" aria-label={t('inspiration.filterSection')}>
            {(['women', 'men'] as const).map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={section === s} onClick={() => onSection(s)}>
                {t(`inspiration.section.${s}`)}
              </button>
            ))}
          </div>
        ) : null}
        <ol className="mt-3 divide-y divide-line">
          {pieces.map((piece, i) => {
            const key = lookItemKey(style.id, section, piece);
            const links = pieceLinks(piece, section, look);
            const isOpen = open === String(i);
            return (
              <li key={key} className="py-2" data-testid="look-piece">
                <button type="button" className="flex w-full items-center gap-3 text-left" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : String(i))} data-testid="look-open">
                  <GarmentPhoto catalog={piece.catalog} colour={piece.colour} side={section} className="h-16 w-16" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{kindName(tt, piece.catalog)}</span>
                    <span className="mt-0.5 block text-sm text-muted">
                      {t(labelKey('colourWord', piece.colour))}
                      {piece.fit === 'regular' ? '' : ` · ${t(labelKey('fit', piece.fit))}`}
                    </span>
                  </span>
                  {inList.has(key) ? (
                    <span className="badge shrink-0" data-testid="in-list">{t('look.inList')}</span>
                  ) : null}
                  <span className="shrink-0 text-sm font-semibold text-accent">{t(isOpen ? 'look.close' : 'look.findShops')}</span>
                </button>
                {isOpen ? (
                  <div className="pt-3 pb-2">
                    <div className="grid grid-cols-2 gap-2">
                      {links.map((l) => (
                        <ShopLink key={l.retailer.id} href={l.url} className="flex min-h-11 items-center justify-between gap-1 rounded-xl bg-soft px-3 text-sm font-semibold text-accent" testId={`look-link-${l.retailer.id}`}>
                          <span>{l.retailer.name}</span>
                          <span aria-hidden="true">↗</span>
                        </ShopLink>
                      ))}
                      {inList.has(key) ? null : (
                        <button type="button" className="min-h-11 rounded-xl border border-line px-3 text-sm text-ink" onClick={() => void add(i)} data-testid="look-add">
                          {t('look.add')}
                        </button>
                      )}
                    </div>
                    {links.some((l) => l.fallback) ? (
                      <p className="mt-2 text-xs text-muted">
                        {t('look.categoryHint')}{' '}
                        {links
                          .filter((l) => l.fallback)
                          .map((l) => (
                            <a key={l.retailer.id} href={l.fallback!} target="_blank" rel="noopener noreferrer" className="mr-2 inline-block py-1 text-accent underline">
                              {t('look.categoryPage', { shop: l.retailer.name })}
                            </a>
                          ))}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
        {added ? (
          <p className="mt-2 text-sm text-ink" role="status">
            {t('look.added')}{' '}
            <Link href="/shop/list/" className="font-semibold text-accent underline">
              {t('look.openList')}
            </Link>
          </p>
        ) : null}
        {withPhoto ? null : <p className="mt-2 text-xs text-muted">{t('look.note')}</p>}
      </div>
    </section>
  );
}
