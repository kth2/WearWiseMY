'use client';

import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { IMAGES, styleById } from '@/data/inspiration';
import { GARMENTS } from '@/data/garments';
import { labelKey } from '@/features/profile/labels';

/** Every library photo with its photographer, source page, licence and download date. */
export default function CreditsPage() {
  const { t } = useI18n();
  const credits = [
    ...IMAGES.map((img) => {
      const style = styleById(img.style);
      return { ...img, name: style ? t(style.title) : img.style };
    }),
    ...GARMENTS.map((g) => ({ ...g, name: t(labelKey('item', g.catalog)) })),
  ];
  return (
    <main>
      <PageHeader title={t('inspiration.creditsTitle')} backHref="/inspiration/" />
      <p className="mx-5 text-xs text-muted">{t('inspiration.creditsIntro')}</p>
      <ul className="mx-5 mt-4 mb-6 divide-y divide-line text-xs" data-testid="credits-list">
        {credits.map((img) => (
          <li key={img.id} className="py-3">
            <p className="text-ink">{img.name}</p>
            <p className="text-muted">
              {t('inspiration.credit', { name: img.photographer, source: 'Pexels' })} ·{' '}
              <a href={img.sourcePage} target="_blank" rel="noopener noreferrer" className="text-accent">
                {t('inspiration.sourceLink')}
              </a>
            </p>
            <p className="text-muted">
              {t('common.labelValue', { label: t('inspiration.licence'), value: img.license })} ·{' '}
              {t('common.labelValue', { label: t('inspiration.downloaded'), value: img.downloadDate })}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
