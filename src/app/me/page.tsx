'use client';

import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { Language, Units } from '@/db/types';
import { STYLE_PHOTOS, imageById } from '@/data/inspiration';
import { InspoImage } from '@/features/inspiration/InspoImage';
import { labelKey } from '@/features/profile/labels';
import { getColours, getOccasions, getStyles, latestMeasurements } from '@/features/profile/repo';
import type { MessageKey } from '@/i18n';

const LANGS: { value: Language; label: MessageKey }[] = [
  { value: 'zh', label: 'lang.zh' },
  { value: 'en', label: 'lang.en' },
];
const UNITS: { value: Units; label: MessageKey }[] = [
  { value: 'cm', label: 'units.cm' },
  { value: 'in', label: 'units.in' },
];

function Segmented<T extends string>({ name, legend, value, options, onChange }: {
  name: string;
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="mt-5">
      <legend className="text-sm font-semibold text-ink">{legend}</legend>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {options.map((o) => (
          <label key={o.value} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full border text-sm ${value === o.value ? 'border-accent bg-accent text-white' : 'border-line bg-card text-ink'}`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function MePage() {
  const { t, lang, units, profile, setLanguage, setUnits } = useI18n();
  const prefs = useLiveQuery(async () => ({ styles: await getStyles(), occasions: await getOccasions(), colours: await getColours(), latest: await latestMeasurements() }), []);
  const rows: { href: string; title: MessageKey; hint: MessageKey }[] = [
    { href: '/me/profile/', title: 'me.profile', hint: 'me.profileHint' },
    { href: '/me/ai/', title: 'me.ai', hint: 'me.aiHint' },
    { href: '/me/privacy/', title: 'me.privacy', hint: 'me.privacyHint' },
  ];
  const sep = t('common.listSep');
  // Only what would make a visible difference, and why it is worth a minute.
  const todo: { href: string; text: MessageKey }[] = !prefs || !profile ? [] : [
    ...(prefs.styles.length ? [] : [{ href: '/me/profile/style/', text: 'me.todo.style' as const }]),
    ...(['chest', 'waist', 'hip'] as const).some((m) => prefs.latest[m]) ? [] : [{ href: '/me/profile/measurements/', text: 'me.todo.sizes' as const }],
    ...(Object.keys(prefs.colours).length ? [] : [{ href: '/me/profile/style/', text: 'me.todo.colours' as const }]),
  ];

  return (
    <main className="pb-8">
      <PageHeader title={t('me.title')} />
      {prefs && profile ? (
        <section className="mx-5 rounded-3xl bg-card p-4" data-testid="me-summary">
          {prefs.styles.length ? (
            <ul className="no-scrollbar flex gap-2 overflow-x-auto">
              {prefs.styles.map((s, i) => {
                const side = profile.section === 'menswear' ? 'men' : profile.section === 'womenswear' ? 'women' : i % 2 ? 'men' : 'women';
                const photo = STYLE_PHOTOS[s]?.[side];
                return photo ? (
                  <li key={s} className="w-24 shrink-0">
                    <InspoImage image={imageById(photo)} alt="" small className="aspect-[3/4] w-full rounded-xl bg-soft object-cover" />
                    <span className="mt-1 block text-xs text-ink">{t(labelKey('style', s))}</span>
                  </li>
                ) : null;
              })}
            </ul>
          ) : (
            <p className="leading-relaxed text-ink">{t('me.noStyles')}</p>
          )}
          <p className="mt-3 text-sm text-muted">
            {[t(`me.section.${profile.section}`), prefs.occasions.map((o) => t(labelKey('occasion', o))).join(sep)].filter(Boolean).join(' · ')}
          </p>
          <Link href="/onboarding/" className="mt-1 inline-block min-h-11 py-3 text-sm font-semibold text-accent">
            {t(prefs.styles.length ? 'me.changeLooks' : 'me.pickLooks')}
          </Link>
        </section>
      ) : null}
      {todo.length ? (
        <ul className="mx-5 mt-3 divide-y divide-white rounded-3xl bg-soft px-4" data-testid="me-todo">
          {todo.map((x) => (
            <li key={x.text}>
              <Link href={x.href} className="flex min-h-14 items-center justify-between gap-3 py-2 text-sm text-ink">
                {t(x.text)}
                <Chevron />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="mx-5 mt-3 rounded-3xl bg-card px-4">
        {rows.map((r, i) => (
          <li key={r.href}>
            <Link href={r.href} className={`row-link ${i === rows.length - 1 ? 'border-b-0' : ''}`}>
              <span>
                <span className="block font-semibold text-ink">{t(r.title)}</span>
                <span className="block text-sm text-muted">{t(r.hint)}</span>
              </span>
              <Chevron />
            </Link>
          </li>
        ))}
      </ul>
      <div className="px-5">
        <Segmented name="language" legend={t('me.language')} value={lang} options={LANGS.map((o) => ({ value: o.value, label: t(o.label) }))} onChange={(v) => void setLanguage(v)} />
        <Segmented name="units" legend={t('me.units')} value={units} options={UNITS.map((o) => ({ value: o.value, label: t(o.label) }))} onChange={(v) => void setUnits(v)} />
        <p className="mt-8 text-xs text-muted">{t('me.version')} 0.3.0</p>
      </div>
    </main>
  );
}

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}
