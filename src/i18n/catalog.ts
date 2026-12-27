import type english from './en.json';

export const SUPPORTED_LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'de', 'fr'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export type MessageKey = keyof typeof english;
export type Dictionary = Record<MessageKey, string>;

export const LOCALE_LABELS: Record<Locale, string> = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
  de: 'Deutsch',
  fr: 'Français',
};

const localeSet = new Set<string>(SUPPORTED_LOCALES);

export function isLocale(value: string | null | undefined): value is Locale {
  return typeof value === 'string' && localeSet.has(value);
}

export function isChineseLocale(locale: Locale): boolean {
  return locale === 'zh-CN' || locale === 'zh-TW';
}

export function showsLocalizedComposer(locale: Locale): boolean {
  return locale === 'zh-CN' || locale === 'zh-TW' || locale === 'ja' || locale === 'ko';
}

function parseAcceptLanguage(header: string): string[] {
  return header
    .split(',')
    .map((part, order) => {
      const [tagPart, ...params] = part.split(';');
      const tag = tagPart?.trim() ?? '';
      let q = 1;
      for (const param of params) {
        const match = /^q\s*=\s*([0-9.]+)$/i.exec(param.trim());
        if (match) {
          const parsed = Number(match[1]);
          if (Number.isFinite(parsed)) q = parsed;
        }
      }
      return { tag, q, order };
    })
    .filter((entry) => entry.tag && entry.q > 0)
    .sort((a, b) => b.q - a.q || a.order - b.order)
    .map((entry) => entry.tag);
}

export function resolveLocale(
  candidates: readonly string[] | string | null | undefined,
  fallback: Locale = 'en',
): Locale {
  const tags = typeof candidates === 'string' ? parseAcceptLanguage(candidates) : (candidates ?? []);
  for (const tag of tags) {
    const norm = tag.trim().toLowerCase().replace(/_/g, '-');
    if (!norm) continue;
    if (norm === 'zh-tw' || norm === 'zh-hk' || norm === 'zh-mo' || norm.startsWith('zh-hant')) return 'zh-TW';
    if (norm === 'zh' || norm.startsWith('zh-')) return 'zh-CN';
    if (norm === 'ja' || norm.startsWith('ja-')) return 'ja';
    if (norm === 'ko' || norm.startsWith('ko-')) return 'ko';
    if (norm === 'de' || norm.startsWith('de-')) return 'de';
    if (norm === 'fr' || norm.startsWith('fr-')) return 'fr';
    if (norm === 'en' || norm.startsWith('en-')) return 'en';
  }
  return fallback;
}

const dictionaries: Partial<Record<Locale, Partial<Dictionary>>> = {};

export function registerLocale(locale: Locale, dict: Partial<Dictionary>) {
  dictionaries[locale] = dict;
}

export function hasLocaleDictionary(locale: Locale): boolean {
  return locale === 'zh-CN' || Boolean(dictionaries[locale]);
}

const ZH_CN_OVERRIDES: Partial<Record<MessageKey, string>> = {
  '体裁：夜曲': '夜曲',
  '手部：左手': '左手',
  '手部：右手': '右手',
};

export function formatMessage(locale: Locale, key: MessageKey, ...values: (string | number)[]): string {
  const template = locale === 'zh-CN'
    ? (ZH_CN_OVERRIDES[key] ?? key)
    : (dictionaries[locale]?.[key] ?? dictionaries.en?.[key] ?? key);
  return template.replace(/\{(\d+)\}/g, (_, index: string) => {
    const value = values[Number(index)];
    return String(value);
  });
}
