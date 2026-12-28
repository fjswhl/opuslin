import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { StudioGrandPianoPlayer } from '@/engine/pianoAudio';
import {
  CONV_BLOCK,
  computeWebAudioIrScale,
  MASTER_MONITOR_GAIN_DB,
  WorkerHallConvolver,
  WorkerMasterLimiter,
} from '@/engine/workerConvolver';

function parsePcmWav(buf: Buffer): {
  sampleRate: number;
  numChannels: number;
  channels: Float32Array[];
} {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let pos = 12;
  let audioFormat = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;
  while (pos + 8 <= buf.byteLength) {
    const id = buf.toString('ascii', pos, pos + 4);
    const size = view.getUint32(pos + 4, true);
    const body = pos + 8;
    if (id === 'fmt ') {
      audioFormat = view.getUint16(body, true);
      numChannels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bitsPerSample = view.getUint16(body + 14, true);
      if (audioFormat === 0xfffe && size >= 26) audioFormat = view.getUint16(body + 24, true);
    } else if (id === 'data') {
      dataOffset = body;
      dataSize = size;
    }
    pos = body + size + (size & 1);
  }
  const bytesPerSample = bitsPerSample >> 3;
  const frames = Math.floor(dataSize / (bytesPerSample * numChannels));
  const channels = Array.from({ length: numChannels }, () => new Float32Array(frames));
  let off = dataOffset;
  if (audioFormat === 1 && bitsPerSample === 16) {
    for (let i = 0; i < frames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        channels[ch][i] = view.getInt16(off, true) / 32768;
        off += 2;
      }
    }
  } else if (audioFormat === 1 && bitsPerSample === 24) {
    for (let i = 0; i < frames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const b0 = view.getUint8(off);
        const b1 = view.getUint8(off + 1);
        const b2 = view.getInt8(off + 2);
        channels[ch][i] = ((b2 << 16) | (b1 << 8) | b0) / 8388608;
        off += 3;
      }
    }
  } else {
    throw new Error(`Unsupported WAV format ${audioFormat}/${bitsPerSample}`);
  }
  return { sampleRate, numChannels, channels };
}

