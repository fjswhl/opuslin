// Render the on-screen keys and the Discover recordings with one verified piano.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core';
import { releaseCC } from '../src/engine/performance/playback.ts';

const font = JSON.parse(await readFile('src/engine/assetSources.json')).abbey;
const sf = await readFile('public' + font.path);
if (createHash('md5').update(sf).digest('hex') !== font.revision) throw Error('Run npm run setup:soundfonts abbey');
export const piano = SoundBankLoader.fromArrayBuffer(Uint8Array.from(sf).buffer);
export const rate = 44100;

export async function recordingPiano() {
  const synth = new SpessaSynthProcessor(rate, { eventsEnabled: false });
  synth.soundBankManager.addSoundBank(piano, 'grand');
  await synth.ready;
  releaseCC.forEach((value, ch) => {
    synth.controllerChange(ch, 72, value);
    synth.controllerChange(ch, 91, 27);
    synth.controllerChange(ch, 93, 0);
  });
  return synth;
}
