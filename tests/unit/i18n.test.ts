import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import enDict from 'virtual:i18n-locale/en';
import zhTwDict from 'virtual:i18n-locale/zh-TW';
import jaDict from 'virtual:i18n-locale/ja';
import koDict from 'virtual:i18n-locale/ko';
import deDict from 'virtual:i18n-locale/de';
import frDict from 'virtual:i18n-locale/fr';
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

type TranslatedLocale = Exclude<Locale, 'zh-CN'>;

interface LoadedMessageFile {
  file: string;
  domain: string;
  entries: Record<string, Record<string, string>>;
}

interface MessageValidationResult {
  ok: boolean;
  errors: string[];
  fileCount: number;
  keyCount: number;
}

interface I18nLoaderModule {
  compareKeys: (a: string, b: string) => number;
  loadAllLocaleDictionaries: () => Record<TranslatedLocale, Record<string, string>>;
  loadMessageFiles: () => LoadedMessageFile[];
  validateMessages: () => MessageValidationResult;
}

const TRANSLATED_LOCALES: readonly TranslatedLocale[] = ['en', 'zh-TW', 'ja', 'ko', 'de', 'fr'];

const virtualLocaleDicts: Record<TranslatedLocale, Record<string, string>> = {
  en: enDict,
  'zh-TW': zhTwDict,
  ja: jaDict,
  ko: koDict,
  de: deDict,
  fr: frDict,
};

async function importI18nLoader(): Promise<I18nLoaderModule> {
  const loaderUrl = pathToFileURL(join(process.cwd(), 'scripts/i18n-loader.mjs')).href;
  return (await import(/* @vite-ignore */ loaderUrl)) as I18nLoaderModule;
}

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

  for (const [locale, dict] of Object.entries(virtualLocaleDicts)) {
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
    for (const [locale, dict] of Object.entries(virtualLocaleDicts)) {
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

describe('i18n domain-split Route A architecture contracts', () => {
  let loader: I18nLoaderModule;

  beforeAll(async () => {
    loader = await importI18nLoader();
  });

  it('passes validateMessages() across all domain files with zero errors', () => {
    const result = loader.validateMessages();
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.fileCount).toBeGreaterThan(1);
    expect(result.keyCount).toBeGreaterThan(100);
    expect(result.keyCount).toBe(Object.keys(enDict).length);
  });

  it('splits messages into multiple sorted domain files with zero duplicate keys and no legacy JSON files', () => {
    expect(existsSync(join(process.cwd(), 'src/i18n/messages'))).toBe(true);

    expect(loader.compareKeys('a', 'b')).toBe(-1);
    expect(loader.compareKeys('b', 'a')).toBe(1);
    expect(loader.compareKeys('a', 'a')).toBe(0);

    const files = loader.loadMessageFiles();
    expect(files.length).toBeGreaterThan(1);

    const seen = new Map<string, string>();
    const duplicates: string[] = [];
    for (const file of files) {
      expect(file.domain.trim().length, `missing domain name for ${file.file}`).toBeGreaterThan(0);
      const keys = Object.keys(file.entries);
      expect(keys.length, `domain file ${file.file} should not be empty`).toBeGreaterThan(0);

      const sorted = [...keys].sort(loader.compareKeys);
      expect(keys, `keys in ${file.file} must stay sorted in codepoint order`).toEqual(sorted);

      for (const key of keys) {
        const prior = seen.get(key);
        if (prior) {
          duplicates.push(`"${key}" duplicated across ${prior} and ${file.file}`);
        } else {
          seen.set(key, file.file);
        }
      }
    }

    expect(duplicates).toEqual([]);
    expect(seen.size).toBe(Object.keys(enDict).length);

    // Legacy monolithic JSON files must remain deleted so copy lives only in src/i18n/messages/*.ts
    expect(existsSync(join(process.cwd(), 'src/i18n/en.json'))).toBe(false);
    expect(existsSync(join(process.cwd(), 'src/i18n/locales'))).toBe(false);
  });

  it('keeps virtual:i18n-locale/* modules identical to loadAllLocaleDictionaries()', () => {
    const loaded = loader.loadAllLocaleDictionaries();
    expect(Object.keys(loaded).sort()).toEqual([...TRANSLATED_LOCALES].sort());
    for (const locale of TRANSLATED_LOCALES) {
      expect(virtualLocaleDicts[locale]).toEqual(loaded[locale]);
    }
  });

  it('loads every supported locale lazily via virtual:i18n-locale/* modules', async () => {
    vi.resetModules();
    const freshCatalog = await import('@/i18n/catalog');
    const freshI18n = await import('@/i18n/index');

    try {
      expect(freshCatalog.hasLocaleDictionary('zh-CN')).toBe(true);
      await expect(freshI18n.loadLocale('zh-CN')).resolves.toBeUndefined();

      for (const locale of TRANSLATED_LOCALES) {
        expect(freshCatalog.hasLocaleDictionary(locale)).toBe(false);
        await freshI18n.loadLocale(locale);
        expect(freshCatalog.hasLocaleDictionary(locale)).toBe(true);
        expect(freshCatalog.formatMessage(locale, '体裁：夜曲')).toBe(
          virtualLocaleDicts[locale]['体裁：夜曲'],
        );
        expect(freshCatalog.formatMessage(locale, '夜曲')).toBe(
          virtualLocaleDicts[locale]['夜曲'],
        );
      }
    } finally {
      freshI18n.setLocale('zh-CN');
    }
  });
});
