'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { LOOKS, lookCandidates, lookOfTheDay } from '@/data/looks';
import { imagesFor, styleById } from '@/data/inspiration';
import { getStyles } from '@/features/profile/repo';
import { labelKey } from '@/features/profile/labels';
import { FallbackCover, InspoImage } from '@/features/inspiration/InspoImage';

/** Today's look to buy: picked from the styles in the user's profile, linked straight to the shops. */
export function TodayLook() {
  const { t, profile } = useI18n();
  const styles = useLiveQuery(() => getStyles(), []);
  const [shift, setShift] = useState(0);
  if (!styles || !profile) return null;

  const candidates = lookCandidates(styles);
  const styleId = lookOfTheDay(candidates, new Date(), shift);
  const style = styleById(styleId)!;
  const look = LOOKS[styleId]!;
  // "Any" section: show the side that has a matching photo, so the picture and the pieces agree.
  const hasWomen = imagesFor(styleId, 'women').some((i) => i.shownAs === 'women');
  const section = profile.section === 'menswear' ? 'men' : profile.section === 'womenswear' || hasWomen ? 'women' : 'men';
  const cover = imagesFor(styleId, section)[0];
  const pieces = look[section];

  return (
    <section className="mx-5 mt-6 overflow-hidden rounded-xl bg-card" aria-labelledby="today-look-heading" data-testid="today-look">
      <div className="flex gap-4 p-4">
        {cover ? (
          <InspoImage image={cover} alt={t(style.title)} className="h-36 w-28 shrink-0 rounded-md object-cover" />
        ) : (
          <FallbackCover region={style.region} alt={t(style.title)} className="h-36 w-28 shrink-0 rounded-md object-cover" />
        )}
        <div className="min-w-0">
          <p className="eyebrow">
            {t(styles.length ? 'todayLook.fromStyles' : 'todayLook.eyebrow')} · {t(`inspiration.section.${section}`)}
          </p>
          <h2 id="today-look-heading" className="font-serif text-xl text-ink" data-testid="today-look-style">
            {t(style.title)}
          </h2>
          <ul className="mt-1 text-xs text-muted">
            {pieces.map((p) => (
              <li key={`${p.catalog}-${p.colour}`}>
                {t('todayLook.piece', { colour: t(labelKey('colour', p.colour)), item: t(labelKey('item', p.catalog)) })}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
        <Link href={`/inspiration/style/?id=${styleId}&s=${section}#shop`} className="btn-primary" data-testid="today-look-shop">
          {t('todayLook.shop')}
        </Link>
        {candidates.length > 1 ? (
          <button type="button" className="btn-secondary text-sm" onClick={() => setShift((s) => s + 1)} data-testid="today-look-next">
            {t('todayLook.next')}
          </button>
        ) : null}
      </div>
      {!styles.length ? (
        <p className="px-4 pb-3 text-xs text-muted">
          <Link href="/me/profile/style/" className="text-accent underline">
            {t('todayLook.pickStyles')}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
