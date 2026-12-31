// Render the on-screen keys and the Discover recordings with one verified piano.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core';
import { releaseCC, SOFT_REPEAT_CHANNELS } from '../src/engine/performance/playback.ts';
import { smoothPianoSoundBank } from '../src/engine/soundBankSmoothing.ts';

const font = JSON.parse(await readFile('src/engine/assetSources.json')).abbey;
const sf = await readFile('public' + font.path);
if (createHash('md5').update(sf).digest('hex') !== font.revision)
  throw Error('Run npm run setup:soundfonts');
export const piano = SoundBankLoader.fromArrayBuffer(Uint8Array.from(sf).buffer);
smoothPianoSoundBank(piano);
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
  for (const cfg of SOFT_REPEAT_CHANNELS) {
    synth.programChange(cfg.ch, 0);
    synth.controllerChange(cfg.ch, 7, cfg.cc7);
    synth.controllerChange(cfg.ch, 72, cfg.cc72);
    synth.controllerChange(cfg.ch, 73, cfg.cc73);
    synth.controllerChange(cfg.ch, 74, 64);
    synth.controllerChange(cfg.ch, 91, 27);
    synth.controllerChange(cfg.ch, 93, 0);
  }
  return synth;
}

/**
 * Applies the same linear stereo Una Corda velvet warmth shaper (~2.1 kHz felt shelf + -1.2 dB intimacy)
 * as sympatheticResonance.ts / pianoSynthWorker.ts without triggering velocity-layer filter cliffs.
 */
export function createUnaCordaVelvetShaper(sampleRate = rate) {
  const alpha = 1 - Math.exp((-2 * Math.PI * 2100) / sampleRate);
  let active = 0;
  let env = 0;
  let lpL = 0;
  let lpR = 0;
  return {
    delta(d) {
      active = Math.max(0, active + d);
    },
    process(channels, offset, length) {
      const target = active > 0 ? 1 : 0;
      const L = channels[0];
      const R = channels[1];
      for (let i = 0; i < length; i++) {
        env += 0.0014 * (target - env);
        const xL = L[offset + i];
        const xR = R[offset + i];
        if (env > 0.002) {
          lpL += alpha * (xL - lpL);
          lpR += alpha * (xR - lpR);
          const blend = 0.4 * env;
          const trim = 1.0 - 0.13 * env;
          L[offset + i] = (xL + blend * (lpL - xL)) * trim;
          R[offset + i] = (xR + blend * (lpR - xR)) * trim;
        } else {
          lpL = xL;
          lpR = xR;
        }
      }
    },
  };
}
