'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { getDb } from '@/db/schema';
import { ensureProfile, setLanguage as saveLanguage, setUnits as saveUnits } from '@/db/profileStore';
import type { Language, Profile, Units } from '@/db/types';
import { detectLanguage, translate, type MessageKey } from './index';

interface I18nValue {
  lang: Language;
  units: Units;
  profile: Profile | undefined;
  ready: boolean;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  setLanguage: (lang: Language) => Promise<void>;
  setUnits: (units: Units) => Promise<void>;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const profile = useLiveQuery(() => getDb().profile.get('me'), []);

  useEffect(() => {
    // First launch: create the guest profile in the browser's language (zh if Chinese, else en).
    void ensureProfile(detectLanguage(navigator.language));
  }, []);

  const lang: Language = profile?.language ?? 'zh';
  const units = profile?.units ?? 'cm';

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  }, [lang]);

  const t = useCallback((key: MessageKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);

  const value = useMemo<I18nValue>(
    () => ({ lang, units, profile, ready: profile !== undefined, t, setLanguage: saveLanguage, setUnits: saveUnits }),
    [lang, units, profile, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}
