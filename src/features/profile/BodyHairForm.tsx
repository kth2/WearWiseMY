'use client';

import { useState, type FormEvent } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { BODY_GROUPS, HAIR_GROUPS, UNSURE, type OptionGroup } from '@/data/profileOptions';
import { setBodyChoice, setHairChoice } from './repo';
import { Chip, FormFooter, Section, type FormProps } from './ui';
import { labelKey } from './labels';

type Choices = Record<string, string[]>;

function toggle(group: OptionGroup, current: string[], value: string): string[] {
  if (current.includes(value)) return current.filter((v) => v !== value);
  if (value === UNSURE || !group.multi) return [value];
  return [...current.filter((v) => v !== UNSURE), value];
}

function Groups({ prefix, groups, choices, onChange }: { prefix: 'body' | 'hair'; groups: OptionGroup[]; choices: Choices; onChange: (c: Choices) => void }) {
  const { t } = useI18n();
  return (
    <div className="space-y-5">
      {groups.map((g) => {
        const current = choices[g.id] ?? [];
        return (
          <fieldset key={g.id} data-testid={`${prefix}-${g.id}`}>
            <legend className="text-sm font-semibold text-ink">{t(labelKey(prefix, g.id))}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[...g.options, UNSURE].map((o) => (
                <Chip key={o} pressed={current.includes(o)} onClick={() => onChange({ ...choices, [g.id]: toggle(g, current, o) })}>
                  {o === UNSURE ? t('option.unsure') : t(labelKey(prefix, g.id, o))}
                </Chip>
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

export function BodyHairForm({ onDone, doneLabel }: FormProps) {
  const { t, profile } = useI18n();
  const [body, setBody] = useState<Choices>(profile?.body ?? {});
  const [hair, setHair] = useState<Choices>(profile?.hair ?? {});

  async function submit(e: FormEvent) {
    e.preventDefault();
    for (const g of BODY_GROUPS) await setBodyChoice(g.id, body[g.id] ?? []);
    for (const g of HAIR_GROUPS) await setHairChoice(g.id, hair[g.id] ?? []);
    onDone();
  }

  return (
    <form onSubmit={(e) => void submit(e)}>
      <p className="rounded-xl bg-card p-3 text-sm text-muted">{t('bodyHair.intro')}</p>
      <Section title={t('bodyHair.body')}>
        <Groups prefix="body" groups={BODY_GROUPS} choices={body} onChange={setBody} />
      </Section>
      <Section title={t('bodyHair.hair')}>
        <Groups prefix="hair" groups={HAIR_GROUPS} choices={hair} onChange={setHair} />
      </Section>
      <FormFooter doneLabel={doneLabel} />
    </form>
  );
}
