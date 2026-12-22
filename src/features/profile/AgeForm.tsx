'use client';

import { useState, type FormEvent } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { SECTIONS } from '@/data/profileOptions';
import type { Section as ClothingSection } from '@/db/types';
import { clearAge, isAgeError, setDateOfBirth, setManualAge, setSection } from './repo';
import { labelKey } from './labels';
import { Chip, ErrorText, FormFooter, parseNumber, type FormProps } from './ui';
import type { MessageKey } from '@/i18n';

export function AgeForm({ onDone, doneLabel, onSkip }: FormProps) {
  const { t, profile } = useI18n();
  const [mode, setMode] = useState<'dob' | 'manual'>(profile?.manualAge !== undefined && !profile.dateOfBirth ? 'manual' : 'dob');
  const [dob, setDob] = useState(profile?.dateOfBirth ?? '');
  const [manual, setManual] = useState(profile?.manualAge?.toString() ?? '');
  const [error, setError] = useState<MessageKey | null>(null);
  const [section, setLocalSection] = useState<ClothingSection>(profile?.section ?? 'any');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    await setSection(section);
    try {
      if (mode === 'dob') {
        if (dob) await setDateOfBirth(dob);
      } else {
        const n = parseNumber(manual);
        if (n !== undefined) await setManualAge(n);
      }
      onDone();
    } catch (err) {
      setError(isAgeError(err) ? (`age.error.${err.code}` as MessageKey) : 'age.error.invalid');
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <fieldset className="mb-6" data-testid="section-choice">
        <legend className="text-sm font-semibold text-ink">{t('section.title')}</legend>
        <p className="mt-1 text-xs text-muted">{t('section.note')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <Chip key={s} pressed={section === s} onClick={() => setLocalSection(s)}>
              {t(labelKey('section', s))}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-semibold text-ink">{t('age.how')}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(['dob', 'manual'] as const).map((m) => (
            <label key={m} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full border text-sm ${mode === m ? 'border-accent bg-accent text-white' : 'border-line bg-card text-ink'}`}>
              <input type="radio" name="age-mode" className="sr-only" checked={mode === m} onChange={() => setMode(m)} />
              {t(m === 'dob' ? 'age.useDob' : 'age.useManual')}
            </label>
          ))}
        </div>
      </fieldset>

      {mode === 'dob' ? (
        <label className="mt-5 block">
          <span className="text-sm text-ink">{t('age.dob')}</span>
          <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-card px-3" />
          <span className="mt-1 block text-xs text-muted">{t('age.dobNote')}</span>
        </label>
      ) : (
        <label className="mt-5 block">
          <span className="text-sm text-ink">{t('age.manual')}</span>
          <input type="number" inputMode="numeric" min={18} max={110} value={manual} onChange={(e) => setManual(e.target.value)} className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-card px-3" />
          <span className="mt-1 block text-xs text-muted">{t('age.manualNote')}</span>
        </label>
      )}
      <ErrorText>{error ? t(error) : null}</ErrorText>
      <p className="mt-4 text-xs text-muted">{t('age.softSignal')}</p>
      {!onSkip && (profile?.dateOfBirth || profile?.manualAge !== undefined) ? (
        <button type="button" className="mt-4 min-h-11 text-sm text-accent underline" onClick={() => void clearAge().then(onDone)}>
          {t('profile.clearAge')}
        </button>
      ) : null}
      <FormFooter doneLabel={doneLabel} onSkip={onSkip} />
    </form>
  );
}
