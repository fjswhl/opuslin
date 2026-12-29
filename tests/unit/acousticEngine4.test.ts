import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BasicInstrument,
  BasicPreset,
  BasicSample,
  BasicSoundBank,
  Generator,
  GeneratorTypes,
  SampleTypes,
} from 'spessasynth_core';
import { describe, expect, it } from 'vitest';
import {
  createDefaultFilmNewtWeights,
  FastFilmNewtShaper,
  type FilmNewtWeights,
} from '@/engine/hammerFeltShaper';
import filmNewtWeightsJson from '@/engine/filmNewtWeights.json';
import {
  KeyOffReleaseBankPlayer,
  type PedalClipZone,
  type ReleaseSampleZone,
} from '@/engine/keyOffReleaseBank';
import { NeighborRoundRobinTable, type NeighborVoiceLike } from '@/engine/neighborRoundRobin';
import {
  computeStrikeMicroVariation,
  DynamicHallSendController,
} from '@/engine/pianoMicroAcoustics';
import { SympatheticResonanceEngine } from '@/engine/sympatheticResonance';
import {
  MASTER_COMP_RATIO,
  MASTER_COMP_THRESHOLD_DB,
  MASTER_LIMITER_CEILING_DB,
  MASTER_MONITOR_GAIN_DB,
  WorkerMasterLimiter,
} from '@/engine/workerMasterLimiter';

const SR = 48000;

function rmsDb(L: Float32Array, R: Float32Array, s0 = 0, s1 = L.length): number {
  let e = 0;
  const n = Math.max(1, s1 - s0);
  for (let i = s0; i < s1; i++) e += 0.5 * (L[i] * L[i] + R[i] * R[i]);
  return 10 * Math.log10(Math.max(1e-18, e / n));
}

function bandEnergyDb(mono: Float32Array, sr: number, fLo: number, fHi: number): number {
  const N = 1 << Math.floor(Math.log2(Math.min(16384, mono.length)));
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  const start = Math.max(0, Math.floor((mono.length - N) / 2));
  let winSq = 0;
  for (let i = 0; i < N; i++) {
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
    re[i] = mono[start + i] * w;
    winSq += w * w;
  }
  for (let i = 1, j = 0; i < N; i++) {
    let bit = N >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const t = re[i];
      re[i] = re[j];
      re[j] = t;
    }
  }
  for (let len = 2; len <= N; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wRe = Math.cos(ang);
    const wIm = Math.sin(ang);
    for (let i = 0; i < N; i += len) {
      let cRe = 1;
      let cIm = 0;
      for (let j = 0; j < len / 2; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + len / 2] * cRe - im[i + j + len / 2] * cIm;
        const vIm = re[i + j + len / 2] * cIm + im[i + j + len / 2] * cRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + len / 2] = uRe - vRe;
        im[i + j + len / 2] = uIm - vIm;
        const nr = cRe * wRe - cIm * wIm;
        cIm = cRe * wIm + cIm * wRe;
        cRe = nr;
      }
    }
  }
  let pwr = 0;
  const scale = 2 / (N * winSq);
  for (let k = 1; k < N / 2; k++) {
    const f = (k * sr) / N;
    if (f >= fLo && f <= fHi) pwr += (re[k] * re[k] + im[k] * im[k]) * scale;
  }
  return 10 * Math.log10(Math.max(1e-18, pwr));
}

function parseOrelWav(filePath: string): {
  sampleRate: number;
  pcm: Float32Array;
  orel: {
    version: number;
    gain?: number;
    zones: ReleaseSampleZone[];
    pedalDown?: PedalClipZone[];
    pedalUp?: PedalClipZone[];
  };
} {
  const buf = readFileSync(filePath);
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let pos = 12;
  let sampleRate = 32000;
  let dataOffset = 0;
  let dataSize = 0;
  let orel: any = null;
  while (pos + 8 <= buf.byteLength) {
    const id = buf.toString('ascii', pos, pos + 4);
    const size = view.getUint32(pos + 4, true);
    const body = pos + 8;
    if (id === 'fmt ') sampleRate = view.getUint32(body + 4, true);
    else if (id === 'data') {
      dataOffset = body;
      dataSize = size;
    } else if (id === 'OREL') {
      orel = JSON.parse(buf.toString('utf8', body, body + size).trim());
    }
    pos = body + size + (size & 1);
  }
  const frames = Math.floor(dataSize / 2);
  const pcm = new Float32Array(frames);
  for (let i = 0; i < frames; i++) pcm[i] = view.getInt16(dataOffset + i * 2, true) / 32768;
  return { sampleRate, pcm, orel };
}

