'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { getDb } from '@/db/schema';
import type { OccasionId } from '@/data/profileOptions';
import { sideFromSection } from '@/data/garments';
import { GarmentPhoto } from '@/components/GarmentPhoto';
import { RULES } from '@/engine/rules';
import { generateOutfits, missingForOccasion, type Outfit, type OwnedItem, type Weather } from '@/engine/outfits';
import { lastWornMap } from '@/engine/wardrobeStats';
import { getColours, getFits, latestMeasurements } from '@/features/profile/repo';
import { useChecklist } from '@/features/shop/useChecklist';
import { itemName, kindName } from '@/features/wardrobe/names';
import { ItemPhoto } from '@/features/wardrobe/ItemPhoto';
import { logWear, rateOutfit, saveOutfit } from '@/features/wardrobe/repo';
import { currentPosition, fetchWeather } from './weather';

type WeatherState = { status: 'off' } | { status: 'loading' } | { status: 'ok'; weather: Weather } | { status: 'failed' };

/** Outfits from the clothes the user already owns, for the occasion chosen at the top of the page. */
export function OutfitPanel({ occasion: occ }: { occasion: OccasionId }) {
  const { t, lang, profile } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const data = useLiveQuery(async () => {
    const db = getDb();
    const [items, log, colours, fits, latest] = await Promise.all([
      db.wardrobeItems.toArray(),
      db.wearLog.toArray(),
      getColours(),
      getFits(),
      latestMeasurements(),
    ]);
    return { items, log, colours, fits, latest };
  }, []);
  const checklist = useChecklist();
  const [aircon, setAircon] = useState(false);
  const [weather, setWeather] = useState<WeatherState>({ status: 'off' });
  if (!data) return null;

  const side = sideFromSection(profile?.section);

  if (data.items.length === 0) {
    return (
      <section className="mx-5 mt-10 rounded-3xl bg-card p-5" data-testid="outfits-empty">
        <div className="grid grid-cols-4 gap-2" aria-hidden="true">
          {[['tshirt', 'white'], ['jeans', 'blue'], ['whiteSneakers', 'white'], ['toteBag', 'beige']].map(([c, colour]) => (
            <GarmentPhoto key={c} catalog={c!} colour={colour} side={side} swatch={false} className="aspect-square w-full" />
          ))}
        </div>
        <h2 className="mt-4 font-display text-xl text-ink">{t('today.emptyTitle')}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{t('today.empty')}</p>
        <Link href="/wardrobe/add/" className="btn-secondary mt-4 inline-block">
          {t('wardrobe.add')}
        </Link>
      </section>
    );
  }

  const owned: OwnedItem[] = data.items.map((i) => ({ ...i, id: i.id! }));
  const ctx = {
    occasion: occ,
    disliked: Object.entries(data.colours).filter(([, v]) => v === 'dislike').map(([c]) => c),
    fits: data.fits,
    body: Object.fromEntries(Object.entries(data.latest).map(([k, m]) => [k, m!.value])),
    weather: weather.status === 'ok' ? weather.weather : undefined,
    aircon,
    wearsHat: !!profile?.hair?.headwear?.includes('hat'),
    lastWorn: lastWornMap(data.log),
    now: new Date(),
  };
  const outfits = generateOutfits(owned, ctx);
  const missing = outfits.length ? [] : missingForOccasion(owned, ctx);
  const shopRow = (catalog: string) => checklist?.rows.find((r) => r.item.catalog === catalog);

  async function loadWeather() {
    setWeather({ status: 'loading' });
    const pos = await currentPosition();
    const w = pos ? await fetchWeather(pos.lat, pos.lon) : null;
    setWeather(w ? { status: 'ok', weather: w } : { status: 'failed' });
  }

  return (
    <section className="mt-10 px-5" aria-labelledby="outfits-heading">
      <h2 id="outfits-heading" className="font-display text-xl text-ink">{t('today.outfits')}</h2>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <label className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 ${aircon ? 'border-accent bg-soft text-accent' : 'border-line bg-card text-ink'}`}>
          <input type="checkbox" checked={aircon} onChange={(e) => setAircon(e.target.checked)} className="h-4 w-4 accent-accent" data-testid="aircon" />
          {t('today.aircon')}
        </label>
        {weather.status === 'ok' ? (
          <span className="px-2 text-ink" data-testid="weather">
            {t(weather.weather.rain ? 'today.weatherRain' : 'today.weatherDry', { temp: weather.weather.tempC })}
          </span>
        ) : (
          <button type="button" className="min-h-11 rounded-full border border-line bg-card px-4 text-ink" onClick={() => void loadWeather()} disabled={weather.status === 'loading'} data-testid="use-weather">
            {weather.status === 'loading' ? t('today.weatherLoading') : t('today.useWeather')}
          </button>
        )}
      </div>
      {weather.status === 'failed' ? <p className="mt-2 text-xs text-muted" data-testid="weather-failed">{t('today.weatherFailed')}</p> : null}
      {weather.status === 'off' ? <p className="mt-2 text-xs text-muted">{t('today.weatherNote')}</p> : null}

      {outfits.length ? (
        <ol className="mt-4 space-y-4">
          {outfits.map((o, i) => (
            <OutfitCard key={`${occ}-${o.items.map((x) => x.id).join('-')}`} outfit={o} index={i} occasion={occ} tt={tt} />
          ))}
        </ol>
      ) : (
        <div className="mt-4 rounded-2xl bg-card p-4" data-testid="missing">
          <h3 className="font-display text-ink">{t('today.missingTitle', { occasion: tt(`occasion.${occ}`) })}</h3>
          <p className="mt-1 text-sm text-muted">{t('today.missingIntro')}</p>
          <ul className="mt-3 space-y-4 text-sm">
            {missing.map((m) => (
              <li key={m.need} data-testid={`need-${m.need}`}>
                <p className="text-ink">{tt(`need.${m.need}`)}</p>
                <div className="no-scrollbar mt-2 flex gap-3 overflow-x-auto">
                  {m.suggestions.map((c) => {
                    const row = shopRow(c);
                    return (
                      <Link key={c} href={row ? `/shop/#item-${row.item.id}` : '/shop/'} className="w-20 shrink-0" data-testid={`suggest-${c}`}>
                        <GarmentPhoto catalog={c} colour={row?.colours[0]} side={side} className="h-20 w-20" />
                        <span className="mt-1 block text-xs leading-snug text-ink">{kindName(tt, c)}</span>
                      </Link>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Link href="/ask/" className="mt-2 inline-block min-h-11 py-3 text-sm font-semibold text-accent" data-testid="ask-link">
        {t('ask.open')}
      </Link>
    </section>
  );
}

