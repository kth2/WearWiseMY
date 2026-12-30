'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { imagesFor, sectionFromProfile, styleById, type Section } from '@/data/inspiration';
import { sideForLook } from '@/data/looks';
import { FallbackCover, InspoImage } from '@/features/inspiration/InspoImage';
import { MoreInspiration } from '@/features/inspiration/MoreInspiration';
import { PinterestPanel } from '@/features/inspiration/PinterestPanel';
import { ShopTheLook } from '@/features/inspiration/ShopTheLook';
import { StyleTips } from '@/features/inspiration/StyleTips';
import { myInspirationFor } from '@/features/inspiration/myInspiration';
import { OwnImage } from '@/features/inspiration/OwnImage';
import { MyInspirationPanel } from '@/features/inspiration/MyInspirationPanel';

const SECTIONS: Section[] = ['all', 'women', 'men'];

function StyleView() {
  const { t, profile } = useI18n();
  const params = useSearchParams();
  const style = styleById(params.get('id'));
  const fromUrl = params.get('s');
  const [picked, setSection] = useState<Section | null>(fromUrl === 'women' || fromUrl === 'men' ? fromUrl : null);
  const section = style?.only ?? picked ?? sectionFromProfile(profile?.section);
  const lookSection = section === 'all' ? sideForLook(profile?.section, style?.id ?? '', 0) : section;

  const mine = useLiveQuery(() => myInspirationFor(style?.id ?? '-'), [style?.id]) ?? [];

  if (!style) {
    return (
      <main>
        <PageHeader title={t('inspiration.notFound')} backHref="/inspiration/" />
      </main>
    );
  }
  const images = imagesFor(style.id, section);
  const own = mine.filter((m) => section === 'all' || m.section === 'any' || m.section === section);
  const itemClass = `shrink-0 snap-start ${images.length + own.length > 1 ? 'w-[82%]' : 'w-full'}`;

  return (
    <main>
      <PageHeader title={t(style.title)} backHref={`/inspiration/#style-${style.id}`} />
      {style.only ? null : (
        <div className="flex gap-2 px-5" role="group" aria-label={t('inspiration.filterSection')}>
          {SECTIONS.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={section === s} onClick={() => setSection(s)}>
              {t(`inspiration.section.${s}` as MessageKey)}
            </button>
          ))}
        </div>
      )}
      {images.length + own.length === 0 ? (
        <div className="mx-5 mt-4" data-testid="no-photos">
          <FallbackCover region={style.region} alt={t(style.title)} className="aspect-[3/4] w-1/2 rounded-xl object-cover" />
          <p className="mt-2 text-sm text-muted">{t('inspiration.noneInSection')}</p>
        </div>
      ) : null}
      <ul className="no-scrollbar mt-4 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5" data-testid="style-photos">
        {own.map((m) => (
          <li key={`own-${m.id}`} className={itemClass}>
            <OwnImage photoId={m.photoId} alt={t('myInspo.title')} className="aspect-[3/4] w-full rounded-3xl object-cover" />
            <p className="mt-1 text-xs text-muted">{t('myInspo.mine')}</p>
          </li>
        ))}
        {images.map((img) => (
          <li key={img.id} className={itemClass}>
            <InspoImage image={img} alt={t('todayLook.photoAlt', { style: t(style.title) })} eager className="aspect-[3/4] w-full rounded-3xl bg-soft object-cover" />
            <p className="mt-1 text-xs text-muted" data-testid="photo-credit">
              {t('inspiration.credit', { name: img.photographer, source: 'Pexels' })} ·{' '}
              <a href={img.sourcePage} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-accent underline">
                {t('inspiration.sourceLink')}
              </a>{' '}
              ·{' '}
              <a href={img.licenseUrl} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-accent underline">
                {img.license}
              </a>
            </p>
          </li>
        ))}
      </ul>
      {style.trend ? (
        <p className="mx-5 mt-3 text-sm text-muted" data-testid="trend-source">
          {t('inspiration.trend.from')}{' '}
          <a href={style.trend.url} target="_blank" rel="noopener noreferrer" className="text-accent">
            {t(style.trend.source)} ↗
          </a>
        </p>
      ) : null}
      <ShopTheLook style={style} section={lookSection} onSection={style.only ? undefined : setSection} />
      {style.tips ? <StyleTips tips={style.tips} /> : null}
      <MyInspirationPanel styleId={style.id} section={lookSection} />
      <MoreInspiration style={style} section={section} />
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
