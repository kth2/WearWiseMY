'use client';

/* eslint-disable @next/next/no-img-element -- the picture being analysed, from a blob URL */
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { FilePick } from '@/components/FilePick';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { IMAGES, imageSrc, styleById } from '@/data/inspiration';
import type { LookSection } from '@/engine/lookShopping';
import { getAiConfig } from '@/features/ai/settings';
import { blobToAiImage, lookFromImage, type ImageLook } from '@/features/ai/lookFromImage';
import { NO_STYLE, addMyInspiration, myInspirationPhoto } from '@/features/inspiration/myInspiration';
import { maybeImage, shrinkImage } from '@/lib/pictures';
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
    const small = maybeImage(file) ? await shrinkImage(file) : null;
    if (!small) {
      setError(maybeImage(file) ? 'myInspo.error.unreadable' : 'myInspo.error.notImage');
      return;
    }
    setBlob(small);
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
    if (!blob) return;
    const r = await addMyInspiration(result?.styleId ?? NO_STYLE, blob, result?.section ?? 'any');
    if ('error' in r) setError(`myInspo.error.${r.error}` as MessageKey);
    else setSaved(true);
  }

  const style = result ? styleById(result.styleId) : undefined;

  return (
    <main className="pb-8">
      <PageHeader title={t('analyze.title')} intro={t('analyze.intro')} backHref="/inspiration/" />

      <div className="mx-5 mt-4">
        {url ? <img src={url} alt={t('analyze.pictureAlt')} className="max-h-96 w-auto rounded-xl" data-testid="analyze-preview" /> : null}
        <div className="mt-3">
          <FilePick label={t(url ? 'analyze.pickOther' : 'analyze.pick')} accept="image/*" onPick={(f) => void pick(f)} testId="analyze-file" />
        </div>
        {fromUpload && url && !saved ? (
          <button type="button" className="min-h-11 text-sm font-semibold text-accent" onClick={() => void save()} data-testid="analyze-save">
            {t(result ? 'analyze.save' : 'analyze.saveOnly')}
          </button>
        ) : null}
        {saved ? <p className="mt-2 text-sm font-semibold text-accent" role="status">{t('myInspo.added')}</p> : null}
      </div>

      <div className="mx-5 mt-4 rounded-xl bg-card p-3 text-xs text-muted" data-testid="analyze-disclosure">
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
            <h2 className="font-display text-2xl text-ink" data-testid="analyze-style">
              {t(style.title)} · {t(`inspiration.section.${result.section}`)}
            </h2>
            <p className="mt-1 text-xs text-muted">{t('analyze.aiNote')}</p>
            <div className="mt-2 flex flex-wrap gap-3 text-sm">
              <Link href={`/inspiration/style/?id=${style.id}&s=${result.section}`} className="text-accent underline">
                {t('analyze.openStyle')}
              </Link>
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
