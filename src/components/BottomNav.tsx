'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';

const ITEMS: { href: string; label: MessageKey; icon: string }[] = [
  { href: '/', label: 'nav.today', icon: 'M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z' },
  { href: '/wardrobe/', label: 'nav.wardrobe', icon: 'M10 6a2 2 0 1 1 2.6 1.9c-.4.1-.6.5-.6.9V10l8 5.2a1 1 0 0 1-.6 1.8H4.6a1 1 0 0 1-.6-1.8L12 10' },
  { href: '/shop/', label: 'nav.shop', icon: 'M6 8h12l-1 12H7zM9 8a3 3 0 0 1 6 0' },
  { href: '/me/', label: 'nav.me', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5' },
];

/** Pages opened from 今天 keep that tab lit. */
const TODAY_PAGES = ['/inspiration', '/recommend', '/ask'];

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/' || TODAY_PAGES.some((p) => pathname.startsWith(p));
  return pathname.startsWith(href.replace(/\/$/, ''));
}

export function BottomNav() {
  const pathname = usePathname() ?? '/';
  const { t } = useI18n();
  // The first-run questions fill the screen; "先逛逛" is the way out.
  if (pathname.startsWith('/onboarding')) return null;
  return (
    <nav aria-label={t('nav.main')} className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${active ? 'font-semibold text-accent' : 'text-muted'}`}
              >
                <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active ? 'bg-soft' : ''}`}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.6} strokeLinecap="round" strokeLinejoin="round">
                    <path d={item.icon} />
                  </svg>
                </span>
                <span>{t(item.label)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
