'use client';

import { useRouter } from 'next/navigation';
import { acknowledgePrivacy } from '@/db/profileStore';
import { useI18n } from '@/i18n/I18nProvider';
import { SECTION_PHOTOS, imageById } from '@/data/inspiration';
import { InspoImage } from '@/features/inspiration/InspoImage';

/** First launch: what the app does, and the privacy promise (spec §4.1 / §12). Guest mode, no sign-up. */
export function PrivacyNotice() {
  const { t, profile, ready } = useI18n();
  const router = useRouter();
  if (!ready || profile?.privacyAcknowledgedAt) return null;

  async function start() {
    await acknowledgePrivacy();
    if (!profile?.onboardingDone) router.push('/onboarding/');
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-card">
      <div role="dialog" aria-modal="true" aria-labelledby="privacy-title" className="mx-auto flex min-h-full max-w-md flex-col">
        <div className="grid min-h-72 flex-1 grid-cols-2 gap-1">
          {([SECTION_PHOTOS.women, SECTION_PHOTOS.men] as const).map((id) => (
            <div key={id} className="relative overflow-hidden">
              <InspoImage image={imageById(id)} alt="" eager className="absolute inset-0 h-full w-full object-cover object-[50%_20%]" />
            </div>
          ))}
        </div>
        <div className="px-6 pt-6 pb-8">
          <p className="text-sm font-semibold text-accent">{t('app.name')}</p>
          <h2 id="privacy-title" className="mt-1 font-display text-[2rem] leading-tight text-ink">{t('welcome.title')}</h2>
          <p className="mt-3 leading-relaxed text-ink">{t('welcome.body')}</p>
          <button type="button" onClick={() => void start()} className="btn-primary mt-6 w-full">
            {t('welcome.start')}
          </button>
          <p className="mt-4 text-xs leading-relaxed text-muted">{t('welcome.privacy')}</p>
        </div>
      </div>
    </div>
  );
}
