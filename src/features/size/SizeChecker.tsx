'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { FITS } from '@/data/profileOptions';
import { labelKey } from '@/features/profile/labels';
import { getFits, latestMeasurements } from '@/features/profile/repo';
import { parseNumber } from '@/features/profile/ui';
import { DIMENSIONS, checkChart, type ChartMode, type ChartRow, type GarmentKind } from '@/engine/sizeCheck';
import { toCm } from '@/engine/units';
import type { Fit } from '@/db/types';
import { getReference } from './repo';
import { formatReason } from './format';

interface RowInput {
  key: number;
  label: string;
  values: Record<string, string>;
}

const emptyRows = (): RowInput[] => [0, 1, 2].map((key) => ({ key, label: '', values: {} }));

export function SizeChecker({ initialKind }: { initialKind: GarmentKind }) {
  const { t, lang, units } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const data = useLiveQuery(async () => ({
    latest: await latestMeasurements(),
    fits: await getFits(),
    refTop: await getReference('top'),
    refBottom: await getReference('bottom'),
  }), []);

  const [kind, setKind] = useState<GarmentKind>(initialKind);
  const [mode, setMode] = useState<ChartMode | null>(null);
  const [fitChoice, setFitChoice] = useState<Fit | null>(null);
  const [rows, setRows] = useState<RowInput[]>(emptyRows);
  const [checked, setChecked] = useState(false);
  const [needMode, setNeedMode] = useState(false);

  if (!data) return null;
  const defaultFit = kind === 'top' ? data.fits.top : data.fits.trousers;
  const fit = fitChoice ?? defaultFit;
  const reference = kind === 'top' ? data.refTop : kind === 'bottom' ? data.refBottom : undefined;
  const body = Object.fromEntries(Object.entries(data.latest).map(([k, m]) => [k, m!.value]));
  const unit = units === 'in' ? 'in' : 'cm';

  const chartRows: ChartRow[] = rows
    .map((r, i) => ({
      label: r.label.trim() || `#${i + 1}`,
      values: Object.fromEntries(
        Object.entries(r.values)
          .map(([dim, text]) => [dim, parseNumber(text)] as const)
          .filter(([, n]) => n !== undefined && Number.isFinite(n))
          .map(([dim, n]) => [dim, toCm(n!, units)]),
      ),
    }))
    .filter((r) => Object.keys(r.values).length > 0);

  const result = checked && (mode || kind === 'shoes') ? checkChart(kind, chartRows, mode ?? 'circumference', fit, body, reference) : null;

  function changeKind(k: GarmentKind) {
    setKind(k);
    setRows(emptyRows());
    setChecked(false);
    setFitChoice(null);
  }

  function runCheck() {
    if (kind !== 'shoes' && !mode) {
      setNeedMode(true);
      return;
    }
    setNeedMode(false);
    setChecked(true);
  }

  return (
    <div>
      <p className="text-sm text-muted">{t('size.intro')}</p>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-ink">{t('size.kind')}</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(['top', 'bottom', 'shoes'] as const).map((k) => (
            <label key={k} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full border text-sm ${kind === k ? 'border-accent bg-accent text-white' : 'border-line bg-card text-ink'}`}>
              <input type="radio" name="kind" className="sr-only" checked={kind === k} onChange={() => changeKind(k)} />
              {t(`size.kind.${k}` as MessageKey)}
            </label>
          ))}
        </div>
      </fieldset>

      {kind !== 'shoes' ? (
        <>
          <fieldset className="mt-5" data-testid="mode">
            <legend className="text-sm font-semibold text-ink">{t('size.mode')}</legend>
            <p className="mt-1 text-xs text-muted">{t('size.modeHint')}</p>
            <div className="mt-2 grid grid-cols-1 gap-2">
              {(['flat', 'circumference'] as const).map((m) => (
                <label key={m} className={`flex min-h-11 cursor-pointer items-center rounded-xl border px-3 text-sm ${mode === m ? 'border-accent bg-accent text-white' : 'border-line bg-card text-ink'}`}>
                  <input type="radio" name="mode" className="sr-only" checked={mode === m} onChange={() => setMode(m)} />
                  {t(`size.mode.${m}` as MessageKey)}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="mt-5 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-ink">{t('size.fit')}</span>
            <select value={fit} onChange={(e) => setFitChoice(e.target.value as Fit)} className="min-h-11 rounded-xl border border-line bg-card px-3 text-sm" data-testid="fit">
              {FITS.map((f) => (
                <option key={f} value={f}>
                  {t(labelKey('fit', f))}
                </option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <p className="mt-4 rounded-xl bg-card p-3 text-xs text-muted">{t('size.shoesNote')}</p>
      )}

      <h2 className="mt-6 font-display text-lg text-ink">{t('size.rows')}</h2>
      <ul className="mt-2 space-y-3">
        {rows.map((r, i) => (
          <li key={r.key} className="rounded-2xl bg-card p-3" data-testid="chart-row">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm">
                <span className="text-muted">{t('size.label')}</span>
                <input
                  value={r.label}
                  onChange={(e) => setRows((rs) => rs.map((x) => (x.key === r.key ? { ...x, label: e.target.value } : x)))}
                  className="min-h-11 w-20 rounded-xl border border-line bg-paper px-2"
                  data-testid={`label-${i}`}
                />
              </label>
              {rows.length > 1 ? (
                <button type="button" className="min-h-11 px-2 text-xs text-muted underline" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                  {t('size.removeRow')}
                </button>
              ) : null}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {DIMENSIONS[kind].map((dim) => (
                <label key={dim} className="block">
                  <span className="text-xs text-muted">
                    {tt(`size.dim.${dim}`)} ({unit})
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    value={r.values[dim] ?? ''}
                    onChange={(e) => setRows((rs) => rs.map((x) => (x.key === r.key ? { ...x, values: { ...x.values, [dim]: e.target.value } } : x)))}
                    className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-paper px-2"
                    data-testid={`v-${i}-${dim}`}
                  />
                </label>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="mt-3 min-h-11 text-sm text-accent underline"
        onClick={() => setRows((rs) => [...rs, { key: Math.max(...rs.map((x) => x.key)) + 1, label: '', values: {} }])}
      >
        {t('size.addRow')}
      </button>

      <button type="button" className="btn-primary mt-4 w-full" onClick={runCheck}>
        {t('size.check')}
      </button>
      {needMode ? <p role="alert" className="mt-2 text-sm text-like">{t('size.modeRequired')}</p> : null}

      {result ? (
        <section className="mt-6" data-testid="size-results">
          <h2 className="font-display text-lg text-ink">{t('size.results')}</h2>
          <p className="mt-1 text-sm font-semibold text-ink" data-testid="best">
            {result.best ? t('size.best', { label: result.best }) : t('size.noBest')}
          </p>
          {reference ? <p className="text-xs text-muted">{t('size.referenceUsed')}</p> : null}
          <ul className="mt-3 space-y-3">
            {result.results.map((r) => (
              <li key={r.label} className="rounded-2xl bg-card p-3" data-testid="size-result">
                <p className="flex items-center gap-2">
                  <span className="font-semibold text-ink">{r.label}</span>
                  <span className={`badge ${r.verdict === 'fit' ? 'border-ink text-ink' : ''}`} data-testid="verdict">
                    {t(`size.verdict.${r.verdict}` as MessageKey)}
                  </span>
                </p>
                <ul className="mt-1 space-y-0.5 text-xs text-muted">
                  {r.reasons.map((x) => (
                    <li key={x.dim}>{formatReason(x, kind, fit, tt, units)}</li>
                  ))}
                  {r.missingFromChart.length ? (
                    <li>{t('size.missingChart', { dim: r.missingFromChart.map((d) => tt(`size.dim.${d}`)).join(t('common.listSep')) })}</li>
                  ) : null}
                  {r.missingFromUser.map((d) => (
                    <li key={`u-${d}`}>
                      {d === 'length' || d === 'sleeve' ? t('size.missingRef', { dim: tt(`size.dim.${d}`) }) : t('size.missingUser', { dim: tt(`size.dim.${d}`) })}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">{t('size.notPrecise')}</p>
        </section>
      ) : null}

      <section className="mt-8 mb-8 rounded-xl border border-line p-4">
        <h2 className="font-display text-lg text-ink">{t('size.reference')}</h2>
        <p className="mt-1 text-xs text-muted">{t('size.referenceIntro')}</p>
        <ul className="mt-2 text-sm text-ink">
          {(['top', 'bottom'] as const).map((k) => {
            const ref = k === 'top' ? data.refTop : data.refBottom;
            return (
              <li key={k}>
                {t('common.labelValue', {
                  label: t(k === 'top' ? 'size.referenceTop' : 'size.referenceBottom'),
                  value: ref ? t('size.referenceSet', { dims: Object.keys(ref).map((d) => tt(`size.dim.${d}`)).join(t('common.listSep')) }) : t('size.referenceNone'),
                })}
              </li>
            );
          })}
        </ul>
        <Link href="/shop/size/reference/" className="mt-2 inline-block min-h-11 py-3 text-sm text-accent underline">
          {t('size.referenceEdit')}
        </Link>
      </section>
    </div>
  );
}
