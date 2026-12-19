'use client';

import { PageHeader } from '@/components/PageHeader';
import { PlannedCard } from '@/components/PlannedCard';
import { useI18n } from '@/i18n/I18nProvider';

export default function WardrobePage() {
  const { t } = useI18n();
  return (
    <main>
      <PageHeader title={t('wardrobe.title')} />
      <PlannedCard phase={t('phase.1E')} body={t('wardrobe.plannedBody')} />
    </main>
  );
}
