// Run after setup:listening. The editor and the recordings share the performance,
// including repeats, ornaments, arpeggios, held notes and half-pedal releases.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createServer } from 'vite';
import tone from '@tonejs/midi';
import { audioToWav } from 'spessasynth_core';
import { createUnaCordaVelvetShaper, rate, recordingPiano } from './record-piano.mjs';
import { albums } from '../src/store/featured.ts';
import { lilyEditions } from './lily-editions.mjs';

const output = 'src/assets/records/full/';
const json = async (path) => JSON.parse(await readFile(path));
const edition = 'src/assets/score-playback/';
const digests = await json(edition + 'index.json');
const signs = await json(edition + 'ornaments.json');
const rolls = await json(edition + 'arpeggios.json');
const sources = new Map();
for await (const { id, source } of lilyEditions()) {
  if (albums.some((album) => album.score === id)) sources.set(id, source);
}
const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const engine = (name) => server.ssrLoadModule('/src/engine/' + name + '.ts');

async function render(record) {
  const { score: id, artist, opus } = record;
  const { defaultModel, modelNames } = await engine('performance/types');
  const { unpackAsset } = await engine('assetPacks');
  const { ensureOrnamentNetV5 } = await engine('performance/ornamentNetV5');
  const localPart = async (path, digest) => {
    const bytes = await readFile('public' + path + '-' + digest + '.pack');
    if (createHash('sha256').update(bytes).digest('hex') !== digest)
      throw Error('Invalid pack for ' + path);
    return { bytes, fromCache: true };
  };
  await ensureOrnamentNetV5((asset, report) => unpackAsset(asset, report, undefined, localPart));
  const { readLilyOrnaments } = await engine('ornaments');
  const { lilyExpression } = await engine('performance/lilyExpression');
  const { renderPerformance, defaultArpeggioMs } = await engine('performance/render');
  const { naturalStyle } = await engine('performance/interpretation');
  const { pianoChannel } = await engine('performance/playback');
  const { listeningSeed } = await engine('performance/listening');
  const { digest, data } = JSON.parse(
    gunzipSync(await readFile('src/assets/listening/' + id + '.take.bin')),
  );
  const source = sources.get(id);
  if (!source || createHash('sha256').update(source).digest('hex') !== digests[id])
    throw Error('Missing or stale edition for ' + id);
  const score = new tone.Midi(await readFile(edition + id + '.mid'));
  if (
    digest !== digests[id] ||
    !data.notes.length ||
    data.notes.length !== score.tracks.reduce((n, t) => n + t.notes.length, 0)
  )
    throw Error('Incomplete or stale take for ' + id);
  // The merged MIDI alone cannot distinguish ties from ordinary held notes.
  // Build the same written release plan as the score player before rendering.
  lilyExpression(score, source, await json(edition + id + '.expression.json'));
  const composer = source.match(/\bcomposer\s*=\s*"([^"]+)"/)?.[1] ?? '';
  const ornaments = readLilyOrnaments(score, signs[id] ?? '', composer);
  const take = renderPerformance(
    data,
    listeningSeed,
    score,
    rolls[id] ?? [],
    defaultArpeggioMs,
    ornaments,
    naturalStyle,
  );
  const { restoredNotes: notes, restoredDuration } = take;
  const synth = await recordingPiano();
  const velvet = createUnaCordaVelvetShaper(rate);
  const events = notes
    .flatMap((n) => {
      const ch = pianoChannel(n);
      const uc = (n.unaCorda ?? 0) >= 0.45 ? 1 : 0;
      return [
        { frame: Math.max(0, Math.round(n.s * rate)), ch, pitch: n.p, velocity: n.v, ucDelta: uc },
        {
          frame: Math.round((n.s + Math.max(0.06, n.d)) * rate),
          ch,
          pitch: n.p,
          velocity: 0,
          ucDelta: -uc,
        },
      ];
    })
    .sort((a, b) => a.frame - b.frame || a.velocity - b.velocity);
  const length = Math.ceil((restoredDuration + 3) * rate);
  const channels = [new Float32Array(length), new Float32Array(length)];
  let index = 0;
  for (let i = 0; i < length; i += 128) {
    while (index < events.length && events[index].frame <= i) {
      const { ch, pitch, velocity, ucDelta } = events[index++];
      if (velocity) synth.noteOn(ch, pitch, velocity);
      else synth.noteOff(ch, pitch);
      if (ucDelta) velvet.delta(ucDelta);
    }
    const blockLen = Math.min(128, length - i);
    synth.process(...channels, i, blockLen);
    velvet.process(channels, i, blockLen);
  }
  let peak = 0;
  for (const channel of channels)
    for (const sample of channel) peak = Math.max(peak, Math.abs(sample));
  if (index !== events.length || !Number.isFinite(peak) || peak < 0.001)
    throw Error('Invalid recording for ' + id);
  // A single gain for the whole take preserves its dynamics. Reserve MP3 headroom.
  for (const channel of channels)
    for (let i = 0; i < length; i++) channel[i] *= (0.8 / peak) * Math.min(1, (length - i) / rate);
  const base = output + id;
  const wav = new Uint8Array(audioToWav(channels, rate, { normalizeAudio: false }));
  const { stderr, status } = spawnSync(
    'ffmpeg',
    [
      '-nostats',
      '-hide_banner',
      '-i',
      'pipe:0',
      '-af',
      'ebur128=peak=true:framelog=verbose',
      '-f',
      'null',
      '-',
    ],
    { input: wav, encoding: 'utf8' },
  );
  const loudness = Number(stderr?.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
  const truePeak = Number(stderr?.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
  const gain = Math.min(-22 - loudness, -1.6 - truePeak);
  if (status !== 0 || !Number.isFinite(gain)) throw Error('Cannot measure ' + id);
  const credit = record.source
    ? record.credit + ' · ' + record.source
    : 'Mutopia Project · ' + record.credit;
  const license = record.shareAlike
    ? ` · CC BY-SA ${record.shareAlike} https://creativecommons.org/licenses/by-sa/${record.shareAlike}/`
    : '';
  const modelLabel = modelNames[defaultModel];
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-i',
      'pipe:0',
      '-af',
      'volume=' + gain + 'dB',
      '-codec:a',
      'libmp3lame',
      '-b:a',
      '160k',
      '-metadata',
      'artist=' + artist,
      '-metadata',
      'title=' + opus,
      '-metadata',
      'album=Opuslin · ' + modelLabel,
      '-metadata',
      'comment=' + credit + license,
      base + '.mp3',
    ],
    { input: wav },
  );
  // MIDI keeps finger releases and actual pedal CCs, not synthesized note tails.
  const midi = new tone.Midi();
  midi.header.setTempo(120);
  const track = midi.addTrack();
  track.name = modelLabel;
  for (const n of take.midi.restored)
    track.addNote({
      midi: n.p,
      time: n.s,
      duration: n.d,
      velocity: Math.max(0.01, Math.min(1, n.v / 127)),
    });
  for (const cc of take.midi.pedals)
    track.addCC({ number: cc.number, time: cc.time, value: cc.value / 127 });
  await writeFile(base + '.mid', midi.toArray());
  await writeFile(base + '.sync.bin', gzipSync(JSON.stringify({ digest, notes }), { level: 9 }));
  console.log(
    id,
    data.notes.length,
    'written attacks,',
    notes.length,
    'performed,',
    length / rate,
    'seconds',
  );
  return length / rate;
}

try {
  await mkdir(output, { recursive: true });
  const durations = {};
  for (const record of albums) durations[record.score] = await render(record);
  await writeFile(output + 'durations.json', JSON.stringify(durations, null, 2) + '\n');
} finally {
  await server.close();
}
