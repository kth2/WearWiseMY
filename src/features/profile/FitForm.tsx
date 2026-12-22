'use client';

import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { FIT_CATEGORIES, FITS, type FitCategory } from '@/data/profileOptions';
import type { Fit } from '@/db/types';
import { getFits, setFit } from './repo';
import { FormFooter, type FormProps } from './ui';
import { labelKey } from './labels';

export function FitForm(props: FormProps) {
  const fits = useLiveQuery(() => getFits(), []);
  if (!fits) return null;
  return <Inner {...props} initial={fits} />;
}

function Inner({ onDone, doneLabel, onSkip, initial }: FormProps & { initial: Record<FitCategory, Fit> }) {
  const { t } = useI18n();
  const [fits, setFits] = useState(initial);
  async function submit(e: FormEvent) {
    e.preventDefault();
    for (const c of FIT_CATEGORIES) await setFit(c, fits[c]);
    onDone();
  }
  return (
    <form onSubmit={(e) => void submit(e)}>
      <p className="text-sm text-muted">{t('fit.intro')}</p>
      <ul className="mt-4 space-y-3">
        {FIT_CATEGORIES.map((c) => (
          <li key={c} className="rounded-2xl bg-card p-3">
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm text-ink">{t(labelKey('fitCat', c))}</span>
              <select
                value={fits[c]}
                onChange={(e) => setFits((f) => ({ ...f, [c]: e.target.value as Fit }))}
                className="min-h-11 rounded-xl border border-line bg-paper px-3 text-sm"
              >
                {FITS.map((f) => (
                  <option key={f} value={f}>
                    {t(labelKey('fit', f))}
                  </option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ul>
      <FormFooter doneLabel={doneLabel} onSkip={onSkip} />
    </form>
  );
}
