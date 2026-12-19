'use client';

import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { PROFILE_SECTIONS, type ProfileSectionId } from './forms';
import { MeasurementHistory } from './MeasurementHistory';

export function EditSectionPage({ section }: { section: ProfileSectionId }) {
  const { t, ready } = useI18n();
  const router = useRouter();
  const { title, Form } = PROFILE_SECTIONS[section];
  return (
    <main>
      <PageHeader title={t(title)} backHref="/me/profile/" />
      <div className="px-5">
        {ready ? <Form doneLabel={t('common.save')} onDone={() => router.push('/me/profile/')} /> : null}
        {section === 'measurements' ? <MeasurementHistory /> : null}
      </div>
    </main>
  );
}