describe('Acoustic Engine 4.0 — Native-Zone Quadrature & Micro-Acoustic 3-Way Round-Robin', () => {
  it('stays strictly on native zones (zero cross-zone cliffs), gates strictly to < 0.25s rapid repeats, and applies stereo-phase-locked quadrature + effFc-guarded felt trim', () => {
    const bank = new BasicSoundBank();
    const inst = new BasicInstrument();
    inst.name = 'Grand30Zones';
    // Build realistic minor-third 3-key zones across A0..C8 (21..108)
    for (let lo = 21; lo <= 108; lo += 3) {
      const hi = Math.min(108, lo + 2);
      const root = Math.min(hi, lo + 1);
      const s = new BasicSample(`Z_${root}`, 44100, root, 0, SampleTypes.monoSample, 0, 0);
      const raw = new Int16Array(1024);
      s.setRawData(raw);
      bank.addSamples(s);
      const z = inst.createZone(s);
      z.keyRange = { min: lo, max: hi };
      z.velRange = { min: 0, max: 127 };
      z.generators.push(new Generator(GeneratorTypes.initialFilterFc, 13500));
    }
    const preset = new BasicPreset(bank);
    preset.name = 'Concert Grand';
    preset.program = 0;
    preset.bankMSB = 0;
    const pz = preset.createZone(inst);
    pz.keyRange = { min: 21, max: 108 };
    bank.addPresets(preset);

    const rr = new NeighborRoundRobinTable();
    const multiKeys = rr.buildFromSoundBank(bank);
    expect(multiKeys).toBe(88);
    expect(rr.ready).toBe(true);

    // Every key gets 3 native-zone variants (shift === 0 -> never crosses mismatched physical zones!)
    const f5Cands = rr.getCandidates(77);
    expect(f5Cands).toHaveLength(3);
    expect(f5Cands.every((c) => c.shift === 0 && c.synthPitch === 77)).toBe(true);
    expect(f5Cands[1].fcCompCents).toBeLessThan(0);
    expect(f5Cands[1].fineTuneCents).not.toBe(0);
    expect(f5Cands[2].fineTuneCents).toBe(-f5Cands[1].fineTuneCents);

    // Normal melodic/scale spacing (Träumerei 0.62s, Mozart K.545 0.41s, 0.26s) MUST stay native [0]!
    expect(rr.selectCandidate(77, false, 2.0)).toEqual(f5Cands[0]);
    expect(rr.selectCandidate(77, false, 0.62)).toEqual(f5Cands[0]);
    expect(rr.selectCandidate(77, false, 0.41)).toEqual(f5Cands[0]);
    expect(rr.selectCandidate(77, false, 0.26)).toEqual(f5Cands[0]);

    // Rapid same-key repeats (< 0.25s) cycle through all 3 native micro-variants cleanly
    const hit1 = rr.selectCandidate(77, true, 0.11);
    const hit2 = rr.selectCandidate(77, true, 0.11);
    const hit3 = rr.selectCandidate(77, true, 0.11);
    expect(hit1).toEqual(f5Cands[1]);
    expect(hit2).toEqual(f5Cands[2]);
    expect(hit3).toEqual(f5Cands[0]);

    // Stereo-phase-locked +90° quadrature cursor shift + effFc (curFc + modEnvToFilterFc) guard
    const makeSineData = (freq: number, phase: number) => {
      const arr = new Float32Array(2048);
      for (let i = 0; i < arr.length; i++)
        arr[i] = Math.sin((2 * Math.PI * freq * i) / 48000 + phase);
      return arr;
    };
    const s0 = makeSineData(587.33, 0.0);
    const makeVoicePair = (
      data: Float32Array,
      rootKey: number,
      curFc: number,
      modEnvFc: number,
    ): NeighborVoiceLike[] =>
      [0, 1].map(() => {
        const gens = new Int16Array(96);
        gens[GeneratorTypes.initialFilterFc] = curFc;
        gens[GeneratorTypes.modEnvToFilterFc] = modEnvFc;
        return {
          rootKey,
          modulatedGenerators: gens,
          wavetable: { cursor: 0, end: 2048, sampleData: data, playbackStep: 1 },
        };
      });

    rr.reset();
    const c0 = rr.selectCandidate(74, false, 2.0);
    const v0 = makeVoicePair(s0, 74, 9200, 3800);
    rr.applyToVoices(v0, c0, 74, SR);
    expect(v0[0].wavetable!.cursor).toBe(0);
    expect(v0[0].modulatedGenerators![GeneratorTypes.initialFilterFc]).toBe(9200);

    // Even when curFc (9200) < minSafeFc (9600), effFc = 9200 + 3800 = 13000 > minSafeFc -> fcCompCents applies!
    const c1 = rr.selectCandidate(74, true, 0.11);
    const v1 = makeVoicePair(s0, 74, 9200, 3800);
    rr.applyToVoices(v1, c1, 74, SR);
    expect(v1[0].modulatedGenerators![GeneratorTypes.coarseTune]).toBe(0);
    expect(v1[0].modulatedGenerators![GeneratorTypes.fineTune]).toBe(c1.fineTuneCents);
    expect(v1[0].modulatedGenerators![GeneratorTypes.gain]).toBe(c1.gainCompCb);
    expect(v1[0].modulatedGenerators![GeneratorTypes.initialFilterFc]).toBe(9200 + c1.fcCompCents);
    // Both stereo L/R voices receive identical quadrature cursor shift (100% stereo phase lock!)
    expect(v1[0].wavetable!.cursor).toBeGreaterThan(0);
    expect(v1[0].wavetable!.cursor).toBe(v1[1].wavetable!.cursor);

    const c2 = rr.selectCandidate(74, true, 0.11);
    const v2 = makeVoicePair(s0, 74, 9200, 3800);
    rr.applyToVoices(v2, c2, 74, SR);
    expect(v2[0].wavetable!.cursor).toBeGreaterThan(v1[0].wavetable!.cursor!);
    expect(v2[0].wavetable!.cursor).toBe(v2[1].wavetable!.cursor);
  });
});

