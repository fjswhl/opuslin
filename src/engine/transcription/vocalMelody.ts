/**
 * On-device polyphonic vocal melody extractor powered by quantized RMVPE-Q4 ONNX.
 *
 * Extracts singing-voice F0 directly from full stereo/mono music mixes without
 * source separation, segments continuous vocal pitch contours into clean,
 * vibrato-free piano MIDI notes (`instrument: 'vocal_piano'`, GM Program 0),
 * and merges them cleanly with MuScriptor's multi-instrument accompaniment.
 *
 * Pure instrumental recordings (e.g. solo classical piano) are automatically
 * detected via phrase-level & track-level confidence gates and produce 0 vocal notes.
 */

import type * as Ort from 'onnxruntime-web';
import { vocalMelodyRelease, releaseUrl } from '../assetRelease';
import { ortWasmPath, packedAsset } from '../assetPacks';
import { downloadBytes } from '../download';
import type { TranscribedNote } from './midiWriter';

const SR = 16000;
const HOP = 160; // 10 ms per frame (100 fps)
const NUM_BINS = 360;
const CHUNK_SEC = 10;
const OVERLAP_SEC = 0.5;
const CHUNK_SAMPLES = SR * CHUNK_SEC;
const OVERLAP_SAMPLES = SR * OVERLAP_SEC;

// Exact RMVPE/CREPE 360-bin cents grid: 20 cents per bin from C1 (32.70 Hz)
const RMVPE_CENTS = new Float64Array(NUM_BINS);
for (let i = 0; i < NUM_BINS; i++) {
  RMVPE_CENTS[i] = 1997.3794084376191 + 20.0 * i;
}

export const VOCAL_PIANO_INSTRUMENT = 'vocal_piano';
export const VOCAL_PIANO_VELOCITY = 96;

export interface VocalContour {
  /** Continuous MIDI pitch per 10 ms frame (0 when unvoiced/out-of-range). */
  midi: Float32Array;
  /** Peak RMVPE vocal salience confidence [0..1] per 10 ms frame. */
  conf: Float32Array;
}

/**
 * Reduce one RMVPE `[T, 360]` salience tensor into compact per-frame `(midi, conf)`.
 * Uses the exact salience-weighted local average (±4 bins) shipped with RMVPE.
 */
export function salienceToContour(salience: Float32Array, numFrames: number): VocalContour {
  const midi = new Float32Array(numFrames);
  const conf = new Float32Array(numFrames);

  for (let t = 0; t < numFrames; t++) {
    const base = t * NUM_BINS;
    let bestBin = 0;
    let bestVal = -1;
    for (let k = 0; k < NUM_BINS; k++) {
      const v = salience[base + k];
      if (v > bestVal) {
        bestVal = v;
        bestBin = k;
      }
    }
    conf[t] = bestVal > 0 ? bestVal : 0;

    const lo = Math.max(0, bestBin - 4);
    const hi = Math.min(NUM_BINS - 1, bestBin + 4);
    let wSum = 0;
    let cSum = 0;
    for (let k = lo; k <= hi; k++) {
      const w = salience[base + k];
      if (w > 0) {
        wSum += w;
        cSum += w * RMVPE_CENTS[k];
      }
    }
    if (wSum > 1e-12) {
      const cents = cSum / wSum;
      const hz = 10.0 * Math.pow(2.0, cents / 1200.0);
      midi[t] = 69.0 + 12.0 * Math.log2(Math.max(hz, 1.0) / 440.0);
    }
  }

  return { midi, conf };
}

/**
 * Segment a continuous 100 Hz `(midi, conf)` vocal contour into crisp piano MIDI notes.
 *
 * Key musical heuristics (verified against BuFan pop vocals & Chopin solo piano):
 * - Hysteresis voicing (onset >= 0.38, sustain >= 0.22) within human singing range (E2..C6).
 * - Micro unvoiced dip bridging (<= 40 ms) inside sustained vowels.
 * - Phrase-level vocal gate (>= 100 ms AND peak conf >= 0.52) to reject instrument harmonics.
 * - Track-level instrumental gate (optional, default true): pure instrumental songs with
 *   only 1-2 isolated spurious blips return [].
 * - 5-frame median smoothing + 0.62-semitone hysteresis + 40 ms confirmation to kill vibrato chatter.
 * - Consonant/syllable confidence-dip detection to cleanly re-articulate repeated same-pitch syllables.
 */
