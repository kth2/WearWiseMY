'use client';

import { useRouter } from 'next/navigation';
import { acknowledgePrivacy } from '@/db/profileStore';
import { useI18n } from '@/i18n/I18nProvider';

/** First-launch notice (spec §4.1 / §12). Shown until acknowledged; guest mode, no sign-up. Then starts onboarding. */
export function PrivacyNotice() {
  const { t, profile, ready } = useI18n();
  const router = useRouter();
  if (!ready || profile?.privacyAcknowledgedAt) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 sm:items-center">
      <div role="dialog" aria-modal="true" aria-labelledby="privacy-title" className="w-full max-w-md rounded-t-2xl bg-card p-6 shadow-xl sm:rounded-2xl">
        <p className="eyebrow">{t('app.name')}</p>
        <h2 id="privacy-title" className="mt-1 font-serif text-2xl text-ink">{t('privacy.title')}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t('privacy.body')}</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>{t('privacy.guest')}</li>
          <li>{t('privacy.adult')}</li>
          <li>{t('privacy.noAnalytics')}</li>
        </ul>
        <button type="button" onClick={() => void acknowledgePrivacy().then(() => {
            if (!profile?.onboardingDone) router.push('/onboarding/');
          })} className="btn-primary mt-5 w-full">
          {t('privacy.start')}
        </button>
      </div>
    </div>
  );
}
