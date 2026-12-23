import { describe, expect, it, vi } from 'vitest';
import { profileFacts, recommend, recommendPrompt, ruleRecommendations, toRecommendations, type RecommendInput } from '@/features/ai/recommend';
import type { AiConfig } from '@/features/ai/providers';

const base: RecommendInput = {
  section: 'menswear',
  styles: ['japanese', 'minimal'],
  colours: { navy: 'like', red: 'dislike', black: 'dislike' },
  fits: { tshirt: 'relaxed' },
  budget: { min: 30, max: 150 },
  body: { silhouette: ['shouldersWider'], belly: ['unsure'] },
  hair: { density: ['thinCrown'] },
  occasion: 'work',
  note: '公司很冷',
  includeBodyHair: false,
};
const agnes: AiConfig = { provider: 'agnes', model: 'agnes-2.5-flash', key: 'k' };
const reply = (content: unknown) =>
  vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }] }))) as unknown as typeof fetch;

describe('what is sent', () => {
  it('sends only the listed profile choices; body and hair only when ticked, without "not sure"', () => {
    const f = profileFacts(base);
    expect(f).toEqual({
      clothes: 'menswear',
      occasion: 'work',
      likedStyles: ['japanese', 'minimal'],
      likedColours: ['navy'],
      avoidColours: ['red', 'black'],
      fit: { tshirt: 'relaxed' },
      budgetRmPerItem: { min: 30, max: 150 },
      note: '公司很冷',
    });
    const withBody = profileFacts({ ...base, includeBodyHair: true });
    expect(withBody.bodySelfDescribed).toEqual({ silhouette: ['shouldersWider'] });
    expect(withBody.hairSelfDescribed).toEqual({ density: ['thinCrown'] });
    expect(recommendPrompt(base)).not.toMatch(/dateOfBirth|\bage\b|"chest"|"waist"|"height"/i);
  });
});

describe('checking AI looks', () => {
  it('keeps valid looks on the user side, swaps disliked colours, drops bad looks', () => {
    const looks = toRecommendations(
      {
        looks: [
          { style: 'jp-office', section: 'women', title: '冷气房通勤', why: '薄外套', pieces: [{ catalog: 'oxfordShirt', colour: 'white' }, { catalog: 'trousers', colour: 'black' }, { catalog: 'blazer', colour: 'navy' }] },
          { style: 'moon', section: 'men', pieces: [{ catalog: 'tshirt' }, { catalog: 'chino' }] },
          { style: 'kr-office', section: 'men', pieces: [{ catalog: 'tshirt' }, { catalog: 'rocket' }] },
        ],
      },
      base,
    );
    expect(looks).toHaveLength(1);
    expect(looks[0]).toMatchObject({ styleId: 'jp-office', section: 'men', title: '冷气房通勤' });
    expect(looks[0]!.pieces.map((p) => p.colour)).toEqual(['white', 'white', 'navy']);
  });

  it('rule fallback: occasion looks first, three of them, no disliked colours', () => {
    const looks = ruleRecommendations(base);
    expect(looks.map((l) => l.styleId)).toEqual(['jp-office', 'kr-office', 'business']);
    for (const l of looks) {
      expect(l.section).toBe('men');
      for (const p of l.pieces) expect(['red', 'black']).not.toContain(p.colour);
    }
  });

  it('shaved head: rules use it on the phone; the AI is offered those styles only when hair is shared', () => {
    const hair = { length: ['shaved'] };
    expect(ruleRecommendations({ ...base, hair })[0]!.styleId).toBe('bald-smart');
    expect(recommendPrompt({ ...base, hair })).not.toMatch(/bald|shaved/);
    expect(recommendPrompt({ ...base, hair, includeBodyHair: true })).toContain('bald-smart');
  });

  it('no preference: women and men take turns; traditional comes first for a wedding when the profile asks for it', () => {
    const any = ruleRecommendations({ ...base, section: 'any' });
    expect(any.map((l) => l.section)).toEqual(['women', 'men', 'women']);
    const wedding = ruleRecommendations({ ...base, occasion: 'wedding', styles: ['traditional'] });
    expect(wedding[0]!.styleId).toBe('cn-elegant');
  });

  it('uses rules without AI or when the answer fails the check', async () => {
    expect((await recommend(null, base, 'zh')).source).toBe('rules');
    const bad = await recommend(agnes, base, 'zh', reply('{"looks": []}'));
    expect(bad).toMatchObject({ source: 'rules', error: 'invalid' });
    const good = await recommend(agnes, base, 'zh', reply({ looks: [{ style: 'jp-minimal', section: 'men', title: 't', why: 'w', pieces: [{ catalog: 'tshirt', colour: 'white' }, { catalog: 'chino', colour: 'khaki' }] }] }));
    expect(good.source).toBe('ai');
    expect(good.looks[0]!.styleId).toBe('jp-minimal');
  });
});
