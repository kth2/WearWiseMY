'use client';

import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { getDb } from '@/db/schema';
import { styleById } from '@/data/inspiration';
import { useI18n } from '@/i18n/I18nProvider';

/** Every Pinterest link the user saved under any style, so none is lost at the bottom of a style page. */
export function SavedPins() {
  const { t } = useI18n();
  const links = useLiveQuery(() => getDb().pinterestLinks.orderBy('createdAt').reverse().toArray(), []);
  if (!links?.length) return null;
  return (
    <section className="mx-5 mt-3 rounded-3xl bg-card p-4" aria-labelledby="saved-pins-heading" data-testid="saved-pins">
      <h2 id="saved-pins-heading" className="font-display text-ink">{t('pinterest.savedTitle')}</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted">{t('myInspo.pinsNote')}</p>
      <ul className="mt-1 divide-y divide-line">
        {links.map((l) => {
          const style = styleById(l.styleId);
          return (
            <li key={l.id} className="flex items-center justify-between gap-3 text-sm">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="min-h-11 min-w-0 truncate py-3 text-accent">
                {l.url.replace(/^https:\/\/(www\.)?/, '')} ↗
              </a>
              {style ? (
                <Link href={`/inspiration/style/?id=${style.id}`} className="min-h-11 shrink-0 py-3 text-xs text-muted underline">
                  {t(style.title)}
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
