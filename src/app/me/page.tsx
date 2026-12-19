'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { Language, Units } from '@/db/types';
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
          <label key={o.value} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full border text-sm ${value === o.value ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink'}`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function MePage() {
  const { t, lang, units, setLanguage, setUnits } = useI18n();
  const rows: { href: string; title: MessageKey; hint: MessageKey }[] = [
    { href: '/me/profile/', title: 'me.profile', hint: 'me.profileHint' },
    { href: '/me/ai/', title: 'me.ai', hint: 'me.aiHint' },
    { href: '/me/privacy/', title: 'me.privacy', hint: 'me.privacyHint' },
  ];
  return (
    <main>
      <PageHeader title={t('me.title')} />
      <ul className="px-5">
        {rows.map((r) => (
          <li key={r.href}>
            <Link href={r.href} className="row-link">
              <span>
                <span className="block text-ink">{t(r.title)}</span>
                <span className="block text-xs text-muted">{t(r.hint)}</span>
              </span>
              <span aria-hidden="true" className="text-muted">›</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="px-5">
        <Segmented name="language" legend={t('me.language')} value={lang} options={LANGS.map((o) => ({ value: o.value, label: t(o.label) }))} onChange={(v) => void setLanguage(v)} />
        <Segmented name="units" legend={t('me.units')} value={units} options={UNITS.map((o) => ({ value: o.value, label: t(o.label) }))} onChange={(v) => void setUnits(v)} />
        <p className="mt-8 text-xs text-muted">{t('me.version')} 0.1.0</p>
      </div>
    </main>
  );
}
