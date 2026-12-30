'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { registerServiceWorker } from '@/pwa/register';

/** Says that a new version is ready, instead of asking people to close and reopen the app. */
export function UpdateBar() {
  const { t } = useI18n();
  const pathname = usePathname() ?? '/';
  const [apply, setApply] = useState<(() => void) | null>(null);
  useEffect(() => registerServiceWorker((fn) => setApply(() => fn)), []);
  // The first-run questions have their own bar at the bottom.
  if (!apply || pathname.startsWith('/onboarding')) return null;
  return (
    <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 px-4" role="status" data-testid="update-bar">
      <div className="mx-auto flex max-w-sm items-center gap-1 rounded-2xl bg-ink py-2 pr-2 pl-4 text-sm text-white shadow-lg">
        <span className="flex-1">{t('update.ready')}</span>
        <button type="button" className="min-h-11 px-3 text-white/80" onClick={() => setApply(null)}>
          {t('update.later')}
        </button>
        <button type="button" className="min-h-11 rounded-full bg-white px-4 font-semibold text-ink" onClick={apply} data-testid="update-now">
          {t('update.now')}
        </button>
      </div>
    </div>
  );
}
