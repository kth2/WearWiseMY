'use client';

import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { parseNumber } from '@/features/profile/ui';
import { getReference, setReference, type ReferenceKind } from '@/features/size/repo';
import { DIMENSIONS, toGarmentCm, type ChartMode, type Reference } from '@/engine/sizeCheck';
import { fromCm, toCm } from '@/engine/units';

function RefForm({ kind, initial }: { kind: ReferenceKind; initial?: Reference }) {
  const { t, lang, units } = useI18n();
  const tt = (k: string) => translate(lang, k as MessageKey);
  const [mode, setMode] = useState<ChartMode>('circumference');
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initial ?? {}).map(([d, v]) => [d, String(fromCm(v!, units))])),
  );
  const [status, setStatus] = useState<'saved' | 'error' | null>(null);
  const unit = units === 'in' ? 'in' : 'cm';

  async function submit(e: FormEvent) {
    e.preventDefault();
    const out: Reference = {};
    for (const dim of DIMENSIONS[kind]) {
      const n = parseNumber(values[dim] ?? '');
      if (n === undefined) continue;
      if (!Number.isFinite(n) || n <= 0) {
        setStatus('error');
        return;
      }
      out[dim] = toGarmentCm(dim, toCm(n, units), mode);
    }
    try {
      await setReference(kind, out);
      setValues(Object.fromEntries(Object.entries(out).map(([d, v]) => [d, String(fromCm(v!, units))])));
      setMode('circumference');
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="rounded-2xl bg-card p-4" data-testid={`ref-${kind}`}>
      <h2 className="font-display text-lg text-ink">{t(kind === 'top' ? 'size.referenceTop' : 'size.referenceBottom')}</h2>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {(['flat', 'circumference'] as const).map((m) => (
          <label key={m} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-2 text-center text-xs ${mode === m ? 'border-accent bg-accent text-white' : 'border-line bg-paper text-ink'}`}>
            <input type="radio" name={`mode-${kind}`} className="sr-only" checked={mode === m} onChange={() => setMode(m)} />
            {t(`size.mode.${m}` as MessageKey)}
          </label>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {DIMENSIONS[kind].map((dim) => (
          <label key={dim} className="block">
            <span className="text-xs text-muted">
              {tt(`size.dim.${dim}`)} ({unit})
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              value={values[dim] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [dim]: e.target.value }))}
              className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-paper px-2"
              data-testid={`ref-${kind}-${dim}`}
            />
          </label>
        ))}
      </div>
      <button type="submit" className="btn-primary mt-3">
        {t('common.save')}
      </button>
      {status ? (
        <p role="status" className="mt-2 text-xs text-accent">
          {t(status === 'saved' ? 'size.referenceSaved' : 'size.referenceError')}
        </p>
      ) : null}
    </form>
  );
}

export default function ReferencePage() {
  const { t } = useI18n();
  const router = useRouter();
  const data = useLiveQuery(async () => ({ top: (await getReference('top')) ?? null, bottom: (await getReference('bottom')) ?? null }), []);
  return (
    <main>
      <PageHeader title={t('size.reference')} backHref="/shop/size/" />
      <div className="space-y-4 px-5 pb-8">
        <p className="text-sm text-muted">{t('size.referenceIntro')}</p>
        <p className="text-xs text-muted">{t('size.modeHint')}</p>
        {data ? (
          <>
            <RefForm kind="top" initial={data.top ?? undefined} />
            <RefForm kind="bottom" initial={data.bottom ?? undefined} />
          </>
        ) : null}
        <button type="button" className="min-h-11 text-sm text-accent underline" onClick={() => router.push('/shop/size/')}>
          {t('size.title')}
        </button>
      </div>
    </main>
  );
}
