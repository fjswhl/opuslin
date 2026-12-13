// Render only the bundled, redistributable LilyPond editions. A digest ties
// every performance to the exact score received from the catalog.
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createReusableCompiler } from '@sightread/lilypond-wasm';
import tone from '@tonejs/midi';

const target = 'src/assets/score-playback';
const { scores } = JSON.parse(await readFile('catalog/seed/manifest.json', 'utf8'));
const settings = 'pianora-midi.ily';
const files = { [settings]: await readFile('src/engine/midiOnly.ily') };
const index = {};
const ornaments = {};
await mkdir(target, { recursive: true });
for (const { file, id } of scores) {
  if (!file.endsWith('.ly')) continue;
  const source = (await readFile('catalog/seed/files/' + file, 'utf8')).trim();
  const compiler = createReusableCompiler();
  try {
    const result = await compiler.compile(source, { format: 'midi', includeSettings: settings, files });
    const bytes = Object.entries(result.files).find(([name]) => /\.midi?$/.test(name))?.[1];
    if (!bytes || !new tone.Midi(bytes).duration) throw Error('No music for ' + file);
    index[id] = createHash('sha256').update(source).digest('hex');
    const marks = new TextDecoder().decode(result.files['pn-ornaments-0.tsv']).trim();
    if (marks) ornaments[id] = marks;
    await writeFile(target + '/' + id + '.mid', bytes);
    console.log(id, bytes.length);
  } finally {
    compiler.dispose();
  }
}
await writeFile(target + '/index.json', JSON.stringify(index, null, 2) + '\n');
await writeFile(target + '/ornaments.json', JSON.stringify(ornaments, null, 2) + '\n');
