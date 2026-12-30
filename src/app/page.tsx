'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { OCCASIONS, type OccasionId } from '@/data/profileOptions';
import { homeSlots, sectionFromProfile } from '@/data/inspiration';
import { allMyInspiration } from '@/features/inspiration/myInspiration';
import { OwnImage } from '@/features/inspiration/OwnImage';
import { InspoImage } from '@/features/inspiration/InspoImage';
import { getOccasions } from '@/features/profile/repo';
import { OutfitPanel } from '@/features/today/OutfitPanel';
import { TodayLook } from '@/features/today/TodayLook';

function greeting(hour: number): MessageKey {
  if (hour < 5) return 'today.greet.night';
  if (hour < 11) return 'today.greet.morning';
  if (hour < 14) return 'today.greet.noon';
  if (hour < 18) return 'today.greet.afternoon';
  return 'today.greet.evening';
}

export default function TodayPage() {
  const { t, lang, profile, ready } = useI18n();
  const saved = useLiveQuery(() => getOccasions(), []);
  const mine = useLiveQuery(() => allMyInspiration(), []);
  const [picked, setPicked] = useState<OccasionId | null>(null);
  // The page is built ahead of time, so today's date is only read once it runs on the phone.
  const now = ready ? new Date() : null;
  const date = now ? new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-MY', { weekday: 'long', month: 'long', day: 'numeric' }).format(now) : '';
  const known = (saved ?? []).filter((o): o is OccasionId => (OCCASIONS as readonly string[]).includes(o));
  const occasion = picked ?? (known.length === 0 || known.includes('daily') ? 'daily' : known[0]!);
  // The occasions the user goes to come first.
  const occasions = [...OCCASIONS.filter((o) => known.includes(o)), ...OCCASIONS.filter((o) => !known.includes(o))];

  return (
    <main className="pb-8">
      <header className="px-5 pt-6">
        <p className="min-h-5 text-sm text-muted" data-testid="today-date">{now ? t('today.greeting', { greet: t(greeting(now.getHours())), date }) : ''}</p>
        <h1 className="mt-1 font-display text-[2rem] leading-tight text-ink">{t('today.title')}</h1>
      </header>
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto px-5" role="group" aria-label={t('today.occasion')} data-testid="occasions">
        {occasions.map((o) => (
          <button key={o} type="button" className="chip shrink-0" aria-pressed={occasion === o} onClick={() => setPicked(o)}>
            {t(`occasion.${o}`)}
          </button>
        ))}
      </div>

      <TodayLook occasion={occasion} />

      {profile && !profile.onboardingDone ? (
        <section className="mx-5 mt-4 flex items-center justify-between gap-3 rounded-2xl bg-soft p-4" data-testid="setup-card">
          <div>
            <h2 className="font-display text-ink">{t('today.setupProfile')}</h2>
            <p className="mt-0.5 text-sm text-muted">{t('today.setupProfileHint')}</p>
          </div>
          <Link href="/onboarding/" className="btn-primary shrink-0 text-sm">{t('today.setupGo')}</Link>
        </section>
      ) : null}

      <section className="mx-5 mt-8" data-testid="recommend-card">
        <h2 className="font-display text-xl text-ink">{t('recommend.cta')}</h2>
        <Link
          href={`/recommend/?o=${occasion}`}
          className="mt-3 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-line bg-card pr-2 pl-4 text-sm text-muted"
          data-testid="recommend-link"
        >
          <span>{t('recommend.ctaHint')}</span>
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </Link>
      </section>

      <OutfitPanel occasion={occasion} />

      <section aria-labelledby="inspiration-heading" className="mt-10">
        <div className="flex items-baseline justify-between px-5">
          <h2 id="inspiration-heading" className="font-display text-xl text-ink">{t('today.inspiration')}</h2>
          <Link href="/inspiration/" className="py-2 text-sm font-semibold text-accent">{t('today.seeAll')}</Link>
        </div>
        {profile ? (
          <ul className="no-scrollbar mt-2 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2" data-testid="inspiration-strip">
            {(mine ?? []).slice(0, 6).map((m) => (
              <li key={`own-${m.id}`} className="w-36 shrink-0 snap-start">
                <Link href="/inspiration/#mine" className="block">
                  <OwnImage photoId={m.photoId} alt="" className="aspect-[3/4] w-full rounded-2xl object-cover" />
                  <p className="mt-2 text-sm text-ink">{t('myInspo.mine')}</p>
                </Link>
              </li>
            ))}
            {homeSlots(sectionFromProfile(profile.section)).map(({ style, image }) => (
              <li key={style.id} className="w-36 shrink-0 snap-start">
                <Link href={`/inspiration/style/?id=${style.id}`} className="block">
                  <InspoImage image={image} alt="" eager small className="aspect-[3/4] w-full rounded-2xl bg-soft object-cover" />
                  <p className="mt-2 text-sm text-ink">{t(style.title)}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <Link href="/inspiration/#mine" className="mx-5 mt-1 inline-block min-h-11 py-3 text-sm font-semibold text-accent" data-testid="add-own">
          {t('myInspo.addOwn')}
        </Link>
      </section>
    </main>
  );
}
