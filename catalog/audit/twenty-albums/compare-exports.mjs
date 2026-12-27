// Recompile the source scores under Node 24 and check the two Chrome exports.
// Run from the repository root with a restored release directory and export report.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { DOMParser } from 'linkedom';

const [release, report] = process.argv.slice(2);
const exportsById = JSON.parse(await readFile(report));
const checks = (await readFile(new URL('./checks.jsonl', import.meta.url), 'utf8')).trim().split('\n').map(JSON.parse);
const files = new Map();
for (const name of ['xml-all.json', 'ly-all.json']) {
  for (const score of JSON.parse(await readFile(join(release, '..', name))).scores) {
    files.set(score.id, score.file);
  }
}
assert.equal(files.size, 200);
assert.equal(Object.keys(exportsById).length, files.size);

globalThis.DOMParser = DOMParser;
const { outputFiles } = await build({
  stdin: {
    contents: "export {parseDirectScoreFile} from './scoreImport'; export {playOrnaments} from './ornaments'; export {BrowserLilyPondEngine} from './lilypond';",
    resolveDir: resolve('src/engine'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'node24',
  loader: { '.ily': 'text', '.woff2': 'dataurl' },
  logOverride: { 'duplicate-object-key': 'silent' },
  plugins: [{
    name: 'local-lilypond',
    setup(b) {
      b.onResolve({ filter: /^@sightread\/lilypond-wasm$/ }, () => ({
        path: import.meta.resolve('@sightread/lilypond-wasm'), external: true,
      }));
    },
  }],
});
const engine = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const lily = new engine.BrowserLilyPondEngine();
const hash = data => createHash('sha256').update(data).digest('hex');
const fingerprint = counts => hash(Buffer.from(counts.flatMap((n, p) => Array(n).fill(p))));
let differences = 0, tremolo = [], split = 0;

for (const { id, file, sha256, notes: expected } of checks) {
  const row = exportsById[id];
  const source = await readFile(join(release, files.get(id)));
  assert.equal(hash(source), sha256);
  assert.equal(row.sha256, sha256);
  const data = file.endsWith('.ly')
    ? await lily.compile(source.toString('utf8'))
    : await engine.parseDirectScoreFile(new File([source], file));
  const notes = (data.scoreMidi ?? data.midi).tracks.flatMap(t => t.notes)
    .sort((a,b) => a.ticks - b.ticks || a.midi - b.midi)
    .map(n => ({ p: n.midi, s: n.time, d: n.duration, v: Math.round(n.velocity * 127) }));
  assert.equal(notes.length, expected, id);
  const variable = new Set();
  const hosts = new Set();
  const played = engine.playOrnaments(notes, data.ornaments ?? [], 0, 0, (mark, hits) => {
    const pitches = hits.map(h => h.p);
    assert.ok(pitches.length > 1, id);
    hosts.add(mark.index);
    // Repeated neighbouring pitches may occur a different number of times
    // in the expressive take due to different durations of the host note.
    if ((mark.kind === 'trill' && mark.beats == null) || mark.kind === 'prallmordent') {
      variable.add(mark.pitch);
      variable.add(mark.upper);
    }
    if (id === 'pdmx_6296555' && mark.kind === 'tremolo') tremolo.push(...pitches);
    if (id === 'mutopia_171' && mark.tailTurn) split++;
  });
  const counts = Array(128).fill(0), written = Array(128).fill(0);
  for (const n of played) counts[n.p]++;
  notes.forEach((n, i) => { if (!hosts.has(i)) written[n.p]++; });
  assert.equal(row.scoreAttacks, played.length, id);
  assert.equal(row.scorePitchCountsSha256, fingerprint(counts), id);
  if (row.pitchDeltas) differences++;
  for (const [pitch, diff] of Object.entries(row.pitchDeltas ?? {})) {
    assert.ok(variable.has(Number(pitch)), id + ' unexpected pitch delta at ' + pitch);
    counts[Number(pitch)] += diff;
  }
  assert.ok(counts.every((v,i) => v >= written[i]), id);
  assert.equal(row.pitchCountsSha256, fingerprint(counts), id);
  assert.equal(row.expectedAttacks, counts.reduce((a,b) => a+b, 0), id);
}
assert.equal(tremolo.length, 64);
assert.ok(tremolo.every((v, i) => [27,39].includes(v) && (!i || v !== tremolo[i-1])));
assert.ok(split > 0);
console.log('Reconciled both exports for', checks.length, 'scores, including', differences, 'with variable ornaments.');
