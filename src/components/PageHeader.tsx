'use client';

import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';

export function PageHeader({ title, eyebrow, backHref }: { title: string; eyebrow?: string; backHref?: string }) {
  const { t } = useI18n();
  return (
    <header className="px-5 pt-6 pb-3">
      {backHref ? (
        <Link href={backHref} className="text-sm text-muted">
          ← {t('common.back')}
        </Link>
      ) : null}
      {eyebrow ? <p className="eyebrow mt-2">{eyebrow}</p> : null}
      <h1 className="font-serif text-3xl text-ink">{title}</h1>
    </header>
  );
}
