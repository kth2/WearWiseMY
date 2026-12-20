/**
 * Open a shop's own phone app instead of its website where we know how.
 * Shopee and Lazada already do this by themselves (their links are app links). Taobao's search
 * page is not, so on a phone we build Taobao's own app address (taobao://), with the website as
 * the fallback when the app is not installed.
 */

export type Platform = 'android' | 'ios' | 'other';

export function detectPlatform(ua: string, maxTouchPoints = 0): Platform {
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  // iPadOS reports itself as a Mac; a touch screen gives it away.
  if (/Macintosh/i.test(ua) && maxTouchPoints > 1) return 'ios';
  return 'other';
}

export const TAOBAO_ANDROID_PACKAGE = 'com.taobao.taobao';

export interface AppLink {
  /** What the link points to. */
  href: string;
  /** iPhone: the app address to try first; the website opens if nothing happens. */
  tryApp?: string;
}

/** The app address for a Taobao search link, or null for any other link. */
export function taobaoAppPath(webUrl: string): string | null {
  let u: URL;
  try {
    u = new URL(webUrl);
  } catch {
    return null;
  }
  if (u.hostname !== 's.taobao.com') return null;
  const q = u.searchParams.get('q');
  return q ? `s.taobao.com?q=${encodeURIComponent(q)}` : null;
}

export function appLink(webUrl: string, platform: Platform): AppLink {
  const path = taobaoAppPath(webUrl);
  if (!path || platform === 'other') return { href: webUrl };
  if (platform === 'android') {
    // Chrome opens the Taobao app if installed, otherwise the fallback website.
    return {
      href: `intent://${path}#Intent;scheme=taobao;package=${TAOBAO_ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(webUrl)};end`,
    };
  }
  return { href: webUrl, tryApp: `taobao://${path}` };
}
