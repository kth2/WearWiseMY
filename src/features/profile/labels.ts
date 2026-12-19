import type { MessageKey } from '@/i18n';

/** Builds the dictionary key for a profile option. Keys are checked by tests/unit/profileOptions.test.ts. */
export const labelKey = (...parts: string[]) => parts.join('.') as MessageKey;