export function segmentVocalContourToNotes(
  contour: VocalContour,
  options: { timeOffsetSec?: number; applyTrackGate?: boolean } = {},
): TranscribedNote[] {
  const { midi: midiRaw, conf } = contour;
  const T = midiRaw.length;
  if (T === 0) return [];

  const timeOffset = options.timeOffsetSec ?? 0;
  const applyTrackGate = options.applyTrackGate ?? true;

  const ONSET_TH = 0.38;
  const SUSTAIN_TH = 0.22;
  const MIN_MIDI = 40.0; // E2
  const MAX_MIDI = 84.0; // C6

  // 1. Hysteresis voicing mask
  const voiced = new Uint8Array(T);
  let isOn = false;
  for (let t = 0; t < T; t++) {
    const c = conf[t];
    const p = midiRaw[t];
    if (p < MIN_MIDI || p > MAX_MIDI) {
      isOn = false;
    } else if (!isOn) {
      if (c >= ONSET_TH) isOn = true;
    } else if (c < SUSTAIN_TH) {
      isOn = false;
    }
    voiced[t] = isOn ? 1 : 0;
  }

  // Bridge tiny unvoiced dips <= 40 ms (4 frames) when pitch is continuous
  for (let t = 0; t < T; ) {
    if (!voiced[t]) {
      let j = t;
      while (j < T && !voiced[j]) j++;
      if (t > 0 && j < T && j - t <= 4 && Math.abs(midiRaw[t - 1] - midiRaw[j]) < 1.2) {
        for (let k = t; k < j; k++) voiced[k] = 1;
      }
      t = j;
    } else {
      t++;
    }
  }

  // 2. Phrase-level vocal gate (rejects brief non-vocal instrument harmonics)
  for (let t = 0; t < T; ) {
    if (voiced[t]) {
      let j = t;
      let pk = 0;
      while (j < T && voiced[j]) {
        if (conf[j] > pk) pk = conf[j];
        j++;
      }
      if (j - t < 10 || pk < 0.52) {
        for (let k = t; k < j; k++) voiced[k] = 0;
      }
      t = j;
    } else {
      t++;
    }
  }

  // 3. 5-frame median filter on continuous MIDI within voiced regions
  const midiSmooth = new Float32Array(midiRaw);
  const winBuf: number[] = [];
  for (let t = 0; t < T; t++) {
    if (!voiced[t]) continue;
    winBuf.length = 0;
    const lo = Math.max(0, t - 2);
    const hi = Math.min(T - 1, t + 2);
    for (let k = lo; k <= hi; k++) {
      if (voiced[k]) winBuf.push(midiRaw[k]);
    }
    winBuf.sort((a, b) => a - b);
    midiSmooth[t] = winBuf[winBuf.length >> 1];
  }

  // 4. Hysteresis pitch quantization + repeated-syllable dip splitting
  const notes: TranscribedNote[] = [];
  let curPitch = -1;
  let curStart = 0;
  let candPitch = -1;
  let candCount = 0;
  let peakConfInNote = 0;
  let inDip = false;
  let dipMinConf = 1;

  const pushNote = (startFrame: number, endFrame: number, pitch: number, peakConf: number) => {
    if (endFrame - startFrame < 7) return; // >= 70 ms
    const start = timeOffset + startFrame * 0.01;
    const end = timeOffset + endFrame * 0.01;
    // Scale velocity subtly with vocal prominence while staying clear above accompaniment
    const vel = Math.round(Math.min(108, Math.max(88, VOCAL_PIANO_VELOCITY + (peakConf - 0.75) * 20)));
    notes.push({
      instrument: VOCAL_PIANO_INSTRUMENT,
      pitch,
      start,
      end,
      velocity: vel,
    });
  };

  for (let t = 0; t < T; t++) {
    if (!voiced[t]) {
      if (curPitch >= 0) {
        pushNote(curStart, t, curPitch, peakConfInNote);
        curPitch = -1;
        candPitch = -1;
        candCount = 0;
        inDip = false;
      }
      continue;
    }

    const m = midiSmooth[t];
    const c = conf[t];
    if (curPitch < 0) {
      curPitch = Math.round(m);
      curStart = t;
      candPitch = -1;
      candCount = 0;
      peakConfInNote = c;
      inDip = false;
      continue;
    }

    if (Math.abs(m - curPitch) >= 0.62) {
      const nextP = Math.round(m);
      if (nextP === candPitch) {
        candCount++;
      } else {
        candPitch = nextP;
        candCount = 1;
      }
      if (candCount >= 4) {
        const splitT = t - candCount + 1;
        pushNote(curStart, splitT, curPitch, peakConfInNote);
        curPitch = candPitch;
        curStart = splitT;
        candPitch = -1;
        candCount = 0;
        peakConfInNote = c;
        inDip = false;
      }
    } else {
      candPitch = -1;
      candCount = 0;
      if (c > peakConfInNote) peakConfInNote = c;
      // Re-articulate repeated syllables on the same pitch via vocal confidence dip
      if (!inDip && t - curStart >= 12 && c < peakConfInNote * 0.6 && c < 0.58) {
        inDip = true;
        dipMinConf = c;
      } else if (inDip) {
        if (c < dipMinConf) dipMinConf = c;
        if (c >= dipMinConf + 0.18 && c >= 0.55) {
          pushNote(curStart, Math.max(curStart + 7, t - 2), curPitch, peakConfInNote);
          curStart = Math.max(curStart + 7, t - 1);
          peakConfInNote = c;
          inDip = false;
        }
      }
    }
  }

  if (curPitch >= 0) {
    pushNote(curStart, T, curPitch, peakConfInNote);
  }

  // 5. Track-level instrumental gate: avoid adding spurious notes to solo piano / pure instrumentals
  if (applyTrackGate && notes.length > 0) {
    const totalDurSec = T * 0.01;
    let totalVocalSec = 0;
    for (const n of notes) totalVocalSec += n.end - n.start;
    const vocalRatio = totalDurSec > 0 ? totalVocalSec / totalDurSec : 0;
    if (notes.length < 3 || (totalVocalSec < 0.8 && vocalRatio < 0.025)) {
      return [];
    }
  }

  return notes;
}

