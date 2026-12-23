import { describe, expect, it } from 'vitest';
import { appLink, detectPlatform, taobaoAppPath } from '@/engine/appLinks';

const web = 'https://s.taobao.com/search?q=%E5%A5%B3%20%E8%A5%BF%E8%A3%85';

describe('app links', () => {
  it('detects phones', () => {
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14; SM-S918B) Chrome/131 Mobile')).toBe('android');
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)')).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe('other');
  });

  it('Android: Taobao search opens the app, with the website as fallback', () => {
    const l = appLink(web, 'android');
    expect(l.app).toBe('taobao');
    expect(l.href).toBe(
      `intent://s.taobao.com?q=%E5%A5%B3%20%E8%A5%BF%E8%A3%85#Intent;scheme=taobao;package=com.taobao.taobao;S.browser_fallback_url=${encodeURIComponent(web)};end`,
    );
  });

  it('iPhone: tries taobao:// first and keeps the website link', () => {
    expect(appLink(web, 'ios')).toEqual({ href: web, tryApp: 'taobao://s.taobao.com?q=%E5%A5%B3%20%E8%A5%BF%E8%A3%85', app: 'taobao' });
  });

  it('leaves computers and other shops alone', () => {
    expect(appLink(web, 'other')).toEqual({ href: web });
    expect(appLink('https://shopee.com.my/search?keyword=x', 'android')).toEqual({ href: 'https://shopee.com.my/search?keyword=x' });
    expect(taobaoAppPath('https://s.taobao.com/search')).toBeNull();
    expect(taobaoAppPath('not a url')).toBeNull();
  });

  it('Pinduoduo search opens the Pinduoduo app', () => {
    const pdd = 'https://mobile.yangkeduo.com/search_result.html?search_key=%E5%A5%B3%20T%E6%81%A4';
    expect(appLink(pdd, 'android').href).toBe(
      `intent://com.xunmeng.pinduoduo/search_result.html?search_key=%E5%A5%B3%20T%E6%81%A4#Intent;scheme=pinduoduo;package=com.xunmeng.pinduoduo;S.browser_fallback_url=${encodeURIComponent(pdd)};end`,
    );
    expect(appLink(pdd, 'ios').tryApp).toBe('pinduoduo://com.xunmeng.pinduoduo/search_result.html?search_key=%E5%A5%B3%20T%E6%81%A4');
  });

  it('Xiaohongshu style search opens the Xiaohongshu app', () => {
    const xhs = 'https://www.xiaohongshu.com/search_result?keyword=cityboy%E7%A9%BF%E6%90%AD%20%E7%94%B7';
    expect(appLink(xhs, 'android').href).toBe(
      `intent://search/result?keyword=cityboy%E7%A9%BF%E6%90%AD%20%E7%94%B7#Intent;scheme=xhsdiscover;package=com.xingin.xhs;S.browser_fallback_url=${encodeURIComponent(xhs)};end`,
    );
    expect(appLink(xhs, 'ios')).toEqual({ href: xhs, tryApp: 'xhsdiscover://search/result?keyword=cityboy%E7%A9%BF%E6%90%AD%20%E7%94%B7', app: 'xiaohongshu' });
  });
});
