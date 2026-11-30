'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  Locale,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  LANGUAGE_STORAGE_KEY,
  TranslationParams,
  TranslationDict,
} from './types';
import { en } from './locales/en';
import { am } from './locales/am';

const dictionaries: Record<Locale, TranslationDict> = {
  en: en as unknown as TranslationDict,
  am: am as unknown as TranslationDict,
};

function getNestedValue(dict: TranslationDict, path: string): string | undefined {
  const parts = path.split('.');
  let current: string | TranslationDict | undefined = dict;
  for (const part of parts) {
    if (current === undefined || current === null || typeof current === 'string') {
      return undefined;
    }
    current = current[part];
  }
  return typeof current === 'string' ? current : undefined;
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    return Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match;
  });
}

export function getStoredLanguage(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored && SUPPORTED_LOCALES.includes(stored as Locale)) {
      return stored as Locale;
    }
    const cookieMatch = document.cookie.match(new RegExp(`(?:^|; )${LANGUAGE_STORAGE_KEY}=([^;]*)`));
    if (cookieMatch) {
      const cookieVal = decodeURIComponent(cookieMatch[1]);
      if (SUPPORTED_LOCALES.includes(cookieVal as Locale)) {
        return cookieVal as Locale;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_LOCALE;
}

export function persistLanguage(locale: Locale): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
    document.cookie = `${LANGUAGE_STORAGE_KEY}=${locale}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
    document.documentElement.lang = locale;
  } catch {
    // Ignore storage access errors
  }
}

export function translate(locale: Locale, key: string, params?: TranslationParams): string {
  const value =
    getNestedValue(dictionaries[locale], key) ??
    getNestedValue(dictionaries[DEFAULT_LOCALE], key);
  if (value === undefined) {
    return key;
  }
  return interpolate(value, params);
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: string, params?: TranslationParams) => string;
  isAmharic: boolean;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  toggleLocale: () => {},
  t: (key: string, params?: TranslationParams) => translate(DEFAULT_LOCALE, key, params),
  isAmharic: false,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const stored = getStoredLanguage();
    setLocaleState(stored);
    document.documentElement.lang = stored;
  }, []);

  const setLocale = useCallback((nextLocale: Locale) => {
    if (!SUPPORTED_LOCALES.includes(nextLocale)) return;
    setLocaleState(nextLocale);
    persistLanguage(nextLocale);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === 'en' ? 'am' : 'en';
      persistLanguage(next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: string, params?: TranslationParams) => translate(locale, key, params),
    [locale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t,
      isAmharic: locale === 'am',
    }),
    [locale, setLocale, toggleLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation() {
  return useContext(I18nContext);
}

export type { Locale, TranslationParams };

