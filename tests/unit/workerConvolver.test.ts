import { describe, expect, it } from 'vitest';
import {
  CONV_BLOCK,
  computeWebAudioIrScale,
  MASTER_MONITOR_GAIN_DB,
  WorkerHallConvolver,
  WorkerMasterLimiter,
} from '@/engine/workerConvolver';

function apply90HzHighpass(input: Float32Array, sr: number): Float32Array {
  const w0 = (2 * Math.PI * 90) / sr;
  const cosW0 = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * Math.SQRT1_2);
  const a0 = 1 + alpha;
  const b0 = ((1 + cosW0) * 0.5) / a0;
  const b1 = -(1 + cosW0) / a0;
  const b2 = ((1 + cosW0) * 0.5) / a0;
  const a1 = (-2 * cosW0) / a0;
  const a2 = (1 - alpha) / a0;
  const out = new Float32Array(input.length);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

describe('WorkerHallConvolver (NUPOLA)', () => {
  it('matches exact stereo time-domain linear convolution across head and tail stages', () => {
    const sr = 48000;
    // IR spanning both Stage 1 (8 * 1024 = 8192) and Stage 2 (tail partitions of 8192)
    const irLen = 20000;
    const irL = new Float32Array(irLen);
    const irR = new Float32Array(irLen);
    let s = 42;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return (s / 0x100000000) * 2 - 1;
    };
    for (let i = 0; i < irLen; i++) {
      const env = Math.exp(-i / 6000) * 0.05;
      irL[i] = rand() * env;
      irR[i] = rand() * env;
    }

    const totalSamples = CONV_BLOCK * 24; // 24576 samples (crosses 3 tail blocks)
    const dryL = new Float32Array(totalSamples);
    const dryR = new Float32Array(totalSamples);
    for (let i = 0; i < totalSamples; i++) {
      dryL[i] = i < 16384 ? rand() * 0.4 : 0;
      dryR[i] = i < 16384 ? rand() * 0.4 : 0;
    }

    const bufL = new Float32Array(dryL);
    const bufR = new Float32Array(dryR);
    const wetGain = 0.65;
    const conv = new WorkerHallConvolver(sr);
    conv.setImpulseResponse(irL, irR, sr);
    for (let off = 0; off < totalSamples; off += CONV_BLOCK) {
      conv.processBlock1024InPlace(bufL, bufR, off, wetGain);
    }

    // Direct reference: dry + wetGain * (HP90(dry) * (ir * scale))
    const scale = computeWebAudioIrScale(irL, irR, sr);
    const hpL = apply90HzHighpass(dryL, sr);
    const hpR = apply90HzHighpass(dryR, sr);
    const checkpoints = [0, 511, 1024, 4096, 8191, 8192, 9500, 16384, 18432, 23500];
    let maxErr = 0;
    for (const n of checkpoints) {
      let wetL = 0;
      let wetR = 0;
      const limit = Math.min(n, irLen - 1);
      for (let k = 0; k <= limit; k++) {
        wetL += hpL[n - k] * irL[k] * scale;
        wetR += hpR[n - k] * irR[k] * scale;
      }
      const refL = dryL[n] + wetL * wetGain;
      const refR = dryR[n] + wetR * wetGain;
      maxErr = Math.max(maxErr, Math.abs(bufL[n] - refL), Math.abs(bufR[n] - refR));
    }
    expect(maxErr).toBeLessThan(1e-5);
  });

  it('clears all head and tail reverberation state on reset()', () => {
    const sr = 48000;
    const irLen = 12000;
    const irL = new Float32Array(irLen);
    const irR = new Float32Array(irLen);
    irL[0] = 0.5;
    irL[9000] = 0.5;
    irR[0] = 0.5;
    irR[9000] = 0.5;

    const conv = new WorkerHallConvolver(sr);
    conv.setImpulseResponse(irL, irR, sr);

    const impL = new Float32Array(CONV_BLOCK);
    const impR = new Float32Array(CONV_BLOCK);
    impL[0] = 1;
    impR[0] = 1;
    conv.processBlock1024InPlace(impL, impR, 0, 1);
    expect(impL[0]).toBeGreaterThan(1.0);

    conv.reset();
    const zerosL = new Float32Array(CONV_BLOCK);
    const zerosR = new Float32Array(CONV_BLOCK);
    for (let b = 0; b < 12; b++) {
      zerosL.fill(0);
      zerosR.fill(0);
      conv.processBlock1024InPlace(zerosL, zerosR, 0, 1);
      for (let i = 0; i < CONV_BLOCK; i++) {
        expect(Math.abs(zerosL[i])).toBeLessThan(1e-6);
        expect(Math.abs(zerosR[i])).toBeLessThan(1e-6);
      }
    }
  });

  it('keeps Stage 2 unallocated for short IRs (<= 8192) and clears tail partitions when replaced by a shorter IR', () => {
    const sr = 48000;
    const shortIrLen = 4096;
    const shortIrL = new Float32Array(shortIrLen);
    const shortIrR = new Float32Array(shortIrLen);
    shortIrL[0] = 0.4;
    shortIrL[2048] = 0.25;
    shortIrR[0] = 0.3;
    shortIrR[3000] = 0.2;

    const conv = new WorkerHallConvolver(sr);
    conv.setImpulseResponse(shortIrL, shortIrR, sr);
    expect(conv.ready).toBe(true);

    // Stage 2 stage & buffers must remain unallocated for IR length <= 8192
    const internal = conv as unknown as {
      tailStage: unknown;
      tailInL: Float32Array | null;
      tailInR: Float32Array | null;
      tailOutL: Float32Array | null;
      tailOutR: Float32Array | null;
    };
    expect(internal.tailStage).toBeNull();
    expect(internal.tailInL).toBeNull();
    expect(internal.tailInR).toBeNull();
    expect(internal.tailOutL).toBeNull();
    expect(internal.tailOutR).toBeNull();

    // Verify exact linear convolution on short IR
    const totalSamples = CONV_BLOCK * 6;
    const dryL = new Float32Array(totalSamples);
    const dryR = new Float32Array(totalSamples);
    dryL[0] = 0.8;
    dryR[0] = -0.6;
    const bufL = new Float32Array(dryL);
    const bufR = new Float32Array(dryR);
    for (let off = 0; off < totalSamples; off += CONV_BLOCK) {
      conv.processBlock1024InPlace(bufL, bufR, off, 0.75);
    }
    const scale = computeWebAudioIrScale(shortIrL, shortIrR, sr);
    const hpL = apply90HzHighpass(dryL, sr);
    const hpR = apply90HzHighpass(dryR, sr);
    let maxErr = 0;
    for (const n of [0, 512, 2048, 3000, 5000]) {
      let wetL = 0;
      let wetR = 0;
      const limit = Math.min(n, shortIrLen - 1);
      for (let k = 0; k <= limit; k++) {
        wetL += hpL[n - k] * shortIrL[k] * scale;
        wetR += hpR[n - k] * shortIrR[k] * scale;
      }
      maxErr = Math.max(
        maxErr,
        Math.abs(bufL[n] - (dryL[n] + wetL * 0.75)),
        Math.abs(bufR[n] - (dryR[n] + wetR * 0.75)),
      );
    }
    expect(maxErr).toBeLessThan(1e-5);

    // Load a long IR (> 8192) to allocate Stage 2, then replace with a short IR
    const longIrL = new Float32Array(12000);
    const longIrR = new Float32Array(12000);
    longIrL[0] = 0.5;
    longIrL[9000] = 0.5;
    longIrR[0] = 0.5;
    longIrR[9000] = 0.5;
    conv.setImpulseResponse(longIrL, longIrR, sr);
    expect(internal.tailStage).not.toBeNull();

    // Replace with a 1-sample short IR and verify no tail impulse leaks at sample 9000
    const tinyIrL = new Float32Array([0.5]);
    const tinyIrR = new Float32Array([0.5]);
    conv.setImpulseResponse(tinyIrL, tinyIrR, sr);

    const outL = new Float32Array(CONV_BLOCK * 12);
    const outR = new Float32Array(CONV_BLOCK * 12);
    outL[0] = 1;
    outR[0] = 1;
    for (let off = 0; off < outL.length; off += CONV_BLOCK) {
      conv.processBlock1024InPlace(outL, outR, off, 1);
    }
    for (let i = 8192; i < outL.length; i++) {
      expect(Math.abs(outL[i])).toBeLessThan(1e-5);
      expect(Math.abs(outR[i])).toBeLessThan(1e-5);
    }

    // Empty IR resets ready state
    conv.setImpulseResponse(new Float32Array(0), new Float32Array(0), sr);
    expect(conv.ready).toBe(false);
    expect(conv.isTrueStereo).toBe(false);
  });

  it('matches exact 4-channel True-Stereo (LL, LR, RL, RR) matrix convolution across head and tail stages and falls back cleanly to 2-channel', () => {
    const sr = 48000;
    const irLen = 20000; // spans Stage 1 (8192) + Stage 2 (tail 8192 partitions)
    const irLL = new Float32Array(irLen);
    const irLR = new Float32Array(irLen);
    const irRL = new Float32Array(irLen);
    const irRR = new Float32Array(irLen);
    let s = 1337;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return (s / 0x100000000) * 2 - 1;
    };
    for (let i = 0; i < irLen; i++) {
      const env = Math.exp(-i / 6200) * 0.05;
      irLL[i] = rand() * env;
      irLR[i] = rand() * env * 0.72;
      irRL[i] = rand() * env * 0.68;
      irRR[i] = rand() * env;
    }

    const totalSamples = CONV_BLOCK * 24;
    const dryL = new Float32Array(totalSamples);
    const dryR = new Float32Array(totalSamples);
    for (let i = 0; i < totalSamples; i++) {
      dryL[i] = i < 16384 ? rand() * 0.45 : 0;
      dryR[i] = i < 16384 ? rand() * 0.35 : 0;
    }

    const bufL = new Float32Array(dryL);
    const bufR = new Float32Array(dryR);
    const wetGain = 0.55;
    const conv = new WorkerHallConvolver(sr);
    conv.setImpulseResponse(irLL, irRR, sr, irLR, irRL);
    expect(conv.ready).toBe(true);
    expect(conv.isTrueStereo).toBe(true);

    for (let off = 0; off < totalSamples; off += CONV_BLOCK) {
      conv.processBlock1024InPlace(bufL, bufR, off, wetGain);
    }

    // Exact reference:
    // outL = dryL + wetGain * (hpL * LL + hpR * RL) * scale4
    // outR = dryR + wetGain * (hpL * LR + hpR * RR) * scale4
    const scale4 = computeWebAudioIrScale(irLL, irRR, sr, irLR, irRL);
    const scale2 = computeWebAudioIrScale(irLL, irRR, sr);
    expect(scale4).toBeLessThan(scale2 * 0.75); // includes W3C 0.5 true-stereo matrix compensation

    const hpL = apply90HzHighpass(dryL, sr);
    const hpR = apply90HzHighpass(dryR, sr);
    const checkpoints = [0, 511, 1024, 4096, 8191, 8192, 9500, 16384, 18432, 23500];
    let maxErr = 0;
    for (const n of checkpoints) {
      let wetL = 0;
      let wetR = 0;
      const limit = Math.min(n, irLen - 1);
      for (let k = 0; k <= limit; k++) {
        wetL += (hpL[n - k] * irLL[k] + hpR[n - k] * irRL[k]) * scale4;
        wetR += (hpL[n - k] * irLR[k] + hpR[n - k] * irRR[k]) * scale4;
      }
      maxErr = Math.max(
        maxErr,
        Math.abs(bufL[n] - (dryL[n] + wetL * wetGain)),
        Math.abs(bufR[n] - (dryR[n] + wetR * wetGain)),
      );
    }
    expect(maxErr).toBeLessThan(1e-5);

    // Cross-wall reflection test: pure Left-only input excites Right output via LR cross-channel!
    conv.reset();
    const monoLeftL = new Float32Array(CONV_BLOCK * 4);
    const monoLeftR = new Float32Array(CONV_BLOCK * 4);
    monoLeftL[0] = 1.0;
    for (let off = 0; off < monoLeftL.length; off += CONV_BLOCK) {
      conv.processBlock1024InPlace(monoLeftL, monoLeftR, off, 1.0);
    }
    let crossRightE = 0;
    for (let i = 0; i < monoLeftR.length; i++) crossRightE += monoLeftR[i] * monoLeftR[i];
    expect(crossRightE).toBeGreaterThan(1e-5);

    // Switching back to 2-channel IR disables cross-feed completely with zero stale cross-tail bleed
    conv.setImpulseResponse(irLL, irRR, sr);
    expect(conv.isTrueStereo).toBe(false);
    const fbL = new Float32Array(CONV_BLOCK * 12);
    const fbR = new Float32Array(CONV_BLOCK * 12);
    fbL[0] = 1.0;
    for (let off = 0; off < fbL.length; off += CONV_BLOCK) {
      conv.processBlock1024InPlace(fbL, fbR, off, 1.0);
    }
    for (let i = 0; i < fbR.length; i++) {
      expect(Math.abs(fbR[i])).toBeLessThan(1e-6);
    }
  });
});