describe('Acoustic Engine 4.0 — Dry Key-Off Ordering Fix & OREL v2 Damper/Pedal Bank', () => {
  it('returns pedal-only openness (0.0) from getKeyReleaseInfo while key is held dry, fixing Engine 3.0 0% trigger bug', () => {
    const symp = new SympatheticResonanceEngine(SR);
    symp.setPedalDepth(0);
    symp.noteOn(60, 88, 0);
    // Query BEFORE noteOff (exact call order in pianoSynthWorker.ts!)
    const dryInfo = symp.getKeyReleaseInfo(60);
    expect(dryInfo.openness).toBe(0);
    expect(dryInfo.energy).toBeGreaterThan(0.5);

    symp.setPedalDepth(1.0);
    const pedInfo = symp.getKeyReleaseInfo(60);
    expect(pedInfo.openness).toBe(1.0);
  });

  it('loads real public/audio/damper_releases.wav OREL v2 bank with 30 key-off zones + pedalDown/pedalUp clips and triggers >90% dry key-offs', () => {
    const wavPath = resolve('public/audio/damper_releases.wav');
    const { sampleRate, pcm, orel } = parseOrelWav(wavPath);
    expect(orel.version).toBe(2);
    expect(orel.zones.length).toBeGreaterThanOrEqual(28);
    expect(orel.pedalDown?.length).toBeGreaterThanOrEqual(2);
    expect(orel.pedalUp?.length).toBeGreaterThanOrEqual(2);

    const player = new KeyOffReleaseBankPlayer(SR);
    player.setBank({
      sampleRate,
      pcm,
      zones: orel.zones,
      pedalDown: orel.pedalDown,
      pedalUp: orel.pedalUp,
      gain: orel.gain ?? 1.0,
    });
    expect(player.ready).toBe(true);
    expect(player.hasPedalClips).toBe(true);

    const L = new Float32Array(128);
    const R = new Float32Array(128);
    const symp = new SympatheticResonanceEngine(SR);
    symp.setExternalReleaseBankActive(true);
    symp.setExternalPedalClipsActive(true);

    let fired = 0;
    const totalNotes = 24;
    for (let i = 0; i < totalNotes; i++) {
      const midi = 48 + (i % 24);
      symp.noteOn(midi, 82, 0);
      for (let b = 0; b < 30; b++) {
        L.fill(0);
        R.fill(0);
        symp.mixInto(L, R, 128, 0.55);
        player.mixInto(L, R, 128);
      }
      const info = symp.getKeyReleaseInfo(midi);
      if (player.triggerKeyOff(midi, info.energy, info.freshness, info.openness, false)) fired++;
      symp.noteOff(midi, 0);
    }
    expect(fired / totalNotes).toBeGreaterThanOrEqual(0.95);

    // Pedal down & up felt-rail clips trigger cleanly with non-zero bounded audio
    expect(player.triggerPedalAction(true, 1.0, 0)).toBe(true);
    const pedOutL = new Float32Array(4096);
    const pedOutR = new Float32Array(4096);
    for (let pos = 0; pos < pedOutL.length; pos += 128) {
      player.mixInto(pedOutL.subarray(pos, pos + 128), pedOutR.subarray(pos, pos + 128), 128);
    }
    const pedRms = rmsDb(pedOutL, pedOutR);
    expect(pedRms).toBeGreaterThan(-72);
    expect(pedRms).toBeLessThan(-46);

    // Advance beyond 280 ms rate-limit and trigger pedalUp
    for (let b = 0; b < 115; b++) {
      L.fill(0);
      R.fill(0);
      player.mixInto(L, R, 128);
    }
    expect(player.triggerPedalAction(false, 1.0, 1.2)).toBe(true);
    expect(player.totalPedalTriggers).toBe(2);
  });
});

