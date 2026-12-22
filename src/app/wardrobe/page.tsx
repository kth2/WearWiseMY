'use client';

import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { getDb } from '@/db/schema';
import { GarmentPhoto } from '@/components/GarmentPhoto';
import { sideFromSection } from '@/data/garments';
import { ITEM_META, SLOTS } from '@/data/wardrobe';
import type { CatalogId } from '@/data/catalog';
import { wardrobeStats } from '@/engine/wardrobeStats';
import { useChecklist } from '@/features/shop/useChecklist';
import { ItemPhoto } from '@/features/wardrobe/ItemPhoto';
import { itemName } from '@/features/wardrobe/names';
import type { WardrobeItem } from '@/db/types';

export default function WardrobePage() {
  const { t, lang, ready, profile } = useI18n();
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

  const side = sideFromSection(profile?.section);

  if (data.items.length === 0) {
    return (
      <main className="pb-10">
        <PageHeader title={t('wardrobe.title')} />
        <section className="mx-5 rounded-3xl bg-card p-5">
          <div className="grid grid-cols-3 gap-2" aria-hidden="true">
            {[['tshirt', 'white'], ['oxfordShirt', 'lightBlue'], ['jeans', 'blue'], ['trousers', 'black'], ['whiteSneakers', 'white'], ['watch', 'brown']].map(([c, colour]) => (
              <GarmentPhoto key={c} catalog={c!} colour={colour} side={side} swatch={false} className="aspect-square w-full" />
            ))}
          </div>
          <h2 className="mt-5 font-display text-xl text-ink">{t('wardrobe.emptyTitle')}</h2>
          <p className="mt-2 leading-relaxed text-muted">{t('wardrobe.empty')}</p>
          <Link href="/wardrobe/add/" className="btn-primary mt-5 block" data-testid="add-item">
            {t('wardrobe.addFirst')}
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="pb-10">
      <PageHeader title={t('wardrobe.title')} />
      <div className="px-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">{t('wardrobe.total', { n: stats.total })}</p>
          <Link href="/wardrobe/add/" className="btn-primary" data-testid="add-item">
            {t('wardrobe.add')}
          </Link>
        </div>

        {SLOTS.filter((s) => stats.bySlot[s]).map((slot) => (
          <section key={slot} className="mt-7" data-testid={`slot-${slot}`}>
            <h2 className="font-display text-ink">{t('wardrobe.slotCount', { slot: tt(`slot.${slot}`), n: stats.bySlot[slot]! })}</h2>
            <ul className="mt-2 grid grid-cols-3 gap-x-2 gap-y-4">
              {data.items
                .filter((i) => ITEM_META[i.category as CatalogId]?.slot === slot)
                .map((i) => (
                  <li key={i.id}>
                    <Link href={`/wardrobe/item/?id=${i.id}`} className="block" data-testid="wardrobe-item">
                      <ItemPhoto item={i} className="aspect-square w-full" />
                      <span className="mt-1.5 block text-sm leading-snug text-ink">{name(i)}</span>
                      <span className="block text-xs text-muted">{t(stats.items[i.id!]!.wears ? 'wardrobe.wearCount' : 'wardrobe.notWorn', { n: stats.items[i.id!]!.wears })}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}

        <section className="mt-9 rounded-2xl bg-card p-4" data-testid="stats">
          <h2 className="font-display text-ink">{t('wardrobe.stats')}</h2>
          <StatList title={t('wardrobe.often')} ids={stats.often} empty={t('wardrobe.oftenNone')} render={(id) => `${name(byId.get(id)!)} · ${t('wardrobe.wearCount', { n: stats.items[id]!.wearsLast30 })}`} testId="often" />
          <StatList title={t('wardrobe.longUnworn')} ids={stats.longUnworn} empty={t('wardrobe.longUnwornNone')} render={(id) => name(byId.get(id)!)} testId="long-unworn" />
          {checklist ? (
            <p className="mt-4 text-sm leading-relaxed text-ink" data-testid="missing-basics">
              {missing.length ? t('wardrobe.missingBasics', { n: missing.length }) : t('wardrobe.noMissingBasics')}{' '}
              {missing.length ? (
                <Link href="/shop/" className="font-semibold text-accent underline">
                  {t('wardrobe.goShop')}
                </Link>
              ) : null}
            </p>
          ) : null}
        </section>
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
