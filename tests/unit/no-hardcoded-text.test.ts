import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/** Visible text must come from the dictionaries (spec §4.10): flag CJK or words between JSX tags. */
function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return p.endsWith('.tsx') ? [p] : [];
  });
}

describe('no hardcoded UI text', () => {
  const files = tsxFiles(path.resolve('src'));

  it('finds component files', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(files)('%s has no hardcoded visible text', (file) => {
    const src = readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    expect(src, 'CJK characters belong in src/i18n/*.json').not.toMatch(/[\u4e00-\u9fff]/);
    const between = [...src.matchAll(/(?<![=-])>\s*([A-Za-z][A-Za-z ,.'!?]{2,})\s*</g)].map((m) => m[1]);
    expect(between, 'English words between JSX tags').toEqual([]);
  });
});