/**
 * Merge extracted `vocal_piano` notes with MuScriptor's multi-instrument notes:
 * - Removes ghost duplicates where MuScriptor mislabeled the vocal melody as `voice` or
 *   octave-shifted `flutes` during active vocal phrases.
 * - Drops exact-pitch simultaneous `acoustic_piano` strikes (±60 ms) so the vocal piano
 *   melody doesn't double-trigger the same key.
 * - Remaps any remaining MuScriptor `voice` notes to `vocal_piano` so choir never clashes.
 */
export function mergeVocalWithAccompaniment(
  accompNotes: TranscribedNote[],
  vocalNotes: TranscribedNote[],
  remapVoiceToPiano = true,
): TranscribedNote[] {
  if (vocalNotes.length === 0) {
    if (!remapVoiceToPiano) return accompNotes;
    return accompNotes.map((n) =>
      n.instrument === 'voice'
        ? { ...n, instrument: VOCAL_PIANO_INSTRUMENT, velocity: n.velocity ?? VOCAL_PIANO_VELOCITY }
        : n,
    );
  }

  const keptAccomp: TranscribedNote[] = [];
  for (const n of accompNotes) {
    const isVoiceOrFlute = n.instrument === 'voice' || n.instrument === 'flutes';
    const isPiano = n.instrument === 'acoustic_piano';

    let shadowed = false;
    if (isVoiceOrFlute || isPiano) {
      for (const v of vocalNotes) {
        if (v.start > n.end + 0.08) break;
        if (v.end < n.start - 0.08) continue;

        const overlap = Math.min(n.end, v.end) - Math.max(n.start, v.start);
        const pitchDiff = Math.abs(n.pitch - v.pitch);

        if (isVoiceOrFlute) {
          // Suppress mislabeled voice/flute notes echoing the vocal melody (unison or ±1 octave)
          if (overlap > 0.03 && (pitchDiff === 0 || pitchDiff === 12 || pitchDiff === 1)) {
            shadowed = true;
            break;
          }
        } else if (isPiano) {
          // Suppress exact same-key simultaneous piano duplicate to avoid flam/phasing
          if (pitchDiff === 0 && Math.abs(n.start - v.start) <= 0.065) {
            shadowed = true;
            break;
          }
        }
      }
    }

    if (shadowed) continue;

    if (remapVoiceToPiano && n.instrument === 'voice') {
      keptAccomp.push({
        ...n,
        instrument: VOCAL_PIANO_INSTRUMENT,
        velocity: n.velocity ?? VOCAL_PIANO_VELOCITY,
      });
    } else {
      keptAccomp.push(n);
    }
  }

  return [...vocalNotes, ...keptAccomp].sort((a, b) => a.start - b.start || a.pitch - b.pitch);
}

/**
 * Browser RMVPE-Q4 ONNX Runtime Web wrapper for on-device vocal melody extraction.
 * Automatically prefers WebGPU on desktop and WASM on memory-constrained mobile GPUs
 * so MuScriptor's VRAM budget is never starved.
 */
export class RmvpeVocalExtractor {
  private ort: typeof Ort;
  private session: Ort.InferenceSession;
  readonly provider: 'webgpu' | 'wasm';

  private constructor(ort: typeof Ort, session: Ort.InferenceSession, provider: 'webgpu' | 'wasm') {
    this.ort = ort;
    this.session = session;
    this.provider = provider;
  }

