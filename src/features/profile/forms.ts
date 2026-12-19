import type { ComponentType } from 'react';
import type { MessageKey } from '@/i18n';
import { AgeForm } from './AgeForm';
import { BodyHairForm } from './BodyHairForm';
import { FitForm } from './FitForm';
import { MeasurementsForm } from './MeasurementsForm';
import { OccasionBudgetForm } from './OccasionBudgetForm';
import { StyleColourForm } from './StyleColourForm';
import type { FormProps } from './ui';

export type ProfileSectionId = 'age' | 'measurements' | 'fit' | 'style' | 'occasions' | 'body';

export const PROFILE_SECTIONS: Record<ProfileSectionId, { title: MessageKey; Form: ComponentType<FormProps> }> = {
  age: { title: 'profile.section.age', Form: AgeForm },
  measurements: { title: 'profile.section.measurements', Form: MeasurementsForm },
  fit: { title: 'profile.section.fit', Form: FitForm },
  style: { title: 'profile.section.style', Form: StyleColourForm },
  occasions: { title: 'profile.section.occasions', Form: OccasionBudgetForm },
  body: { title: 'profile.section.bodyHair', Form: BodyHairForm },
};
