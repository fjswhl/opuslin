import { isAbsolute, relative, resolve } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import {
  hasMessageFiles,
  loadLocaleDictionary,
  MESSAGES_DIR,
  syncI18nTypes,
  TRANSLATED_LOCALES,
} from './i18n-loader.mjs';

const VIRTUAL_PREFIX = 'virtual:i18n-locale/';
const RESOLVED_PREFIX = '\0virtual:i18n-locale/';
const LOCALE_SET = new Set(TRANSLATED_LOCALES);

// Compiles domain-split src/i18n/messages/*.ts files into per-locale lazy
// virtual modules. Production builds emit fflate-compressed payloads matching
// scripts/offline-dictionaries.mjs so lazy locale chunks stay compact offline.
export function i18nMessages() {
  let isBuild = false;
  let rootDir = process.cwd();

  return {
    name: 'opuslin-i18n-messages',
    configResolved(config) {
      isBuild = config.command === 'build';
      rootDir = config.root || process.cwd();
      if (hasMessageFiles(rootDir)) {
        syncI18nTypes(rootDir);
      }
    },
    resolveId(id) {
      if (!id.startsWith(VIRTUAL_PREFIX)) return;
      const locale = id.slice(VIRTUAL_PREFIX.length);
      if (LOCALE_SET.has(locale)) {
        return RESOLVED_PREFIX + locale;
      }
    },
    load(id) {
      if (!id.startsWith(RESOLVED_PREFIX)) return;
      const locale = id.slice(RESOLVED_PREFIX.length);
      if (!LOCALE_SET.has(locale)) return;
      const dict = loadLocaleDictionary(locale, rootDir);
      if (isBuild) {
        const data = JSON.stringify(dict);
        const encoded = deflateRawSync(data, { level: 9 }).toString('base64');
        return [
          "import { inflateSync } from 'fflate';",
          'const bytes = Uint8Array.from(atob(' +
            JSON.stringify(encoded) +
            '), c => c.charCodeAt(0));',
          'export default JSON.parse(new TextDecoder().decode(inflateSync(bytes)));',
        ].join('\n');
      }
      return `export default ${JSON.stringify(dict)};`;
    },
    configureServer(server) {
      const messagesDir = resolve(rootDir, MESSAGES_DIR);
      server.watcher.add(messagesDir);

      const isMessageFile = (filePath) => {
        const resolvedPath = resolve(filePath);
        const rel = relative(messagesDir, resolvedPath);
        return (
          rel !== '' &&
          !rel.startsWith('..') &&
          !isAbsolute(rel) &&
          resolvedPath.endsWith('.ts') &&
          !resolvedPath.endsWith('.d.ts')
        );
      };

      const handleMessageChange = (filePath) => {
        if (!isMessageFile(filePath)) return;
        try {
          if (hasMessageFiles(rootDir)) {
            syncI18nTypes(rootDir);
          }
        } catch (err) {
          server.config.logger.error(
            `[i18n] Failed to sync keys.d.ts: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
        for (const locale of TRANSLATED_LOCALES) {
          const mod = server.moduleGraph.getModuleById(RESOLVED_PREFIX + locale);
          if (mod) {
            server.moduleGraph.invalidateModule(mod);
          }
        }
        server.ws.send({ type: 'full-reload', path: '*' });
      };

      server.watcher.on('add', handleMessageChange);
      server.watcher.on('change', handleMessageChange);
      server.watcher.on('unlink', handleMessageChange);
    },
  };
}
