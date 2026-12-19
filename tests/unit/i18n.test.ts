import { describe, expect, it } from 'vitest';
import zh from '@/i18n/zh.json';
import en from '@/i18n/en.json';
import { detectLanguage, translate } from '@/i18n';

describe('i18n', () => {
  it('zh and en have exactly the same keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
  });

  it('no translation is empty', () => {
    for (const dict of [zh, en]) {
      for (const [key, value] of Object.entries(dict)) expect(value.trim(), key).not.toBe('');
    }
  });

  it('interpolates variables', () => {
    expect(translate('zh', 'common.plannedIn', { phase: '1B' })).toBe('将在 1B 推出');
    expect(translate('en', 'common.plannedIn', { phase: '1B' })).toContain('1B');
  });

  it('Malay falls back to English while it has no content', () => {
    expect(translate('ms', 'nav.today')).toBe(en['nav.today']);
  });

  it('detects first-launch language from the browser', () => {
    expect(detectLanguage('zh-CN')).toBe('zh');
    expect(detectLanguage('zh-TW')).toBe('zh');
    expect(detectLanguage('en-MY')).toBe('en');
    expect(detectLanguage('ms-MY')).toBe('en');
    expect(detectLanguage(undefined)).toBe('en');
  });
});
