'use client';

import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { DataControls } from '@/features/data/DataControls';

export default function PrivacyPage() {
  const { t } = useI18n();
  return (
    <main>
      <PageHeader title={t('me.privacy')} backHref="/me/" />
      <article className="mx-5 rounded-2xl bg-card p-5 text-sm leading-relaxed text-ink">
        <h2 className="font-display text-xl">{t('privacy.title')}</h2>
        <p className="mt-3 text-muted">{t('privacy.body')}</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">
          <li>{t('privacy.storage')}</li>
          <li>{t('privacy.guest')}</li>
          <li>{t('privacy.adult')}</li>
          <li>{t('privacy.noAnalytics')}</li>
          <li>{t('privacy.dob')}</li>
          <li>{t('privacy.ai')}</li>
        </ul>
      </article>
      <DataControls />
      <div className="h-10" />
    </main>
  );
}
