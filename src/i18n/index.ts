import zh from './zh.json';
import en from './en.json';
import ms from './ms.json';
import type { Language } from '@/db/types';

export type MessageKey = keyof typeof zh;
type Dictionary = Record<MessageKey, string>;

/** Malay is reserved: until it has content, missing keys fall back to English. */
export const dictionaries: Record<Language, Partial<Dictionary>> = {
  zh: zh as Dictionary,
  en: en as Dictionary,
  ms: ms as Partial<Dictionary>,
};

export const SUPPORTED_LANGUAGES: Language[] = ['zh', 'en'];

export function translate(lang: Language, key: MessageKey, vars?: Record<string, string | number>): string {
  const text = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}

export function detectLanguage(navigatorLanguage: string | undefined): Language {
  return navigatorLanguage?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}
