// Run after setup:performance-models. Use the same engraver, graph weights,
// feature extraction, seed, beat calibration and pedal planner as the browser.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createReusableCompiler } from '@sightread/lilypond-wasm';
import tone from '@tonejs/midi';
import { createServer } from 'vite';
import { injectSchemeHook } from '../src/engine/arpeggio.ts';
import { lilyEditions } from './lily-editions.mjs';

const output = 'src/assets/listening';
const playback = 'src/assets/score-playback';
const hash = data => createHash('sha256').update(data).digest('hex');
const digests = JSON.parse(await readFile(playback + '/index.json'));
const server = await createServer({
  configFile: false, appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const engine = name => server.ssrLoadModule('/src/engine/' + name + '.ts');
const progress = () => {};

async function localPart(path, digest) {
  const bytes = await readFile('public' + path + '-' + digest + '.pack');
  if (hash(bytes) !== digest) throw Error('Invalid model part for ' + path);
  return { bytes, fromCache: true };
}

async function* editions() {
  await mkdir(output, { recursive: true });
  for await (const { id, source } of lilyEditions()) {
    if (hash(source) !== digests[id]) throw Error('Refresh score-playback for ' + id);
    const save = async (kind, data) => {
      const bytes = gzipSync(JSON.stringify({ digest: digests[id], data }), { level: 9 });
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
  const { modelScore } = await engine('performance/client');
  const { predict } = await engine('performance/predict');
  const run = await loadGraphs('virtuosonet', 'WASM', progress,
    (asset, report) => unpackAsset(asset, report, undefined, localPart));
  for await (const { id, source, save } of editions()) {
    const midi = new tone.Midi(await readFile(playback + '/' + id + '.mid'));
    const expression = JSON.parse(await readFile(playback + '/' + id + '.expression.json'));
    const composer = source.match(/composer\s*=\s*"([^"]+)"/)?.[1];
    const score = modelScore(midi, composer, lilyExpression(midi, source, expression));
    const take = await predict({ model: 'virtuosonet', score, seed: listeningSeed, dexSteps: 32 }, run, progress);
    if (!take.notes.length || take.notes.length !== score.notes.length) throw Error('Incomplete take for ' + id);
    const size = await save('take', take);
    console.log(id, size);
  }
}

async function sheets() {
  const { lilyLayout } = await engine('lilyLayout');
  const { readScoreFiles } = await engine('scoreFiles');
  for await (const { id, source, save } of editions()) {
    const compiler = createReusableCompiler();
    try {
      const sizes = [];
      for (const compact of [false, true]) {
        const settings = 'pianora-svg.ily';
        const result = await compiler.compile(injectSchemeHook(source), {
          format: 'svg', includeSettings: settings,
          files: { [settings]: new TextEncoder().encode(lilyLayout(compact)) },
        });
        const { svgPages } = readScoreFiles(result.files);
        if (!svgPages.length || !svgPages.some(s => s.includes('data-row-ink'))) throw Error('Empty pages for ' + id);
        sizes.push(await save(compact ? 'compact' : 'wide', svgPages));
      }
      console.log(id, ...sizes);
    } finally {
      compiler.dispose();
    }
  }
}

try {
  // ORT installs a Worker global that hides Node's worker_threads from LilyPond.
  if (!process.argv.includes('--takes-only')) await sheets();
  if (!process.argv.includes('--sheets-only')) await takes();
} finally {
  await server.close();
}
