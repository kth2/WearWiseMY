'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/i18n/I18nProvider';
import { PROFILE_SECTIONS } from '@/features/profile/forms';
import { ONBOARDING_STEPS, completeOnboarding, setOnboardingStep } from '@/features/profile/repo';

/** Five skippable steps; progress is saved so the user can leave and resume (plan 1B). */
export default function OnboardingPage() {
  const { profile, ready } = useI18n();
  if (!ready || !profile) return null;
  return <Steps initialStep={profile.onboardingStep ?? 0} />;
}

function Steps({ initialStep }: { initialStep: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState(Math.min(initialStep, ONBOARDING_STEPS.length - 1));
  const total = ONBOARDING_STEPS.length;
  const id = ONBOARDING_STEPS[step]!;
  const { title, Form } = PROFILE_SECTIONS[id];
  const last = step === total - 1;

  async function next() {
    if (last) {
      await completeOnboarding();
      router.push('/');
      return;
    }
    await setOnboardingStep(step + 1);
    setStep(step + 1);
    window.scrollTo(0, 0);
  }

  return (
    <main className="px-5 pt-6">
      <div className="flex items-center justify-between">
        <p className="eyebrow">{t('onboarding.stepOf', { step: step + 1, total })}</p>
        <Link href="/" className="min-h-11 py-3 text-sm text-muted">
          {t('onboarding.later')}
        </Link>
      </div>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {ONBOARDING_STEPS.map((s, i) => (
          <span key={s} className={`h-1 flex-1 rounded ${i <= step ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>
      <h1 className="mt-4 font-serif text-3xl text-ink">{t(title)}</h1>
      {step > 0 ? (
        <button type="button" className="mt-1 min-h-11 text-sm text-muted" onClick={() => setStep(step - 1)}>
          ← {t('onboarding.back')}
        </button>
      ) : null}
      <div className="mt-4">
        <Form key={id} doneLabel={t(last ? 'onboarding.finish' : 'onboarding.next')} onDone={() => void next()} onSkip={() => void next()} />
      </div>
    </main>
  );
}