function buildTestPcm16Wav(numChannels: number, frames: number, sampleRate = 44100): ArrayBuffer {
  const dataSize = frames * numChannels * 2;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeTag = (off: number, s: string) => {
    for (let i = 0; i < 4; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeTag(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeTag(8, 'WAVE');
  writeTag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeTag(36, 'data');
  view.setUint32(40, dataSize, true);
  let off = 44;
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = i === 10 ? 0.25 * (ch % 2 === 0 ? 1 : -1) : 0;
      view.setInt16(off, Math.round(sample * 32767), true);
      off += 2;
    }
  }
  return ab;
}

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
    // Equal-power diffuse loudness parity: uncorrelated stereo wet power per output channel
    // matches 2-channel stereo exactly (Math.SQRT1_2 compensation vs coherent 0.5).
    let sum2 = 0;
    let sum4 = 0;
    for (let i = 0; i < irLen; i++) {
      const eMain = irLL[i] * irLL[i] + irRR[i] * irRR[i];
      sum2 += eMain;
      sum4 += eMain + irLR[i] * irLR[i] + irRL[i] * irRL[i];
    }
    const diffusePower2 = 0.5 * sum2 * scale2 * scale2;
    const diffusePower4 = 0.5 * sum4 * scale4 * scale4;
    expect(diffusePower4).toBeCloseTo(diffusePower2, 6);
    const symScale4 = computeWebAudioIrScale(irLL, irRR, sr, irLL, irRR);
    expect(symScale4 / scale2).toBeCloseTo(Math.SQRT1_2, 6);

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

  it('keeps all 4 hall IRs True-Stereo 4-ch, balanced, <= 2.5 MiB, with clean richness progression', () => {
    const irFiles = [
      'public/irs/french_salon.wav',
      'public/irs/la_scala_opera.wav',
      'public/irs/musikverein_hall.wav',
      'public/irs/st_nicolaes_church.wav',
    ] as const;

    const totalWetDbByFile: Record<string, number> = {};
    for (const relPath of irFiles) {
      const buf = readFileSync(resolve(process.cwd(), relPath));
      expect(buf.byteLength, `${relPath} size`).toBeLessThanOrEqual(2.5 * 1024 * 1024);

      const parsed = parsePcmWav(buf);
      expect(parsed.numChannels, `${relPath} channels`).toBe(4);
      expect(parsed.sampleRate, `${relPath} sampleRate`).toBe(44100);

      const [ll, lr, rl, rr] = parsed.channels;
      const len = ll.length;
      const scale = computeWebAudioIrScale(ll, rr, parsed.sampleRate, lr, rl);
      let totalSq = 0;
      let outLSq = 0;
      let outRSq = 0;
      let inLSq = 0;
      let inRSq = 0;
      let peak = 0;
      for (let i = 0; i < len; i++) {
        const a = ll[i];
        const b = lr[i];
        const c = rl[i];
        const d = rr[i];
        totalSq += a * a + b * b + c * c + d * d;
        outLSq += a * a + c * c;
        outRSq += b * b + d * d;
        inLSq += a * a + b * b;
        inRSq += c * c + d * d;
        peak = Math.max(peak, Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
      }

      totalWetDbByFile[relPath] = 10 * Math.log10((totalSq / 2) * scale * scale);
      expect(peak, `${relPath} peak`).toBeLessThan(0.98);
      expect(Math.abs(10 * Math.log10(outLSq / outRSq)), `${relPath} L/R out balance`).toBeLessThan(
        0.05,
      );
      expect(Math.abs(10 * Math.log10(inLSq / inRSq)), `${relPath} L/R in balance`).toBeLessThan(
        0.05,
      );

      for (let i = len - 16; i < len; i++) {
        expect(Math.abs(ll[i]), `${relPath} tail L`).toBeLessThan(1e-3);
        expect(Math.abs(rr[i]), `${relPath} tail R`).toBeLessThan(1e-3);
      }
    }

    // Musikverein remains rich, balanced, and tight in concert-stage pre-delay
    const musikBuf = readFileSync(resolve(process.cwd(), 'public/irs/musikverein_hall.wav'));
    expect(musikBuf.byteLength).toBeLessThanOrEqual(950 * 1024);
    const musik = parsePcmWav(musikBuf);
    const [ll, lr, rl, rr] = musik.channels;
    const scaleM = computeWebAudioIrScale(ll, rr, musik.sampleRate, lr, rl);
    const early80Len = Math.min(ll.length, Math.round(0.08 * musik.sampleRate));
    let earlySqM = 0;
    for (let i = 0; i < early80Len; i++) {
      earlySqM += ll[i] ** 2 + lr[i] ** 2 + rl[i] ** 2 + rr[i] ** 2;
    }
    const early80DbM = 10 * Math.log10((earlySqM / 2) * scaleM * scaleM);
    expect(totalWetDbByFile['public/irs/musikverein_hall.wav']).toBeGreaterThanOrEqual(-8.2);
    expect(totalWetDbByFile['public/irs/musikverein_hall.wav']).toBeGreaterThan(
      totalWetDbByFile['public/irs/french_salon.wav'],
    );
    expect(early80DbM).toBeGreaterThanOrEqual(-11.0);

    const firstIpsi = ll.findIndex((v) => Math.abs(v) > 1e-4) / musik.sampleRate;
    const firstContra = lr.findIndex((v) => Math.abs(v) > 1e-4) / musik.sampleRate;
    expect(firstIpsi).toBeGreaterThan(0.005);
    expect(firstIpsi).toBeLessThan(0.011);
    expect(firstContra).toBeGreaterThan(firstIpsi);
    expect(firstContra).toBeLessThan(0.014);
  });

  it('compensates Web Audio ConvolverNode wet gain by Math.SQRT2 only for direct 4-ch True-Stereo buffers', async () => {
    const wav4 = buildTestPcm16Wav(4, 128, 44100);
    const wav2 = buildTestPcm16Wav(2, 128, 44100);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      const body = url.includes('musikverein') ? wav4.slice(0) : wav2.slice(0);
      return new Response(body, { status: 200 });
    });

    const createMockCtx = () => ({
      sampleRate: 44100,
      currentTime: 1.5,
      createBuffer: (channels: number, length: number, sampleRate: number) => {
        const data = Array.from({ length: channels }, () => new Float32Array(length));
        return {
          numberOfChannels: channels,
          length,
          sampleRate,
          duration: length / sampleRate,
          getChannelData: (ch: number) => data[ch],
        } as unknown as AudioBuffer;
      },
      decodeAudioData: async () => {
        const data = [new Float32Array(128), new Float32Array(128)];
        return {
          numberOfChannels: 2,
          length: 128,
          sampleRate: 44100,
          duration: 128 / 44100,
          getChannelData: (ch: number) => data[ch],
        } as unknown as AudioBuffer;
      },
    });

    try {
      // 1. Browser accepts 4-ch ConvolverNode buffer directly -> +3.01 dB (Math.SQRT2) compensation
      const playerDirect = new StudioGrandPianoPlayer();
      const wetGainDirect = {
        gain: {
          value: 0.28,
          setTargetAtTime: vi.fn(),
          cancelScheduledValues: vi.fn(),
        },
      };
      const convDirect = { buffer: null as AudioBuffer | null };
      Object.assign(playerDirect as unknown as Record<string, unknown>, {
        ctx: createMockCtx(),
        hallConvolver: convDirect,
        hallWetGain: wetGainDirect,
      });

      await playerDirect.loadHallIr('musikverein');
      expect(convDirect.buffer?.numberOfChannels).toBe(4);
      expect(wetGainDirect.gain.value).toBeCloseTo(0.28 * Math.SQRT2, 5);

      playerDirect.setReverbWet(0.4);
      expect(wetGainDirect.gain.setTargetAtTime).toHaveBeenLastCalledWith(
        expect.closeTo(0.4 * Math.SQRT2, 5),
        1.5,
        0.02,
      );

      // Switching to a 2-ch IR removes Math.SQRT2 compensation cleanly
      await playerDirect.loadHallIr('french_salon');
      expect(convDirect.buffer?.numberOfChannels).toBe(2);
      expect(wetGainDirect.gain.value).toBeCloseTo(0.4, 5);

      playerDirect.setReverbWet(0.35);
      expect(wetGainDirect.gain.setTargetAtTime).toHaveBeenLastCalledWith(
        expect.closeTo(0.35, 5),
        1.5,
        0.02,
      );

      // 2. Browser rejects 4-ch ConvolverNode buffer -> folded to 2-ch fallback WITHOUT Math.SQRT2!
      const playerFolded = new StudioGrandPianoPlayer();
      const wetGainFolded = {
        gain: {
          value: 0.28,
          setTargetAtTime: vi.fn(),
          cancelScheduledValues: vi.fn(),
        },
      };
      let storedBuf: AudioBuffer | null = null;
      const convFolded = {
        get buffer() {
          return storedBuf;
        },
        set buffer(b: AudioBuffer | null) {
          if (b && b.numberOfChannels === 4) {
            throw new DOMException('4-channel IR unsupported', 'NotSupportedError');
          }
          storedBuf = b;
        },
      };
      Object.assign(playerFolded as unknown as Record<string, unknown>, {
        ctx: createMockCtx(),
        hallConvolver: convFolded,
        hallWetGain: wetGainFolded,
      });

      await playerFolded.loadHallIr('musikverein');
      expect(convFolded.buffer?.numberOfChannels).toBe(2);
      expect(wetGainFolded.gain.value).toBeCloseTo(0.28, 5);

      playerFolded.setReverbWet(0.4);
      expect(wetGainFolded.gain.setTargetAtTime).toHaveBeenLastCalledWith(
        expect.closeTo(0.4, 5),
        1.5,
        0.02,
      );

      // 3. Offline WAV export (`renderOfflineAudio`) matches 1:1 for direct 4-ch, folded 4-ch, and 2-ch
      let reject4ChOffline = false;
      const recordedOfflineWets: number[] = [];
      class MockOfflineAudioContext {
        sampleRate: number;
        destination = {};
        constructor(_channels: number, _length: number, sampleRate: number) {
          this.sampleRate = sampleRate;
        }
        createBuffer(channels: number, length: number, sampleRate: number): AudioBuffer {
          const data = Array.from({ length: channels }, () => new Float32Array(length));
          return {
            numberOfChannels: channels,
            length,
            sampleRate,
            duration: length / sampleRate,
            getChannelData: (ch: number) => data[ch],
          } as unknown as AudioBuffer;
        }
        decodeAudioData = async () => this.createBuffer(2, 128, this.sampleRate);
        createBufferSource() {
          return { buffer: null as AudioBuffer | null, connect: vi.fn(), start: vi.fn() };
        }
        createDynamicsCompressor() {
          return {
            threshold: { value: 0 },
            knee: { value: 0 },
            ratio: { value: 0 },
            attack: { value: 0 },
            release: { value: 0 },
            connect: vi.fn(),
          };
        }
        createBiquadFilter() {
          return { type: 'highpass', frequency: { value: 0 }, connect: vi.fn() };
        }
        createConvolver() {
          let buf: AudioBuffer | null = null;
          return {
            normalize: true,
            get buffer() {
              return buf;
            },
            set buffer(v: AudioBuffer | null) {
              if (reject4ChOffline && v && v.numberOfChannels === 4) {
                throw new DOMException('4-channel IR unsupported', 'NotSupportedError');
              }
              buf = v;
            },
            connect: vi.fn(),
          };
        }
        createGain() {
          const node = {
            gain: {
              _v: 1,
              get value() {
                return this._v;
              },
              set value(v: number) {
                this._v = v;
                recordedOfflineWets.push(v);
              },
            },
            connect: vi.fn(),
          };
          return node;
        }
        startRendering = async () => this.createBuffer(2, 64, this.sampleRate);
      }

      vi.stubGlobal('OfflineAudioContext', MockOfflineAudioContext);
      try {
        const offlinePlayer = new StudioGrandPianoPlayer();
        offlinePlayer.activeEngine = 'preview';

        reject4ChOffline = false;
        recordedOfflineWets.length = 0;
        await offlinePlayer.renderOfflineAudio([], 0.2, 0.28, 0, 'musikverein');
        expect(recordedOfflineWets.at(-1)).toBeCloseTo(0.28 * Math.SQRT2, 5);

        reject4ChOffline = true;
        recordedOfflineWets.length = 0;
        await offlinePlayer.renderOfflineAudio([], 0.2, 0.28, 0, 'musikverein');
        expect(recordedOfflineWets.at(-1)).toBeCloseTo(0.28, 5);

        reject4ChOffline = false;
        recordedOfflineWets.length = 0;
        await offlinePlayer.renderOfflineAudio([], 0.2, 0.28, 0, 'french_salon');
        expect(recordedOfflineWets.at(-1)).toBeCloseTo(0.28, 5);
      } finally {
        vi.unstubAllGlobals();
      }
    } finally {
      fetchSpy.mockRestore();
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
