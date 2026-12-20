'use client';

/* eslint-disable @next/next/no-img-element -- the picture being analysed, from a blob URL */
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { IMAGES, imageSrc, styleById } from '@/data/inspiration';
import type { LookSection } from '@/engine/lookShopping';
import { getAiConfig } from '@/features/ai/settings';
import { blobToAiImage, lookFromImage, type ImageLook } from '@/features/ai/lookFromImage';
import { addMyInspiration, myInspirationPhoto, shrinkImage } from '@/features/inspiration/myInspiration';
import { ShopTheLook } from '@/features/inspiration/ShopTheLook';
import { useObjectUrl } from '@/features/inspiration/useObjectUrl';

function AnalyzeView() {
  const { t, profile } = useI18n();
  const params = useSearchParams();
  const mineId = Number(params.get('mine')) || null;
  const libraryId = params.get('img');
  const cfg = useLiveQuery(async () => (await getAiConfig()) ?? null, []);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [fromUpload, setFromUpload] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImageLook | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);
  const [saved, setSaved] = useState(false);
  const url = useObjectUrl(blob);
  const preferred: LookSection = profile?.section === 'menswear' ? 'men' : 'women';

  useEffect(() => {
    let live = true;
    (async () => {
      if (mineId) {
        const r = await myInspirationPhoto(mineId);
        if (live && r) setBlob(r.blob);
      } else if (libraryId) {
        const img = IMAGES.find((i) => i.id === libraryId);
        if (!img) return;
        try {
          const res = await fetch(imageSrc(img));
          if (live && res.ok) setBlob(await res.blob());
        } catch {
          /* offline and not cached: the user can still pick a picture */
        }
      }
    })();
    return () => {
      live = false;
    };
  }, [mineId, libraryId]);

  async function pick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('myInspo.error.notImage');
      return;
    }
    setBlob(await shrinkImage(file));
    setFromUpload(true);
    setResult(null);
    setError(null);
    setSaved(false);
  }

  async function analyze() {
    if (!blob || busy) return;
    setBusy(true);
    setError(null);
    const r = await lookFromImage(cfg ?? null, await blobToAiImage(blob), preferred);
    setBusy(false);
    if (r.ok) setResult(r.look);
    else setError(`ai.error.${r.error}` as MessageKey);
  }

  async function save() {
    if (!blob || !result) return;
    const r = await addMyInspiration(result.styleId, blob, result.section);
    if (!('error' in r)) setSaved(true);
  }

  const style = result ? styleById(result.styleId) : undefined;

  return (
    <main className="pb-8">
      <PageHeader title={t('analyze.title')} backHref="/inspiration/" />
      <p className="mx-5 text-sm text-muted">{t('analyze.intro')}</p>

      <div className="mx-5 mt-4">
        {url ? <img src={url} alt={t('analyze.pictureAlt')} className="max-h-96 w-auto rounded-md" data-testid="analyze-preview" /> : null}
        <label className="mt-3 block">
          <span className="text-sm text-ink">{t(url ? 'analyze.pickOther' : 'analyze.pick')}</span>
          <input type="file" accept="image/*" className="mt-1 block text-sm" onChange={(e) => void pick(e.target.files?.[0])} data-testid="analyze-file" />
        </label>
      </div>

      <div className="mx-5 mt-4 rounded-md bg-card p-3 text-xs text-muted" data-testid="analyze-disclosure">
        {cfg ? t('analyze.disclosure', { service: t(`ai.provider.${cfg.provider}` as MessageKey) }) : null}
        {cfg === null ? (
          <>
            {t('analyze.needAi')}{' '}
            <Link href="/me/ai/" className="text-accent underline">
              {t('analyze.setUpAi')}
            </Link>
          </>
        ) : null}
      </div>

      <button type="button" className="btn-primary mx-5 mt-4" disabled={!blob || !cfg || busy} onClick={() => void analyze()} data-testid="analyze-run">
        {t(busy ? 'analyze.running' : 'analyze.run')}
      </button>
      {error ? (
        <p className="mx-5 mt-3 text-sm text-muted" role="alert" data-testid="analyze-error">
          {t(error)}
        </p>
      ) : null}

      {result && style ? (
        <section className="mt-6" data-testid="analyze-result">
          <div className="mx-5">
            <p className="eyebrow">{t('analyze.closest')}</p>
            <h2 className="font-serif text-2xl text-ink" data-testid="analyze-style">
              {t(style.title)} · {t(`inspiration.section.${result.section}`)}
            </h2>
            <p className="mt-1 text-xs text-muted">{t('analyze.aiNote')}</p>
            <div className="mt-2 flex flex-wrap gap-3 text-sm">
              <Link href={`/inspiration/style/?id=${style.id}&s=${result.section}`} className="text-accent underline">
                {t('analyze.openStyle')} →
              </Link>
              {fromUpload && !saved ? (
                <button type="button" className="text-accent underline" onClick={() => void save()} data-testid="analyze-save">
                  {t('analyze.save')}
                </button>
              ) : null}
              {saved ? <span className="text-muted" role="status">{t('myInspo.added')}</span> : null}
            </div>
          </div>
          <ShopTheLook style={style} section={result.section} pieces={result.pieces} />
        </section>
      ) : null}
    </main>
  );
}

export default function AnalyzePage() {
  return (
    <Suspense>
      <AnalyzeView />
    </Suspense>
  );
}
