'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { IMAGES, REGIONS, REGION_LABEL, STYLES, imagesFor, sectionFromProfile, type Region, type Section } from '@/data/inspiration';
import { FallbackCover, InspoImage } from '@/features/inspiration/InspoImage';

const SECTIONS: Section[] = ['all', 'women', 'men'];
const HERO_ID = 'pexels-33049852';

export default function InspirationPage() {
  const { t, profile } = useI18n();
  const [region, setRegion] = useState<Region | 'all'>('all');
  const [picked, setSection] = useState<Section | null>(null);
  const section = picked ?? sectionFromProfile(profile?.section);
  const hero = IMAGES.find((i) => i.id === HERO_ID)!;
  const regions = region === 'all' ? REGIONS : [region];

  return (
    <main>
      <header className="relative">
        <InspoImage image={hero} alt={t('inspiration.heroAlt')} eager className="h-80 w-full object-cover object-top" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent px-5 pt-16 pb-5 text-paper">
          <p className="text-[0.7rem] tracking-[0.2em] uppercase">{t('inspiration.subtitle')}</p>
          <h1 className="font-serif text-4xl">{t('inspiration.title')}</h1>
          <p className="mt-1 text-sm text-paper/90">{t('inspiration.lede')}</p>
        </div>
        <Link href="/" className="absolute top-4 left-4 rounded-full bg-paper/90 px-3 py-2 text-sm text-ink">
          ← {t('common.back')}
        </Link>
      </header>

      <div className="mt-4 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label={t('inspiration.filterRegion')}>
        <button type="button" className="chip" aria-pressed={region === 'all'} onClick={() => setRegion('all')}>
          {t('inspiration.region.all')}
        </button>
        {REGIONS.map((r) => (
          <button key={r} type="button" className="chip" aria-pressed={region === r} onClick={() => setRegion(r)}>
            {t(REGION_LABEL[r])}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2 px-5" role="group" aria-label={t('inspiration.filterSection')}>
        {SECTIONS.map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={section === s} onClick={() => setSection(s)}>
            {t(`inspiration.section.${s}` as MessageKey)}
          </button>
        ))}
      </div>

      {regions.map((r) => (
        <section key={r} className="mt-6" aria-labelledby={`region-${r}`} data-testid={`region-${r}`}>
          <div className="px-5">
            <p className="eyebrow">{t(`inspiration.regionEn.${r}` as MessageKey)}</p>
            <h2 id={`region-${r}`} className="font-serif text-2xl text-ink">
              {t(REGION_LABEL[r])}
            </h2>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-3 px-5">
            {STYLES.filter((s) => s.region === r).map((style) => {
              const imgs = imagesFor(style.id, section);
              const cover = imgs[0];
              const href = section === 'all' ? `/inspiration/style/?id=${style.id}` : `/inspiration/style/?id=${style.id}&s=${section}`;
              return (
                <li key={style.id} data-testid={`style-${style.id}`}>
                  <Link href={href} className="block">
                    {cover ? (
                      <InspoImage image={cover} alt={t(style.title)} className="aspect-[3/4] w-full rounded-md object-cover" />
                    ) : (
                      <div className="relative">
                        <FallbackCover region={style.region} alt={t(style.title)} className="aspect-[3/4] w-full rounded-md object-cover" />
                        <span className="absolute inset-x-2 bottom-2 rounded bg-paper/90 px-2 py-1 text-xs text-muted">{t('inspiration.noPhotoYet')}</span>
                      </div>
                    )}
                    <p className="mt-2 font-serif text-base leading-snug text-ink">{t(style.title)}</p>
                    <p className="text-xs text-muted">{t('inspiration.photoCount', { n: imgs.length })}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <div className="mx-5 mt-8">
        <Link href="/inspiration/analyze/" className="btn-secondary inline-block" data-testid="analyze-cta">
          {t('inspiration.analyzeCta')} →
        </Link>
      </div>

      <section className="mx-5 mt-8 mb-6 rounded-md bg-card p-4 text-xs text-muted">
        <p>{t('inspiration.sourceNote')}</p>
        <Link href="/inspiration/credits/" className="mt-2 inline-block text-accent" data-testid="credits-link">
          {t('inspiration.creditsLink')} →
        </Link>
      </section>
    </main>
  );
}
