/**
 * Open a shop's own phone app instead of its website where we know how.
 * (Xiaohongshu style searches work the same way.)
 * Shopee and Lazada already do this by themselves (their links are app links). Taobao's and
 * Pinduoduo's search pages are not, so on a phone we build the app's own address, with the
 * website as the fallback when the app is not installed.
 */

export type Platform = 'android' | 'ios' | 'other';

export function detectPlatform(ua: string, maxTouchPoints = 0): Platform {
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  // iPadOS reports itself as a Mac; a touch screen gives it away.
  if (/Macintosh/i.test(ua) && maxTouchPoints > 1) return 'ios';
  return 'other';
}

interface AppRule {
  app: 'taobao' | 'pinduoduo' | 'xiaohongshu';
  host: string;
  param: string;
  scheme: string;
  androidPackage: string;
  /** The app address after "scheme://", for a search word already encoded. */
  path: (q: string) => string;
}

/** App addresses from public URL-scheme lists; Taobao confirmed on the user's Android phone (2026-12-20). */
export const APP_RULES: AppRule[] = [
  { app: 'taobao', host: 's.taobao.com', param: 'q', scheme: 'taobao', androidPackage: 'com.taobao.taobao', path: (q) => `s.taobao.com?q=${q}` },
  {
    app: 'pinduoduo',
    host: 'mobile.yangkeduo.com',
    param: 'search_key',
    scheme: 'pinduoduo',
    androidPackage: 'com.xunmeng.pinduoduo',
    path: (q) => `com.xunmeng.pinduoduo/search_result.html?search_key=${q}`,
  },
  {
    // The website shows search results only after signing in, so the app is the useful way in.
    app: 'xiaohongshu',
    host: 'www.xiaohongshu.com',
    param: 'keyword',
    scheme: 'xhsdiscover',
    androidPackage: 'com.xingin.xhs',
    path: (q) => `search/result?keyword=${q}`,
  },
];

export const TAOBAO_ANDROID_PACKAGE = 'com.taobao.taobao';

export interface AppLink {
  /** What the link points to. */
  href: string;
  /** iPhone: the app address to try first; the website opens if nothing happens. */
  tryApp?: string;
  /** Which app the link opens, if any. */
  app?: AppRule['app'];
}

/** The app rule and the app path (after "scheme://") for a shop search link, or null for any other link. */
export function appTarget(webUrl: string): { rule: AppRule; path: string } | null {
  let u: URL;
  try {
    u = new URL(webUrl);
  } catch {
    return null;
  }
  const rule = APP_RULES.find((r) => r.host === u.hostname);
  const q = rule ? u.searchParams.get(rule.param) : null;
  return rule && q ? { rule, path: rule.path(encodeURIComponent(q)) } : null;
}

export function taobaoAppPath(webUrl: string): string | null {
  const t = appTarget(webUrl);
  return t?.rule.app === 'taobao' ? t.path : null;
}

export function appLink(webUrl: string, platform: Platform): AppLink {
  const t = appTarget(webUrl);
  if (!t || platform === 'other') return { href: webUrl };
  if (platform === 'android') {
    // Chrome opens the app if installed, otherwise the fallback website.
    return {
      href: `intent://${t.path}#Intent;scheme=${t.rule.scheme};package=${t.rule.androidPackage};S.browser_fallback_url=${encodeURIComponent(webUrl)};end`,
      app: t.rule.app,
    };
  }
  return { href: webUrl, tryApp: `${t.rule.scheme}://${t.path}`, app: t.rule.app };
}
