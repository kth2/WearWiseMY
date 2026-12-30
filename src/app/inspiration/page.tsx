'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { HERO, REGIONS, REGION_LABEL, coverFor, imageById, imagesFor, sectionFromProfile, stylesFor, type Region, type Section } from '@/data/inspiration';
import { MyInspirationPanel } from '@/features/inspiration/MyInspirationPanel';
import { SavedPins } from '@/features/inspiration/SavedPins';
import { FallbackCover, InspoImage } from '@/features/inspiration/InspoImage';

const SECTIONS: Section[] = ['all', 'women', 'men'];

/** The chosen filters, kept while the app is open so coming back from a style shows the same list. */
const last: { region: Region | 'all'; section: Section | null } = { region: 'all', section: null };

export default function InspirationPage() {
  const { t, profile, ready } = useI18n();
  const [region, setRegion] = useState<Region | 'all'>(last.region);
  const [picked, setSection] = useState<Section | null>(last.section);
  const filters = useRef<HTMLDivElement>(null);
  const section = picked ?? sectionFromProfile(profile?.section);
  const hero = imageById(HERO[section]);
  // A group with nothing for the chosen view (menswear-only styles under 女装) is left out.
  const shownRegions = REGIONS.filter((r) => stylesFor(r, section).length > 0);
  const regions = region !== 'all' && shownRegions.includes(region) ? [region] : shownRegions;

  // The panel is drawn after the page loads, so the browser cannot jump to it by itself.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!ready || !id) return;
    // After the router's own jump to the top.
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: id === 'mine' ? 'start' : 'center' }));
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  function pickRegion(r: Region | 'all') {
    setRegion(r);
    // From far down the list, start the new one at its top.
    if (filters.current && filters.current.getBoundingClientRect().top < 0) filters.current.scrollIntoView();
  }

  useEffect(() => {
    last.region = region;
    last.section = picked;
  }, [region, picked]);

  return (
    <main>
      <header className="relative">
        <InspoImage key={hero.id} image={hero} alt="" eager className="h-96 w-full bg-soft object-cover object-[50%_30%]" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pt-20 pb-5 text-white">
          <h1 className="font-display text-[2rem] leading-tight">{t('inspiration.title')}</h1>
          <p className="mt-1 text-sm">{t('inspiration.lede')}</p>
        </div>
        <Link href="/" className="absolute top-4 left-4 inline-flex min-h-11 items-center rounded-full bg-card/95 px-4 text-sm text-ink">
          {t('common.back')}
        </Link>
      </header>

      <MyInspirationPanel section={section === 'all' ? 'any' : section} />
      <SavedPins />

      <div ref={filters} className="mt-4" />
      <div className="no-scrollbar sticky top-0 z-10 flex gap-2 overflow-x-auto bg-paper/95 px-5 py-2 backdrop-blur" role="group" aria-label={t('inspiration.filterRegion')}>
        <button type="button" className="chip" aria-pressed={regions.length > 1} onClick={() => pickRegion('all')}>
          {t('inspiration.region.all')}
        </button>
        {shownRegions.map((r) => (
          <button key={r} type="button" className="chip" aria-pressed={region === r} onClick={() => pickRegion(r)}>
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
            <h2 id={`region-${r}`} className="font-display text-xl text-ink">
              {t(REGION_LABEL[r])}
            </h2>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-3 px-5">
            {stylesFor(r, section).map((style) => {
              const count = imagesFor(style.id, section).length;
              const cover = coverFor(style.id, section);
              const href = section === 'all' ? `/inspiration/style/?id=${style.id}` : `/inspiration/style/?id=${style.id}&s=${section}`;
              return (
                <li key={style.id} id={`style-${style.id}`} data-testid={`style-${style.id}`}>
                  <Link href={href} className="block">
                    {cover ? (
                      <InspoImage image={cover} alt="" small className="aspect-[3/4] bg-soft w-full rounded-2xl object-cover" />
                    ) : (
                      <div className="relative">
                        <FallbackCover region={style.region} alt="" className="aspect-[3/4] bg-soft w-full rounded-2xl object-cover" />
                        <span className="absolute inset-x-2 bottom-2 rounded bg-paper/90 px-2 py-1 text-xs text-muted">{t('inspiration.noPhotoYet')}</span>
                      </div>
                    )}
                    <p className="mt-2 font-semibold leading-snug text-ink">{t(style.title)}</p>
                    <p className="text-xs text-muted">{t('inspiration.photoCount', { n: count })}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <div className="mx-5 mt-8">
        <Link href="/inspiration/analyze/" className="btn-secondary inline-block" data-testid="analyze-cta">
          {t('inspiration.analyzeCta')}
        </Link>
      </div>

      <section className="mx-5 mt-8 mb-6 rounded-xl bg-card p-4 text-xs text-muted">
        <p>{t('inspiration.sourceNote')}</p>
        <Link href="/inspiration/credits/" className="mt-1 inline-block py-2 text-accent" data-testid="credits-link">
          {t('inspiration.creditsLink')}
        </Link>
      </section>
    </main>
  );
}
