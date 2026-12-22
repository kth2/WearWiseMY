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
import { listModels, type ModelInfo } from '@/features/ai/models';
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
  const [models, setModels] = useState<{ provider: ProviderId; list: ModelInfo[]; builtIn?: boolean } | null>(null);
  const [modelError, setModelError] = useState<MessageKey | null>(null);
  const [finding, setFinding] = useState(false);
  const [filter, setFilter] = useState('');
  const [onlyFree, setOnlyFree] = useState(false);
  const [onlyVision, setOnlyVision] = useState(false);

  async function findModels() {
    setFinding(true);
    setModelError(null);
    const r = await listModels({ provider, key: key.trim() || (hasKey ? initial?.key : undefined), endpoint });
    setFinding(false);
    if (r.ok) {
      setModels({ provider, list: r.models, builtIn: r.builtIn });
      setFilter('');
    } else {
      setModels(null);
      setModelError(`ai.error.${r.error}` as MessageKey);
    }
  }

  const shown =
    models && models.provider === provider
      ? models.list.filter((m) => m.id.toLowerCase().includes(filter.trim().toLowerCase()) && (!onlyFree || m.free) && (!onlyVision || m.vision))
      : [];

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
            <label key={p} className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-xl border px-3 py-2 text-sm ${provider === p ? 'border-accent bg-accent text-white' : 'border-line bg-card text-ink'}`}>
              <input type="radio" name="provider" className="sr-only" checked={provider === p} onChange={() => setProvider(p)} />
              <span>{t(`ai.provider.${p}` as MessageKey)}</span>
              <span className={`text-xs ${provider === p ? 'text-white/85' : 'text-muted'}`}>{t(`ai.providerHint.${p}` as MessageKey)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-5 block">
        <span className="text-sm font-semibold text-ink">{t('ai.model')}</span>
        <input value={model} onChange={(e) => setModel(e.target.value)} placeholder={DEFAULT_MODEL[provider]} className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-paper px-3" data-testid="ai-model" />
        <span className="mt-1 block text-xs text-muted">{t('ai.modelHint', { model: DEFAULT_MODEL[provider] })}</span>
      </label>
      <div className="mt-2">
        <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm" onClick={() => void findModels()} disabled={finding} data-testid="ai-find-models">
          {t(finding ? 'ai.models.finding' : 'ai.models.find')}
        </button>
        {modelError ? (
          <p className="mt-2 text-xs text-like" role="alert" data-testid="ai-models-error">
            {t(modelError)}
          </p>
        ) : null}
        {models && models.provider === provider ? (
          <div className="mt-3 rounded-xl border border-line p-3" data-testid="ai-models">
            <p className="text-xs text-muted">{t(models.builtIn ? 'ai.models.builtIn' : 'ai.models.count', { n: models.list.length })}</p>
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t('ai.models.search')}
              aria-label={t('ai.models.search')}
              className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-paper px-3 text-sm"
              data-testid="ai-models-search"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {models.list.some((m) => m.free) ? (
                <button type="button" className="chip" aria-pressed={onlyFree} onClick={() => setOnlyFree((v) => !v)}>
                  {t('ai.models.onlyFree')}
                </button>
              ) : null}
              {models.list.some((m) => m.vision) ? (
                <button type="button" className="chip" aria-pressed={onlyVision} onClick={() => setOnlyVision((v) => !v)}>
                  {t('ai.models.onlyVision')}
                </button>
              ) : null}
            </div>
            {shown.length === 0 ? <p className="mt-2 text-xs text-muted">{t('ai.models.none')}</p> : null}
            <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
              {shown.slice(0, 100).map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-2 text-left text-sm ${model === m.id ? 'bg-accent text-white' : 'bg-card text-ink'}`}
                    onClick={() => {
                      setModel(m.id);
                      setStatus({ key: 'ai.models.picked', vars: { model: m.id } });
                    }}
                    data-testid="ai-model-option"
                  >
                    <span className="min-w-0 truncate">{m.id}</span>
                    <span className="shrink-0 text-xs opacity-80">
                      {[m.free ? t('ai.models.free') : '', m.vision ? t('ai.models.vision') : ''].filter(Boolean).join(' · ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {shown.length > 100 ? <p className="mt-1 text-xs text-muted">{t('ai.models.more', { n: shown.length - 100 })}</p> : null}
          </div>
        ) : null}
      </div>

      {provider === 'ollama' ? (
        <label className="mt-5 block">
          <span className="text-sm font-semibold text-ink">{t('ai.endpoint')}</span>
          <input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder={DEFAULT_OLLAMA_ENDPOINT} className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-paper px-3" data-testid="ai-endpoint" />
          <span className="mt-1 block text-xs text-muted">{t('ai.ollamaNote')}</span>
        </label>
      ) : null}

      {NEEDS_KEY[provider] ? (
        <label className="mt-5 block">
          <span className="text-sm font-semibold text-ink">{t('ai.key')}</span>
          <input type="password" autoComplete="off" value={key} onChange={(e) => setKeyText(e.target.value)} placeholder={hasKey ? t('ai.keySet') : ''} className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-paper px-3" data-testid="ai-key" />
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
