import { describe, expect, it, vi } from 'vitest';
import { AGNES_KNOWN, listModels, modelListRequest, parseModelList } from '@/features/ai/models';

const fetchJson = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe('model lists', () => {
  it('asks each service in its own way', () => {
    expect(modelListRequest({ provider: 'gemini', key: 'g' })).toEqual({ url: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', headers: { 'x-goog-api-key': 'g' } });
    expect(modelListRequest({ provider: 'agnes', key: 'a' }).headers).toEqual({ Authorization: 'Bearer a' });
    expect(modelListRequest({ provider: 'ollama', endpoint: 'http://pc:11434/' }).url).toBe('http://pc:11434/api/tags');
  });

  it('Gemini: chat models only, without the models/ prefix', () => {
    const list = parseModelList('gemini', {
      models: [
        { name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] },
        { name: 'models/gemini-2.5-pro', supportedGenerationMethods: ['generateContent', 'countTokens'] },
      ],
    });
    expect(list.map((m) => m.id)).toEqual(['gemini-2.5-pro', 'gemini-flash-latest']);
  });

  it('OpenRouter: marks free and picture-reading models, free first', () => {
    const list = parseModelList('openrouter', {
      data: [
        { id: 'paid/model', pricing: { prompt: '0.000001', completion: '0.000002' }, architecture: { input_modalities: ['text'] } },
        { id: 'free/vision:free', pricing: { prompt: '0', completion: '0' }, architecture: { input_modalities: ['text', 'image'] } },
      ],
    });
    expect(list).toEqual([
      { id: 'free/vision:free', free: true, vision: true },
      { id: 'paid/model', free: false, vision: false },
    ]);
  });

  it('Agnes and Ollama lists', () => {
    expect(parseModelList('agnes', { data: [{ id: 'agnes-2.5-flash' }, { id: 'agnes-image-2.0-flash' }, { id: 'agnes-3.0-flash' }] })).toEqual([
      { id: 'agnes-2.5-flash', vision: true },
      { id: 'agnes-3.0-flash', vision: undefined },
    ]);
    expect(parseModelList('ollama', { models: [{ name: 'llava:7b' }, { name: 'llava:7b' }] })).toEqual([{ id: 'llava:7b' }]);
  });

  it('needs a key; Agnes falls back to the known list unless the key is wrong', async () => {
    expect(await listModels({ provider: 'gemini' })).toEqual({ ok: false, error: 'notConfigured' });
    const down = vi.fn(async () => {
      throw new TypeError('cors');
    }) as unknown as typeof fetch;
    expect(await listModels({ provider: 'agnes', key: 'a' }, down)).toEqual({ ok: true, models: AGNES_KNOWN, builtIn: true });
    expect(await listModels({ provider: 'agnes', key: 'a' }, fetchJson({}, 401))).toEqual({ ok: false, error: 'auth' });
    expect(await listModels({ provider: 'gemini', key: 'g' }, down)).toEqual({ ok: false, error: 'network' });
    const ok = await listModels({ provider: 'openrouter' }, fetchJson({ data: [{ id: 'x/y', pricing: { prompt: '0', completion: '0' } }] }));
    expect(ok).toEqual({ ok: true, models: [{ id: 'x/y', free: true, vision: false }] });
  });
});
