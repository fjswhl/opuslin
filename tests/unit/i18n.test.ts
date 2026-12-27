import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  formatMessage,
  isChineseLocale,
  isLocale,
  LOCALE_LABELS,
  registerLocale,
  resolveLocale,
  showsLocalizedComposer,
  SUPPORTED_LOCALES,
  type Locale,
  type MessageKey,
} from '@/i18n/catalog';
import { display, errorText, LocalizedError, message, setLocale } from '@/i18n/index';

const enDict = JSON.parse(readFileSync(join(process.cwd(), 'src/i18n/en.json'), 'utf8')) as Record<
  string,
  string
>;

const localeFiles: Record<Exclude<Locale, 'zh-CN'>, Record<string, string>> = {
  en: enDict,
  'zh-TW': JSON.parse(readFileSync(join(process.cwd(), 'src/i18n/locales/zh-TW.json'), 'utf8')),
  ja: JSON.parse(readFileSync(join(process.cwd(), 'src/i18n/locales/ja.json'), 'utf8')),
  ko: JSON.parse(readFileSync(join(process.cwd(), 'src/i18n/locales/ko.json'), 'utf8')),
  de: JSON.parse(readFileSync(join(process.cwd(), 'src/i18n/locales/de.json'), 'utf8')),
  fr: JSON.parse(readFileSync(join(process.cwd(), 'src/i18n/locales/fr.json'), 'utf8')),
};

function placeholdersOf(template: string): string[] {
  return [...new Set([...template.matchAll(/\{(\d+)\}/g)].map((m) => m[1]))].sort();
}

describe('i18n catalog and negotiation', () => {
  it('validates supported locale metadata and helper predicates', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(isLocale(locale)).toBe(true);
      expect(LOCALE_LABELS[locale].length).toBeGreaterThan(0);
    }
    expect(isLocale('es')).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale(undefined)).toBe(false);

    expect(isChineseLocale('zh-CN')).toBe(true);
    expect(isChineseLocale('zh-TW')).toBe(true);
    expect(isChineseLocale('ja')).toBe(false);

    expect(showsLocalizedComposer('zh-CN')).toBe(true);
    expect(showsLocalizedComposer('ja')).toBe(true);
    expect(showsLocalizedComposer('ko')).toBe(true);
    expect(showsLocalizedComposer('en')).toBe(false);
    expect(showsLocalizedComposer('de')).toBe(false);
  });

  it('negotiates Accept-Language headers with quality weights and script variants', () => {
    expect(resolveLocale('fr-CA;q=0.7, ja-JP;q=0.9, en;q=0.8')).toBe('ja');
    expect(resolveLocale('zh-HK, en;q=0.8')).toBe('zh-TW');
    expect(resolveLocale('zh-Hant-SG;q=0.9, zh-CN;q=0.5')).toBe('zh-TW');
    expect(resolveLocale('zh-MO')).toBe('zh-TW');
    expect(resolveLocale('zh-Hans-CN')).toBe('zh-CN');
    expect(resolveLocale('zh_CN')).toBe('zh-CN');
    expect(resolveLocale('de-AT;q=0.6, ko-KR;q=0.6')).toBe('de'); // preserves order on ties
    expect(resolveLocale('ja;q=0, en-GB;q=0.5')).toBe('en'); // q=0 excluded
    expect(resolveLocale('es-ES, pt-BR', 'zh-CN')).toBe('zh-CN');
    expect(resolveLocale(undefined, 'en')).toBe('en');
    expect(resolveLocale(['it-IT', 'fr-FR'])).toBe('fr');
  });

  it('interpolates positional arguments and supports reactive DisplayText / LocalizedError', () => {
    registerLocale('en', enDict as Partial<Record<MessageKey, string>>);
    const keyWithArg = Object.keys(enDict).find((k) => k.includes('{0}')) as MessageKey | undefined;
    expect(keyWithArg).toBeDefined();
    if (!keyWithArg) return;

    const zhResult = formatMessage('zh-CN', keyWithArg, 42);
    const enResult = formatMessage('en', keyWithArg, 42);
    expect(zhResult).toContain('42');
    expect(enResult).toContain('42');
    expect(zhResult).not.toContain('{0}');
    expect(enResult).not.toContain('{0}');

    setLocale('zh-CN');
    const reactive = message(keyWithArg, 7);
    expect(display(reactive)).toBe(formatMessage('zh-CN', keyWithArg, 7));

    setLocale('en');
    expect(display(reactive)).toBe(formatMessage('en', keyWithArg, 7));

    const err = new LocalizedError(keyWithArg, 9);
    expect(display(errorText(err))).toBe(formatMessage('en', keyWithArg, 9));
    expect(errorText(new Error('raw failure'))).toBe('raw failure');
    expect(errorText('plain')).toBe('plain');

    setLocale('zh-CN');
  });
});

describe('i18n locale dictionary contracts', () => {
  const canonicalKeys = Object.keys(enDict);

  it('has a substantial, non-empty canonical English dictionary', () => {
    expect(canonicalKeys.length).toBeGreaterThan(100);
    for (const [key, value] of Object.entries(enDict)) {
      expect(value.trim().length, `empty English translation for "${key}"`).toBeGreaterThan(0);
    }
  });

  for (const [locale, dict] of Object.entries(localeFiles)) {
    it(`maintains exact key parity and placeholder consistency for "${locale}"`, () => {
      const localeKeys = Object.keys(dict);
      const missing = canonicalKeys.filter((k) => !(k in dict));
      const extra = localeKeys.filter((k) => !(k in enDict));
      expect(missing, `${locale} missing keys`).toEqual([]);
      expect(extra, `${locale} extra/stale keys`).toEqual([]);

      const emptyValues: string[] = [];
      const placeholderMismatches: string[] = [];
      for (const key of canonicalKeys) {
        const value = dict[key];
        if (!value || !value.trim()) {
          emptyValues.push(key);
          continue;
        }
        const expectedPlaceholders = placeholdersOf(key);
        const actualPlaceholders = placeholdersOf(value);
        if (expectedPlaceholders.join(',') !== actualPlaceholders.join(',')) {
          placeholderMismatches.push(
            `"${key}": expected {${expectedPlaceholders.join(',')}}, got {${actualPlaceholders.join(',')}} in "${value}"`,
          );
        }
      }
      expect(emptyValues, `${locale} empty values`).toEqual([]);
      expect(placeholderMismatches, `${locale} placeholder mismatches`).toEqual([]);
    });
  }

  it('resolves dedicated plural nocturne genre key without altering singular song title', () => {
    for (const [locale, dict] of Object.entries(localeFiles)) {
      registerLocale(locale as Locale, dict as Partial<Record<MessageKey, string>>);
    }
    expect(formatMessage('zh-CN', '体裁：夜曲')).toBe('夜曲');
    expect(formatMessage('zh-TW', '体裁：夜曲')).toBe('夜曲');
    expect(formatMessage('en', '体裁：夜曲')).toBe('Nocturnes');
    expect(formatMessage('de', '体裁：夜曲')).toBe('Nocturnes');
    expect(formatMessage('fr', '体裁：夜曲')).toBe('Nocturnes');
    expect(formatMessage('ja', '体裁：夜曲')).toBe('ノクターン');
    expect(formatMessage('ko', '体裁：夜曲')).toBe('녹턴');

    // Singular song title key remains singular
    expect(formatMessage('en', '夜曲')).toBe('Nocturne');
    expect(formatMessage('de', '夜曲')).toBe('Nocturne');
    expect(formatMessage('fr', '夜曲')).toBe('Nocturne');
  });
});