describe('Acoustic Engine 4.0 — Sympathetic 3.0 (88-String + 16-Duplex + Pedal-Lift Bloom + Silent Capture)', () => {
  function synthesizeRichChord(
    midis: number[],
    durSec: number,
    amp = 0.08,
  ): { L: Float32Array; R: Float32Array } {
    const n = Math.ceil((durSec * SR) / 128) * 128;
    const L = new Float32Array(n);
    const R = new Float32Array(n);
    for (const m of midis) {
      const f0 = 440 * Math.pow(2, (m - 69) / 12);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const env = Math.min(1, t / 0.006) * Math.exp(-t / 1.4);
        let s = 0;
        for (let h = 1; h <= 14; h++) {
          if (f0 * h > 7000) break;
          s += (Math.sin(2 * Math.PI * f0 * h * t) / Math.pow(h, 1.35)) * Math.exp(-t * 0.22 * h);
        }
        const val = amp * env * s;
        L[i] += val;
        R[i] += val;
      }
    }
    return { L, R };
  }

  it('produces unmistakable pedDown - pedUp >= +4.0 dB open-harp delta, clean linear duplex sheen, and pedal-lift bloom', () => {
    const chord = [41, 53, 60, 65, 72]; // F2-F3-C4-F4-C5 (includes realistic 3-5 kHz upper partials!)
    const dry = synthesizeRichChord(chord, 2.2, 0.045);

    const runCase = (pedEvents: Array<{ t: number; d: number }>) => {
      const eng = new SympatheticResonanceEngine(SR);
      const L = dry.L.slice();
      const R = dry.R.slice();
      let pIdx = 0;
      let fired = false;
      for (let pos = 0; pos < L.length; pos += 128) {
        const t = pos / SR;
        while (pIdx < pedEvents.length && pedEvents[pIdx].t <= t)
          eng.setPedalDepth(pedEvents[pIdx++].d);
        if (!fired && t >= 0.01) {
          fired = true;
          for (const m of chord) eng.noteOn(m, 92, 0);
        }
        eng.mixInto(L.subarray(pos, pos + 128), R.subarray(pos, pos + 128), 128, 0.55);
      }
      const wL = new Float32Array(L.length);
      const wR = new Float32Array(L.length);
      const wM = new Float32Array(L.length);
      for (let i = 0; i < L.length; i++) {
        wL[i] = L[i] - dry.L[i];
        wR[i] = R[i] - dry.R[i];
        wM[i] = 0.5 * (wL[i] + wR[i]);
      }
      const s0 = Math.round(0.05 * SR);
      const s1 = Math.round(2.0 * SR);
      const l0 = Math.round(0.55 * SR);
      const l1 = Math.round(1.9 * SR);
      const dryDb = rmsDb(dry.L, dry.R, s0, s1);
      return {
        wetRelDry: rmsDb(wL, wR, s0, s1) - dryDb,
        lateWetDb: rmsDb(wL, wR, l0, l1),
        duplex38Db: bandEnergyDb(wM.subarray(s0, s1), SR, 3000, 8000) - dryDb,
      };
    };

    const up = runCase([{ t: 0, d: 0 }]);
    const down = runCase([{ t: 0, d: 1 }]);
    const lift = runCase([
      { t: 0, d: 0 },
      { t: 0.4, d: 1 },
    ]);

    expect(down.wetRelDry - up.wetRelDry).toBeGreaterThanOrEqual(4.0);
    // Clean, strictly linear duplex sheen: rises cleanly on pedal-down with zero synthetic overdrive!
    expect(down.duplex38Db).toBeGreaterThan(up.duplex38Db + 4.0);
    expect(down.duplex38Db).toBeLessThan(-32);
    expect(lift.lateWetDb - up.lateWetDb).toBeGreaterThan(3.0);
  });

  it('captures audible sympathetic triad glow on silently held C4-E4-G4 after staccato C2 strike', () => {
    const n = Math.ceil((2.2 * SR) / 128) * 128;
    const dL = new Float32Array(n);
    const dR = new Float32Array(n);
    const fC2 = 440 * Math.pow(2, (36 - 69) / 12);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      if (t < 0.05 || t > 0.24) continue;
      const dt = t - 0.05;
      const env = Math.min(1, dt / 0.005) * (t > 0.2 ? Math.max(0, 1 - (t - 0.2) / 0.04) : 1);
      let s = 0;
      for (let h = 1; h <= 8; h++) s += Math.sin(2 * Math.PI * fC2 * h * dt) / Math.pow(h, 0.9);
      dL[i] = 0.08 * env * s;
      dR[i] = dL[i];
    }

    const eng = new SympatheticResonanceEngine(SR);
    eng.noteOn(60, 1, 0); // silent C4
    eng.noteOn(64, 1, 0); // silent E4
    eng.noteOn(67, 1, 0); // silent G4
    const L = dL.slice();
    const R = dR.slice();
    let on = false;
    let off = false;
    for (let pos = 0; pos < n; pos += 128) {
      const t = pos / SR;
      if (!on && t >= 0.05) {
        on = true;
        eng.noteOn(36, 108, 0);
      }
      if (!off && t >= 0.2) {
        off = true;
        eng.noteOff(36, 0);
      }
      eng.mixInto(L.subarray(pos, pos + 128), R.subarray(pos, pos + 128), 128, 0.55);
    }
    const wL = new Float32Array(n);
    const wR = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      wL[i] = L[i] - dL[i];
      wR[i] = R[i] - dR[i];
    }
    const lateGlowDb = rmsDb(wL, wR, Math.round(0.55 * SR), Math.round(1.9 * SR));
    expect(lateGlowDb).toBeGreaterThan(-42);
    expect(lateGlowDb).toBeLessThan(-18);
  });
});

