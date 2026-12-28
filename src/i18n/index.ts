import { create } from 'zustand';
import {
  formatMessage,
  hasLocaleDictionary,
  isChineseLocale,
  isLocale,
  LOCALE_LABELS,
  registerLocale,
  resolveLocale,
  showsLocalizedComposer,
  SUPPORTED_LOCALES,
  type Dictionary,
  type Locale,
  type MessageKey,
} from './catalog';

export {
  isChineseLocale,
  isLocale,
  LOCALE_LABELS,
  resolveLocale,
  showsLocalizedComposer,
  SUPPORTED_LOCALES,
  type Locale,
  type MessageKey,
};

const preference = 'pianora.locale';

function readPreference(): Locale {
  try {
    const saved = localStorage.getItem(preference);
    if (isLocale(saved)) return saved;
  } catch {
    /* Storage may be disabled. */
  }
  try {
    const langs =
      typeof navigator !== 'undefined'
        ? navigator.languages?.length
          ? navigator.languages
          : [navigator.language]
        : undefined;
    return resolveLocale(langs, 'en');
  } catch {
    return 'en';
  }
}

const loaders: Partial<Record<Locale, () => Promise<{ default: Partial<Dictionary> }>>> = {
  en: () => import('virtual:i18n-locale/en'),
  'zh-TW': () => import('virtual:i18n-locale/zh-TW'),
  ja: () => import('virtual:i18n-locale/ja'),
  ko: () => import('virtual:i18n-locale/ko'),
  de: () => import('virtual:i18n-locale/de'),
  fr: () => import('virtual:i18n-locale/fr'),
};

const inflight = new Map<Locale, Promise<void>>();

export function loadLocale(locale: Locale): Promise<void> {
  if (hasLocaleDictionary(locale)) return Promise.resolve();
  const load = loaders[locale];
  if (!load) return Promise.resolve();
  let pending = inflight.get(locale);
  if (!pending) {
    pending = load()
      .then((mod) => {
        registerLocale(locale, mod.default);
      })
      .catch(() => {
        /* Keep English fallback if offline and dictionary was never cached. */
      })
      .finally(() => {
        inflight.delete(locale);
      });
    inflight.set(locale, pending);
  }
  return pending;
}

export const useLocale = create<Locale>(() => readPreference());
export const getLocale = useLocale.getState;

export async function initLocale(): Promise<Locale> {
  const initial = getLocale();
  await loadLocale(initial);
  return initial;
}

// Keep asynchronous status messages as formatters so a language switch also
// updates completed takes and progress already held in the studio store.
export type DisplayText = string | (() => string);
export const display = (text: DisplayText) => (typeof text === 'string' ? text : text());

export function t(key: MessageKey, ...values: (DisplayText | number)[]): string {
  return formatMessage(
    getLocale(),
    key,
    ...values.map((value) => (typeof value === 'function' ? value() : value)),
  );
}

export const message =
  (key: MessageKey, ...values: (DisplayText | number)[]): DisplayText =>
  () =>
    t(key, ...values);

let switchSerial = 0;

export function setLocale(next: Locale) {
  try {
    localStorage.setItem(preference, next);
  } catch {
    /* Storage may be disabled. */
  }
  const serial = ++switchSerial;
  if (hasLocaleDictionary(next)) {
    useLocale.setState(next, true);
    return;
  }
  void loadLocale(next).then(() => {
    if (serial === switchSerial) useLocale.setState(next, true);
  });
}

export class LocalizedError extends Error {
  readonly text: DisplayText;
  constructor(key: MessageKey, ...values: (DisplayText | number)[]) {
    super(t(key, ...values));
    this.text = message(key, ...values);
  }
}

export function errorText(error: unknown): DisplayText {
  if (error instanceof LocalizedError) return error.text;
  return error instanceof Error ? error.message : String(error);
}
