// Offline batch preflight. Import the product's TypeScript engine, including its
// LilyPond MIDI settings, without starting Vite, Chrome or an audio clock.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import { DOMParser } from 'linkedom';

const { values, positionals: files } = parseArgs({
  allowPositionals: true,
  options: { reference: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
});
if (values.help || !files.length ||
    (values.reference !== undefined && (files.length !== 1 || !/\.midi?$/i.test(values.reference)))) {
  console.log('npm run scores:check -- SCORE [SCORE ...]\nnpm run scores:check -- SCORE --reference EDITION.mid');
  process.exit(values.help ? 0 : 2);
}

globalThis.DOMParser = DOMParser;
const { outputFiles } = await build({
  stdin: {
    contents: `export { parseDirectScoreFile } from './scoreImport';
               export { BrowserLilyPondEngine } from './lilypond';`,
    resolveDir: fileURLToPath(new URL('../../src/engine/', import.meta.url)),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'node24',
  loader: { '.ily': 'text' },
  // The compiler locates its WASM assets relative to its own module URL.
  plugins: [{
    name: 'local-lilypond',
    setup(b) {
      b.onResolve({ filter: /^@sightread\/lilypond-wasm$/ }, () => ({
        path: import.meta.resolve('@sightread/lilypond-wasm'), external: true,
      }));
    },
  }],
  logOverride: { 'duplicate-object-key': 'silent' },
});
const engine = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const lilypond = new engine.BrowserLilyPondEngine();
const sha = data => createHash('sha256').update(data).digest('hex');

async function load(path) {
  const bytes = await readFile(path);
  const score = extname(path).toLowerCase() === '.ly'
    ? await lilypond.compile(bytes.toString('utf8'))
    : await engine.parseDirectScoreFile(new File([bytes], basename(path)));
  const midi = score.scoreMidi ?? score.midi;
  const notes = midi.tracks.flatMap(track => track.notes)
    .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi || a.durationTicks - b.durationTicks);
  if (!notes.length || !(midi.duration > 0)) throw new Error('No playable notes');
  const events = notes.map(n => [n.midi, n.ticks / midi.header.ppq, n.durationTicks / midi.header.ppq]);
  return {
    events,
    summary: {
      file: basename(path), sha256: sha(bytes), notes: events.length,
      seconds: Number(midi.duration.toFixed(2)), ornaments: score.ornaments?.length ?? 0,
      pitchHash: sha(Uint8Array.from(events, row => row[0])),
      eventHash: sha(JSON.stringify(events)),
    },
  };
}

// Compare simultaneous notes as multisets, without a tolerance or alignment shift.
// Exact fractions with the same musical value normalize to the same JS number.
function difference(expected, actual, fields) {
  const remaining = new Map();
  const key = row => row.slice(0, fields).join('/');
  for (const row of actual) remaining.set(key(row), (remaining.get(key(row)) ?? 0) + 1);
  const missing = [];
  let matched = 0;
  for (const row of expected) {
    const k = key(row);
    if (remaining.get(k)) {
      remaining.set(k, remaining.get(k) - 1);
      matched++;
    } else if (missing.length < 10) missing.push(row.slice(0, fields));
  }
  return { matched, missing: expected.length - matched, extra: actual.length - matched, firstMissing: missing };
}

async function check() {
  const reference = values.reference ? await load(values.reference) : null;
  if (reference) console.log(JSON.stringify({ reference: reference.summary }));
  for (const file of files) {
    try {
      if (!/\.(ly|mxl|musicxml|xml)$/i.test(file)) throw new Error('Expected MusicXML, MXL or LilyPond');
      const { summary, events } = await load(file);
      if (reference) {
        summary.pitchOnset = difference(reference.events, events, 2);
        summary.pitchOnsetDuration = difference(reference.events, events, 3);
        summary.firstExtra = difference(events, reference.events, 3).firstMissing;
      }
      console.log(JSON.stringify(summary));
    } catch (error) {
      process.exitCode = 1;
      console.log(JSON.stringify({ file: basename(file), error: String(error.message ?? error).slice(0, 400) }));
    }
  }
}
check().catch(error => { console.error(error.message); process.exitCode = 1; });
