'use client';

import { PageHeader } from '@/components/PageHeader';
import { PlannedCard } from '@/components/PlannedCard';
import { useI18n } from '@/i18n/I18nProvider';

export default function ShopPage() {
  const { t } = useI18n();
  return (
    <main>
      <PageHeader title={t('shop.title')} />
      <PlannedCard phase={`${t('phase.1C')} · ${t('phase.1D')}`} body={t('shop.plannedBody')} />
    </main>
  );
}
