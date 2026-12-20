'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { REGION_LABEL, imagesFor, styleById, type Section } from '@/data/inspiration';
import { InspoImage } from '@/features/inspiration/InspoImage';
import { PinterestPanel } from '@/features/inspiration/PinterestPanel';
import { ShopTheLook } from '@/features/inspiration/ShopTheLook';

const SECTIONS: Section[] = ['all', 'women', 'men'];

function StyleView() {
  const { t, profile } = useI18n();
  const params = useSearchParams();
  const style = styleById(params.get('id'));
  const fromUrl = params.get('s');
  const [section, setSection] = useState<Section>(fromUrl === 'women' || fromUrl === 'men' ? fromUrl : 'all');
  const lookSection = section === 'all' ? (profile?.section === 'menswear' ? 'men' : 'women') : section;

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
      <PageHeader title={t(style.title)} eyebrow={t(REGION_LABEL[style.region])} backHref="/inspiration/" />
      <div className="flex gap-2 px-5" role="group" aria-label={t('inspiration.filterSection')}>
        {SECTIONS.map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={section === s} onClick={() => setSection(s)}>
            {t(`inspiration.section.${s}` as MessageKey)}
          </button>
        ))}
      </div>
      {images.length === 0 ? <p className="mx-5 mt-4 text-sm text-muted">{t('inspiration.noneInSection')}</p> : null}
      <ul className="mt-4 space-y-6 px-5" data-testid="style-photos">
        {images.map((img) => (
          <li key={img.id}>
            <InspoImage image={img} alt={t(style.title)} className="w-full rounded-md" />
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
      <PinterestPanel style={style} section={section} />
      <p className="mx-5 mt-4 mb-6 text-xs text-muted">
        <Link href="/inspiration/credits/" className="text-accent">
          {t('inspiration.creditsLink')} →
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