  static async create(options: {
    preferWasm?: boolean;
    onProgress?: (loaded: number, total: number) => void;
  } = {}): Promise<RmvpeVocalExtractor> {
    const modelUrl = releaseUrl(vocalMelodyRelease.model);
    const [ort, modelBytes, wasmBytes] = await Promise.all([
      import('onnxruntime-web'),
      downloadBytes(modelUrl, (loaded, total) => {
        options.onProgress?.(loaded, total);
      }),
      packedAsset(ortWasmPath) ? downloadBytes(ortWasmPath) : undefined,
    ]);

    ort.env.wasm.wasmPaths = { wasm: new URL(ortWasmPath, self.location.href).href };
    ort.env.wasm.wasmBinary = wasmBytes;
    ort.env.wasm.numThreads = 1;

    const canWebGpu =
      !options.preferWasm && typeof navigator !== 'undefined' && 'gpu' in navigator;

    if (canWebGpu) {
      try {
        const session = await ort.InferenceSession.create(modelBytes, {
          executionProviders: ['webgpu'],
        });
        ort.env.wasm.wasmBinary = undefined;
        return new RmvpeVocalExtractor(ort, session, 'webgpu');
      } catch (err) {
        console.warn('[RMVPE] WebGPU init failed, falling back to WASM:', err);
      }
    }

    const session = await ort.InferenceSession.create(modelBytes, {
      executionProviders: ['wasm'],
    });
    ort.env.wasm.wasmBinary = undefined;
    return new RmvpeVocalExtractor(ort, session, 'wasm');
  }

  /** Run RMVPE on a single 16 kHz mono audio segment and return its compact 100 Hz contour. */
  async extractSegmentContour(pcm16k: Float32Array): Promise<VocalContour> {
    if (pcm16k.length < 320) {
      return { midi: new Float32Array(0), conf: new Float32Array(0) };
    }
    const input = new this.ort.Tensor('float32', pcm16k, [1, pcm16k.length]);
    const outputs = await this.session.run({ audio: input });
    const outTensor = outputs.salience ?? outputs[Object.keys(outputs)[0]];
    const numFrames = Number(outTensor.dims[1] ?? 0);
    const salData = outTensor.data as Float32Array;
    const contour = salienceToContour(salData, numFrames);
    outTensor.dispose?.();
    input.dispose?.();
    return contour;
  }

  /**
   * Extract a seamless full-song 100 Hz vocal contour using 10-second chunks with
   * 0.5-second overlap so sustained singing phrases are never split at chunk boundaries.
   */
  async extractFullContour(
    pcm16k: Float32Array,
    onChunkDone?: (done: number, total: number) => void,
    isCancelled?: () => boolean,
  ): Promise<VocalContour> {
    const totalSamples = pcm16k.length;
    if (totalSamples < 320) {
      return { midi: new Float32Array(0), conf: new Float32Array(0) };
    }

    const expectedFrames = Math.floor(totalSamples / HOP) + 1;
    const midiAll = new Float32Array(expectedFrames);
    const confAll = new Float32Array(expectedFrames);
    const numChunks = Math.max(1, Math.ceil(totalSamples / CHUNK_SAMPLES));
    const halfOverlapFrames = Math.round((OVERLAP_SAMPLES / 2) / HOP);

    for (let c = 0; c < numChunks; c++) {
      if (isCancelled?.()) break;
      const coreStart = c * CHUNK_SAMPLES;
      const coreEnd = Math.min(totalSamples, coreStart + CHUNK_SAMPLES);
      const padStart = Math.max(0, coreStart - OVERLAP_SAMPLES);
      const padEnd = Math.min(totalSamples, coreEnd + OVERLAP_SAMPLES);

      // Copy into a tightly-sized Float32Array so ORT never reads past view bounds
      const seg = pcm16k.slice(padStart, padEnd);
      const segContour = await this.extractSegmentContour(seg);

      const segFrameOrigin = Math.round(padStart / HOP);
      const trimLeft = c === 0 ? 0 : Math.min(halfOverlapFrames, Math.round((coreStart - padStart) / HOP));
      const trimRight = c === numChunks - 1 ? 0 : Math.min(halfOverlapFrames, Math.round((padEnd - coreEnd) / HOP));

      const copyFrom = trimLeft;
      const copyTo = Math.max(copyFrom, segContour.midi.length - trimRight);
      for (let f = copyFrom; f < copyTo; f++) {
        const dst = segFrameOrigin + f;
        if (dst >= 0 && dst < expectedFrames) {
          midiAll[dst] = segContour.midi[f];
          confAll[dst] = segContour.conf[f];
        }
      }

      onChunkDone?.(c + 1, numChunks);
    }

    return { midi: midiAll, conf: confAll };
  }

  async destroy(): Promise<void> {
    try {
      await this.session.release();
    } catch {
      // Ignore teardown errors
    }
  }
}
