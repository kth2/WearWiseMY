'use client';

import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';
import { homeSlots } from '@/data/inspiration';
import { InspoImage } from '@/features/inspiration/InspoImage';
import { OutfitPanel } from '@/features/today/OutfitPanel';
import { TodayLook } from '@/features/today/TodayLook';

export default function TodayPage() {
  const { t, lang, profile } = useI18n();
  const resume = (profile?.onboardingStep ?? 0) > 0;
  const today = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-MY', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  return (
    <main>
      <header className="px-5 pt-6 pb-2">
        <p className="eyebrow" suppressHydrationWarning>{today}</p>
        <h1 className="font-serif text-3xl text-ink">{t('today.title')}</h1>
        <p className="mt-1 text-sm text-muted">{t('app.tagline')}</p>
      </header>

      <section aria-labelledby="inspiration-heading" className="mt-4">
        <div className="flex items-baseline justify-between px-5">
          <h2 id="inspiration-heading" className="font-serif text-xl text-ink">
            {t('today.inspiration')} <span className="eyebrow ml-1">{t('today.inspirationEn')}</span>
          </h2>
          <Link href="/inspiration/" className="text-sm text-accent">{t('today.seeAll')} →</Link>
        </div>
        <ul className="mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2" data-testid="inspiration-strip">
          {homeSlots().map(({ style, image }) => (
            <li key={style.id} className="w-36 shrink-0 snap-start">
              <Link href={`/inspiration/style/?id=${style.id}`} className="block">
                <InspoImage image={image} alt={t(style.title)} eager className="aspect-[3/4] w-full rounded-md object-cover" />
                <p className="mt-2 text-xs text-ink">{t(style.title)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <TodayLook />

      <section className="mx-5 mt-4 rounded-xl bg-ink p-5 text-paper" data-testid="recommend-card">
        <h2 className="font-serif text-xl">{t('recommend.cta')}</h2>
        <p className="mt-1 text-sm text-paper/80">{t('recommend.ctaHint')}</p>
        <Link href="/recommend/" className="mt-3 inline-block rounded-full bg-paper px-4 py-2 text-sm text-ink" data-testid="recommend-link">
          {t('recommend.run')} →
        </Link>
      </section>

      <OutfitPanel />

      {profile && !profile.onboardingDone ? (
        <section className="mx-5 mt-4 rounded-xl border border-line p-5" data-testid="setup-card">
          <h2 className="font-serif text-lg text-ink">{t(resume ? 'onboarding.continue' : 'today.setupProfile')}</h2>
          <p className="mt-1 text-sm text-muted">{t('today.setupProfileHint')}</p>
          <Link href="/onboarding/" className="btn-primary mt-4 inline-block">{t(resume ? 'onboarding.continue' : 'today.setupProfile')}</Link>
        </section>
      ) : null}
    </main>
  );
}