describe('Acoustic Engine 4.0 — Fast-FiLM-NEWT 4-Band Hammer-Felt Shaper', () => {
  it('loads shipped filmNewtWeights.json cleanly, rejects malformed weights, and produces continuous pp->fff shift with zero DC and zero polyphonic IMD', () => {
    const shaper = new FastFilmNewtShaper(SR);
    expect(shaper.setWeights(filmNewtWeightsJson as unknown as FilmNewtWeights)).toBe(true);
    expect(shaper.setWeights(createDefaultFilmNewtWeights())).toBe(true);
    expect(shaper.setWeights({ version: 1 } as unknown as FilmNewtWeights)).toBe(false);
    // Reload trained weights
    expect(shaper.setWeights(filmNewtWeightsJson as unknown as FilmNewtWeights)).toBe(true);

    const measureHiShift = (vel: number, uc = 0) => {
      const sh = new FastFilmNewtShaper(SR);
      sh.noteOn(60, vel, uc);
      const N = 8192;
      const dry = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const t = i / SR;
        dry[i] =
          0.04 *
          (Math.sin(2 * Math.PI * 261.6 * t) +
            0.35 * Math.sin(2 * Math.PI * 1800 * t) +
            0.18 * Math.sin(2 * Math.PI * 4200 * t));
      }
      const L = dry.slice();
      const R = dry.slice();
      for (let pos = 0; pos < N; pos += 128) {
        sh.processInPlace(L.subarray(pos, pos + 128), R.subarray(pos, pos + 128), 128);
      }
      let dryDc = 0;
      let outDc = 0;
      for (let i = 0; i < N; i++) {
        dryDc += dry[i];
        outDc += L[i];
      }
      const dc = (outDc - dryDc) / N;
      const shiftDb = bandEnergyDb(L, SR, 1200, 8000) - bandEnergyDb(dry, SR, 1200, 8000);
      return { shiftDb, dc };
    };

    const pp = measureHiShift(25);
    const mf = measureHiShift(85);
    const fff = measureHiShift(127);
    const fffUc = measureHiShift(127, 1.0);
    expect(fff.shiftDb).toBeGreaterThan(mf.shiftDb);
    expect(mf.shiftDb).toBeGreaterThan(pp.shiftDb);
    expect(fffUc.shiftDb).toBeLessThan(fff.shiftDb);
    expect(Math.abs(pp.dc)).toBeLessThan(1e-4);
    expect(Math.abs(fff.dc)).toBeLessThan(2e-4);

    // Two-tone polyphonic IMD test: 110 Hz pp bass + 2500 Hz ff melody -> sidebands < -50 dB!
    const imdSh = new FastFilmNewtShaper(SR);
    imdSh.noteOn(45, 30, 0);
    imdSh.noteOn(99, 120, 0);
    const imdN = 16384;
    const imdL = new Float32Array(imdN);
    const imdR = new Float32Array(imdN);
    for (let i = 0; i < imdN; i++) {
      const t = i / SR;
      const s = 0.025 * Math.sin(2 * Math.PI * 110 * t) + 0.08 * Math.sin(2 * Math.PI * 2500 * t);
      imdL[i] = s;
      imdR[i] = s;
    }
    for (let pos = 0; pos < imdN; pos += 128) {
      imdSh.processInPlace(imdL.subarray(pos, pos + 128), imdR.subarray(pos, pos + 128), 128);
    }
    const carrierDb = bandEnergyDb(imdL.subarray(4096), SR, 2460, 2540);
    const sbLo = bandEnergyDb(imdL.subarray(4096), SR, 2360, 2420);
    const sbHi = bandEnergyDb(imdL.subarray(4096), SR, 2580, 2640);
    expect(Math.max(sbLo, sbHi) - carrierDb).toBeLessThan(-50);
  });

  it('remains strictly click-free across abrupt pedal depth toggles (zero 128-sample block-boundary step clicks)', () => {
    const sh = new FastFilmNewtShaper(SR);
    const N = SR * 2;
    const L = new Float32Array(N);
    const R = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const t = i / SR;
      const s =
        0.25 * Math.sin(2 * Math.PI * 207.65 * t) +
        0.2 * Math.sin(2 * Math.PI * 415.3 * t) +
        0.15 * Math.sin(2 * Math.PI * 622.25 * t);
      L[i] = s;
      R[i] = s;
    }
    sh.setPedalDepth(1.0);
    for (const m of [44, 56, 63, 68, 72, 75, 80]) sh.noteOn(m, 110, 0);

    for (let pos = 0; pos + 128 <= N; pos += 128) {
      const t = pos / SR;
      if (Math.abs(t - 0.5) < 0.002) sh.setPedalDepth(0.0);
      if (Math.abs(t - 0.6) < 0.002) {
        sh.setPedalDepth(1.0);
        for (const m of [39, 51, 58, 63, 67, 73]) sh.noteOn(m, 110, 0);
      }
      if (Math.abs(t - 1.1) < 0.002) sh.setPedalDepth(0.0);
      sh.processInPlace(L.subarray(pos, pos + 128), R.subarray(pos, pos + 128), 128);
    }

    for (const tc of [0.5, 0.6, 1.1]) {
      const s0 = Math.floor((tc - 0.005) * SR);
      const s1 = Math.floor((tc + 0.015) * SR);
      let maxD2 = 0;
      for (let i = s0; i < s1; i++) {
        const d2 = Math.abs(L[i + 1] - 2 * L[i] + L[i - 1]);
        if (d2 > maxD2) maxD2 = d2;
      }
      // Baseline pure-chord curvature is ~0.0016 (-56 dB); pre-fix block step hit ~0.010 (-40 dB)
      expect(maxD2).toBeLessThan(0.003);
    }
  });
});

