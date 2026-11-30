export type Locale = 'en' | 'am';

export const DEFAULT_LOCALE: Locale = 'en';
export const SUPPORTED_LOCALES: Locale[] = ['en', 'am'];
export const LANGUAGE_STORAGE_KEY = 'pharmacare_language';

export type TranslationParams = Record<string, string | number>;

export type TranslationDict = {
  [key: string]: string | TranslationDict;
};

