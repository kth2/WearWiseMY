import { describe, expect, it } from 'vitest';
import { sizeHints } from '@/engine/sizing';
import { buildSpec, specText, formatSizeHint } from '@/engine/shoppingSpec';
import { translate, type MessageKey } from '@/i18n';

const t = (k: string, v?: Record<string, string | number>) => translate('zh', k as MessageKey, v);

describe('size hints', () => {
  it('tops: chest + ease for the fit', () => {
    expect(sizeHints('top', 'regular', { chest: 96 })).toEqual([{ kind: 'range', measure: 'chest', minCm: 106, maxCm: 112 }]);
    expect(sizeHints('top', 'slim', { chest: 96 })).toEqual([{ kind: 'range', measure: 'chest', minCm: 102, maxCm: 106 }]);
  });

  it('bottoms: waist, plus hip when known', () => {
    expect(sizeHints('bottom', 'regular', { waist: 82 })).toEqual([{ kind: 'range', measure: 'waist', minCm: 83, maxCm: 86 }]);
    expect(sizeHints('bottom', 'regular', { waist: 82, hip: 96 })).toHaveLength(2);
  });

  it('missing data says so instead of guessing', () => {
    expect(sizeHints('top', 'regular', {})).toEqual([{ kind: 'missing', needs: ['chest'] }]);
    expect(sizeHints('dress', 'regular', { chest: 90 })).toEqual([{ kind: 'missing', needs: ['hip'] }]);
    expect(sizeHints('shoes', 'regular', {})).toEqual([{ kind: 'missing', needs: ['footLength'] }]);
    expect(sizeHints('none', 'regular', {})).toEqual([{ kind: 'none' }]);
  });

  it('formats in inches', () => {
    expect(formatSizeHint({ kind: 'range', measure: 'waist', minCm: 83, maxCm: 86 }, t, 'in')).toBe('衣服腰围 32.7–33.9 in');
  });
});

describe('copy shopping spec', () => {
  const spec = buildSpec({
    itemKey: 'x:chino', catalog: 'chino', qty: 2, colours: ['khaki', 'navy'], fit: 'regular', fabric: 'stretchCotton', formality: 3,
    sizeHints: sizeHints('bottom', 'regular', { waist: 82 }), section: 'menswear', budgetMinRm: 60, budgetMaxRm: 120,
  });

  it('includes item, colours, size, budget and keywords in both languages', () => {
    const text = specText(spec, t, 'cm');
    expect(text).toContain('斜纹休闲裤 ×2');
    expect(text).toContain('卡其、海军蓝');
    expect(text).toContain('衣服腰围 83–86 cm');
    expect(text).toContain('RM60–120');
    expect(text).toContain('男 直筒休闲裤 卡其 弹力棉');
    expect(text).toContain('men straight chino khaki stretch cotton');
  });

  it('never contains the date of birth or unrelated measurements', () => {
    const text = specText(spec, t, 'cm');
    expect(text).not.toMatch(/出生|birth|\d{4}-\d{2}-\d{2}/i);
    expect(text).not.toContain('胸围');
    expect(text).not.toContain('身高');
  });
});