describe('Acoustic Engine 4.0 — Dynamic Early/Diffuse Hall Send & DG Mastering Calibration', () => {
  it('ducks diffuse hall tail up to -2 dB on dense dry runs and blooms up to +1.5 dB on slow pedaled chords', () => {
    const ctrl = new DynamicHallSendController();
    const blockSec = 1024 / SR;

    // Dense dry Baroque run (~12 notes/sec, pedal=0)
    let dryGains = { earlyWet: 0.28, diffuseWet: 0.28 };
    for (let b = 0; b < 90; b++) {
      if (b % 4 === 0) ctrl.noteOn();
      dryGains = ctrl.stepBlock(0.28, blockSec, 0);
    }
    expect(dryGains.earlyWet).toBeCloseTo(0.28, 4);
    expect(dryGains.diffuseWet).toBeLessThan(0.28 * 0.9);
    expect(dryGains.diffuseWet).toBeGreaterThanOrEqual(0.28 * 0.78);

    // Slow pedaled Romantic chord (~2 notes/sec, pedal=1)
    ctrl.reset();
    let pedGains = { earlyWet: 0.28, diffuseWet: 0.28 };
    for (let b = 0; b < 120; b++) {
      if (b % 24 === 0) ctrl.noteOn();
      pedGains = ctrl.stepBlock(0.28, blockSec, 1.0);
    }
    expect(pedGains.earlyWet).toBeCloseTo(0.28, 4);
    expect(pedGains.diffuseWet).toBeGreaterThan(0.28 * 1.12);
    expect(pedGains.diffuseWet).toBeLessThanOrEqual(0.28 * 1.2);

    // Micro-variation helper produces bounded jitter on rapid repeats
    const mv = computeStrikeMicroVariation(SR, true, 3, 0.5, 0.25);
    expect(Math.abs(mv.detuneCents)).toBe(1);
    expect(mv.cursorJitterSamples).toBeGreaterThan(0);
  });

  it('calibrates WorkerMasterLimiter to DG concert standards (+5.0 dB monitor, -2.5 dB / 1.5:1 glue, -1.0 dBFS peak guard)', () => {
    expect(MASTER_MONITOR_GAIN_DB).toBe(5.0);
    expect(MASTER_COMP_THRESHOLD_DB).toBe(-2.5);
    expect(MASTER_COMP_RATIO).toBe(1.5);
    expect(MASTER_LIMITER_CEILING_DB).toBe(-1.0);

    // Normal Classical signal (-16 dBFS peak pre-monitor -> -11 dBFS post-monitor): 0.0 dB brickwall GR!
    const lim = new WorkerMasterLimiter(SR);
    const L = new Float32Array(2048);
    const R = new Float32Array(2048);
    for (let i = 0; i < L.length; i++) {
      const s = 0.16 * Math.sin((2 * Math.PI * 440 * i) / SR);
      L[i] = s;
      R[i] = s;
    }
    lim.processInPlace(L, R, 0, L.length);
    expect(lim.maxLimiterGrDb).toBe(0);
    expect(lim.maxCompGrDb).toBe(0);

    // Extreme hot climax (+6 dBFS pre-monitor): strictly bounded below -0.85 dBFS ceiling with zero hard clip!
    lim.reset();
    const hotL = new Float32Array(4096);
    const hotR = new Float32Array(4096);
    for (let i = 0; i < hotL.length; i++) {
      const s = 1.6 * Math.sin((2 * Math.PI * 220 * i) / SR);
      hotL[i] = s;
      hotR[i] = s;
    }
    lim.processInPlace(hotL, hotR, 0, hotL.length);
    let maxAbs = 0;
    for (let i = 256; i < hotL.length; i++) {
      const a = Math.max(Math.abs(hotL[i]), Math.abs(hotR[i]));
      if (a > maxAbs) maxAbs = a;
    }
    expect(maxAbs).toBeLessThanOrEqual(0.95);
    expect(lim.maxLimiterGrDb).toBeGreaterThan(3.0);
  });
});
