'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { ItemCard } from '@/features/shop/ItemCard';
import { useChecklist } from '@/features/shop/useChecklist';
import { MAPS, STORES, mapUrl } from '@/engine/search';
import { labelKey } from '@/features/profile/labels';

export default function ShopPage() {
  const { t } = useI18n();
  const data = useChecklist();
  if (!data) return null;
  const { profile, choice, rows, overrides, list, feedback } = data;
  const wanted = list.filter((i) => i.status === 'wanted');
  const owned = rows.filter((r) => r.owned).length;
  const needsSizes = rows.some((r) => !r.owned && r.spec.sizeHints.some((h) => h.kind === 'missing'));
  // What is still missing first; the order inside each group stays by importance.
  const ordered = [...rows.filter((r) => !r.owned), ...rows.filter((r) => r.owned)];

  const { budgetMinRm: min, budgetMaxRm: max } = profile;
  const budget =
    min !== undefined && max !== undefined ? t('shop.budget', { min, max }) : max !== undefined ? t('shop.budgetMax', { max }) : min !== undefined ? t('shop.budgetMin', { min }) : null;

  return (
    <main className="pb-8">
      <PageHeader title={t('shop.title')} />
      <div className="px-5">
        <div className="grid grid-cols-2 gap-3">
          <Link href="/shop/list/" className="rounded-2xl bg-accent p-4 text-white" data-testid="open-list">
            <span className="block font-display text-lg">{t('shop.openList', { count: wanted.length })}</span>
            <span className="mt-1 block text-sm text-white/85">{t(wanted.length ? 'shop.openListHint' : 'shop.openListEmpty')}</span>
          </Link>
          <Link href="/shop/size/" className="rounded-2xl bg-card p-4" data-testid="open-size">
            <span className="block font-display text-lg text-ink">{t('size.title')}</span>
            <span className="mt-1 block text-sm text-muted">{t('size.entry')}</span>
          </Link>
        </div>

        <section className="mt-8" aria-labelledby="basics-heading">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="basics-heading" className="font-display text-xl text-ink">{t('shop.checklistTitle')}</h2>
            <p className="shrink-0 text-sm text-muted">{t('shop.progress', { owned, total: rows.length })}</p>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full rounded-full bg-accent" style={{ width: `${rows.length ? (owned / rows.length) * 100 : 0}%` }} />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">{t('shop.checklistIntro')}</p>
          {budget ? <p className="mt-1 text-sm text-ink" data-testid="budget">{budget}</p> : null}

          {profile.section === 'any' ? (
            <Prompt text={t('shop.sectionHint')} action={t('shop.sectionGo')} href="/me/profile/age/" />
          ) : needsSizes ? (
            <Prompt text={t('shop.sizeHint')} action={t('shop.sizeGo')} href="/me/profile/measurements/" testId="size-prompt" />
          ) : null}

          <ol className="mt-4 space-y-3">
            {ordered.map((row) => (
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
        </section>

        <details className="mt-4 text-sm text-muted">
          <summary className="min-h-11 cursor-pointer py-3">{t('shop.about')}</summary>
          <p className="leading-relaxed" data-testid="template">
            {t('shop.templateUsed', {
              name: t('shop.templateLabel', {
                section: t(labelKey('section', choice.template.section)),
                bands: choice.template.ageBands.join(t('common.listSep')),
                occasions: choice.template.occasions.map((o) => t(labelKey('occasion', o))).join(t('common.listSep')),
              }),
            })}
            {!choice.exact ? ` ${t('shop.templateFallback')}` : ''}
          </p>
          <p className="mt-1 leading-relaxed">{t('size.easeNote')}</p>
          <p className="mt-1 leading-relaxed">{t('shop.platformNote')}</p>
        </details>

        <section className="mt-8" data-testid="stores">
          <h2 className="font-display text-xl text-ink">{t('shop.storesTitle')}</h2>
          <p className="mt-1 text-sm text-muted">{t('shop.storesNote')}</p>
          <ul className="mt-3 divide-y divide-line rounded-2xl bg-card px-4">
            {STORES.map((store) => {
              const q = t('shop.nearMe', { store });
              return (
                <li key={store} className="flex items-center justify-between gap-2 py-1">
                  <span className="font-semibold text-ink">{store}</span>
                  <span className="flex gap-1">
                    {MAPS.map((m) => (
                      <a key={m.id} href={mapUrl(m.id, q) ?? '#'} target="_blank" rel="noopener noreferrer" className="min-h-11 px-2 py-3 text-sm whitespace-nowrap text-accent">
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

function Prompt({ text, action, href, testId }: { text: string; action: string; href: string; testId?: string }) {
  return (
    <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-soft p-4" data-testid={testId}>
      <p className="text-sm leading-relaxed text-ink">{text}</p>
      <Link href={href} className="btn-secondary shrink-0 text-sm">
        {action}
      </Link>
    </div>
  );
}
