'use client';

/* eslint-disable @next/next/no-img-element -- pictures stored on the device, shown from blob URLs */
import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { getDb } from '@/db/schema';
import type { MyInspiration } from '@/db/types';
import type { InspirationStyle } from '@/data/inspiration';
import type { LookSection } from '@/engine/lookShopping';
import { addMyInspiration, myInspirationFor, removeMyInspiration } from './myInspiration';
import { useObjectUrl } from './useObjectUrl';

const SECTIONS: MyInspiration['section'][] = ['women', 'men', 'any'];

function Thumb({ entry, alt }: { entry: MyInspiration; alt: string }) {
  const { t } = useI18n();
  const blob = useLiveQuery(async () => (await getDb().photos.get(entry.photoId))?.blob, [entry.photoId]);
  const url = useObjectUrl(blob);
  return (
    <li className="rounded-md bg-card p-2" data-testid="my-inspo-item">
      {url ? <img src={url} alt={alt} className="aspect-[3/4] w-full rounded object-cover" /> : <div className="aspect-[3/4] w-full rounded bg-line" />}
      <p className="mt-1 text-xs text-muted">{t(`myInspo.section.${entry.section}` as MessageKey)}</p>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
        <Link href={`/inspiration/analyze/?mine=${entry.id}`} className="text-accent underline" data-testid="my-inspo-analyze">
          {t('myInspo.analyze')}
        </Link>
        {entry.link ? (
          <a href={entry.link} target="_blank" rel="noopener noreferrer" className="text-accent underline">
            {t('myInspo.openSource')} ↗
          </a>
        ) : null}
        <button type="button" className="text-muted underline" onClick={() => void removeMyInspiration(entry.id!)} data-testid="my-inspo-remove">
          {t('common.remove')}
        </button>
      </div>
    </li>
  );
}

/** "我的灵感": the user's own pictures for this style (e.g. Pinterest screenshots), kept on this phone only. */
export function MyInspirationPanel({ style, section }: { style: InspirationStyle; section: LookSection }) {
  const { t } = useI18n();
  const entries = useLiveQuery(() => myInspirationFor(style.id), [style.id]);
  const [file, setFile] = useState<File | null>(null);
  const [side, setSide] = useState<MyInspiration['section'] | null>(null);
  const [link, setLink] = useState('');
  const [message, setMessage] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [inputKey, setInputKey] = useState(0);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    const res = await addMyInspiration(style.id, file, side ?? section, link);
    setBusy(false);
    if ('error' in res) {
      setMessage(`myInspo.error.${res.error}` as MessageKey);
      return;
    }
    setFile(null);
    setLink('');
    setInputKey((k) => k + 1);
    setMessage('myInspo.added');
  }

  return (
    <section className="mx-5 mt-6 rounded-xl border border-line p-4" aria-labelledby="my-inspo-heading" data-testid="my-inspo">
      <h2 id="my-inspo-heading" className="font-serif text-lg text-ink">
        {t('myInspo.title')}
      </h2>
      <p className="mt-1 text-xs text-muted">{t('myInspo.note')}</p>
      <form onSubmit={add} className="mt-3 space-y-3">
        <label className="block">
          <span className="text-sm text-ink">{t('myInspo.pick')}</span>
          <input
            key={inputKey}
            type="file"
            accept="image/*"
            className="mt-1 block text-sm"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            data-testid="my-inspo-file"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('myInspo.sideLabel')}>
          {SECTIONS.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={(side ?? section) === s} onClick={() => setSide(s)}>
              {t(`myInspo.section.${s}` as MessageKey)}
            </button>
          ))}
        </div>
        <label className="block">
          <span className="text-sm text-ink">{t('myInspo.link')}</span>
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://www.pinterest.com/pin/…"
            className="mt-1 block min-h-11 w-full rounded-md border border-line bg-paper px-3 text-sm"
            data-testid="my-inspo-link"
          />
        </label>
        <button type="submit" className="btn-primary" disabled={!file || busy} data-testid="my-inspo-add">
          {t('myInspo.add')}
        </button>
        {message ? (
          <p className="text-xs text-muted" role="status">
            {t(message)}
          </p>
        ) : null}
      </form>
      {entries && entries.length === 0 ? <p className="mt-3 text-xs text-muted">{t('myInspo.none')}</p> : null}
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {entries?.map((e) => <Thumb key={e.id} entry={e} alt={t(style.title)} />)}
      </ul>
    </section>
  );
}
