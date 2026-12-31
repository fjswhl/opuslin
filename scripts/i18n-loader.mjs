import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';

export const TRANSLATED_LOCALES = ['en', 'zh-TW', 'ja', 'ko', 'de', 'fr'];
export const MESSAGES_DIR = 'src/i18n/messages';
export const GENERATED_KEYS_PATH = 'src/i18n/.generated/keys.d.ts';

const DEFAULT_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const LOCALE_SET = new Set(TRANSLATED_LOCALES);
const DEFINE_SPECIFIERS = new Set(['../define', '../define.ts', '../define.js']);
const IDENTIFIER_RE = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;

export function compareKeys(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function listMessageFilenames(rootDir = DEFAULT_ROOT) {
  const dir = resolve(rootDir, MESSAGES_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts'),
    )
    .map((entry) => entry.name)
    .sort(compareKeys);
}

export function hasMessageFiles(rootDir = DEFAULT_ROOT) {
  return listMessageFilenames(rootDir).length > 0;
}

function evaluateMessageFile(absPath, relFile) {
  const source = readFileSync(absPath, 'utf8');
  const transformed = transformSync(source, {
    loader: 'ts',
    format: 'cjs',
    target: 'es2022',
    sourcefile: relFile,
  });

  const mod = { exports: {} };
  const requireStub = (specifier) => {
    if (DEFINE_SPECIFIERS.has(specifier)) {
      return {
        TRANSLATED_LOCALES,
        defineMessages: (messages) => messages,
      };
    }
    throw new Error(`Unexpected import ${JSON.stringify(specifier)} in ${relFile}`);
  };

  const fn = new Function('module', 'exports', 'require', `'use strict';\n${transformed.code}`);
  fn(mod, mod.exports, requireStub);

  const exported =
    mod.exports && typeof mod.exports === 'object' && 'default' in mod.exports
      ? mod.exports.default
      : mod.exports;

  if (!exported || typeof exported !== 'object' || Array.isArray(exported)) {
    throw new Error(`${relFile} must default-export a defineMessages({...}) object.`);
  }

  return {
    source,
    entries: exported,
    warnings: transformed.warnings ?? [],
  };
}

function loadMessageFilesInternal(rootDir = DEFAULT_ROOT) {
  const dir = resolve(rootDir, MESSAGES_DIR);
  const filenames = listMessageFilenames(rootDir);
  return filenames.map((name) => {
    const absPath = resolve(dir, name);
    const file = posix.join(MESSAGES_DIR, name);
    const domain = name.slice(0, -'.ts'.length);
    const { source, entries, warnings } = evaluateMessageFile(absPath, file);
    return { file, absPath, domain, source, entries, warnings };
  });
}

function assertNoDuplicateWarnings(file, warnings) {
  const dup = warnings.find((warning) => warning.id === 'duplicate-object-key');
  if (dup) {
    const loc = dup.location ? `:${dup.location.line}` : '';
    throw new Error(`${file}${loc}: ${dup.text}`);
  }
}

export function loadMessageFiles(rootDir = DEFAULT_ROOT) {
  return loadMessageFilesInternal(rootDir).map(({ file, domain, entries, warnings }) => {
    assertNoDuplicateWarnings(file, warnings);
    return { file, domain, entries };
  });
}

export function loadAllLocaleDictionaries(rootDir = DEFAULT_ROOT) {
  const files = loadMessageFilesInternal(rootDir);
  const combined = new Map();

  for (const { file, entries, warnings } of files) {
    assertNoDuplicateWarnings(file, warnings);
    for (const [key, translations] of Object.entries(entries)) {
      if (combined.has(key)) {
        const prev = combined.get(key);
        throw new Error(`Duplicate i18n key ${JSON.stringify(key)} in ${file} and ${prev.file}`);
      }
      combined.set(key, { file, translations });
    }
  }

  const sortedKeys = [...combined.keys()].sort(compareKeys);
  const dicts = Object.fromEntries(TRANSLATED_LOCALES.map((locale) => [locale, {}]));

  for (const key of sortedKeys) {
    const { file, translations } = combined.get(key);
    if (!translations || typeof translations !== 'object' || Array.isArray(translations)) {
      throw new Error(
        `${file}: entry ${JSON.stringify(key)} must be an object mapping locales to strings.`,
      );
    }
    for (const locale of TRANSLATED_LOCALES) {
      dicts[locale][key] = translations[locale];
    }
  }

  return dicts;
}

export function loadLocaleDictionary(locale, rootDir = DEFAULT_ROOT) {
  if (!LOCALE_SET.has(locale)) {
    throw new Error(`Unsupported translated locale: ${locale}`);
  }
  return loadAllLocaleDictionaries(rootDir)[locale];
}

function extractPlaceholders(text) {
  const found = new Set();
  for (const match of String(text).matchAll(/\{(\d+)\}/g)) {
    found.add(match[0]);
  }
  return [...found].sort(compareKeys).join(',');
}

export function validateMessages(rootDir = DEFAULT_ROOT) {
  const dir = resolve(rootDir, MESSAGES_DIR);
  const filenames = listMessageFilenames(rootDir);
  const errors = [];

  if (filenames.length === 0) {
    errors.push(`No message files found in ${MESSAGES_DIR}.`);
    return { ok: false, errors, fileCount: 0, keyCount: 0 };
  }

  const seenKeys = new Map();

  for (const name of filenames) {
    const absPath = resolve(dir, name);
    const file = posix.join(MESSAGES_DIR, name);

    let evaluated;
    try {
      evaluated = evaluateMessageFile(absPath, file);
    } catch (err) {
      errors.push(`${file}: failed to load (${err instanceof Error ? err.message : String(err)})`);
      continue;
    }

    const { entries, warnings } = evaluated;

    for (const warning of warnings) {
      if (warning.id === 'duplicate-object-key') {
        const loc = warning.location ? `:${warning.location.line}` : '';
        errors.push(`${file}${loc}: ${warning.text}`);
      }
    }

    const keys = Object.keys(entries);
    for (let i = 1; i < keys.length; i++) {
      if (compareKeys(keys[i - 1], keys[i]) > 0) {
        errors.push(
          `${file}: keys are not sorted (${JSON.stringify(keys[i - 1])} appears before ${JSON.stringify(keys[i])}). Run \`npm run i18n:sort\`.`,
        );
        break;
      }
    }

    for (const key of keys) {
      if (seenKeys.has(key)) {
        errors.push(
          `Duplicate key ${JSON.stringify(key)} found in ${file} and ${seenKeys.get(key)}`,
        );
        continue;
      }
      seenKeys.set(key, file);

      const translations = entries[key];
      if (!translations || typeof translations !== 'object' || Array.isArray(translations)) {
        errors.push(
          `${file}: entry ${JSON.stringify(key)} must be an object of locale translations.`,
        );
        continue;
      }

      const entryLocales = Object.keys(translations);
      const missing = TRANSLATED_LOCALES.filter(
        (locale) => !Object.prototype.hasOwnProperty.call(translations, locale),
      );
      const extra = entryLocales.filter((locale) => !LOCALE_SET.has(locale));

      if (missing.length > 0) {
        errors.push(
          `${file}: key ${JSON.stringify(key)} is missing locale(s): ${missing.join(', ')}`,
        );
      }
      if (extra.length > 0) {
        errors.push(
          `${file}: key ${JSON.stringify(key)} has unexpected locale(s): ${extra.join(', ')}`,
        );
      }

      const expectedPlaceholders = extractPlaceholders(key);

      for (const locale of TRANSLATED_LOCALES) {
        if (!Object.prototype.hasOwnProperty.call(translations, locale)) continue;
        const value = translations[locale];
        if (typeof value !== 'string' || value.trim().length === 0) {
          errors.push(
            `${file}: key ${JSON.stringify(key)} has empty or non-string translation for "${locale}"`,
          );
          continue;
        }
        const actualPlaceholders = extractPlaceholders(value);
        if (actualPlaceholders !== expectedPlaceholders) {
          errors.push(
            `${file}: key ${JSON.stringify(key)} has mismatched placeholders in "${locale}" (expected [${expectedPlaceholders}], got [${actualPlaceholders}])`,
          );
        }
      }
    }
  }

  if (seenKeys.size <= 100) {
    errors.push(`Expected more than 100 i18n keys across ${MESSAGES_DIR}, found ${seenKeys.size}.`);
  }

  return {
    ok: errors.length === 0,
    errors,
    fileCount: filenames.length,
    keyCount: seenKeys.size,
  };
}

function escapeTsStringLiteral(value) {
  return JSON.stringify(value)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function syncI18nTypes(rootDir = DEFAULT_ROOT) {
  const files = loadMessageFilesInternal(rootDir);
  const keySet = new Set();
  for (const { entries } of files) {
    for (const key of Object.keys(entries)) {
      keySet.add(key);
    }
  }
  const sortedKeys = [...keySet].sort(compareKeys);

  const nextContent =
    sortedKeys.length === 0
      ? '// Auto-generated by scripts/i18n-loader.mjs. Do not edit manually.\nexport type MessageKey = never;\n'
      : [
          '// Auto-generated by scripts/i18n-loader.mjs. Do not edit manually.',
          'export type MessageKey =',
          ...sortedKeys.map(
            (key, index) =>
              `  | ${escapeTsStringLiteral(key)}${index === sortedKeys.length - 1 ? ';' : ''}`,
          ),
          '',
        ].join('\n');

  const outPath = resolve(rootDir, GENERATED_KEYS_PATH);
  if (existsSync(outPath) && readFileSync(outPath, 'utf8') === nextContent) {
    return { path: outPath, keyCount: sortedKeys.length, updated: false };
  }

  const outDir = dirname(outPath);
  mkdirSync(outDir, { recursive: true });
  const tmpPath = `${outPath}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  writeFileSync(tmpPath, nextContent, 'utf8');
  try {
    renameSync(tmpPath, outPath);
  } catch (err) {
    try {
      unlinkSync(tmpPath);
    } catch {
      /* ignore cleanup error */
    }
    if (!existsSync(outPath) || readFileSync(outPath, 'utf8') !== nextContent) {
      writeFileSync(outPath, nextContent, 'utf8');
    }
    if (!existsSync(outPath)) throw err;
  }

  return { path: outPath, keyCount: sortedKeys.length, updated: true };
}

function formatSingleQuotedString(value) {
  let out = "'";
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    const code = value.charCodeAt(i);
    if (ch === '\\') out += '\\\\';
    else if (ch === "'") out += "\\'";
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\b') out += '\\b';
    else if (ch === '\f') out += '\\f';
    else if (code === 0x2028) out += '\\u2028';
    else if (code === 0x2029) out += '\\u2029';
    else if (code < 0x20) out += '\\u' + code.toString(16).padStart(4, '0');
    else out += ch;
  }
  return out + "'";
}

function formatLocalePropertyKey(locale) {
  return IDENTIFIER_RE.test(locale) ? locale : formatSingleQuotedString(locale);
}

function formatMessageFile(entries) {
  const keys = Object.keys(entries).sort(compareKeys);
  if (keys.length === 0) {
    return [
      "import { defineMessages } from '../define';",
      '',
      'export default defineMessages({});',
      '',
    ].join('\n');
  }

  const lines = [
    "import { defineMessages } from '../define';",
    '',
    'export default defineMessages({',
  ];

  for (const key of keys) {
    const translations = entries[key];
    lines.push(`  ${formatSingleQuotedString(key)}: {`);
    const orderedLocales = [
      ...TRANSLATED_LOCALES.filter((locale) =>
        Object.prototype.hasOwnProperty.call(translations, locale),
      ),
      ...Object.keys(translations)
        .filter((locale) => !LOCALE_SET.has(locale))
        .sort(compareKeys),
    ];
    for (const locale of orderedLocales) {
      const value = translations[locale];
      const formattedVal =
        typeof value === 'string' ? formatSingleQuotedString(value) : JSON.stringify(value);
      lines.push(`    ${formatLocalePropertyKey(locale)}: ${formattedVal},`);
    }
    lines.push('  },');
  }

  lines.push('});', '');
  return lines.join('\n');
}

export function sortMessageFiles(rootDir = DEFAULT_ROOT) {
  const files = loadMessageFilesInternal(rootDir);
  const updatedFiles = [];

  for (const { file, absPath, source, entries, warnings } of files) {
    assertNoDuplicateWarnings(file, warnings);
    const formatted = formatMessageFile(entries);
    const normalizedSource = source.replace(/\r\n/g, '\n');
    if (formatted !== normalizedSource) {
      const eol = source.includes('\r\n') ? '\r\n' : '\n';
      const nextContent = eol === '\r\n' ? formatted.replace(/\n/g, '\r\n') : formatted;
      writeFileSync(absPath, nextContent, 'utf8');
      updatedFiles.push(file);
    }
  }

  return {
    totalFiles: files.length,
    updatedFiles,
  };
}