function OutfitCard({ outfit, index, occasion, tt }: { outfit: Outfit; index: number; occasion: string; tt: (k: string, v?: Record<string, string | number>) => string }) {
  const { t, lang } = useI18n();
  const [savedId, setSavedId] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const ids = outfit.items.map((i) => i.id);
  const ruleText = (id: string) => RULES.rules.find((r) => r.id === id)?.text[lang] ?? id;

  async function ensureSaved(): Promise<number> {
    if (savedId !== null) return savedId;
    const id = await saveOutfit({ itemIds: ids, occasion, score: outfit.score, knownDimensions: outfit.known, explanation: outfit.rules.join(',') });
    setSavedId(id);
    return id;
  }

  return (
    <li className="overflow-hidden rounded-3xl bg-card" data-testid="outfit">
      <h3 className="sr-only">{t('today.outfitN', { n: index + 1 })}</h3>
      <ul className="grid grid-cols-3 gap-2 px-4 pt-4">
        {outfit.items.map((i) => (
          <li key={i.id}>
            <Link href={`/wardrobe/item/?id=${i.id}`} className="block">
              <ItemPhoto item={i} className="aspect-square w-full" />
              <span className="mt-1.5 block text-xs leading-snug text-ink">{itemName(tt, i)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {outfit.recentIds.length ? <p className="px-4 pt-3 text-xs text-muted">{t('today.recentNote')}</p> : null}
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
        <button type="button" className="btn-primary flex-1 whitespace-nowrap" onClick={() => void logWear(ids).then(() => setNote(t('today.wornLogged')))}>
          {t('today.wearToday')}
        </button>
        <button type="button" className="btn-secondary" onClick={() => void ensureSaved().then(() => setNote(t('today.saved')))}>
          {t('today.save')}
        </button>
        <IconButton label={t('today.like')} path="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" onClick={() => void ensureSaved().then((id) => rateOutfit(id, 1)).then(() => setNote(t('today.thanksLike')))} />
        <IconButton label={t('today.dislike')} path="M6 6l12 12M18 6L6 18" onClick={() => void ensureSaved().then((id) => rateOutfit(id, -1)).then(() => setNote(t('today.thanksDislike')))} />
      </div>
      {note ? <p role="status" className="px-4 pt-3 text-sm font-semibold text-accent">{note}</p> : null}
      <details className="px-4 pt-1 pb-3 text-xs text-muted">
        <summary className="min-h-11 cursor-pointer py-3 text-sm">{t('today.why')}</summary>
        <ul className="space-y-1 text-ink" data-testid="rules">
          {outfit.rules.map((r) => (
            <li key={r}>{ruleText(r)}</li>
          ))}
        </ul>
        <p className="mt-2" data-testid="dims">
          {t('today.known', { dims: outfit.known.map((d) => tt(`dim.${d}`)).join(t('common.listSep')) })}
          {outfit.missing.length ? t('today.missingDims', { dims: outfit.missing.map((d) => tt(`dim.${d}`)).join(t('common.listSep')) }) : ''}
        </p>
        <p className="mt-1" data-testid="score">{t('today.score', { score: outfit.score })}</p>
      </details>
    </li>
  );
}

function IconButton({ label, path, onClick }: { label: string; path: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink active:bg-soft">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </button>
  );
}
