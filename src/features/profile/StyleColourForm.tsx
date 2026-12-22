'use client';

import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import { COLOUR_HEX, COLOURS, STYLES } from '@/data/profileOptions';
import type { ColourPrefType } from '@/db/types';
import { getColours, getStyles, setColours, setStyles, type ColourChoices } from './repo';
import { Chip, FormFooter, Section, type FormProps } from './ui';
import { labelKey } from './labels';

export function StyleColourForm(props: FormProps) {
  const data = useLiveQuery(async () => ({ styles: await getStyles(), colours: await getColours() }), []);
  if (!data) return null;
  return <Inner {...props} initialStyles={data.styles} initialColours={data.colours} />;
}

const GROUPS: ColourPrefType[] = ['like', 'dislike', 'explore'];

function Inner({ onDone, doneLabel, onSkip, initialStyles, initialColours }: FormProps & { initialStyles: string[]; initialColours: ColourChoices }) {
  const { t } = useI18n();
  const [styles, setLocalStyles] = useState(initialStyles);
  const [colours, setLocalColours] = useState(initialColours);

  const toggleStyle = (id: string) => setLocalStyles((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const move = (i: number, dir: -1 | 1) =>
    setLocalStyles((s) => {
      const next = [...s];
      const j = i + dir;
      if (j < 0 || j >= next.length) return s;
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });

  async function submit(e: FormEvent) {
    e.preventDefault();
    await setStyles(styles);
    await setColours(colours);
    onDone();
  }

  return (
    <form onSubmit={(e) => void submit(e)}>
      <Section title={t('profile.section.style')} note={t('style.intro')}>
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <Chip key={s} pressed={styles.includes(s)} onClick={() => toggleStyle(s)}>
              {t(labelKey('style', s))}
            </Chip>
          ))}
        </div>
        {styles.length > 0 ? (
          <div className="mt-4">
            <p className="text-xs text-muted">{t('style.chosen')}</p>
            <ol className="mt-2 space-y-2" data-testid="style-order">
              {styles.map((s, i) => {
                const name = t(labelKey('style', s));
                return (
                  <li key={s} className="flex items-center justify-between rounded-xl bg-card px-3 py-1">
                    <span className="text-sm text-ink">
                      {i + 1}. {name}
                    </span>
                    <span className="flex gap-1">
                      <button type="button" className="h-11 w-11 text-muted disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('style.moveUp', { name })}>
                        ↑
                      </button>
                      <button type="button" className="h-11 w-11 text-muted disabled:opacity-30" disabled={i === styles.length - 1} onClick={() => move(i, 1)} aria-label={t('style.moveDown', { name })}>
                        ↓
                      </button>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}
      </Section>

      <Section title={t('colour.title')} note={t('colour.intro')}>
        <ul className="space-y-2">
          {COLOURS.map((c) => {
            const name = t(labelKey('colour', c));
            return (
              <li key={c} className="flex items-center justify-between gap-2 rounded-xl bg-card px-3 py-1">
                <span className="flex items-center gap-2 text-sm text-ink">
                  <span aria-hidden="true" className="h-5 w-5 rounded-full border border-line" style={{ background: COLOUR_HEX[c] }} />
                  {name}
                </span>
                <span role="group" aria-label={name} className="flex gap-1">
                  {GROUPS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={colours[c] === g}
                      onClick={() => setLocalColours((cur) => ({ ...cur, [c]: cur[c] === g ? undefined : g }))}
                      className={`min-h-11 rounded-full px-2 text-xs ${colours[c] === g ? 'bg-accent text-white' : 'text-muted'}`}
                    >
                      {t(labelKey('colour', g))}
                    </button>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      </Section>
      <FormFooter doneLabel={doneLabel} onSkip={onSkip} />
    </form>
  );
}
