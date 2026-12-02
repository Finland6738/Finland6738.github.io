export const LOCALES = ['en', 'it', 'de', 'es', 'fr', 'pt', 'zh', 'ko', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

interface LocaleMeta {
  /** Name of the language in that language, shown in the switcher. */
  name: string;
  /** Value for <html lang>. */
  htmlLang: string;
  /** Open Graph locale. */
  og: string;
  /** Locale passed to Intl formatters. */
  intl: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { name: 'English', htmlLang: 'en', og: 'en_US', intl: 'en-GB' },
  it: { name: 'Italiano', htmlLang: 'it', og: 'it_IT', intl: 'it-IT' },
  de: { name: 'Deutsch', htmlLang: 'de', og: 'de_DE', intl: 'de-DE' },
  es: { name: 'Español', htmlLang: 'es', og: 'es_ES', intl: 'es-ES' },
  fr: { name: 'Français', htmlLang: 'fr', og: 'fr_FR', intl: 'fr-FR' },
  pt: { name: 'Português', htmlLang: 'pt-BR', og: 'pt_BR', intl: 'pt-BR' },
  zh: { name: '简体中文', htmlLang: 'zh-Hans', og: 'zh_CN', intl: 'zh-CN' },
  ko: { name: '한국어', htmlLang: 'ko', og: 'ko_KR', intl: 'ko-KR' },
  ja: { name: '日本語', htmlLang: 'ja', og: 'ja_JP', intl: 'ja-JP' },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}
