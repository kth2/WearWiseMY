'use client';

import { PageHeader } from '@/components/PageHeader';
import { PlannedCard } from '@/components/PlannedCard';
import { useI18n } from '@/i18n/I18nProvider';

export default function AiSettingsPage() {
  const { t } = useI18n();
  return (
    <main>
      <PageHeader title={t('me.ai')} backHref="/me/" />
      <PlannedCard phase={t('phase.1F')} body={t('me.aiPlannedBody')} />
    </main>
  );
}
