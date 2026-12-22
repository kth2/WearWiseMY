'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { FilePick } from '@/components/FilePick';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import type { MyInspiration } from '@/db/types';
import { styleById } from '@/data/inspiration';
import type { LookSection } from '@/engine/lookShopping';
import { NO_STYLE, addMyInspiration, allMyInspiration, myInspirationFor, removeMyInspiration, updateMyInspiration } from './myInspiration';
import { OwnImage } from './OwnImage';

const SECTIONS: MyInspiration['section'][] = ['women', 'men', 'any'];

function Thumb({ entry, showStyle }: { entry: MyInspiration; showStyle: boolean }) {
  const { t } = useI18n();
  const style = styleById(entry.styleId);
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="rounded-2xl bg-paper p-2" data-testid="my-inspo-item">
      <OwnImage photoId={entry.photoId} alt={t('myInspo.title')} className="aspect-[3/4] w-full rounded-xl object-cover" />
      <p className="mt-1.5 text-xs text-muted">
        {showStyle && style ? (
          <Link href={`/inspiration/style/?id=${style.id}`} className="text-ink underline">
            {t(style.title)}
          </Link>
        ) : (
          t(`myInspo.section.${entry.section}` as MessageKey)
        )}
      </p>
      <div className="flex flex-wrap gap-x-3 text-xs">
        <Link href={`/inspiration/analyze/?mine=${entry.id}`} className="min-h-11 py-3 text-accent underline" data-testid="my-inspo-analyze">
          {t('myInspo.analyze')}
        </Link>
        {entry.link ? (
          <a href={entry.link} target="_blank" rel="noopener noreferrer" className="min-h-11 py-3 text-accent underline">
            {t('myInspo.openSource')} ↗
          </a>
        ) : null}
        <button type="button" className="min-h-11 py-3 text-muted underline" onClick={() => (confirming ? void removeMyInspiration(entry.id!) : setConfirming(true))} data-testid="my-inspo-remove">
          {t(confirming ? 'myInspo.removeSure' : 'common.remove')}
        </button>
      </div>
    </li>
  );
}

/**
 * "我的灵感": the user's own pictures, kept on this phone only. A picture is saved the moment it is picked;
 * what it is and where it came from can be filled in afterwards. Without `styleId`, all pictures are shown.
 */
export function MyInspirationPanel({ styleId, section }: { styleId?: string; section: LookSection | 'any' }) {
  const { t } = useI18n();
  const entries = useLiveQuery(() => (styleId ? myInspirationFor(styleId) : allMyInspiration()), [styleId]);
  const [lastId, setLastId] = useState<number | null>(null);
  const [link, setLink] = useState('');
  const [message, setMessage] = useState<{ key: MessageKey; bad: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [inputKey, setInputKey] = useState(0);
  const last = entries?.find((e) => e.id === lastId);

  async function add(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setMessage(null);
    const res = await addMyInspiration(styleId ?? NO_STYLE, file, section);
    setBusy(false);
    setInputKey((k) => k + 1);
    if ('error' in res) {
      setMessage({ key: `myInspo.error.${res.error}` as MessageKey, bad: true });
      return;
    }
    setLastId(res.id);
    setLink('');
    setMessage({ key: 'myInspo.added', bad: false });
  }

  async function saveLink(e: React.FormEvent) {
    e.preventDefault();
    if (lastId === null) return;
    await updateMyInspiration(lastId, { link });
    setMessage({ key: 'myInspo.linkSaved', bad: false });
  }

  return (
    <section id="mine" className="mx-5 mt-6 scroll-mt-4 rounded-3xl bg-card p-4" aria-labelledby="my-inspo-heading" data-testid="my-inspo">
      <h2 id="my-inspo-heading" className="font-display text-lg text-ink">
        {t('myInspo.title')}
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted">{t(styleId ? 'myInspo.note' : 'myInspo.noteAll')}</p>
      <div className="mt-3">
        <FilePick key={inputKey} label={t(busy ? 'myInspo.saving' : 'myInspo.pick')} accept="image/*" onPick={(f) => void add(f)} testId="my-inspo-file" />
      </div>
      {message ? (
        <p className={`mt-3 text-sm font-semibold ${message.bad ? 'text-like' : 'text-accent'}`} role={message.bad ? 'alert' : 'status'}>
          {t(message.key)}
        </p>
      ) : null}
      {last ? (
        <div className="mt-3 rounded-2xl bg-paper p-3" data-testid="my-inspo-details">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('myInspo.sideLabel')}>
            {SECTIONS.map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={last.section === s} onClick={() => void updateMyInspiration(last.id!, { section: s })}>
                {t(`myInspo.section.${s}` as MessageKey)}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => void saveLink(e)} className="mt-3">
            <label className="block">
              <span className="text-xs text-muted">{t('myInspo.link')}</span>
              <span className="mt-1 flex gap-2">
                <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.pinterest.com/pin/…" className="input min-w-0 flex-1" data-testid="my-inspo-link" />
                <button type="submit" className="btn-secondary shrink-0 text-sm" disabled={!link.trim()} data-testid="my-inspo-save-link">
                  {t('myInspo.saveLink')}
                </button>
              </span>
            </label>
          </form>
        </div>
      ) : null}
      {entries && entries.length === 0 ? <p className="mt-3 text-xs text-muted">{t('myInspo.none')}</p> : null}
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {entries?.map((e) => (
          <Thumb key={e.id} entry={e} showStyle={!styleId} />
        ))}
      </ul>
    </section>
  );
}
