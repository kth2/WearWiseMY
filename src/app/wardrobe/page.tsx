'use client';

import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { getDb } from '@/db/schema';
import { COLOUR_HEX, type ColourId } from '@/data/profileOptions';
import { ITEM_META, SLOTS } from '@/data/wardrobe';
import type { CatalogId } from '@/data/catalog';
import { wardrobeStats } from '@/engine/wardrobeStats';
import { useChecklist } from '@/features/shop/useChecklist';
import { itemName } from '@/features/wardrobe/names';
import type { WardrobeItem } from '@/db/types';

export default function WardrobePage() {
  const { t, lang, ready } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const data = useLiveQuery(async () => {
    const db = getDb();
    return { items: await db.wardrobeItems.toArray(), log: await db.wearLog.toArray() };
  }, []);
  const checklist = useChecklist();
  if (!ready || !data) return <main><PageHeader title={t('wardrobe.title')} /></main>;
  const stats = wardrobeStats(data.items, data.log, new Date());
  const byId = new Map(data.items.map((i) => [i.id!, i]));
  const name = (i: WardrobeItem) => itemName(tt, i);
  const missing = checklist ? checklist.rows.filter((r) => !r.owned) : [];

  return (
    <main className="pb-10">
      <PageHeader title={t('wardrobe.title')} />
      <div className="px-5">
        <Link href="/wardrobe/add/" className="btn-primary inline-block" data-testid="add-item">
          {t('wardrobe.add')}
        </Link>

        {data.items.length === 0 ? (
          <p className="mt-6 rounded-xl bg-card p-5 text-sm text-muted">{t('wardrobe.empty')}</p>
        ) : (
          <>
            <section className="mt-6 rounded-xl border border-line p-4" data-testid="stats">
              <h2 className="font-serif text-lg text-ink">{t('wardrobe.stats')}</h2>
              <p className="mt-1 text-sm text-ink">
                {t('wardrobe.total', { n: stats.total })}
                {' · '}
                {Object.entries(stats.bySlot)
                  .map(([s, n]) => t('wardrobe.slotCount', { slot: tt(`slot.${s}`), n: n! }))
                  .join(t('common.listSep'))}
              </p>
              <StatList title={t('wardrobe.often')} ids={stats.often} empty={t('wardrobe.oftenNone')} render={(id) => `${name(byId.get(id)!)} · ${t('wardrobe.wearCount', { n: stats.items[id]!.wearsLast30 })}`} testId="often" />
              <StatList title={t('wardrobe.longUnworn')} ids={stats.longUnworn} empty={t('wardrobe.longUnwornNone')} render={(id) => name(byId.get(id)!)} testId="long-unworn" />
              {checklist ? (
                <p className="mt-3 text-sm text-ink" data-testid="missing-basics">
                  {missing.length ? t('wardrobe.missingBasics', { n: missing.length }) : t('wardrobe.noMissingBasics')}{' '}
                  {missing.length ? (
                    <Link href="/shop/" className="text-accent underline">
                      {t('wardrobe.goShop')}
                    </Link>
                  ) : null}
                </p>
              ) : null}
            </section>

            {SLOTS.filter((s) => stats.bySlot[s]).map((slot) => (
              <section key={slot} className="mt-6">
                <h2 className="eyebrow">{tt(`slot.${slot}`)}</h2>
                <ul className="mt-2 divide-y divide-line rounded-xl bg-card" data-testid={`slot-${slot}`}>
                  {data.items
                    .filter((i) => ITEM_META[i.category as CatalogId]?.slot === slot)
                    .map((i) => {
                      const s = stats.items[i.id!]!;
                      return (
                        <li key={i.id}>
                          <Link href={`/wardrobe/item/?id=${i.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2" data-testid="wardrobe-item">
                            <span className="flex gap-1">
                              {i.colours.map((c) => (
                                <span key={c} aria-hidden="true" className="h-5 w-5 rounded-full border border-line" style={{ background: COLOUR_HEX[c as ColourId] }} />
                              ))}
                            </span>
                            <span className="flex-1 text-sm text-ink">{name(i)}</span>
                            <span className="text-xs text-muted">{t('wardrobe.wearCount', { n: s.wears })}</span>
                          </Link>
                        </li>
                      );
                    })}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </main>
  );
}

function StatList({ title, ids, empty, render, testId }: { title: string; ids: number[]; empty: string; render: (id: number) => string; testId: string }) {
  return (
    <div className="mt-3" data-testid={testId}>
      <p className="text-xs font-semibold text-muted">{title}</p>
      {ids.length ? (
        <ul className="mt-1 text-sm text-ink">
          {ids.map((id) => (
            <li key={id}>
              <Link href={`/wardrobe/item/?id=${id}`} className="underline decoration-line">
                {render(id)}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-muted">{empty}</p>
      )}
    </div>
  );
}
