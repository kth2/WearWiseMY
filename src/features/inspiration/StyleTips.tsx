'use client';

import { useI18n } from '@/i18n/I18nProvider';
import type { InspirationStyle } from '@/data/inspiration';

/** A few dressing tips for a style, with links to the articles they come from. */
export function StyleTips({ tips }: { tips: NonNullable<InspirationStyle['tips']> }) {
  const { t } = useI18n();
  return (
    <section className="mx-5 mt-6 rounded-3xl bg-card p-4" aria-labelledby="tips-heading" data-testid="style-tips">
      <h2 id="tips-heading" className="font-display text-lg text-ink">
        {t(tips.title)}
      </h2>
      <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink">
        {tips.items.map((k) => (
          <li key={k}>{t(k)}</li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">
        {t('styleTips.from')}
        {tips.sources.map((s) => (
          <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="ml-2 text-accent">
            {s.name}
          </a>
        ))}
      </p>
    </section>
  );
}
