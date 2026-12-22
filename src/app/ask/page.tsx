'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { translate, type MessageKey } from '@/i18n';
import { getDb } from '@/db/schema';
import { RULES } from '@/engine/rules';
import { generateOutfits, missingForOccasion, type Outfit, type OwnedItem } from '@/engine/outfits';
import { lastWornMap } from '@/engine/wardrobeStats';
import { getColours, getFits, latestMeasurements } from '@/features/profile/repo';
import { getAiConfig } from '@/features/ai/settings';
import { explain, interpret, type Intent, type ResultSummary } from '@/features/ai/assistant';
import { ItemPhoto } from '@/features/wardrobe/ItemPhoto';
import { itemName } from '@/features/wardrobe/names';

interface Answer {
  question: string;
  intent: Intent;
  intentSource: 'ai' | 'rules';
  outfits: Outfit[];
  missing: string[];
  reply: string | null;
  error: string | null;
  sent: string[];
}

export default function AskPage() {
  const { t, lang, ready, profile } = useI18n();
  const tt = (k: string, v?: Record<string, string | number>) => translate(lang, k as MessageKey, v);
  const cfg = useLiveQuery(async () => (await getAiConfig()) ?? null, []);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const ruleText = (id: string) => RULES.rules.find((r) => r.id === id)?.text[lang] ?? id;

  async function ask(e: FormEvent) {
    e.preventDefault();
    const question = text.trim();
    if (!question || busy) return;
    setBusy(true);
    const ai = cfg ?? null;
    const sent: string[] = [];
    if (ai) sent.push(t('ask.sentQuestion'));
    const intentR = await interpret(ai, question);
    const db = getDb();
    const [items, log, colours, fits, latest] = await Promise.all([db.wardrobeItems.toArray(), db.wearLog.toArray(), getColours(), getFits(), latestMeasurements()]);
    const owned: OwnedItem[] = items.map((i) => ({ ...i, id: i.id! }));
    const ctx = {
      occasion: intentR.intent.occasion,
      aircon: intentR.intent.aircon,
      disliked: Object.entries(colours).filter(([, v]) => v === 'dislike').map(([c]) => c),
      fits,
      body: Object.fromEntries(Object.entries(latest).map(([k, m]) => [k, m!.value])),
      wearsHat: !!profile?.hair?.headwear?.includes('hat'),
      lastWorn: lastWornMap(log),
      now: new Date(),
    };
    const outfits = generateOutfits(owned, ctx);
    const missing = outfits.length ? [] : missingForOccasion(owned, ctx).map((m) => tt(`need.${m.need}`));
    let reply: string | null = null;
    let error: string | null = intentR.error && intentR.error !== 'notConfigured' ? t(`ai.error.${intentR.error}` as MessageKey) : null;
    if (ai && intentR.source === 'ai') {
      const summary: ResultSummary = {
        occasion: tt(`occasion.${ctx.occasion}`),
        outfits: outfits.map((o) => ({ items: o.items.map((i) => itemName(tt, i)), rules: o.rules.map(ruleText), score: o.score })),
        missing,
      };
      sent.push(t('ask.sentResult'));
      const r = await explain(ai, lang, question, summary);
      if (r.ok) reply = r.reply;
      else error = t(`ai.error.${r.error}` as MessageKey);
    }
    setAnswers((a) => [{ question, intent: intentR.intent, intentSource: intentR.source, outfits, missing, reply, error, sent }, ...a]);
    setText('');
    setBusy(false);
  }

  return (
    <main className="pb-10">
      <PageHeader title={t('ask.title')} backHref="/" />
      <div className="px-5">
        {ready && cfg === null ? (
          <p className="rounded-xl bg-card p-3 text-sm text-muted" data-testid="ask-no-ai">
            {t('ask.noAi')}{' '}
            <Link href="/me/ai/" className="text-accent underline">
              {t('ask.setup')}
            </Link>
          </p>
        ) : null}
        <form onSubmit={(e) => void ask(e)} className="mt-4">
          <label className="block">
            <span className="text-sm font-semibold text-ink">{t('ask.label')}</span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={500} placeholder={t('ask.placeholder')} className="mt-1 block w-full rounded-xl border border-line bg-card p-3 text-base" data-testid="ask-input" />
          </label>
          <button type="submit" className="btn-primary mt-3" disabled={busy || !text.trim()}>
            {busy ? t('ask.thinking') : t('ask.send')}
          </button>
        </form>
        <p className="mt-2 text-xs text-muted">{t('ask.privacy')}</p>

        <ol className="mt-6 space-y-6">
          {answers.map((a, i) => (
            <li key={answers.length - i} className="rounded-2xl bg-card p-4" data-testid="answer">
              <p className="text-sm font-semibold text-ink">{a.question}</p>
              <p className="mt-1 text-xs text-muted" data-testid="answer-intent">
                {t(a.intentSource === 'ai' ? 'ask.intentAi' : 'ask.intentRules', { occasion: tt(`occasion.${a.intent.occasion}`) })}
                {a.intent.aircon ? t('ask.withAircon') : ''}
              </p>
              {a.reply ? (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink" data-testid="answer-reply">
                  {a.reply}
                </p>
              ) : null}
              {a.error ? (
                <p className="mt-2 text-xs text-like" data-testid="answer-error">
                  {t('ask.fallback', { error: a.error })}
                </p>
              ) : null}
              <div className="mt-3 border-t border-line pt-3" data-testid="answer-rules">
                <p className="eyebrow">{t('ask.engineResult')}</p>
                {a.outfits.length ? (
                  <ol className="mt-1 space-y-2 text-sm">
                    {a.outfits.map((o, j) => (
                      <li key={j}>
                        <span className="mb-2 flex gap-2">
                          {o.items.map((x) => (
                            <ItemPhoto key={x.id} item={x} className="h-16 w-16" />
                          ))}
                        </span>
                        <span className="text-ink">{o.items.map((x) => itemName(tt, x)).join(t('common.listSep'))}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-1 text-sm text-ink">{a.missing.length ? t('ask.missing', { items: a.missing.join(t('common.listSep')) }) : t('ask.nothing')}</p>
                )}
              </div>
              {a.sent.length ? <p className="mt-2 text-[11px] text-muted">{t('ask.sent', { what: a.sent.join(t('common.listSep')) })}</p> : null}
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
