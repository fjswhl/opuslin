// Run after setup:performance-models. Use the same engraver, graph weights,
// feature extraction, seed, beat calibration and pedal planner as the browser.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createReusableCompiler } from '@sightread/lilypond-wasm';
import tone from '@tonejs/midi';
import { createServer } from 'vite';
import { injectSchemeHook } from '../src/engine/lilyAnnotations.ts';
import { lilyEditions } from './lily-editions.mjs';

const output = 'src/assets/listening';
const playback = 'src/assets/score-playback';
const hash = (data) => createHash('sha256').update(data).digest('hex');
const digests = JSON.parse(await readFile(playback + '/index.json'));
const { values: options } = parseArgs({
  options: {
    'sheets-only': { type: 'boolean' },
    'verify-sheets': { type: 'boolean' },
    score: { type: 'string' },
  },
});
if (options.score !== undefined && !Object.hasOwn(digests, options.score))
  throw Error('Unknown playback score: ' + options.score);
const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const engine = (name) => server.ssrLoadModule('/src/engine/' + name + '.ts');
const progress = () => {};
const engraver = JSON.parse(
  await readFile('node_modules/@sightread/lilypond-wasm/package.json'),
).version;
const { lilyLayout } = await engine('lilyLayout');
const layouts = ['wide', 'compact'];
const lf = (text) => text.replace(/\r\n/g, '\n');
const layoutHash = (source, kind) =>
  hash(
    JSON.stringify([engraver, lf(injectSchemeHook(source)), lf(lilyLayout(kind === 'compact'))]),
  );

function validPages(pages) {
  return (
    Array.isArray(pages) &&
    pages.every((p) => typeof p === 'string' && p.includes('</svg>')) &&
    pages.some((p) => p.includes('data-row-ink'))
  );
}

// Verify the exact input to the engraver without instantiating its WASM build in CI.
async function verifySheets(id, source) {
  for (const kind of layouts) {
    const path = output + '/' + id + '.' + kind + '.bin';
    try {
      const sheet = JSON.parse(gunzipSync(await readFile(path)));
      if (
        sheet.digest !== digests[id] ||
        sheet.layout !== layoutHash(source, kind) ||
        !validPages(sheet.data)
      )
        throw Error('Stale or incomplete engraving');
    } catch (cause) {
      throw Error('Refresh ' + path + ' with npm run setup:sheets', { cause });
    }
  }
}

async function localPart(path, digest) {
  const bytes = await readFile('public' + path + '-' + digest + '.pack');
  if (hash(bytes) !== digest) throw Error('Invalid model part for ' + path);
  return { bytes, fromCache: true };
}

async function* editions() {
  await mkdir(output, { recursive: true });
  for await (const { id, source } of lilyEditions()) {
    if (options.score && id !== options.score) continue;
    if (hash(source) !== digests[id]) throw Error('Refresh score-playback for ' + id);
    const save = async (kind, data, meta = {}) => {
      const layout = kind === 'take' ? undefined : layoutHash(source, kind);
      const bytes = gzipSync(JSON.stringify({ digest: digests[id], layout, ...meta, data }), {
        level: 9,
      });
      await writeFile(output + '/' + id + '.' + kind + '.bin', bytes);
      return bytes.length;
    };
    yield { id, source, save };
  }
}

async function takes() {
  const { unpackAsset } = await engine('assetPacks');
  const { loadGraphs } = await engine('performance/runtime');
  const { listeningSeed } = await engine('performance/listening');
  const { lilyExpression } = await engine('performance/lilyExpression');
  const { readLilyOrnaments } = await engine('ornaments');
  const { modelScore } = await engine('performance/client');
  const { defaultModel } = await engine('performance/types');
  const { predict } = await engine('performance/predict');
  const signs = JSON.parse(await readFile(playback + '/ornaments.json'));
  const rolls = JSON.parse(await readFile(playback + '/arpeggios.json'));
  const run = await loadGraphs(defaultModel, 'WASM', progress, (asset, report) =>
    unpackAsset(asset, report, undefined, localPart),
  );
  for await (const { id, source, save } of editions()) {
    await verifySheets(id, source);
    const midi = new tone.Midi(await readFile(playback + '/' + id + '.mid'));
    const expression = JSON.parse(await readFile(playback + '/' + id + '.expression.json'));
    const composer = source.match(/composer\s*=\s*"([^"]+)"/)?.[1];
    const ornaments = readLilyOrnaments(midi, signs[id] ?? '', composer ?? '');
    const score = modelScore(
      midi,
      composer,
      lilyExpression(midi, source, expression),
      ornaments,
      rolls[id] ?? [],
    );
    const take = await predict(
      { model: defaultModel, score, seed: listeningSeed, styleId: 0 },
      run,
      progress,
    );
    if (!take.notes.length || take.notes.length !== score.notes.length)
      throw Error('Incomplete take for ' + id);
    const size = await save('take', take, { model: defaultModel });
    console.log(id, size);
  }
}

async function sheets() {
  const { readScoreFiles } = await engine('scoreFiles');
  for await (const { id, source, save } of editions()) {
    const compiler = createReusableCompiler();
    try {
      const sizes = [];
      for (const kind of layouts) {
        const settings = 'pianora-svg.ily';
        const result = await compiler.compile(injectSchemeHook(source), {
          format: 'svg',
          includeSettings: settings,
          files: { [settings]: new TextEncoder().encode(lilyLayout(kind === 'compact')) },
        });
        const { svgPages } = readScoreFiles(result.files);
        if (!validPages(svgPages)) throw Error('Empty pages for ' + id);
        sizes.push(await save(kind, svgPages));
      }
      console.log(id, ...sizes);
    } finally {
      compiler.dispose();
    }
  }
}

async function verifyAllSheets() {
  let count = 0;
  for await (const { id, source } of editions()) {
    await verifySheets(id, source);
    count++;
  }
  console.log(`Verified ${count} public sheet layouts.`);
}

try {
  if (options['verify-sheets']) await verifyAllSheets();
  else if (options['sheets-only']) await sheets();
  else await takes();
} finally {
  await server.close();
}
