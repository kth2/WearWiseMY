'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { GarmentPhoto } from '@/components/GarmentPhoto';
import { LOOKS, dayNumber, lookSide, looksForToday, sideForLook, stylesWithHair } from '@/data/looks';
import { coverFor, styleById } from '@/data/inspiration';
import type { OccasionId } from '@/data/profileOptions';
import { getDb } from '@/db/schema';
import { lookItemKey, pieceSpec } from '@/engine/lookShopping';
import { lookPieces } from '@/features/ai/recommend';
import { PieceShops } from '@/features/inspiration/PieceShops';
import { addToShoppingList } from '@/features/shop/repo';
import { getColours, getStyles, latestMeasurements } from '@/features/profile/repo';
import { FallbackCover, InspoImage } from '@/features/inspiration/InspoImage';
import { kindName } from '@/features/wardrobe/names';

/** Today's look: one large photo for the chosen occasion, the pieces that make it, and the way to the shops. */
export function TodayLook({ occasion }: { occasion: OccasionId }) {
  const { t, lang, profile } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const prefs = useLiveQuery(async () => ({ styles: await getStyles(), colours: await getColours(), latest: await latestMeasurements(), list: await getDb().shoppingList.toArray() }), []);
  const [shift, setShift] = useState(0);
  const [open, setOpen] = useState(0);
  // Same height as the finished card, so nothing jumps while the profile is read.
  if (!prefs || !profile) return <div className="mx-5 mt-4 aspect-[4/5] rounded-3xl bg-soft" aria-hidden="true" />;

  const today = new Date();
  const candidates = looksForToday(occasion, stylesWithHair(prefs.styles, profile.section, profile.hair), lookSide(profile.section), today);
  const styleId = candidates[shift % candidates.length]!;
  const style = styleById(styleId)!;
  const side = sideForLook(profile.section, styleId, dayNumber(today) + shift);
  const cover = coverFor(styleId, side);
  const disliked = Object.entries(prefs.colours).filter(([, v]) => v === 'dislike').map(([c]) => c);
  const pieces = lookPieces(styleId, side, disliked);
  const href = `/inspiration/style/?id=${styleId}&s=${side}#shop`;
  const piece = pieces[open] ?? pieces[0]!;
  const latest = Object.fromEntries(Object.entries(prefs.latest).map(([k, m]) => [k, m!.value]));
  const inList = prefs.list.some((i) => i.status === 'wanted' && i.itemKey === lookItemKey(styleId, side, piece));
  const coverClass = 'h-full w-full object-cover';

  return (
    <section className="mx-5 mt-4 overflow-hidden rounded-3xl bg-card" aria-labelledby="today-look-heading" data-testid="today-look">
      <div className="relative aspect-[4/5] bg-soft">
        {cover ? <InspoImage key={cover.id} image={cover} alt={t('todayLook.photoAlt', { style: t(style.title) })} eager className={coverClass} /> : <FallbackCover region={style.region} alt="" className={coverClass} />}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-5 pt-20 pb-4 text-white">
          <p className="text-sm">{t(prefs.styles.length && occasion === 'daily' ? 'todayLook.fromStyles' : `todayLook.for.${occasion}`)}</p>
          <h2 id="today-look-heading" className="font-display text-[1.75rem] leading-tight" data-testid="today-look-style">
            {t(style.title)}
          </h2>
        </div>
      </div>
      <div className="flex gap-2 px-4 pt-4">
        <Link href={href} className="btn-primary flex-1" data-testid="today-look-shop">
          {t('todayLook.shop')}
        </Link>
        {candidates.length > 1 ? (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setShift((s) => s + 1);
              setOpen(0);
            }}
            data-testid="today-look-next"
          >
            {t('todayLook.next')}
          </button>
        ) : null}
      </div>
      <p className="px-4 pt-5 text-sm text-muted">{t('todayLook.tapPiece')}</p>
      <ul className="no-scrollbar mt-1 flex gap-2 overflow-x-auto px-4 pt-1 pb-1" data-testid="today-look-pieces">
        {pieces.map((p, i) => (
          <li key={p.catalog} className="w-[23%] shrink-0">
            <button type="button" className="block w-full text-left" aria-pressed={p === piece} onClick={() => setOpen(i)} data-testid="today-piece">
              <span className={`block rounded-xl ${p === piece ? 'ring-2 ring-accent ring-offset-2 ring-offset-card' : ''}`}>
                <GarmentPhoto catalog={p.catalog} colour={p.colour} side={side} className="aspect-square w-full" />
              </span>
              <span className={`mt-1.5 block text-xs leading-snug ${p === piece ? 'font-semibold text-accent' : 'text-ink'}`}>{kindName(tt, p.catalog)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="px-4 pt-4 pb-3" data-testid="today-shops">
        <h3 className="mb-2 flex items-center justify-between gap-2 text-sm font-semibold text-ink">
          {t('todayLook.whereToBuy', { item: kindName(tt, piece.catalog) })}
          {inList ? <span className="badge" data-testid="in-list">{t('look.inList')}</span> : null}
        </h3>
        <PieceShops
          piece={piece}
          section={side}
          look={LOOKS[styleId]!}
          inList={inList}
          onAdd={() => void addToShoppingList(pieceSpec(styleId, side, piece, latest, { min: profile.budgetMinRm, max: profile.budgetMaxRm }))}
        />
      </div>
      <p className="px-4 pb-4 text-xs text-muted">{t('todayLook.photoNote')}</p>
    </section>
  );
}
