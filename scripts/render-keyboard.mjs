// One medium strike per 6-semitone zone from the default Abbey Steinway D SF3.
// Encode two lengths of the same stereo recording so a first tap never needs a different instrument.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { audioToWav } from 'spessasynth_core';
import { rate, recordingPiano } from './record-piano.mjs';

const ZONES = [
  { min: 21, max: 26, root: 24 },
  { min: 27, max: 32, root: 30 },
  { min: 33, max: 38, root: 36 },
  { min: 39, max: 44, root: 42 },
  { min: 45, max: 50, root: 48 },
  { min: 51, max: 56, root: 54 },
  { min: 57, max: 62, root: 60 },
  { min: 63, max: 68, root: 66 },
  { min: 69, max: 74, root: 72 },
  { min: 75, max: 80, root: 78 },
  { min: 81, max: 86, root: 84 },
  { min: 87, max: 92, root: 90 },
  { min: 93, max: 98, root: 96 },
  { min: 99, max: 104, root: 102 },
  { min: 105, max: 108, root: 108 },
];

const rendered = [];
let globalPeak = 0;
for (const { min, max, root } of ZONES) {
  const synth = await recordingPiano();
  const seconds = Math.min(5.6, Math.max(2.6, 7.8 - root * 0.052));
  const length = Math.ceil(rate * seconds);
  const channels = [new Float32Array(length), new Float32Array(length)];
  synth.noteOn(0, root, 76);
  for (let i = 0; i < length; i += 128) synth.process(...channels, i, Math.min(128, length - i));
  for (const ch of channels) for (const s of ch) globalPeak = Math.max(globalPeak, Math.abs(s));
  rendered.push({ min, max, root, seconds, channels });
}

// Preserve the original balance across registers with one shared gain (target peak ~0.85).
const sharedGain = globalPeak > 0 ? 0.85 / globalPeak : 1;
const banks = { 'piano-attacks': [], 'piano-keys': [] };

for (const { min, max, root, seconds, channels } of rendered) {
  for (const [name, duration] of [
    ['piano-attacks', 0.85],
    ['piano-keys', seconds],
  ]) {
    const clip = channels.map((samples) => samples.subarray(0, Math.ceil(duration * rate)));
    const input = new Uint8Array(audioToWav(clip, rate, { normalizeAudio: false }));
    const fade = Math.min(0.65, duration / 3);
    const mp3 = execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-i',
        'pipe:0',
        '-af',
        `volume=${sharedGain.toFixed(4)},afade=t=out:st=${(duration - fade).toFixed(3)}:d=${fade.toFixed(3)}`,
        '-ar',
        '32000',
        '-codec:a',
        'libmp3lame',
        '-b:a',
        '64k',
        '-f',
        'mp3',
        'pipe:1',
      ],
      { input },
    );
    const header = Buffer.from([min, max, root, 0, 0, 0, 0]);
    header.writeUInt32LE(mp3.length, 3);
    banks[name].push(header, mp3);
  }
}

for (const [name, entries] of Object.entries(banks)) {
  const bytes = Buffer.concat(entries);
  await writeFile('src/assets/' + name + '.bin', bytes);
  console.log(
    name,
    ZONES.length,
    'stereo zones,',
    bytes.length,
    'bytes (gain=' + sharedGain.toFixed(2) + 'x)',
  );
}
