'use client';

import Link from 'next/link';
import { useI18n } from '@/i18n/I18nProvider';

export function PageHeader({ title, intro, backHref }: { title: string; intro?: string; backHref?: string }) {
  const { t } = useI18n();
  return (
    <header className="px-5 pt-5 pb-3">
      {backHref ? (
        <Link href={backHref} className="-ml-1 inline-flex min-h-11 items-center gap-1 pr-3 text-sm text-muted">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          {t('common.back')}
        </Link>
      ) : null}
      <h1 className={`font-display text-[1.75rem] leading-tight text-ink ${backHref ? '' : 'mt-3'}`}>{title}</h1>
      {intro ? <p className="mt-2 text-sm leading-relaxed text-muted">{intro}</p> : null}
    </header>
  );
}
