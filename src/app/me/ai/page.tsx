'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import { DEFAULT_MODEL, DEFAULT_OLLAMA_ENDPOINT, NEEDS_KEY, PROVIDERS, type AiConfig, type ProviderId } from '@/features/ai/providers';
import { clearAi, getAiConfig, saveAiSettings, setKey } from '@/features/ai/settings';
import { testConnection } from '@/features/ai/assistant';
import { ErrorText } from '@/features/profile/ui';

function AiForm({ initial }: { initial: AiConfig | null }) {
  const { t } = useI18n();
  const [provider, setProvider] = useState<ProviderId>(initial?.provider ?? 'gemini');
  const [model, setModel] = useState(initial?.model ?? '');
  const [endpoint, setEndpoint] = useState(initial?.endpoint ?? '');
  const [key, setKeyText] = useState('');
  const [status, setStatus] = useState<{ key: MessageKey; vars?: Record<string, string | number> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hasKey = !!initial?.key && initial.provider === provider;

  async function save(e?: FormEvent): Promise<boolean> {
    e?.preventDefault();
    setError(null);
    try {
      await saveAiSettings({ provider, model, endpoint });
      if (key.trim()) await setKey(key);
      setKeyText('');
      setStatus({ key: 'ai.saved' });
      return true;
    } catch {
      setError(t('ai.saveError'));
      return false;
    }
  }

  async function test() {
    setBusy(true);
    setStatus({ key: 'ai.testing' });
    if (await save()) {
      const cfg = await getAiConfig();
      const r = cfg ? await testConnection(cfg) : ({ ok: false, error: 'notConfigured' } as const);
      setStatus(r.ok ? { key: 'ai.testOk' } : { key: `ai.error.${r.error}` as MessageKey });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={(e) => void save(e)} noValidate className="px-5 pb-10">
      <fieldset>
        <legend className="text-sm font-semibold text-ink">{t('ai.provider')}</legend>
        <div className="mt-2 grid gap-2">
          {PROVIDERS.map((p) => (
            <label key={p} className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-md border px-3 py-2 text-sm ${provider === p ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink'}`}>
              <input type="radio" name="provider" className="sr-only" checked={provider === p} onChange={() => setProvider(p)} />
              <span>{t(`ai.provider.${p}` as MessageKey)}</span>
              <span className={`text-xs ${provider === p ? 'text-paper/80' : 'text-muted'}`}>{t(`ai.providerHint.${p}` as MessageKey)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-5 block">
        <span className="text-sm font-semibold text-ink">{t('ai.model')}</span>
        <input value={model} onChange={(e) => setModel(e.target.value)} placeholder={DEFAULT_MODEL[provider]} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-paper px-3" data-testid="ai-model" />
        <span className="mt-1 block text-xs text-muted">{t('ai.modelHint', { model: DEFAULT_MODEL[provider] })}</span>
      </label>

      {provider === 'ollama' ? (
        <label className="mt-5 block">
          <span className="text-sm font-semibold text-ink">{t('ai.endpoint')}</span>
          <input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder={DEFAULT_OLLAMA_ENDPOINT} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-paper px-3" data-testid="ai-endpoint" />
          <span className="mt-1 block text-xs text-muted">{t('ai.ollamaNote')}</span>
        </label>
      ) : null}

      {NEEDS_KEY[provider] ? (
        <label className="mt-5 block">
          <span className="text-sm font-semibold text-ink">{t('ai.key')}</span>
          <input type="password" autoComplete="off" value={key} onChange={(e) => setKeyText(e.target.value)} placeholder={hasKey ? t('ai.keySet') : ''} className="mt-1 block min-h-11 w-full rounded-md border border-line bg-paper px-3" data-testid="ai-key" />
          <span className="mt-1 block text-xs text-accent">{t('ai.keyWarning')}</span>
        </label>
      ) : null}

      <ErrorText>{error}</ErrorText>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="submit" className="btn-primary">
          {t('common.save')}
        </button>
        <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm" onClick={() => void test()} disabled={busy} data-testid="ai-test">
          {t('ai.test')}
        </button>
      </div>
      {status ? (
        <p role="status" className="mt-3 text-sm text-accent" data-testid="ai-status">
          {t(status.key, status.vars)}
        </p>
      ) : null}

      <div className="mt-8 space-y-2 text-xs text-muted">
        <p>{t('ai.whatSent')}</p>
        <p>{t('ai.optional')}</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-4">
        <Link href="/ask/" className="min-h-11 py-3 text-sm text-accent underline">
          {t('ask.open')}
        </Link>
        {initial ? (
          <button type="button" className="min-h-11 text-sm text-muted underline" onClick={() => void clearAi().then(() => setStatus({ key: 'ai.cleared' }))} data-testid="ai-clear">
            {t('ai.clear')}
          </button>
        ) : null}
      </div>
    </form>
  );
}

export default function AiSettingsPage() {
  const { t, ready } = useI18n();
  const cfg = useLiveQuery(async () => (await getAiConfig()) ?? null, []);
  return (
    <main>
      <PageHeader title={t('me.ai')} backHref="/me/" />
      <p className="px-5 pb-4 text-sm text-muted">{t('ai.intro')}</p>
      {ready && cfg !== undefined ? <AiForm initial={cfg} /> : null}
    </main>
  );
}
