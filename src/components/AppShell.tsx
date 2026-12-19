'use client';

import { useEffect, type ReactNode } from 'react';
import { I18nProvider } from '@/i18n/I18nProvider';
import { BottomNav } from './BottomNav';
import { PrivacyNotice } from './PrivacyNotice';
import { registerServiceWorker } from '@/pwa/register';

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    registerServiceWorker();
  }, []);
  return (
    <I18nProvider>
      <div className="mx-auto min-h-dvh max-w-md pb-24">{children}</div>
      <BottomNav />
      <PrivacyNotice />
    </I18nProvider>
  );
}
