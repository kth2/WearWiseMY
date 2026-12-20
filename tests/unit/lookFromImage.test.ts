import { describe, expect, it, vi } from 'vitest';
import { buildRequest, AGNES_URL, type AiConfig } from '@/features/ai/providers';
import { imagePrompt, lookFromImage, toImageLook } from '@/features/ai/lookFromImage';
import { pieceLinks } from '@/engine/lookShopping';
import { LOOKS } from '@/data/looks';

const image = { mimeType: 'image/jpeg', base64: 'QUJD' };
const agnes: AiConfig = { provider: 'agnes', model: 'agnes-2.5-flash', key: 'ak' };
const gemini: AiConfig = { provider: 'gemini', model: 'gemini-flash-latest', key: 'gk' };

describe('image requests', () => {
  it('Agnes: OpenAI-style request with the picture as a data URL', () => {
    const r = buildRequest(agnes, 'sys', 'user', image);
    expect(r.url).toBe(AGNES_URL);
    expect((r.init.headers as Record<string, string>).Authorization).toBe('Bearer ak');
    const body = JSON.parse(r.init.body as string);
    expect(body.model).toBe('agnes-2.5-flash');
    expect(body.messages[1].content).toEqual([
      { type: 'text', text: 'user' },
      { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,QUJD' } },
    ]);
  });

  it('Gemini: picture as inline data; text-only requests stay as before', () => {
    const body = JSON.parse(buildRequest(gemini, 's', 'u', image).init.body as string);
    expect(body.contents[0].parts).toEqual([{ text: 'u' }, { inlineData: { mimeType: 'image/jpeg', data: 'QUJD' } }]);
    expect(JSON.parse(buildRequest(gemini, 's', 'u').init.body as string).contents[0].parts).toEqual([{ text: 'u' }]);
    const o = JSON.parse(buildRequest({ provider: 'ollama', model: 'llava' }, 's', 'u', image).init.body as string);
    expect(o.messages[1].images).toEqual(['QUJD']);
  });

  it('asks only about clothes, from our own lists', () => {
    const p = imagePrompt('men');
    expect(p).toContain('never the person');
    expect(p).toContain('jp-casual');
    expect(p).toContain('chino');
  });
});

describe('toImageLook', () => {
  it('keeps known pieces, fixes unknown colours/fits, drops unknown items and duplicates', () => {
    const r = toImageLook(
      {
        style: 'jp-casual',
        section: 'men',
        pieces: [
          { catalog: 'oxfordShirt', colour: 'white', fit: 'relaxed' },
          { catalog: 'chino', colour: 'sparkly', fit: 'baggy' },
          { catalog: 'spaceSuit', colour: 'white' },
          { catalog: 'chino', colour: 'khaki' },
        ],
      },
      'women',
    )!;
    expect(r.styleId).toBe('jp-casual');
    expect(r.section).toBe('men');
    expect(r.pieces.map((p) => p.catalog)).toEqual(['oxfordShirt', 'chino']);
    expect(r.pieces[1]).toMatchObject({ colour: 'black', fit: 'regular' });
    expect(r.dropped).toBe(2);
    // The app builds the shop links itself.
    expect(pieceLinks(r.pieces[0]!, r.section, LOOKS[r.styleId]!).length).toBeGreaterThan(0);
  });

  it('rejects unknown styles and empty answers', () => {
    expect(toImageLook({ style: 'moon-style', section: 'men', pieces: [{ catalog: 'chino' }] }, 'men')).toBeNull();
    expect(toImageLook({ style: 'jp-casual', section: 'men', pieces: [{ catalog: 'nope' }] }, 'men')).toBeNull();
    expect(toImageLook('hello', 'men')).toBeNull();
  });

  it('does nothing without AI set up, and reports bad answers', async () => {
    expect(await lookFromImage(null, image, 'men')).toEqual({ ok: false, error: 'notConfigured' });
    const f = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"style":"x"}' } }] }))) as unknown as typeof fetch;
    expect(await lookFromImage(agnes, image, 'men', f)).toEqual({ ok: false, error: 'invalid' });
    const g = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '```json\n{"style":"kr-minimal","section":"women","pieces":[{"catalog":"tshirt","colour":"white","fit":"relaxed"}]}\n```' } }] })),
    ) as unknown as typeof fetch;
    const ok = await lookFromImage(agnes, image, 'men', g);
    expect(ok.ok && ok.look.styleId).toBe('kr-minimal');
  });
});