describe('WorkerMasterLimiter', () => {
  it('passes quiet blocks linearly after 3 ms lookahead and brickwall-limits loud bursts smoothly', () => {
    const limiter = new WorkerMasterLimiter(48000);
    const mon = Math.pow(10, MASTER_MONITOR_GAIN_DB / 20);
    const delay = limiter.latencySamples;
    expect(delay).toBe(144);

    // Quiet constant block: after 144-sample lookahead warm-up, signal passes bit-linearly!
    const quietL = new Float32Array(512).fill(0.02);
    const quietR = new Float32Array(512).fill(-0.02);
    limiter.processInPlace(quietL, quietR, 0, 512);
    for (let i = delay; i < 512; i++) {
      expect(quietL[i]).toBeCloseTo(0.02 * mon, 5);
      expect(quietR[i]).toBeCloseTo(-0.02 * mon, 5);
    }

    // Sudden fortissimo burst from silence -> 2.5 (+8 dBFS): lookahead catches peak BEFORE exit
    // with strictly bounded output <= 0.95 and zero step-click discontinuities!
    limiter.reset();
    const n = 1024;
    const loudL = new Float32Array(n);
    const loudR = new Float32Array(n);
    for (let i = 200; i < n; i++) {
      const s = 2.5 * Math.sin((2 * Math.PI * 440 * (i - 200)) / 48000);
      loudL[i] = s;
      loudR[i] = -s;
    }
    limiter.processInPlace(loudL, loudR, 0, n);
    let maxPeak = 0;
    let maxJump = 0;
    for (let i = 1; i < n; i++) {
      maxPeak = Math.max(maxPeak, Math.abs(loudL[i]), Math.abs(loudR[i]));
      maxJump = Math.max(maxJump, Math.abs(loudL[i] - loudL[i - 1]));
    }
    expect(maxPeak).toBeLessThanOrEqual(0.95);
    // Smooth 440 Hz sinusoid at amplitude 0.88 has max sample step ~0.051 -> no click spike!
    expect(maxJump).toBeLessThan(0.12);
  });
});
