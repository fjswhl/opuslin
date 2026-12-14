// One medium strike per actual Abbey Steinway D sample zone. Encode two lengths
// of the same stereo recording so a first tap never needs a different instrument.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { audioToWav, GeneratorTypes } from 'spessasynth_core';
import { piano, rate, recordingPiano } from './record-piano.mjs';

const zones = piano.presets[0].zones;
const banks = { 'abbey-attacks': [], 'abbey-keys': [] };
let next = 21;
for (const { keyRange: { min, max }, child } of zones) {
  const root = child.globalZone.generators.find(g => g.type === GeneratorTypes.overridingRootKey)?.value;
  if (min !== next || !(min <= root && root <= max)) throw Error('Unexpected Abbey keyboard mapping');
  next = max + 1;
  const synth = await recordingPiano();
  const seconds = Math.min(6, 8.5 - root * .06);
  const length = Math.ceil(rate * seconds);
  const channels = [new Float32Array(length), new Float32Array(length)];
  synth.noteOn(0, root, 72);
  for (let i = 0; i < length; i += 128) synth.process(...channels, i, Math.min(128, length - i));

  for (const [name, duration] of [['abbey-attacks', .85], ['abbey-keys', seconds]]) {
    // Preserve the original balance across registers with one gain for all notes.
    const clip = channels.map(samples => samples.subarray(0, Math.ceil(duration * rate)));
    const input = new Uint8Array(audioToWav(clip, rate, { normalizeAudio: false }));
    const fade = Math.min(.65, duration / 3);
    const mp3 = execFileSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0',
      '-af', `volume=5,afade=t=out:st=${duration - fade}:d=${fade}`,
      '-ar', '32000', '-codec:a', 'libmp3lame', '-b:a', '80k', '-f', 'mp3', 'pipe:1'], { input });
    const header = Buffer.from([min, max, root, 0, 0, 0, 0]);
    header.writeUInt32LE(mp3.length, 3);
    banks[name].push(header, mp3);
  }
}
if (next !== 109) throw Error('Incomplete Abbey keyboard mapping');
for (const [name, entries] of Object.entries(banks)) {
  const bytes = Buffer.concat(entries);
  await writeFile('src/assets/' + name + '.bin', bytes);
  console.log(name, zones.length, 'stereo zones,', bytes.length, 'bytes');
}
