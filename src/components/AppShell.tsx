'use client';

import type { ReactNode } from 'react';
import { I18nProvider } from '@/i18n/I18nProvider';
import { BottomNav } from './BottomNav';
import { PrivacyNotice } from './PrivacyNotice';
import { UpdateBar } from './UpdateBar';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      <div className="mx-auto min-h-dvh max-w-md pb-24">{children}</div>
      <BottomNav />
      <UpdateBar />
      <PrivacyNotice />
    </I18nProvider>
  );
}
