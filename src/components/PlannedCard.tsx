'use client';

import { useI18n } from '@/i18n/I18nProvider';

/** Placeholder for a feature that is built in a later sub-phase. Labelled 计划中 / Planned. */
export function PlannedCard({ phase, body }: { phase: string; body: string }) {
  const { t } = useI18n();
  return (
    <section className="mx-5 rounded-xl border border-dashed border-line bg-card p-5" data-testid="planned-card">
      <span className="badge">{t('common.planned')}</span>
      <p className="mt-3 text-sm text-ink">{body}</p>
      <p className="mt-2 text-xs text-muted">{t('common.plannedIn', { phase })}</p>
    </section>
  );
}
