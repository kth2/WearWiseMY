'use client';

import { useI18n } from '@/i18n/I18nProvider';
import { magazinesFor, xhsSearchUrl, type InspirationStyle, type Section } from '@/data/inspiration';
import { ShopLink } from '@/features/shop/ShopLink';

/** Where else to look at a style: Xiaohongshu (opens its app on a phone) and fashion magazines. Links only. */
export function MoreInspiration({ style, section }: { style: InspirationStyle; section: Section }) {
  const { t } = useI18n();
  return (
    <section className="mx-5 mt-6 rounded-3xl bg-card p-4" aria-labelledby="more-heading" data-testid="more-inspiration">
      <h2 id="more-heading" className="font-display text-lg text-ink">
        {t('moreInspo.title')}
      </h2>
      <ShopLink href={xhsSearchUrl(style, section)} className="btn-secondary mt-3 inline-block" testId="xhs-search">
        {t('moreInspo.xhs')} ↗
      </ShopLink>
      <p className="mt-1 text-xs text-muted">{t('moreInspo.xhsNote')}</p>
      <h3 className="mt-5 text-sm font-medium text-ink">{t('moreInspo.magazines')}</h3>
      <ul className="mt-2 flex flex-wrap gap-2" data-testid="magazines">
        {magazinesFor(section).map((m) => (
          <li key={m.url}>
            <a href={m.url} target="_blank" rel="noopener noreferrer" className="chip inline-flex items-center">
              {m.name}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">{t('moreInspo.note')}</p>
    </section>
  );
}
