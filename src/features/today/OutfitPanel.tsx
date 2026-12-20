'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { getDb } from '@/db/schema';
import { COLOUR_HEX, OCCASIONS, type ColourId } from '@/data/profileOptions';
import { RULES } from '@/engine/rules';
import { generateOutfits, missingForOccasion, type Outfit, type OwnedItem, type Weather } from '@/engine/outfits';
import { lastWornMap } from '@/engine/wardrobeStats';
import { getColours, getFits, getOccasions, latestMeasurements } from '@/features/profile/repo';
import { useChecklist } from '@/features/shop/useChecklist';
import { Chip } from '@/features/profile/ui';
import { itemName } from '@/features/wardrobe/names';
import { logWear, rateOutfit, saveOutfit } from '@/features/wardrobe/repo';
import { currentPosition, fetchWeather } from './weather';

type WeatherState = { status: 'off' } | { status: 'loading' } | { status: 'ok'; weather: Weather } | { status: 'failed' };

export function OutfitPanel() {
  const { t, lang, profile } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const data = useLiveQuery(async () => {
    const db = getDb();
    const [items, log, colours, fits, occasions, latest] = await Promise.all([
      db.wardrobeItems.toArray(),
      db.wearLog.toArray(),
      getColours(),
      getFits(),
      getOccasions(),
      latestMeasurements(),
    ]);
    return { items, log, colours, fits, occasions, latest };
  }, []);
  const checklist = useChecklist();
  const [occasion, setOccasion] = useState<string | null>(null);
  const [aircon, setAircon] = useState(false);
  const [weather, setWeather] = useState<WeatherState>({ status: 'off' });
  if (!data) return null;

  if (data.items.length === 0) {
    return (
      <section className="mx-5 mt-6 rounded-xl bg-card p-5" data-testid="outfits-empty">
        <p className="text-sm text-muted">{t('today.empty')}</p>
        <Link href="/wardrobe/add/" className="btn-primary mt-4 inline-block">
          {t('wardrobe.add')}
        </Link>
      </section>
    );
  }

  const occ = occasion ?? (data.occasions.includes('daily') || data.occasions.length === 0 ? 'daily' : data.occasions[0]!);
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
    <section className="mt-6 px-5" aria-labelledby="outfits-heading">
      <h2 id="outfits-heading" className="font-serif text-xl text-ink">{t('today.outfits')}</h2>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t('today.occasion')} data-testid="occasions">
        {OCCASIONS.map((o) => (
          <Chip key={o} pressed={occ === o} onClick={() => setOccasion(o)}>
            {tt(`occasion.${o}`)}
          </Chip>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={aircon} onChange={(e) => setAircon(e.target.checked)} className="h-5 w-5" data-testid="aircon" />
          {t('today.aircon')}
        </label>
        {weather.status === 'ok' ? (
          <span className="text-ink" data-testid="weather">
            {t(weather.weather.rain ? 'today.weatherRain' : 'today.weatherDry', { temp: weather.weather.tempC })}
          </span>
        ) : (
          <button type="button" className="min-h-11 text-accent underline" onClick={() => void loadWeather()} disabled={weather.status === 'loading'} data-testid="use-weather">
            {weather.status === 'loading' ? t('today.weatherLoading') : t('today.useWeather')}
          </button>
        )}
      </div>
      {weather.status === 'failed' ? <p className="text-xs text-muted" data-testid="weather-failed">{t('today.weatherFailed')}</p> : null}
      {weather.status === 'off' ? <p className="text-xs text-muted">{t('today.weatherNote')}</p> : null}

      <Link href="/ask/" className="mt-1 inline-block min-h-11 py-3 text-sm text-accent underline" data-testid="ask-link">
        {t('ask.open')}
      </Link>
      {outfits.length ? (
        <ol className="mt-2 space-y-4">
          {outfits.map((o, i) => (
            <OutfitCard key={o.items.map((x) => x.id).join('-')} outfit={o} index={i} occasion={occ} tt={tt} />
          ))}
        </ol>
      ) : (
        <div className="mt-4 rounded-xl border border-line p-4" data-testid="missing">
          <h3 className="font-serif text-lg text-ink">{t('today.missingTitle')}</h3>
          <p className="mt-1 text-xs text-muted">{t('today.missingIntro', { occasion: tt(`occasion.${occ}`) })}</p>
          <ul className="mt-2 space-y-2 text-sm">
            {missing.map((m) => (
              <li key={m.need} data-testid={`need-${m.need}`}>
                <p className="text-ink">{tt(`need.${m.need}`)}</p>
                <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs">
                  {m.suggestions.map((c) => {
                    const row = shopRow(c);
                    return (
                      <Link key={c} href={row ? `/shop/#item-${row.item.id}` : '/shop/'} className="min-h-11 py-2 text-accent underline" data-testid={`suggest-${c}`}>
                        {tt(`item.${c}`)}
                      </Link>
                    );
                  })}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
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
    <li className="rounded-xl bg-card p-4" data-testid="outfit">
      <p className="eyebrow">{t('today.outfitN', { n: index + 1 })}</p>
      <ul className="mt-2 space-y-1">
        {outfit.items.map((i) => (
          <li key={i.id} className="flex items-center gap-2 text-sm text-ink">
            <span aria-hidden="true" className="h-4 w-4 rounded-full border border-line" style={{ background: COLOUR_HEX[i.colours[0] as ColourId] }} />
            <Link href={`/wardrobe/item/?id=${i.id}`}>{itemName(tt, i)}</Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-ink" data-testid="score">{t('today.score', { score: outfit.score })}</p>
      <p className="text-xs text-muted" data-testid="dims">
        {t('today.known', { dims: outfit.known.map((d) => tt(`dim.${d}`)).join(t('common.listSep')) })}
        {outfit.missing.length ? t('today.missingDims', { dims: outfit.missing.map((d) => tt(`dim.${d}`)).join(t('common.listSep')) }) : ''}
      </p>
      <ul className="mt-2 space-y-0.5 text-xs text-muted" data-testid="rules">
        {outfit.rules.map((r) => (
          <li key={r}>✓ {ruleText(r)}</li>
        ))}
      </ul>
      {outfit.recentIds.length ? <p className="mt-1 text-xs text-muted">{t('today.recentNote')}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={() => void logWear(ids).then(() => setNote(t('today.wornLogged')))}>
          {t('today.wearToday')}
        </button>
        <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm" onClick={() => void ensureSaved().then(() => setNote(t('today.saved')))}>
          {t('today.save')}
        </button>
        <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm" onClick={() => void ensureSaved().then((id) => rateOutfit(id, 1)).then(() => setNote(t('today.thanks')))}>
          {t('today.like')}
        </button>
        <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm" onClick={() => void ensureSaved().then((id) => rateOutfit(id, -1)).then(() => setNote(t('today.thanks')))}>
          {t('today.dislike')}
        </button>
      </div>
      {note ? <p role="status" className="mt-2 text-sm text-accent">{note}</p> : null}
      <p className="mt-2 text-[11px] text-muted">{t('today.scoreNote')}</p>
    </li>
  );
}
