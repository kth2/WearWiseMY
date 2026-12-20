'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { SizeChecker } from '@/features/size/SizeChecker';
import type { GarmentKind } from '@/engine/sizeCheck';

function Inner() {
  const params = useSearchParams();
  const k = params.get('kind');
  const kind: GarmentKind = k === 'bottom' || k === 'shoes' ? k : 'top';
  return <SizeChecker key={kind} initialKind={kind} />;
}

export default function SizePage() {
  const { t, ready } = useI18n();
  return (
    <main>
      <PageHeader title={t('size.title')} backHref="/shop/" />
      <div className="px-5">{ready ? <Suspense fallback={null}><Inner /></Suspense> : null}</div>
    </main>
  );
}
