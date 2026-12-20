'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { appLink, detectPlatform, type Platform } from '@/engine/appLinks';

const noop = () => () => {};
const clientPlatform = (): Platform => detectPlatform(navigator.userAgent, navigator.maxTouchPoints ?? 0);
const serverPlatform = (): Platform => 'other';

export function usePlatform(): Platform {
  return useSyncExternalStore(noop, clientPlatform, serverPlatform);
}

/** A shop link that opens the shop's app on a phone where we know how (Taobao), else the website. */
export function ShopLink({
  href,
  className,
  testId,
  onOpen,
  children,
}: {
  href: string;
  className?: string;
  testId?: string;
  onOpen?: () => void;
  children: ReactNode;
}) {
  const link = appLink(href, usePlatform());

  function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    onOpen?.();
    if (!link.tryApp) return;
    // iPhone: try the app; if the page is still showing shortly after, the app isn't there, so open the website.
    e.preventDefault();
    const started = Date.now();
    window.location.href = link.tryApp;
    window.setTimeout(() => {
      if (!document.hidden && Date.now() - started < 3000) window.location.href = href;
    }, 1500);
  }

  return (
    <a href={link.href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={className} data-testid={testId} data-app={link.href !== href || link.tryApp ? 'taobao' : undefined}>
      {children}
    </a>
  );
}
