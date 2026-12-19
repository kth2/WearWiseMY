import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { withBase } from '@/lib/basePath';
import './globals.css';

export const metadata: Metadata = {
  title: 'WearWise MY',
  description: 'Personal style and shopping assistant for Malaysia. Data stays on your phone.',
  manifest: withBase('/manifest.webmanifest'),
  icons: { icon: withBase('/icons/icon-192.png'), apple: withBase('/icons/icon-192.png') },
  appleWebApp: { capable: true, title: 'WearWise MY', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: '#f5f1ea',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hans">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
