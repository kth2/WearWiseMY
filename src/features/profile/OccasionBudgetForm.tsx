'use client';

import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { OCCASIONS, SECTIONS } from '@/data/profileOptions';
import type { Section as ClothingSection } from '@/db/types';
import { getOccasions, setBudget, setOccasions, setSection, ProfileValidationError } from './repo';
import { Chip, ErrorText, FormFooter, Section, parseNumber, type FormProps } from './ui';
import { labelKey } from './labels';

export function OccasionBudgetForm(props: FormProps) {
  const occasions = useLiveQuery(() => getOccasions(), []);
  if (!occasions) return null;
  return <Inner {...props} initialOccasions={occasions} />;
}

function Inner({ onDone, doneLabel, onSkip, initialOccasions }: FormProps & { initialOccasions: string[] }) {
  const { t, profile } = useI18n();
  const [occasions, setLocal] = useState(initialOccasions);
  const [min, setMin] = useState(profile?.budgetMinRm?.toString() ?? '');
  const [max, setMax] = useState(profile?.budgetMaxRm?.toString() ?? '');
  const [total, setTotal] = useState(profile?.totalBudgetRm?.toString() ?? '');
  const [section, setLocalSection] = useState<ClothingSection>(profile?.section ?? 'any');
  const [error, setError] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(false);
    try {
      await setBudget({ minRm: parseNumber(min), maxRm: parseNumber(max), totalRm: parseNumber(total) });
    } catch (err) {
      if (err instanceof ProfileValidationError) {
        setError(true);
        return;
      }
      throw err;
    }
    await setOccasions(occasions);
    await setSection(section);
    onDone();
  }

  const input = (label: string, value: string, set: (v: string) => void, testId: string) => (
    <label className="block">
      <span className="text-xs text-muted">{label}</span>
      <input type="number" inputMode="decimal" min={0} value={value} onChange={(e) => set(e.target.value)} data-testid={testId} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-card px-3" />
    </label>
  );

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <Section title={t('occasion.title')}>
        <div className="flex flex-wrap gap-2">
          {OCCASIONS.map((o) => (
            <Chip key={o} pressed={occasions.includes(o)} onClick={() => setLocal((s) => (s.includes(o) ? s.filter((x) => x !== o) : [...s, o]))}>
              {t(labelKey('occasion', o))}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title={t('budget.title')}>
        <div className="grid grid-cols-2 gap-3">
          {input(t('budget.min'), min, setMin, 'budget-min')}
          {input(t('budget.max'), max, setMax, 'budget-max')}
        </div>
        <div className="mt-3">{input(t('budget.total'), total, setTotal, 'budget-total')}</div>
        <ErrorText>{error ? t('budget.error') : null}</ErrorText>
      </Section>
      <Section title={t('section.title')} note={t('section.note')}>
        <div className="flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <Chip key={s} pressed={section === s} onClick={() => setLocalSection(s)}>
              {t(labelKey('section', s))}
            </Chip>
          ))}
        </div>
      </Section>
      <FormFooter doneLabel={doneLabel} onSkip={onSkip} />
    </form>
  );
}
