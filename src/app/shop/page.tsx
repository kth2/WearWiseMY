'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { ItemCard } from '@/features/shop/ItemCard';
import { useChecklist } from '@/features/shop/useChecklist';
import { MAPS, STORES, mapUrl } from '@/engine/search';
import { labelKey } from '@/features/profile/labels';

export default function ShopPage() {
  const { t, lang } = useI18n();
  const data = useChecklist();
  if (!data) return null;
  const { profile, choice, rows, overrides, list, feedback } = data;
  const wanted = list.filter((i) => i.status === 'wanted');
  const note = choice.template.note?.[lang === 'zh' ? 'zh' : 'en'];

  return (
    <main>
      <PageHeader title={t('shop.title')} />
      <div className="px-5">
        <Link href="/shop/list/" className="row-link" data-testid="open-list">
          <span className="text-ink">{t('shop.openList', { count: wanted.length })}</span>
          <span aria-hidden="true" className="text-muted">›</span>
        </Link>

        <Link href="/shop/size/" className="row-link" data-testid="open-size">
          <span className="text-ink">{t('size.entry')}</span>
          <span aria-hidden="true" className="text-muted">›</span>
        </Link>

        <h2 className="mt-6 font-serif text-xl text-ink">{t('shop.checklistTitle')}</h2>
        <p className="mt-1 text-xs text-muted" data-testid="template">
          {t('shop.templateUsed', {
            name: t('shop.templateLabel', {
              section: t(labelKey('section', choice.template.section)),
              bands: choice.template.ageBands.join(t('common.listSep')),
              occasions: choice.template.occasions.map((o) => t(labelKey('occasion', o))).join(t('common.listSep')),
            }),
          })}
          {choice.template.status === 'draft' ? <span className="badge ml-2">{t('shop.templateDraft')}</span> : null}
        </p>
        {note ? <p className="text-xs text-muted">{note}</p> : null}
        {!choice.exact ? <p className="mt-1 text-xs text-accent">{t('shop.templateFallback')}</p> : null}
        {!profile.onboardingDone || profile.section === 'any' ? (
          <p className="mt-2 rounded-md bg-card p-3 text-xs text-muted">
            {t('shop.profileHint')}{' '}
            <Link href="/me/profile/" className="text-accent underline">
              {t('shop.editProfile')}
            </Link>
          </p>
        ) : null}
        <p className="mt-2 text-xs text-muted">{t('size.easeNote')}</p>

        <ol className="mt-4 space-y-3">
          {rows.map((row) => (
            <ItemCard
              key={row.itemKey}
              row={row}
              section={profile.section}
              override={overrides[row.itemKey]}
              inList={wanted.some((i) => i.itemKey === row.itemKey)}
              feedback={feedback[row.itemKey] ?? 0}
            />
          ))}
        </ol>

        <section className="mt-8 mb-8" data-testid="stores">
          <h2 className="font-serif text-xl text-ink">{t('shop.storesTitle')}</h2>
          <p className="mt-1 text-xs text-muted">{t('shop.storesNote')}</p>
          <ul className="mt-3 space-y-2">
            {STORES.map((store) => {
              const q = t('shop.nearMe', { store });
              return (
                <li key={store} className="flex items-center justify-between gap-2 rounded-md bg-card px-3 py-2">
                  <span className="text-sm text-ink">{store}</span>
                  <span className="flex gap-2">
                    {MAPS.map((m) => (
                      <a key={m.id} href={mapUrl(m.id, q) ?? '#'} target="_blank" rel="noopener noreferrer" className="min-h-11 rounded-full border border-line px-3 py-3 text-xs">
                        {m.name}
                      </a>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}
