'use client';

/* eslint-disable @next/next/no-img-element -- local photo blob */
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { getDb } from '@/db/schema';
import { COLOUR_HEX, type ColourId } from '@/data/profileOptions';
import { itemStats } from '@/engine/wardrobeStats';
import { formalityOf } from '@/engine/outfits';
import { fromCm } from '@/engine/units';
import { deleteItem, deleteWear, logWear } from '@/features/wardrobe/repo';
import { itemName } from '@/features/wardrobe/names';
import type { WardrobeItem } from '@/db/types';

function usePhotoUrl(photoId?: number): string | undefined {
  const photo = useLiveQuery(async () => (photoId !== undefined ? getDb().photos.get(photoId) : undefined), [photoId]);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!photo) return;
    const u = URL.createObjectURL(photo.blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- object URL must be made and revoked in an effect
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [photo]);
  return photo ? url : undefined;
}

function Detail({ item }: { item: WardrobeItem }) {
  const { t, lang, units } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const router = useRouter();
  const log = useLiveQuery(() => getDb().wearLog.where('itemId').equals(item.id!).reverse().sortBy('wornAt'), [item.id]);
  const photoUrl = usePhotoUrl(item.photoId);
  const [confirm, setConfirm] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  if (!log) return null;
  const stats = itemStats(item, log, new Date());
  const date = (iso: string) => new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-MY', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(iso));
  const unit = units === 'in' ? 'in' : 'cm';
  const rows: [string, string][] = [
    [t('wardrobe.colours'), item.colours.map((c) => tt(`colour.${c}`)).join(t('common.listSep'))],
    [t('wardrobe.formality'), String(formalityOf({ ...item, id: item.id! }))],
    ...(item.pattern ? [[t('wardrobe.pattern'), tt(`pattern.${item.pattern}`)] as [string, string]] : []),
    ...(item.fabric ? [[t('wardrobe.fabric'), tt(`fabric.${item.fabric}`)] as [string, string]] : []),
    ...(item.fit ? [[t('wardrobe.fit'), tt(`fit.${item.fit}`)] as [string, string]] : []),
    ...(item.neckline ? [[t('wardrobe.neckline'), tt(`neckline.${item.neckline}`)] as [string, string]] : []),
    ...(item.metal ? [[t('wardrobe.metal'), tt(`metal.${item.metal}`)] as [string, string]] : []),
    ...(item.necklaceLength ? [[t('wardrobe.necklaceLength'), tt(`necklaceLength.${item.necklaceLength}`)] as [string, string]] : []),
    ...(item.sizeLabel ? [[t('wardrobe.sizeLabel'), item.sizeLabel] as [string, string]] : []),
    ...(item.brand ? [[t('wardrobe.brand'), item.brand] as [string, string]] : []),
    ...(item.priceRm !== undefined ? [[t('wardrobe.price'), t('wardrobe.rm', { n: item.priceRm })] as [string, string]] : []),
    ...(item.purchasedAt ? [[t('wardrobe.purchasedAt'), date(item.purchasedAt)] as [string, string]] : []),
    ...Object.entries(item.garmentMeasurements ?? {}).map(([d, v]) => [tt(`size.dim.${d}`), `${fromCm(v, units)} ${unit}`] as [string, string]),
  ];

  return (
    <div className="px-5 pb-10">
      <div className="flex items-center gap-2">
        {item.colours.map((c) => (
          <span key={c} aria-hidden="true" className="h-6 w-6 rounded-full border border-line" style={{ background: COLOUR_HEX[c as ColourId] }} />
        ))}
      </div>
      {photoUrl ? <img src={photoUrl} alt="" className="mt-3 aspect-square w-full rounded-xl object-cover" data-testid="item-photo" /> : null}
      <dl className="mt-4 divide-y divide-line rounded-xl bg-card px-4" data-testid="item-details">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 py-2 text-sm">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-6">
        <h2 className="font-serif text-lg text-ink">{t('wardrobe.wearTitle')}</h2>
        <p className="mt-1 text-sm text-ink" data-testid="wear-summary">
          {t('wardrobe.wearCount', { n: stats.wears })}
          {stats.lastWornAt ? t('wardrobe.lastWorn', { date: date(stats.lastWornAt) }) : ''}
          {stats.costPerWearRm !== undefined ? t('wardrobe.costPerWear', { rm: stats.costPerWearRm }) : ''}
        </p>
        <button
          type="button"
          className="btn-primary mt-3"
          onClick={() => {
            void logWear([item.id!]).then(() => setStatus(t('wardrobe.wornLogged')));
          }}
        >
          {t('wardrobe.wornToday')}
        </button>
        {status ? <p role="status" className="mt-2 text-sm text-accent">{status}</p> : null}
        {log.length ? (
          <ul className="mt-3 space-y-1 text-sm" data-testid="wear-log">
            {log.map((l) => (
              <li key={l.id} className="flex items-center justify-between">
                <span>{date(l.wornAt)}</span>
                <button type="button" className="min-h-11 px-2 text-xs text-muted underline" onClick={() => void deleteWear(l.id!)}>
                  {t('wardrobe.deleteWear')}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link href={`/wardrobe/add/?id=${item.id}`} className="min-h-11 py-3 text-sm text-accent underline">
          {t('wardrobe.edit')}
        </Link>
        {confirm ? (
          <span className="flex items-center gap-3">
            <span className="text-sm text-ink">{t('wardrobe.deleteConfirm')}</span>
            <button type="button" className="min-h-11 px-2 text-sm text-accent underline" onClick={() => void deleteItem(item.id!).then(() => router.push('/wardrobe/'))}>
              {t('wardrobe.deleteYes')}
            </button>
            <button type="button" className="min-h-11 px-2 text-sm text-muted underline" onClick={() => setConfirm(false)}>
              {t('wardrobe.deleteNo')}
            </button>
          </span>
        ) : (
          <button type="button" className="min-h-11 py-3 text-sm text-muted underline" onClick={() => setConfirm(true)}>
            {t('wardrobe.delete')}
          </button>
        )}
      </div>
    </div>
  );
}

function Inner() {
  const params = useSearchParams();
  const { t, lang } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const id = Number(params.get('id'));
  const item = useLiveQuery(async () => (await getDb().wardrobeItems.get(id)) ?? null, [id]);
  if (item === undefined) return null;
  if (item === null)
    return (
      <>
        <PageHeader title={t('wardrobe.notFound')} backHref="/wardrobe/" />
      </>
    );
  return (
    <>
      <PageHeader title={itemName(tt, item)} backHref="/wardrobe/" />
      <Detail item={item} />
    </>
  );
}

export default function ItemPage() {
  const { ready } = useI18n();
  return <main>{ready ? <Suspense fallback={null}><Inner /></Suspense> : null}</main>;
}
