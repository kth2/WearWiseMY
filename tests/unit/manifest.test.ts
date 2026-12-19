import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

describe('PWA manifest', () => {
  const manifest = JSON.parse(readFileSync(path.resolve('public/manifest.webmanifest'), 'utf8'));

  it('is installable as a standalone app', () => {
    expect(manifest.display).toBe('standalone');
    // Relative, so the app also works under a sub-path such as GitHub Pages.
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
  });

  it('every icon file exists', () => {
    for (const icon of manifest.icons) expect(existsSync(path.join('public', icon.src)), icon.src).toBe(true);
  });
});
