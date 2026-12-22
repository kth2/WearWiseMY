'use client';

import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '@/components/PageHeader';
import { useI18n } from '@/i18n/I18nProvider';
import { ageBand, currentAge, manualAgeNeedsUpdate } from '@/engine/age';
import { fromCm } from '@/engine/units';
import { BODY_GROUPS, DEFAULT_NEUTRALS, FIT_CATEGORIES, HAIR_GROUPS, MEASUREMENTS } from '@/data/profileOptions';
import { getColours, getFits, getOccasions, getStyles, latestMeasurements } from '@/features/profile/repo';
import { labelKey } from '@/features/profile/labels';
import type { ProfileSectionId } from '@/features/profile/forms';
import type { ReactNode } from 'react';

function Card({ id, title, children }: { id: ProfileSectionId; title: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <section className="rounded-2xl bg-card p-4" data-testid={`profile-${id}`}>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg text-ink">{title}</h2>
        <Link href={`/me/profile/${id}/`} className="min-h-11 px-2 py-3 text-sm text-accent">
          {t('profile.edit')}
        </Link>
      </div>
      <div className="text-sm text-muted">{children}</div>
    </section>
  );
}

export default function ProfilePage() {
  const { t, profile, units } = useI18n();
  const data = useLiveQuery(
    async () => ({ latest: await latestMeasurements(), fits: await getFits(), styles: await getStyles(), colours: await getColours(), occasions: await getOccasions() }),
    [],
  );
  if (!profile || !data) return null;

  const age = currentAge(profile);
  const band = age === null ? null : ageBand(age);
  const colourNames = (type: string) =>
    Object.entries(data.colours).filter(([, v]) => v === type).map(([c]) => t(labelKey('colour', c))).join(t('common.listSep')) || '—';
  const chosen = (groups: { id: string }[], values?: Record<string, string[]>) =>
    groups.reduce((n, g) => n + (values?.[g.id]?.length ? 1 : 0), 0);

  const bodyHair = chosen(BODY_GROUPS, profile.body) + chosen(HAIR_GROUPS, profile.hair);
  const fits = new Set(FIT_CATEGORIES.map((c) => data.fits[c]));

  return (
    <main>
      <PageHeader title={t('profile.title')} backHref="/me/" />
      <div className="space-y-3 px-5 pb-8">
        <Card id="age" title={t('profile.section.age')}>
          <p className="text-ink" data-testid="section-value">{t(labelKey('section', profile.section))}</p>
          {age !== null && band ? (
            <>
              <p className="text-ink" data-testid="age-value">{t('profile.ageValue', { age, band })}</p>
              <p>{profile.dateOfBirth ? t('profile.ageFromDob', { dob: profile.dateOfBirth }) : t('profile.ageManual')}</p>
              {manualAgeNeedsUpdate(profile) ? <p className="mt-1 text-accent">{t('profile.ageStale')}</p> : null}
            </>
          ) : (
            <p>{t('profile.ageNone')}</p>
          )}
        </Card>

        <Card id="measurements" title={t('profile.section.measurements')}>
          <ul className="grid grid-cols-2 gap-x-3">
            {MEASUREMENTS.map((spec) => {
              const m = data.latest[spec.type];
              const unit = t(spec.kind === 'weight' ? 'unit.kg' : units === 'in' ? 'unit.in' : 'unit.cm');
              return (
                <li key={spec.type} className="flex justify-between border-b border-line py-1" data-testid={`latest-${spec.type}`}>
                  <span>{t(labelKey('measure', spec.type))}</span>
                  <span className="text-ink">{m ? `${spec.kind === 'weight' ? m.value : fromCm(m.value, units)} ${unit}` : spec.need === 'required' ? t('profile.notSet') : '—'}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card id="fit" title={t('profile.section.fit')}>
          <p>{fits.size === 1 ? t('profile.fitAll', { fit: t(labelKey('fit', [...fits][0]!)) }) : FIT_CATEGORIES.map((c) => `${t(labelKey('fitCat', c))} ${t(labelKey('fit', data.fits[c]))}`).join(' · ')}</p>
        </Card>

        <Card id="style" title={t('profile.section.style')}>
          <p className="text-ink">{data.styles.length ? data.styles.map((s) => t(labelKey('style', s))).join(' › ') : t('profile.notSet')}</p>
          <p className="mt-1">
            {Object.keys(data.colours).length
              ? t('profile.coloursSummary', { like: colourNames('like'), dislike: colourNames('dislike'), explore: colourNames('explore') })
              : t('common.labelValue', { label: t('profile.defaultNeutrals'), value: DEFAULT_NEUTRALS.map((c) => t(labelKey('colour', c))).join(t('common.listSep')) })}
          </p>
        </Card>

        <Card id="occasions" title={t('profile.section.occasions')}>
          <p className="text-ink">{data.occasions.length ? data.occasions.map((o) => t(labelKey('occasion', o))).join(t('common.listSep')) : t('profile.notSet')}</p>
          {profile.budgetMinRm !== undefined || profile.budgetMaxRm !== undefined ? (
            <p>{t('profile.budgetRange', { min: profile.budgetMinRm ?? 0, max: profile.budgetMaxRm ?? '…' })}</p>
          ) : null}
          {profile.totalBudgetRm !== undefined ? <p>{t('profile.budgetTotal', { total: profile.totalBudgetRm })}</p> : null}
        </Card>

        <Card id="body" title={t('profile.section.bodyHair')}>
          <p>{bodyHair ? t('profile.chosenCount', { count: bodyHair }) : t('profile.bodyNone')}</p>
        </Card>
      </div>
    </main>
  );
}
