'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { getDb } from '@/db/schema';
import { useI18n } from '@/i18n/I18nProvider';
import { MEASUREMENTS } from '@/data/profileOptions';
import { fromCm } from '@/engine/units';
import { deleteMeasurement } from './repo';
import { labelKey } from './labels';

/** Dated history per measurement; old records can be deleted (spec §4.2). */
export function MeasurementHistory() {
  const { t, units, lang } = useI18n();
  const all = useLiveQuery(() => getDb().measurements.toArray(), []);
  if (!all || all.length === 0) return null;
  const fmt = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-MY', { year: 'numeric', month: 'short', day: 'numeric' });
  return (
    <section className="mt-8 mb-8" data-testid="measurement-history">
      <h2 className="font-display text-lg text-ink">{t('profile.history')}</h2>
      {MEASUREMENTS.map((spec) => {
        const rows = all.filter((m) => m.type === spec.type).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || (b.id ?? 0) - (a.id ?? 0));
        if (rows.length === 0) return null;
        const unit = t(spec.kind === 'weight' ? 'unit.kg' : units === 'in' ? 'unit.in' : 'unit.cm');
        return (
          <div key={spec.type} className="mt-3">
            <h3 className="text-sm font-semibold text-ink">{t(labelKey('measure', spec.type))}</h3>
            <ul>
              {rows.map((m, i) => (
                <li key={m.id} className="flex min-h-11 items-center justify-between border-b border-line text-sm">
                  <span>
                    {spec.kind === 'weight' ? m.value : fromCm(m.value, units)} {unit}
                    <span className="ml-2 text-xs text-muted">{fmt.format(new Date(m.recordedAt))}</span>
                    {i === 0 ? <span className="badge ml-2">{t('profile.latest')}</span> : null}
                  </span>
                  <button type="button" className="min-h-11 px-2 text-xs text-accent" onClick={() => m.id !== undefined && void deleteMeasurement(m.id)}>
                    {t('profile.delete')}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
