'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { OCCASIONS, type OccasionId } from '@/data/profileOptions';
import { styleById } from '@/data/inspiration';
import { getAiConfig } from '@/features/ai/settings';
import { profileFacts, recommend, type RecommendInput, type RecommendResult } from '@/features/ai/recommend';
import { getColours, getFits, getOccasions, getStyles } from '@/features/profile/repo';
import { ShopTheLook } from '@/features/inspiration/ShopTheLook';

/** 为我推荐: full outfits from the user's profile, by AI when set up, otherwise by rules; every piece links to shops. */
export default function RecommendPage() {
  const { t, lang, ready, profile } = useI18n();
  const cfg = useLiveQuery(async () => (await getAiConfig()) ?? null, []);
  const prefs = useLiveQuery(async () => ({ styles: await getStyles(), colours: await getColours(), fits: await getFits(), occasions: await getOccasions() }), []);
  const [picked, setOccasion] = useState<OccasionId | null>(null);
  const [note, setNote] = useState('');
  const [includeBodyHair, setIncludeBodyHair] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RecommendResult | null>(null);
  const [showSent, setShowSent] = useState(false);

  if (!ready || !profile || !prefs || cfg === undefined) return null;
  const occasion = picked ?? ((prefs.occasions.find((o) => (OCCASIONS as readonly string[]).includes(o)) as OccasionId | undefined) ?? 'daily');
  const input: RecommendInput = {
    section: profile.section,
    styles: prefs.styles,
    colours: prefs.colours,
    fits: prefs.fits,
    budget: { min: profile.budgetMinRm, max: profile.budgetMaxRm },
    body: profile.body,
    hair: profile.hair,
    occasion,
    note,
    includeBodyHair,
  };
  const hasBodyHair = Object.keys(profile.body ?? {}).length + Object.keys(profile.hair ?? {}).length > 0;

  async function run() {
    setBusy(true);
    setResult(await recommend(cfg ?? null, input, lang));
    setBusy(false);
  }

  return (
    <main className="pb-10">
      <PageHeader title={t('recommend.title')} backHref="/" />
      <p className="px-5 text-sm text-muted">{t('recommend.intro')}</p>

      <div className="mt-4 px-5">
        <p className="text-sm font-semibold text-ink">{t('recommend.occasion')}</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t('recommend.occasion')}>
          {OCCASIONS.map((o) => (
            <button key={o} type="button" className="chip" aria-pressed={occasion === o} onClick={() => setOccasion(o)}>
              {t(`occasion.${o}` as MessageKey)}
            </button>
          ))}
        </div>
        {cfg ? (
          <>
            <label className="mt-4 block">
              <span className="text-sm font-semibold text-ink">{t('recommend.note')}</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
                placeholder={t('recommend.notePlaceholder')}
                className="mt-1 block min-h-11 w-full rounded-md border border-line bg-paper px-3 text-sm"
                data-testid="recommend-note"
              />
            </label>
            {hasBodyHair ? (
              <label className="mt-3 flex min-h-11 items-center gap-3 text-sm text-ink">
                <input type="checkbox" className="h-5 w-5" checked={includeBodyHair} onChange={(e) => setIncludeBodyHair(e.target.checked)} data-testid="recommend-body" />
                {t('recommend.includeBodyHair')}
              </label>
            ) : null}
            <div className="mt-3 rounded-md bg-card p-3 text-xs text-muted" data-testid="recommend-disclosure">
              <p>{t('recommend.disclosure', { service: t(`ai.provider.${cfg.provider}` as MessageKey) })}</p>
              <button type="button" className="mt-1 text-accent underline" onClick={() => setShowSent((v) => !v)}>
                {t(showSent ? 'recommend.hideSent' : 'recommend.showSent')}
              </button>
              {showSent ? (
                <pre className="mt-2 whitespace-pre-wrap break-all font-mono text-[11px]" data-testid="recommend-facts">
                  {JSON.stringify(profileFacts(input), null, 1)}
                </pre>
              ) : null}
            </div>
          </>
        ) : (
          <p className="mt-4 rounded-md bg-card p-3 text-xs text-muted" data-testid="recommend-no-ai">
            {t('recommend.noAi')}{' '}
            <Link href="/me/ai/" className="text-accent underline">
              {t('analyze.setUpAi')}
            </Link>
          </p>
        )}
        {!profile.onboardingDone || prefs.styles.length === 0 ? (
          <p className="mt-3 text-xs text-muted">
            {t('recommend.moreProfile')}{' '}
            <Link href="/me/" className="text-accent underline">
              {t('recommend.editProfile')}
            </Link>
          </p>
        ) : null}
        <button type="button" className="btn-primary mt-4" disabled={busy} onClick={() => void run()} data-testid="recommend-run">
          {t(busy ? 'recommend.running' : 'recommend.run')}
        </button>
      </div>

      {result ? (
        <div className="mt-6" data-testid="recommend-result">
          <p className="mx-5 text-xs text-muted" data-testid="recommend-source">
            {t(result.source === 'ai' ? 'recommend.byAi' : 'recommend.byRules')}
            {result.error && result.error !== 'notConfigured' ? ` · ${t(`ai.error.${result.error}` as MessageKey)}` : ''}
          </p>
          {result.looks.map((look, n) => {
            const style = styleById(look.styleId)!;
            return (
              <div key={`${look.styleId}-${n}`} data-testid="recommend-look">
                <ShopTheLook
                  id={`look-${n + 1}`}
                  style={style}
                  section={look.section}
                  pieces={look.pieces}
                  heading={look.title ?? `${t(style.title)} · ${t(`inspiration.section.${look.section}`)}`}
                  intro={look.why ?? t('recommend.ruleWhy', { style: t(style.title), occasion: t(`occasion.${occasion}` as MessageKey) })}
                />
                <p className="mx-5 mt-2 text-xs">
                  <Link href={`/inspiration/style/?id=${style.id}&s=${look.section}`} className="text-accent underline">
                    {t('recommend.seeStyle', { style: t(style.title) })} →
                  </Link>
                </p>
              </div>
            );
          })}
          <p className="mx-5 mt-4 text-xs text-muted">{t('recommend.note2')}</p>
        </div>
      ) : null}
    </main>
  );
}
