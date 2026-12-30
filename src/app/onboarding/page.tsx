'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/i18n/I18nProvider';
import type { MessageKey } from '@/i18n';
import type { Section } from '@/db/types';
import { SECTION_PHOTOS, STYLE_PHOTOS, imageById } from '@/data/inspiration';
import { OCCASIONS, STYLES } from '@/data/profileOptions';
import { InspoImage } from '@/features/inspiration/InspoImage';
import { labelKey } from '@/features/profile/labels';
import { ONBOARDING_STEPS, completeOnboarding, getOccasions, getStyles, setBudget, setOccasions, setOnboardingStep, setSection, setStyles } from '@/features/profile/repo';
import { Chip } from '@/features/profile/ui';

/** Three quick questions answered by tapping pictures. Everything else is asked later, where it helps. */
export default function OnboardingPage() {
  const { profile, ready } = useI18n();
  const saved = useLiveQuery(async () => ({ styles: await getStyles(), occasions: await getOccasions() }), []);
  if (!ready || !profile || !saved) return null;
  return <Steps initialStep={profile.onboardingStep ?? 0} initialStyles={saved.styles} initialOccasions={saved.occasions} />;
}

const BUDGETS: { id: string; min?: number; max?: number }[] = [
  { id: 'under50', max: 50 },
  { id: '50to100', min: 50, max: 100 },
  { id: '100to200', min: 100, max: 200 },
  { id: 'over200', min: 200 },
];

function Steps({ initialStep, initialStyles, initialOccasions }: { initialStep: number; initialStyles: string[]; initialOccasions: string[] }) {
  const { t, profile } = useI18n();
  const router = useRouter();
  const total = ONBOARDING_STEPS.length;
  const [step, setStep] = useState(Math.min(initialStep, total - 1));
  const [section, setLocalSection] = useState<Section | null>(profile && profile.section !== 'any' ? profile.section : null);
  const [styles, setLocalStyles] = useState(initialStyles);
  const [occasions, setLocalOccasions] = useState(initialOccasions);
  const savedBudget = BUDGETS.find((b) => b.min === profile?.budgetMinRm && b.max === profile?.budgetMaxRm)?.id ?? null;
  const [budget, setLocalBudget] = useState<string | null>(savedBudget);

  async function go(to: number) {
    await setOnboardingStep(to);
    setStep(to);
    window.scrollTo(0, 0);
  }
  async function chooseSection(s: Section) {
    setLocalSection(s);
    await setSection(s);
    await go(1);
  }
  async function saveLooks() {
    await setStyles(styles);
    await go(2);
  }
  async function finish() {
    await setOccasions(occasions);
    const b = BUDGETS.find((x) => x.id === budget);
    if (budget !== savedBudget) await setBudget({ minRm: b?.min, maxRm: b?.max, totalRm: profile?.totalBudgetRm });
    await completeOnboarding();
    router.push('/');
  }
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const titles: MessageKey[] = ['welcome.section', 'welcome.looks', 'welcome.occasions'];
  const hints: MessageKey[] = ['welcome.sectionHint', 'welcome.looksHint', 'welcome.occasionsHint'];

  return (
    <main className="flex min-h-dvh flex-col px-5 pt-4">
      <div className="flex items-center justify-between">
        {step > 0 ? (
          <button type="button" className="-ml-2 min-h-11 px-2 text-sm text-muted" onClick={() => void go(step - 1)}>
            {t('onboarding.back')}
          </button>
        ) : (
          <span />
        )}
        <Link href="/" className="-mr-2 min-h-11 px-2 py-3 text-sm text-muted">
          {t('onboarding.later')}
        </Link>
      </div>
      <div className="mt-1 flex gap-1.5" role="img" aria-label={t('onboarding.stepOf', { step: step + 1, total })}>
        {ONBOARDING_STEPS.map((s, i) => (
          <span key={s} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>
      <h1 className="mt-6 font-display text-[1.75rem] leading-tight text-ink">{t(titles[step]!)}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t(hints[step]!)}</p>

      {step === 0 ? (
        <div className="mt-5 grid grid-cols-2 gap-3 pb-8" data-testid="section-choice">
          {(['womenswear', 'menswear'] as const).map((s) => (
            <PhotoChoice
              key={s}
              photo={s === 'womenswear' ? SECTION_PHOTOS.women : SECTION_PHOTOS.men}
              label={t(labelKey('section', s))}
              pressed={section === s}
              onClick={() => void chooseSection(s)}
              tall
            />
          ))}
          <button type="button" aria-pressed={profile?.section === 'any' && initialStep > 0} onClick={() => void chooseSection('any')} className="btn-secondary col-span-2">
            {t('section.any')}
          </button>
        </div>
      ) : null}

      {step === 1 ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 pb-28" data-testid="look-choice">
          {STYLES.map((s, i) => {
            const side = section === 'menswear' ? 'men' : section === 'womenswear' ? 'women' : i % 2 ? 'men' : 'women';
            return (
              <li key={s}>
                <PhotoChoice photo={STYLE_PHOTOS[s]![side]} label={t(labelKey('style', s))} pressed={styles.includes(s)} onClick={() => setLocalStyles(toggle(styles, s))} />
              </li>
            );
          })}
        </ul>
      ) : null}

      {step === 2 ? (
        <div className="pb-28">
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t('welcome.occasions')}>
            {OCCASIONS.map((o) => (
              <Chip key={o} pressed={occasions.includes(o)} onClick={() => setLocalOccasions(toggle(occasions, o))}>
                {t(labelKey('occasion', o))}
              </Chip>
            ))}
          </div>
          <h2 className="mt-9 font-display text-lg text-ink">{t('welcome.budget')}</h2>
          <p className="mt-1 text-sm text-muted">{t('welcome.budgetHint')}</p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t('welcome.budget')} data-testid="budget-choice">
            {BUDGETS.map((b) => (
              <Chip key={b.id} pressed={budget === b.id} onClick={() => setLocalBudget(budget === b.id ? null : b.id)}>
                {t(`welcome.budget.${b.id}` as MessageKey)}
              </Chip>
            ))}
          </div>
        </div>
      ) : null}

      {step > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card/95 px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur">
          <button type="button" className="btn-primary mx-auto block w-full max-w-md" onClick={() => void (step === 1 ? saveLooks() : finish())} data-testid="onboarding-next">
            {step === 2 ? t('welcome.finish') : styles.length ? t('welcome.looksNext', { n: styles.length }) : t('welcome.skipStep')}
          </button>
        </div>
      ) : null}
    </main>
  );
}

function PhotoChoice({ photo, label, pressed, onClick, tall }: { photo: string; label: string; pressed: boolean; onClick: () => void; tall?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`relative block w-full overflow-hidden rounded-2xl bg-soft text-left transition-transform active:scale-[0.98] ${tall ? 'aspect-[3/5]' : 'aspect-[4/5]'} ${pressed ? 'ring-3 ring-accent ring-offset-2 ring-offset-paper' : ''}`}
    >
      <InspoImage image={imageById(photo)} alt="" eager small className="h-full w-full object-cover" />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pt-10 pb-3 font-display text-lg text-white">{label}</span>
      {pressed ? (
        <span aria-hidden="true" className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      ) : null}
    </button>
  );
}
