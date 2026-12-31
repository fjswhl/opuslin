// Render only the bundled, redistributable LilyPond editions. A digest ties
// every performance to the exact score received from the catalog.
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createReusableCompiler } from '@sightread/lilypond-wasm';
import tone from '@tonejs/midi';
import { lilyPlayback } from '../src/engine/repeats.ts';
import { lilyEditions } from './lily-editions.mjs';
import { injectSchemeHook, withPerformanceAnnotations } from '../src/engine/lilyAnnotations.ts';

const target = 'src/assets/score-playback';
const settings = 'pianora-midi.ily';
const files = { [settings]: await readFile('src/engine/midiOnly.ily') };
const index = {};
const ornaments = {};
const arpeggios = {};
await mkdir(target, { recursive: true });
for await (const { file, id, source, seed } of lilyEditions()) {
  const compiler = createReusableCompiler();
  try {
    const result = await compiler.compile(
      seed ? withPerformanceAnnotations(source) : injectSchemeHook(source),
      { format: 'midi', includeSettings: settings, files },
    );
    const midi = Object.entries(result.files).find(([name]) => /\.midi?$/.test(name))?.[1];
    if (!midi) throw Error('Missing MIDI for ' + file);
    const {
      midi: bytes,
      ornamentText,
      rawAnnotations,
      expressionText,
    } = lilyPlayback(midi, result.files);
    if (!new tone.Midi(bytes).duration) throw Error('No music for ' + file);
    index[id] = createHash('sha256').update(source).digest('hex');
    if (ornamentText.trim()) ornaments[id] = ornamentText.trim();
    if (rawAnnotations.length) arpeggios[id] = rawAnnotations;
    await writeFile(target + '/' + id + '.mid', bytes);
    if (!expressionText.trim()) throw Error('Missing performance marks for ' + file);
    await writeFile(target + '/' + id + '.expression.json', JSON.stringify(expressionText) + '\n');
    console.log(id, bytes.length);
  } finally {
    compiler.dispose();
  }
}
await writeFile(target + '/index.json', JSON.stringify(index, null, 2) + '\n');
await writeFile(target + '/ornaments.json', JSON.stringify(ornaments, null, 2) + '\n');
await writeFile(target + '/arpeggios.json', JSON.stringify(arpeggios, null, 2) + '\n');
