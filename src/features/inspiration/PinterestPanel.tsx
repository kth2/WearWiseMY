'use client';

import { useCallback, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { pinterestSearchUrl, type InspirationStyle, type Section } from '@/data/inspiration';
import { addPinterestLink, linksForStyle, removePinterestLink } from './pinterest';
import { PinterestEmbed } from './PinterestEmbed';
import { useOnline } from './useOnline';

const SECTION_WORD: Record<Section, string> = { all: '', women: 'women', men: 'men' };

/** Pinterest for one style: a search link, plus pins/boards the user saved, shown with the official embed when online. */
export function PinterestPanel({ style, section }: { style: InspirationStyle; section: Section }) {
  const { t } = useI18n();
  const online = useOnline();
  const links = useLiveQuery(() => linksForStyle(style.id), [style.id]);
  const [input, setInput] = useState('');
  const [message, setMessage] = useState<MessageKey | null>(null);
  const [shown, setShown] = useState<Record<number, boolean>>({});
  const [embedFailed, setEmbedFailed] = useState(false);
  const onEmbedError = useCallback(() => setEmbedFailed(true), []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const res = await addPinterestLink(style.id, input);
    if ('error' in res) {
      setMessage(`pinterest.error.${res.error}` as MessageKey);
      return;
    }
    setInput('');
    setMessage(res.kind === 'pin' ? 'pinterest.savedPin' : 'pinterest.savedBoard');
  }

  return (
    <section className="mx-5 mt-6 rounded-xl border border-line p-4" aria-labelledby="pinterest-heading" data-testid="pinterest-panel">
      <h2 id="pinterest-heading" className="font-serif text-lg text-ink">
        {t('pinterest.title')}
      </h2>
      <p className="mt-1 text-xs text-muted">{t('pinterest.note')}</p>
      <a
        href={pinterestSearchUrl(style, SECTION_WORD[section])}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-primary mt-3 inline-block"
        data-testid="pinterest-search"
      >
        {t('pinterest.search')} ↗
      </a>

      <h3 className="mt-5 text-sm font-medium text-ink">{t('pinterest.savedTitle')}</h3>
      {!online ? <p className="mt-1 text-xs text-muted" data-testid="pinterest-offline">{t('pinterest.offline')}</p> : null}
      {embedFailed ? <p className="mt-1 text-xs text-muted">{t('pinterest.embedFailed')}</p> : null}
      {links && links.length === 0 ? <p className="mt-1 text-xs text-muted">{t('pinterest.none')}</p> : null}
      <ul className="mt-2 space-y-3">
        {links?.map((l) => (
          <li key={l.id} className="rounded-md bg-card p-3" data-testid="pinterest-link">
            <div className="flex items-center justify-between gap-2">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-xs text-accent">
                {t(l.kind === 'pin' ? 'pinterest.kindPin' : 'pinterest.kindBoard')} · {l.url.replace('https://www.pinterest.com/', '')}
              </a>
              <button type="button" className="shrink-0 text-xs text-muted" onClick={() => removePinterestLink(l.id!)}>
                {t('common.remove')}
              </button>
            </div>
            {online && !shown[l.id!] ? (
              <button type="button" className="btn-secondary mt-2 text-xs" onClick={() => setShown((s) => ({ ...s, [l.id!]: true }))}>
                {t('pinterest.show')}
              </button>
            ) : null}
            {online && shown[l.id!] ? (
              <div className="mt-2">
                <PinterestEmbed url={l.url} kind={l.kind} label={t('pinterest.openOnPinterest')} onError={onEmbedError} />
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="mt-4">
        <label htmlFor="pin-url" className="text-xs text-muted">
          {t('pinterest.addLabel')}
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="pin-url"
            type="url"
            inputMode="url"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="https://www.pinterest.com/pin/…"
            className="input min-w-0 flex-1"
          />
          <button type="submit" className="btn-secondary shrink-0">
            {t('pinterest.add')}
          </button>
        </div>
        {message ? (
          <p className="mt-1 text-xs text-muted" role="status">
            {t(message)}
          </p>
        ) : null}
      </form>
    </section>
  );
}
