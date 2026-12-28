export const TRANSLATED_LOCALES = ['en', 'zh-TW', 'ja', 'ko', 'de', 'fr'] as const;
export type TranslatedLocale = (typeof TRANSLATED_LOCALES)[number];
export type LocaleTranslations = Record<TranslatedLocale, string>;

export function defineMessages<const T extends Record<string, LocaleTranslations>>(messages: T): T {
  return messages;
}
