import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

// LilyPond's GC spills pointers to linear memory, leaving thousands of temporary
// locals in some functions. WebKit's worker stack overflows in Guile's recursive
// convert_assignment before the first note is parsed. Reuse non-overlapping
// locals without changing the GC spills, engraving settings or worker model.
const flags = [
  '--enable-threads',
  '--enable-bulk-memory',
  '--enable-exception-handling',
  '--enable-nontrapping-float-to-int',
  '--enable-reference-types',
  '--coalesce-locals',
  '-g',
];

async function optimize(input) {
  const tool = fileURLToPath(import.meta.resolve('binaryen/bin/wasm-opt'));
  const key = createHash('sha256')
    .update(await readFile(input))
    .update(await readFile(tool))
    .update(JSON.stringify(flags))
    .digest('hex');
  const output = resolve('node_modules/.cache/pianora', key, 'lilypond.wasm');
  if (existsSync(output)) return output;
  await mkdir(dirname(output), { recursive: true });
  const temp = output + '.' + process.pid;
  try {
    await promisify(execFile)(process.execPath, [tool, ...flags, input, '-o', temp]);
    await rename(temp, output);
  } finally {
    await rm(temp, { force: true });
  }
  return output;
}

// Redirect only the engraver's asset before Vite resolves new URL() and hashes
// the worker and its dependencies. The installed package stays untouched.
export function lilypondWasm() {
  let optimized;
  return {
    name: 'pianora-lilypond-wasm',
    enforce: 'pre',
    async transform(code, id) {
      // The dev server appends a dependency revision (?v=...) to this import.
      const [file] = id.split('?');
      if (!/\/@sightread\/lilypond-wasm\/src\/(runtime|dist-files)\.mjs$/.test(file)) return;
      const asset = '../dist/lilypond.wasm';
      const dir = dirname(file);
      optimized ??= optimize(resolve(dir, asset));
      if (file.endsWith('/dist-files.mjs')) {
        // The worker uses this manifest to report download progress.
        const bytes = await readFile(await optimized);
        const metadata = [createHash('sha256').update(bytes).digest('hex'), bytes.length];
        return code + '\nDIST_FILES["lilypond.wasm"] = ' + JSON.stringify(metadata) + ';';
      }
      if (!code.includes(asset)) this.error('Cannot locate the LilyPond WASM asset');
      const url = relative(dir, await optimized).replaceAll('\\', '/');
      return code.replace(asset, url);
    },
  };
}
