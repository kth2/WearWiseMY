'use client';

import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { MeasureDiagram } from '@/components/MeasureDiagram';
import { MEASUREMENTS, type MeasurementSpec } from '@/data/profileOptions';
import { fromCm, toCm } from '@/engine/units';
import type { Measurement, MeasurementType } from '@/db/types';
import { addMeasurement, latestMeasurements } from './repo';
import { ErrorText, FormFooter, parseNumber, type FormProps } from './ui';
import { labelKey } from './labels';

export function MeasurementsForm(props: FormProps) {
  const latest = useLiveQuery(() => latestMeasurements(), []);
  if (!latest) return null;
  return <Inner {...props} latest={latest} />;
}

function Inner({ onDone, doneLabel, onSkip, latest }: FormProps & { latest: Partial<Record<MeasurementType, Measurement>> }) {
  const { t, units } = useI18n();
  const shown = (spec: MeasurementSpec) => {
    const m = latest[spec.type];
    if (!m) return '';
    return String(spec.kind === 'weight' ? m.value : fromCm(m.value, units));
  };
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(MEASUREMENTS.map((s) => [s.type, shown(s)])));
  const [error, setError] = useState<string | null>(null);

  const unitLabel = (spec: MeasurementSpec) => t(spec.kind === 'weight' ? 'unit.kg' : units === 'in' ? 'unit.in' : 'unit.cm');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const toSave: { type: MeasurementType; value: number }[] = [];
    for (const spec of MEASUREMENTS) {
      const n = parseNumber(values[spec.type] ?? '');
      if (n === undefined || values[spec.type] === shown(spec)) continue;
      const stored = spec.kind === 'weight' ? n : toCm(n, units);
      if (!Number.isFinite(stored) || stored < spec.min || stored > spec.max) {
        const min = spec.kind === 'weight' ? spec.min : fromCm(spec.min, units);
        const max = spec.kind === 'weight' ? spec.max : fromCm(spec.max, units);
        setError(t('measure.error.range', { name: t(labelKey('measure', spec.type)), min, max, unit: unitLabel(spec) }));
        return;
      }
      toSave.push({ type: spec.type, value: stored });
    }
    for (const m of toSave) await addMeasurement(m.type, m.value);
    onDone();
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <p className="text-sm text-muted">{t('measure.intro')}</p>
      <ul className="mt-4 space-y-3">
        {MEASUREMENTS.map((spec) => {
          const name = t(labelKey('measure', spec.type));
          return (
            <li key={spec.type} className="flex gap-3 rounded-2xl bg-card p-3">
              <MeasureDiagram type={spec.type} label={name} />
              <div className="min-w-0 flex-1">
                <label className="block">
                  <span className="flex items-center gap-2 text-sm text-ink">
                    {name}
                    <span className="badge">{t(labelKey('measure.need', spec.need))}</span>
                  </span>
                  <span className="mt-1 flex items-center gap-2">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      value={values[spec.type] ?? ''}
                      placeholder={spec.need === 'required' && !latest[spec.type] ? t('profile.notSet') : undefined}
                      onChange={(e) => setValues((v) => ({ ...v, [spec.type]: e.target.value }))}
                      className="min-h-11 w-28 rounded-xl border border-line bg-paper px-3"
                      data-testid={`measure-${spec.type}`}
                    />
                    <span className="text-sm text-muted">{unitLabel(spec)}</span>
                  </span>
                </label>
                <p className="mt-1 text-xs text-muted">{t(labelKey('measure', spec.type, 'hint'))}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-muted">{t('measure.diagramNote')}</p>
      <ErrorText>{error}</ErrorText>
      <FormFooter doneLabel={doneLabel} onSkip={onSkip} />
    </form>
  );
}
