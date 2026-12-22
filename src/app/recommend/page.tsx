'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { OCCASIONS, type OccasionId } from '@/data/profileOptions';
import { styleById } from '@/data/inspiration';
import { getAiConfig } from '@/features/ai/settings';
import { profileFacts, recommend, ruleRecommendations, type RecommendInput, type RecommendResult } from '@/features/ai/recommend';
import { getColours, getFits, getOccasions, getStyles } from '@/features/profile/repo';
import { ShopTheLook } from '@/features/inspiration/ShopTheLook';

/** Things people often want to say, one tap each. */
const HINTS = ['hot', 'aircon', 'walk', 'relaxed', 'smart', 'rain'] as const;

const isOccasion = (o: string | null | undefined): o is OccasionId => (OCCASIONS as readonly string[]).includes(o ?? '');

/**
 * 为我推荐: full outfits from the user's profile; every piece links to shops. Looks from the user's own choices
 * show at once. With AI set up, a tap on the button asks the AI; nothing is sent before that.
 */
function RecommendView() {
  const { t, lang, ready, profile } = useI18n();
  const params = useSearchParams();
  const cfg = useLiveQuery(async () => (await getAiConfig()) ?? null, []);
  const prefs = useLiveQuery(async () => ({ styles: await getStyles(), colours: await getColours(), fits: await getFits(), occasions: await getOccasions() }), []);
  const [picked, setOccasion] = useState<OccasionId | null>(null);
  const [note, setNote] = useState('');
  const [includeBodyHair, setIncludeBodyHair] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<{ occasion: OccasionId; result: RecommendResult } | null>(null);
  const [showSent, setShowSent] = useState(false);

  if (!ready || !profile || !prefs || cfg === undefined) return null;
  const fromUrl = params.get('o');
  const occasion = picked ?? (isOccasion(fromUrl) ? fromUrl : (prefs.occasions.find(isOccasion) ?? 'daily'));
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
  // An AI answer belongs to the occasion it was asked for; another occasion goes back to the instant looks.
  const result: RecommendResult = asked?.occasion === occasion ? asked.result : { looks: ruleRecommendations(input), source: 'rules' };

  async function run() {
    setBusy(true);
    setAsked({ occasion, result: await recommend(cfg ?? null, input, lang) });
    setBusy(false);
    document.getElementById('recommend-result')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <>
      <div className="no-scrollbar mt-1 flex gap-2 overflow-x-auto px-5" role="group" aria-label={t('recommend.occasion')}>
        {OCCASIONS.map((o) => (
          <button key={o} type="button" className="chip shrink-0" aria-pressed={occasion === o} onClick={() => setOccasion(o)}>
            {t(`occasion.${o}`)}
          </button>
        ))}
      </div>

      {cfg ? (
        <section className="mx-5 mt-4 rounded-3xl bg-card p-4">
          <label className="block">
            <span className="font-display text-ink">{t('recommend.note')}</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              rows={2}
              placeholder={t('recommend.notePlaceholder')}
              className="input mt-2 block w-full"
              data-testid="recommend-note"
            />
          </label>
          <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4">
            {HINTS.map((h) => {
              const text = t(`recommend.hint.${h}`);
              return note.includes(text) ? null : (
                <button key={h} type="button" className="chip shrink-0" onClick={() => setNote((n) => (n.trim() ? `${n.trim()}${t('common.commaSep')}${text}` : text))}>
                  + {text}
                </button>
              );
            })}
          </div>
          {hasBodyHair ? (
            <label className="mt-2 flex min-h-11 items-center gap-3 text-sm text-ink">
              <input type="checkbox" className="h-5 w-5 accent-accent" checked={includeBodyHair} onChange={(e) => setIncludeBodyHair(e.target.checked)} data-testid="recommend-body" />
              {t('recommend.includeBodyHair')}
            </label>
          ) : null}
          <button type="button" className="btn-primary mt-3 w-full" disabled={busy} onClick={() => void run()} data-testid="recommend-run">
            {t(busy ? 'recommend.running' : asked ? 'recommend.runAgain' : 'recommend.run')}
          </button>
          <div className="mt-3 text-xs leading-relaxed text-muted" data-testid="recommend-disclosure">
            <p>{t('recommend.disclosure', { service: t(`ai.provider.${cfg.provider}` as MessageKey) })}</p>
            <button type="button" className="min-h-11 text-accent underline" aria-expanded={showSent} onClick={() => setShowSent((v) => !v)}>
              {t(showSent ? 'recommend.hideSent' : 'recommend.showSent')}
            </button>
            {showSent ? (
              <pre className="font-mono text-[11px] break-all whitespace-pre-wrap" data-testid="recommend-facts">
                {JSON.stringify(profileFacts(input), null, 1)}
              </pre>
            ) : null}
          </div>
        </section>
      ) : null}

      <div id="recommend-result" className="scroll-mt-2" data-testid="recommend-result" aria-busy={busy}>
        <p className="mx-5 mt-5 text-sm text-muted" data-testid="recommend-source">
          {result.error && result.error !== 'notConfigured' ? <span className="text-like">{t(`ai.error.${result.error}` as MessageKey)} </span> : null}
          {t(result.source === 'ai' ? 'recommend.byAi' : prefs.styles.length ? 'recommend.byRules' : 'recommend.byDefault')}
          {result.source === 'rules' && prefs.styles.length === 0 ? (
            <>
              {' '}
              <Link href="/me/profile/style/" className="font-semibold text-accent underline">
                {t('recommend.editProfile')}
              </Link>
            </>
          ) : null}
        </p>
        {result.looks.map((look, n) => {
          const style = styleById(look.styleId)!;
          return (
            <div key={`${result.source}-${occasion}-${look.styleId}-${n}`} data-testid="recommend-look">
              <ShopTheLook
                id={`look-${n + 1}`}
                style={style}
                section={look.section}
                pieces={look.pieces}
                heading={look.title ?? t(style.title)}
                intro={look.why ?? t(`recommend.why.${occasion}`)}
                withPhoto
                openFirst={false}
              />
              <Link href={`/inspiration/style/?id=${style.id}&s=${look.section}`} className="mx-5 inline-block min-h-11 py-3 text-sm font-semibold text-accent">
                {t('recommend.seeStyle', { style: t(style.title) })}
              </Link>
            </div>
          );
        })}
        <p className="mx-5 mt-2 text-xs leading-relaxed text-muted">{t('recommend.note2')}</p>
      </div>

      {cfg ? null : (
        <section className="mx-5 mt-6 rounded-2xl bg-soft p-4 text-sm text-ink" data-testid="recommend-no-ai">
          <p className="leading-relaxed">{t('recommend.noAi')}</p>
          <Link href="/me/ai/" className="mt-1 inline-block min-h-11 py-3 font-semibold text-accent">
            {t('analyze.setUpAi')}
          </Link>
        </section>
      )}
    </>
  );
}

export default function RecommendPage() {
  const { t } = useI18n();
  return (
    <main className="pb-10">
      <PageHeader title={t('recommend.title')} intro={t('recommend.intro')} backHref="/" />
      <Suspense>
        <RecommendView />
      </Suspense>
    </main>
  );
}
