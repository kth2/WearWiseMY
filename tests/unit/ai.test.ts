import { describe, expect, it, vi } from 'vitest';
import { buildRequest, callAi, extractText, parseJsonText, type AiConfig } from '@/features/ai/providers';
import { explain, explainPrompt, interpret, intentPrompt, ruleIntent, testConnection, SYSTEM_PROMPT } from '@/features/ai/assistant';

const gemini: AiConfig = { provider: 'gemini', model: 'gemini-flash-latest', key: 'k1' };
const openrouter: AiConfig = { provider: 'openrouter', model: 'openrouter/free', key: 'k2' };
const ollama: AiConfig = { provider: 'ollama', model: 'llama3.2' };

const reply = (provider: AiConfig['provider'], text: string) =>
  provider === 'gemini'
    ? { candidates: [{ content: { parts: [{ text }] } }] }
    : provider === 'openrouter'
      ? { choices: [{ message: { content: text } }] }
      : { message: { content: text } };

const fakeFetch = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe('providers', () => {
  it('builds each provider request with JSON output', () => {
    const g = buildRequest(gemini, 'sys', 'user');
    expect(g.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent');
    expect((g.init.headers as Record<string, string>)['x-goog-api-key']).toBe('k1');
    expect(JSON.parse(g.init.body as string).generationConfig.responseMimeType).toBe('application/json');

    const o = buildRequest(openrouter, 'sys', 'user');
    expect(o.url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect((o.init.headers as Record<string, string>).Authorization).toBe('Bearer k2');
    expect(JSON.parse(o.init.body as string)).toMatchObject({ model: 'openrouter/free', response_format: { type: 'json_object' } });

    const l = buildRequest({ ...ollama, endpoint: 'http://192.168.1.5:11434/' }, 'sys', 'user');
    expect(l.url).toBe('http://192.168.1.5:11434/api/chat');
    expect(JSON.parse(l.init.body as string)).toMatchObject({ format: 'json', stream: false });
    expect(buildRequest(ollama, 's', 'u').url).toBe('http://localhost:11434/api/chat');
  });

  it('reads the text from each response shape', () => {
    for (const p of ['gemini', 'openrouter', 'ollama'] as const) expect(extractText(p, reply(p, '{"a":1}'))).toBe('{"a":1}');
    expect(extractText('gemini', {})).toBeNull();
  });

  it('parses JSON, also inside ``` fences', () => {
    expect(parseJsonText('```json\n{"x": 1}\n```')).toEqual({ x: 1 });
    expect(parseJsonText('not json')).toBeUndefined();
  });

  it('maps failures to errors', async () => {
    expect(await callAi({ ...gemini, key: undefined }, 's', 'u')).toEqual({ ok: false, error: 'notConfigured' });
    expect(await callAi(gemini, 's', 'u', fakeFetch({}, 403))).toMatchObject({ ok: false, error: 'auth' });
    expect(await callAi(gemini, 's', 'u', fakeFetch({}, 429))).toMatchObject({ ok: false, error: 'http', status: 429 });
    const throwing = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    expect(await callAi(gemini, 's', 'u', throwing)).toEqual({ ok: false, error: 'network' });
    expect(await callAi(gemini, 's', 'u', fakeFetch(reply('gemini', 'hello')))).toEqual({ ok: false, error: 'badResponse' });
    expect(await callAi(ollama, 's', 'u', fakeFetch(reply('ollama', '{"ok":true}')))).toEqual({ ok: true, json: { ok: true } });
  });
});

describe('assistant (spec §10)', () => {
  it('keyword fallback finds the occasion and air-con', () => {
    expect(ruleIntent('下周五公司晚宴穿什么')).toEqual({ occasion: 'dining', aircon: false });
    expect(ruleIntent('朋友婚宴，酒店有冷气')).toEqual({ occasion: 'wedding', aircon: true });
    expect(ruleIntent('Job interview tomorrow')).toEqual({ occasion: 'interview', aircon: false });
    expect(ruleIntent('随便穿')).toEqual({ occasion: 'daily', aircon: false });
  });

  it('uses the AI intent when it passes the schema', async () => {
    const r = await interpret(gemini, '下周五公司晚宴', fakeFetch(reply('gemini', '{"occasion":"work","aircon":true}')));
    expect(r).toEqual({ intent: { occasion: 'work', aircon: true }, source: 'ai' });
  });

  it('falls back to rules when the AI answer fails the schema or the call fails', async () => {
    const bad = await interpret(gemini, '婚宴', fakeFetch(reply('gemini', '{"occasion":"party"}')));
    expect(bad).toEqual({ intent: { occasion: 'wedding', aircon: false }, source: 'rules', error: 'invalid' });
    const down = await interpret(gemini, '婚宴', fakeFetch({}, 500));
    expect(down.source).toBe('rules');
    expect(down.error).toBe('http');
    expect(await interpret(null, '面试')).toEqual({ intent: { occasion: 'interview', aircon: false }, source: 'rules', error: 'notConfigured' });
  });

  it('explanation must be {reply}', async () => {
    const s = { occasion: '上班', outfits: [{ items: ['白牛津纺衬衫', '卡其斜纹休闲裤'], rules: ['上浅下深'], score: 90 }], missing: [] };
    expect(await explain(gemini, 'zh', 'q', s, fakeFetch(reply('gemini', '{"reply":"这套很稳。"}')))).toEqual({ ok: true, reply: '这套很稳。' });
    expect(await explain(gemini, 'zh', 'q', s, fakeFetch(reply('gemini', '{"text":"x"}')))).toEqual({ ok: false, error: 'invalid' });
  });

  it('prompts carry no personal data beyond the question and the result', () => {
    const p = intentPrompt('下周五公司晚宴穿什么') + explainPrompt('zh', 'q', { occasion: '上班', outfits: [], missing: ['一件有领上衣'] });
    expect(p).not.toMatch(/birth|出生|chest|waist|胸围|腰围|\bage\b|年龄/i);
    expect(SYSTEM_PROMPT).toMatch(/never invent prices/);
  });

  it('connection test expects {"ok": true}', async () => {
    expect(await testConnection(openrouter, fakeFetch(reply('openrouter', '{"ok":true}')))).toEqual({ ok: true });
    expect(await testConnection(openrouter, fakeFetch(reply('openrouter', '{"ok":false}')))).toEqual({ ok: false, error: 'invalid' });
  });
});
