'use client';

/* eslint-disable @next/next/no-img-element -- static export with local SVG fallbacks */
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { INSPIRATION_SLOTS, REGION_LABEL } from '@/data/inspiration';

export default function InspirationPage() {
  const { t } = useI18n();
  return (
    <main>
      <PageHeader title={t('inspiration.title')} eyebrow={t('inspiration.subtitle')} backHref="/" />
      <p className="mx-5 rounded-md bg-card p-3 text-xs text-muted">
        <span className="badge mr-2">{t('common.planned')}</span>
        {t('inspiration.fallbackNote')}
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-3 px-5">
        {INSPIRATION_SLOTS.map((slot) => (
          <li key={slot.id}>
            <img src={slot.fallbackImage} alt="" className="aspect-[3/4] w-full rounded-md object-cover" />
            <p className="eyebrow mt-2">{t(REGION_LABEL[slot.region])}</p>
            <p className="text-sm text-ink">{t(slot.title)}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
