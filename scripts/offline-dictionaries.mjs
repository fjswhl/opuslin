import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deflateRawSync } from 'node:zlib';

// The service worker counts decoded bytes. Keep composer title search compact
// offline while lazy locale chunks are compressed by scripts/i18n-plugin.mjs.
export function offlineDictionaries() {
  const files = new Set(['catalog/composer-locales.json'].map((file) => resolve(file)));
  return {
    name: 'opuslin-offline-dictionaries',
    apply: 'build',
    enforce: 'post',
    transform(_, id) {
      const file = resolve(id.split('?', 1)[0]);
      if (!files.has(file)) return;
      const data = JSON.stringify(JSON.parse(readFileSync(file, 'utf8')));
      const encoded = deflateRawSync(data, { level: 9 }).toString('base64');
      return [
        "import { inflateSync } from 'fflate';",
        'const bytes = Uint8Array.from(atob(' +
          JSON.stringify(encoded) +
          '), c => c.charCodeAt(0));',
        'export default JSON.parse(new TextDecoder().decode(inflateSync(bytes)));',
      ].join('\n');
    },
  };
}
