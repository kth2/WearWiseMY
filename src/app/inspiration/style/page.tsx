'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { imagesFor, sectionFromProfile, styleById, type Section } from '@/data/inspiration';
import { sideForLook } from '@/data/looks';
import { FallbackCover, InspoImage } from '@/features/inspiration/InspoImage';
import { PinterestPanel } from '@/features/inspiration/PinterestPanel';
import { ShopTheLook } from '@/features/inspiration/ShopTheLook';
import { MyInspirationPanel } from '@/features/inspiration/MyInspirationPanel';

const SECTIONS: Section[] = ['all', 'women', 'men'];

function StyleView() {
  const { t, profile } = useI18n();
  const params = useSearchParams();
  const style = styleById(params.get('id'));
  const fromUrl = params.get('s');
  const [picked, setSection] = useState<Section | null>(fromUrl === 'women' || fromUrl === 'men' ? fromUrl : null);
  const section = picked ?? sectionFromProfile(profile?.section);
  const lookSection = section === 'all' ? sideForLook(profile?.section, style?.id ?? '', 0) : section;

  if (!style) {
    return (
      <main>
        <PageHeader title={t('inspiration.notFound')} backHref="/inspiration/" />
      </main>
    );
  }
  const images = imagesFor(style.id, section);

  return (
    <main>
      <PageHeader title={t(style.title)} backHref="/inspiration/" />
      <div className="flex gap-2 px-5" role="group" aria-label={t('inspiration.filterSection')}>
        {SECTIONS.map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={section === s} onClick={() => setSection(s)}>
            {t(`inspiration.section.${s}` as MessageKey)}
          </button>
        ))}
      </div>
      {images.length === 0 ? (
        <div className="mx-5 mt-4" data-testid="no-photos">
          <FallbackCover region={style.region} alt={t(style.title)} className="aspect-[3/4] w-1/2 rounded-xl object-cover" />
          <p className="mt-2 text-sm text-muted">{t('inspiration.noneInSection')}</p>
        </div>
      ) : null}
      <ul className="no-scrollbar mt-4 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5" data-testid="style-photos">
        {images.map((img) => (
          <li key={img.id} className={`shrink-0 snap-start ${images.length > 1 ? 'w-[82%]' : 'w-full'}`}>
            <InspoImage image={img} alt={t('todayLook.photoAlt', { style: t(style.title) })} eager className="aspect-[3/4] w-full rounded-3xl bg-soft object-cover" />
            <p className="mt-1 text-xs text-muted" data-testid="photo-credit">
              {t('inspiration.credit', { name: img.photographer, source: 'Pexels' })} ·{' '}
              <a href={img.sourcePage} target="_blank" rel="noopener noreferrer" className="text-accent">
                {t('inspiration.sourceLink')}
              </a>{' '}
              ·{' '}
              <a href={img.licenseUrl} target="_blank" rel="noopener noreferrer" className="text-accent">
                {img.license}
              </a>
            </p>
          </li>
        ))}
      </ul>
      <ShopTheLook style={style} section={lookSection} onSection={setSection} />
      <MyInspirationPanel style={style} section={lookSection} />
      <PinterestPanel style={style} section={section} />
      <p className="mx-5 mt-4 mb-6 text-xs text-muted">
        <Link href="/inspiration/credits/" className="text-accent">
          {t('inspiration.creditsLink')}
        </Link>
      </p>
    </main>
  );
}

export default function StylePage() {
  return (
    <Suspense>
      <StyleView />
    </Suspense>
  );
}
