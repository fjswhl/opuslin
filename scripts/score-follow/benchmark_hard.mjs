/**
 * Hard-Case Real-World Benchmark Suite for Opuslin Piano Score Following & Auto Page-Turn.
 *
 * Complements `benchmark.mjs` with 27 rigorous, reproducible, deterministic hard scenarios
 * spanning two suites:
 *
 *   Suite A — ASAP Real Human Performance Alignment Subset (13 diverse classical performances):
 *     Real concert pianist MIDI performances + score MIDIs + ground-truth alignments from ASAP
 *     (note-exact `.npy` alignments via PERiScoPe-1.1 + native ASAP beat/downbeat `.txt`
 *     annotations on Bach BWV 846 Fugue), rendered deterministically across 5 real SF3 pianos
 *     (`abbey_steinway_d`, `fazioli_f308`, `ny_steinway_b_mellow`, `salamander_c5`,
 *     `chateau_grand_v22`) and diverse acoustic degradations (concert hall IRs from `public/irs/`,
 *     muffled upright EQ, slight home detuning, phone-mic room capture).
 *
 *   Suite B — Targeted Hard Stress Scenarios (14 scenarios across 7 failure modes):
 *     1. Extreme detuning (`-65c`, `+65c`, `-100c` Baroque A4=415Hz) on real MP3 recordings
 *     2. Heavy sustain-pedal wash & reverberant Romantic/Impressionist resonance
 *     3. Overlapping speech + room chatter + metronome ON TOP OF active piano (SNR 6-9 dB)
 *     4. Ornaments & trills mismatch (realized Baroque/Classical trills & turns vs raw score)
 *     5. Wide rolled arpeggios (110-175ms) & Romantic hand asynchrony (70-130ms LH->RH)
 *     6. Fast virtuoso passages at 1.15x speed (Chopin Op.25 No.1 & Beethoven Pathetique III)
 *     7. Single-track voice-crossing RH-only practice (tests smart hand separation)
 *
 * Usage:
 *   node scripts/score-follow/benchmark_hard.mjs
 *     [--frontend=neural|dsp|both]
 *     [--engine=wasm|ort|both]
 *     [--model=<path>] [--bin-model=<path>] [--onnx-model=<path>]
 *     [--suite=all|asap|stress]
 *     [--category=asap,detune,pedal_wash,overlap_noise,ornaments,rolled_async,virtuoso,hand_split]
 *     [--case=<substring>]
 *     [--max-sec=75]
 *     [--full]
 *     [--json=<out.json>]
 *     [--cache-dir=<dir>]
 *     [--no-cache]
 *     [--asap-dir=<path>]
 *     [--asap-raw-dir=<path>]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import tone from '@tonejs/midi';
import { parseHTML } from 'linkedom';
import { createServer } from 'vite';
import { SoundBankLoader, SpessaSynthProcessor, audioToWav } from 'spessasynth_core';

const { Midi } = tone;

// Polyfill DOMParser & XMLSerializer for `readFollowScore` in Node using `linkedom`
if (typeof globalThis.DOMParser === 'undefined') {
  globalThis.DOMParser = class {
    parseFromString(str) {
      return parseHTML(str).document;
    }
  };
}
if (typeof globalThis.XMLSerializer === 'undefined') {
  globalThis.XMLSerializer = class {
    serializeToString(node) {
      return node?.outerHTML ?? String(node ?? '');
    }
  };
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CACHE_SCHEMA_VERSION = 'v1';

/**
 * Resolve gitignored runtime assets (models, soundfonts) from current repo first,
 * falling back to the main repository root when running inside a git worktree.
 */
function detectMainRepoRoot() {
  try {
    const commonDir = execFileSync('git', ['rev-parse', '--git-common-dir'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (commonDir) {
      const absCommon = path.resolve(ROOT, commonDir);
      return path.dirname(absCommon);
    }
  } catch {
    // Not a git worktree or git unavailable
  }
  return ROOT;
}

const MAIN_REPO_ROOT = detectMainRepoRoot();

function resolvePublicAsset(relPath) {
  const local = path.join(ROOT, 'public', relPath);
  if (fs.existsSync(local)) return local;
  const fallback = path.join(MAIN_REPO_ROOT, 'public', relPath);
  if (fs.existsSync(fallback)) return fallback;
  return local;
}

const DEFAULT_ASAP_ALIGNED_DIR =
  process.env.OPUSLIN_ASAP_ALIGNED_DIR ??
  'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\3e21f0d4-4200-4ef0-afbb-61ac59ad14a1\\scratch\\data\\periscope\\aligned\\PERiScoPe-1.1\\data_aligned';

const DEFAULT_ASAP_RAW_DIR =
  process.env.OPUSLIN_ASAP_RAW_DIR ??
  'C:\\Users\\Administrator\\.gemini\\antigravity\\scratch\\PianistTransformer\\data\\midis\\asap-dataset-master';

const viteServer = await createServer({
  root: ROOT,
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});

const { DspAcousticFrontend, FOLLOW_SAMPLE_RATE } = await viteServer.ssrLoadModule(
  '/src/engine/scoreFollow/dspFrontend.ts',
);
const { NeuralAcousticFrontend } = await viteServer.ssrLoadModule(
  '/src/engine/scoreFollow/neuralFrontend.ts',
);
const { ScoreAlignmentEngine } = await viteServer.ssrLoadModule(
  '/src/engine/scoreFollow/alignmentEngine.ts',
);
const { compileScoreForFollow } = await viteServer.ssrLoadModule(
  '/src/engine/scoreFollow/scoreModel.ts',
);
const { PageTurnController } = await viteServer.ssrLoadModule(
  '/src/engine/scoreFollow/pageTurnController.ts',
);
const { followTimeline, readFollowScore } = await viteServer.ssrLoadModule(
  '/src/engine/followScore.ts',
);
const { performanceToScoreTime, scoreToPerformanceTime } = await viteServer.ssrLoadModule(
  '/src/engine/performanceClock.ts',
);
const { readLilyOrnaments } = await viteServer.ssrLoadModule('/src/engine/ornaments.ts');

const ORNAMENTS_JSON = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/assets/score-playback/ornaments.json'), 'utf8'),
);
const ARPEGGIOS_JSON = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/assets/score-playback/arpeggios.json'), 'utf8'),
);

// ============================================================================
// Deterministic PRNG & Math Helpers
// ============================================================================

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function medianOf(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 === 1 ? s[m] : 0.5 * (s[m - 1] + s[m]);
}

function computeRms(pcm, threshold = 0) {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < pcm.length; i++) {
    const v = pcm[i];
    if (threshold <= 0 || Math.abs(v) >= threshold) {
      sum += v * v;
      count++;
    }
  }
  return count > 0 ? Math.sqrt(sum / count) : 0;
}

// ============================================================================
// Neural Runners (Hand-Written WASM SIMD OSF2 + ONNX Runtime Web) & Frontend Factory
// ============================================================================

let cachedOrtModule = null;
let cachedWasmModule = null;
const cachedNeuralRunners = new Map();

function hrMs(startNs) {
  return Number(process.hrtime.bigint() - startNs) / 1e6;
}

async function loadOrtModule() {
  if (!cachedOrtModule) {
    cachedOrtModule = await import('onnxruntime-web');
    cachedOrtModule.env.wasm.numThreads = 1;
  }
  return cachedOrtModule;
}

async function loadStreamCrnnWasmModule() {
  if (!cachedWasmModule) {
    const modPath = path.join(ROOT, 'src/engine/scoreFollow/streamCrnnWasm.ts');
    if (!fs.existsSync(modPath)) {
      throw new Error(
        `Hand-written WASM SIMD engine not found at ${modPath}. Use --engine=ort or integrate streamCrnnWasm.ts first.`,
      );
    }
    cachedWasmModule = await viteServer.ssrLoadModule('/src/engine/scoreFollow/streamCrnnWasm.ts');
  }
  return cachedWasmModule;
}

function inspectWasmKernelBytes(mod, runner) {
  if (runner && typeof runner.wasmBytes === 'number') return runner.wasmBytes;
  if (runner && typeof runner.wasmByteLength === 'number') return runner.wasmByteLength;
  if (typeof mod?.getStreamCrnnWasmBinary === 'function') {
    return mod.getStreamCrnnWasmBinary().byteLength;
  }
  return null;
}

async function getNodeNeuralRunnerEntry(engineKind, modelPath) {
  const key = `${engineKind}:${modelPath}`;
  if (cachedNeuralRunners.has(key)) return cachedNeuralRunners.get(key);

  if (engineKind === 'wasm') {
    if (!fs.existsSync(modelPath)) {
      throw new Error(`OSF2 binary model not found: ${modelPath}`);
    }
    const mod = await loadStreamCrnnWasmModule();
    const rawBuf = fs.readFileSync(modelPath);
    const bytes = new Uint8Array(rawBuf.buffer, rawBuf.byteOffset, rawBuf.byteLength);
    const t0 = process.hrtime.bigint();
    const runner = mod.createStreamCrnnWasmRunner(bytes);
    const entry = {
      engine: 'wasm',
      backend: runner.backend ?? 'wasm-simd',
      modelPath,
      runner,
      coldInitMs: Number(hrMs(t0).toFixed(2)),
      modelBytes: bytes.byteLength,
      wasmKernelBytes: inspectWasmKernelBytes(mod, runner),
    };
    cachedNeuralRunners.set(key, entry);
    return entry;
  }

  if (!fs.existsSync(modelPath)) {
    throw new Error(`ONNX model not found: ${modelPath}`);
  }
  const ort = await loadOrtModule();
  const bytes = fs.readFileSync(modelPath);
  const t0 = process.hrtime.bigint();
  const session = await ort.InferenceSession.create(bytes, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });
  const coldInitMs = Number(hrMs(t0).toFixed(2));
  const runner = {
    engine: 'ort',
    async runStep(xWin, hIn) {
      const xTensor = new ort.Tensor('float32', xWin, [1, 2, 5, 192]);
      const hTensor = new ort.Tensor('float32', hIn, [2, 1, 256]);
      let out = null;
      try {
        out = await session.run({ x_win: xTensor, h_in: hTensor });
        return {
          onsetProb: new Float32Array(out.onset_prob.data),
          frameProb: new Float32Array(out.frame_prob.data),
          activityProb: out.activity_prob.data[0] ?? 0,
          hOut: new Float32Array(out.h_out.data),
        };
      } finally {
        xTensor.dispose();
        hTensor.dispose();
        if (out) {
          out.onset_prob?.dispose();
          out.frame_prob?.dispose();
          out.activity_prob?.dispose();
          out.h_out?.dispose();
        }
      }
    },
    reset() {
      // ORT session is stateless; NeuralAcousticFrontend owns xWin & hState.
    },
  };
  const entry = {
    engine: 'ort',
    modelPath,
    runner,
    coldInitMs,
    modelBytes: bytes.byteLength,
    wasmKernelBytes: null,
  };
  cachedNeuralRunners.set(key, entry);
  return entry;
}

function canFrontendRunSync(frontend, runner) {
  if (typeof frontend.isSync === 'boolean') return frontend.isSync;
  if (typeof frontend.processSamples !== 'function') return false;
  if (typeof frontend.processSamplesAsync !== 'function') return true;
  return Boolean(
    runner && typeof runner.runStepSync === 'function' && runner.xFrameView instanceof Float32Array,
  );
}

async function createFrontend(kind, engineKind, modelPath) {
  if (kind === 'neural') {
    const entry = await getNodeNeuralRunnerEntry(engineKind, modelPath);
    entry.runner.reset?.();
    const frontend = new NeuralAcousticFrontend(entry.runner);
    const useSync = canFrontendRunSync(frontend, entry.runner);
    return { frontend, runner: entry.runner, entry, useSync };
  }
  const frontend = new DspAcousticFrontend();
  return { frontend, runner: null, entry: null, useSync: true };
}

// ============================================================================
// SoundFont Synthesis & Acoustic Degradation Pipeline (SF3 + Room IRs + EQ)
// ============================================================================

const soundBankCache = new Map();
function loadSoundBank(sfFile) {
  if (soundBankCache.has(sfFile)) return soundBankCache.get(sfFile);
  let sfPath = resolvePublicAsset(path.join('soundfonts', sfFile));
  if (!fs.existsSync(sfPath)) {
    // Fallback to Abbey Steinway D if a specific SF3 isn't installed
    sfPath = resolvePublicAsset(path.join('soundfonts', 'abbey_steinway_d.sf3'));
  }
  if (!fs.existsSync(sfPath)) {
    throw new Error(
      `Missing SoundFont ${sfFile} (run npm run setup:soundfonts or check public/soundfonts/)`,
    );
  }
  const buf = fs.readFileSync(sfPath);
  const bank = SoundBankLoader.fromArrayBuffer(Uint8Array.from(buf).buffer);
  soundBankCache.set(sfFile, bank);
  return bank;
}

const ACOUSTIC_PROFILES = {
  concert_salon: {
    label: 'Steinway D + French Salon IR',
    sf: 'abbey_steinway_d.sf3',
    ir: 'french_salon.wav',
    dryWet: [0.76, 0.24],
    postFilter: null,
  },
  concert_hall: {
    label: 'Fazioli F308 + Musikverein IR',
    sf: 'fazioli_f308.sf3',
    ir: 'musikverein_hall.wav',
    dryWet: [0.68, 0.32],
    postFilter: null,
  },
  steinway_hall: {
    label: 'Steinway D + Musikverein IR',
    sf: 'abbey_steinway_d.sf3',
    ir: 'musikverein_hall.wav',
    dryWet: [0.65, 0.35],
    postFilter: null,
  },
  bright_opera: {
    label: 'Fazioli F308 + La Scala IR',
    sf: 'fazioli_f308.sf3',
    ir: 'la_scala_opera.wav',
    dryWet: [0.72, 0.28],
    postFilter: null,
  },
  salamander_salon: {
    label: 'Salamander C5 + French Salon IR',
    sf: 'salamander_c5.sf3',
    ir: 'french_salon.wav',
    dryWet: [0.78, 0.22],
    postFilter: null,
  },
  salamander_hall: {
    label: 'Salamander C5 + Musikverein IR',
    sf: 'salamander_c5.sf3',
    ir: 'musikverein_hall.wav',
    dryWet: [0.66, 0.34],
    postFilter: null,
  },
  upright_muffled: {
    label: 'Mellow Upright EQ + Salon IR',
    sf: 'ny_steinway_b_mellow.sf3',
    ir: 'french_salon.wav',
    dryWet: [0.8, 0.2],
    postFilter:
      'lowpass=f=3400,equalizer=f=320:width_type=o:width=1.4:g=4.0,equalizer=f=1850:width_type=o:width=1.2:g=-4.0',
  },
  upright_vintage_chateau: {
    label: 'Chateau Upright EQ',
    sf: 'chateau_grand_v22.sf3',
    ir: 'french_salon.wav',
    dryWet: [0.82, 0.18],
    postFilter:
      'lowpass=f=3600,equalizer=f=280:width_type=o:width=1.3:g=3.5,equalizer=f=2200:width_type=o:width=1.2:g=-3.0',
  },
  upright_home_detuned: {
    label: 'Mellow Upright EQ (+14c)',
    sf: 'ny_steinway_b_mellow.sf3',
    ir: 'french_salon.wav',
    dryWet: [0.8, 0.2],
    detuneCents: 14,
    postFilter:
      'lowpass=f=3300,equalizer=f=340:width_type=o:width=1.4:g=3.5,equalizer=f=1700:width_type=o:width=1.2:g=-3.5',
  },
  church_wash: {
    label: 'Steinway D + St. Nicolaes Church IR',
    sf: 'abbey_steinway_d.sf3',
    ir: 'st_nicolaes_church.wav',
    dryWet: [0.54, 0.46],
    postFilter: 'equalizer=f=260:width_type=o:width=1.4:g=2.5',
  },
  heavy_pedal_hall: {
    label: 'Steinway D + Heavy Pedal + Musikverein',
    sf: 'abbey_steinway_d.sf3',
    ir: 'musikverein_hall.wav',
    dryWet: [0.52, 0.48],
    postFilter: 'equalizer=f=240:width_type=o:width=1.5:g=3.0',
  },
  phone_room_mic: {
    label: 'Chateau Grand + Phone Room Mic',
    sf: 'chateau_grand_v22.sf3',
    ir: 'la_scala_opera.wav',
    dryWet: [0.64, 0.36],
    postFilter: 'highpass=f=210,lowpass=f=6800',
    roomNoiseAmp: 0.0028,
  },
};

/**
 * Render a list of MIDI note events + CC64 sustain pedal events through a real SF3
 * piano SoundFont at 22,050 Hz, then apply optional Room IR convolution + EQ + detune.
 *
 * `notes`: Array<{ midi, time, duration, velocity (0..1) }>
 * `cc64`:  Array<{ time, value (0..1) }>
 */
async function renderPianoEventsToPcm(notes, cc64, totalSec, profileKey, seed = 101) {
  const prof = ACOUSTIC_PROFILES[profileKey] ?? ACOUSTIC_PROFILES.concert_salon;
  const sr = FOLLOW_SAMPLE_RATE;
  const bank = loadSoundBank(prof.sf);
  const synth = new SpessaSynthProcessor(sr, { eventsEnabled: false });
  synth.soundBankManager.addSoundBank(bank, 'piano');
  await synth.ready;
  synth.controllerChange(0, 91, 20); // mild internal reverb
  synth.controllerChange(0, 93, 0);

  const events = [];
  for (const n of notes) {
    if (n.time > totalSec + 0.5) continue;
    const p = clamp(Math.round(n.midi), 21, 108);
    const vel = clamp(Math.round((n.velocity ?? 0.65) * 127), 12, 127);
    const fOn = Math.max(0, Math.round(n.time * sr));
    const fOff = Math.min(
      Math.ceil((totalSec + 2.0) * sr),
      Math.max(fOn + Math.round(0.03 * sr), Math.round((n.time + Math.max(0.03, n.duration)) * sr)),
    );
    events.push({ frame: fOn, order: 2, type: 'on', p, vel });
    events.push({ frame: fOff, order: 0, type: 'off', p, vel: 0 });
  }
  for (const cc of cc64 ?? []) {
    if (cc.time > totalSec + 1.5) continue;
    events.push({
      frame: Math.max(0, Math.round(cc.time * sr)),
      order: 1,
      type: 'cc64',
      p: 64,
      vel: clamp(Math.round((cc.value ?? 0) * 127), 0, 127),
    });
  }
  events.sort((a, b) => a.frame - b.frame || a.order - b.order);

  const len = Math.ceil((totalSec + 2.2) * sr);
  const ch = [new Float32Array(len), new Float32Array(len)];
  let idx = 0;
  for (let i = 0; i < len; i += 128) {
    while (idx < events.length && events[idx].frame <= i) {
      const e = events[idx++];
      if (e.type === 'on') synth.noteOn(0, e.p, e.vel);
      else if (e.type === 'off') synth.noteOff(0, e.p);
      else if (e.type === 'cc64') synth.controllerChange(0, 64, e.vel);
    }
    synth.process(ch[0], ch[1], i, Math.min(128, len - i));
  }

  // Normalize stereo peak to 0.72 before IR/EQ so loudness is consistent across SoundFonts
  let peak = 0;
  for (let i = 0; i < len; i++) {
    const a = Math.abs(ch[0][i]);
    const b = Math.abs(ch[1][i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  if (peak > 1e-5) {
    const g = 0.72 / peak;
    for (let i = 0; i < len; i++) {
      ch[0][i] *= g;
      ch[1][i] *= g;
    }
  }

  let pcm = applyFfmpegAcousticChain(ch, sr, prof);

  if (prof.roomNoiseAmp && prof.roomNoiseAmp > 0) {
    const rand = mulberry32(seed);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < pcm.length; i++) {
      const w = rand() * 2 - 1;
      b0 = 0.96 * b0 + 0.04 * w;
      b1 = 0.75 * b1 + 0.25 * w;
      pcm[i] = clamp(pcm[i] + prof.roomNoiseAmp * (0.6 * b0 + 0.4 * b1), -0.99, 0.99);
    }
  }

  return pcm;
}

function applyFfmpegAcousticChain(stereoChannels, sr, prof) {
  const wav = Buffer.from(audioToWav(stereoChannels, sr, { normalizeAudio: false }));
  const irPath = prof.ir ? resolvePublicAsset(path.join('irs', prof.ir)) : null;
  const hasIr = irPath && fs.existsSync(irPath);

  const args = ['-v', 'error', '-i', 'pipe:0'];
  const postSteps = [];
  if (prof.postFilter) postSteps.push(prof.postFilter);
  if (prof.detuneCents && Math.abs(prof.detuneCents) > 0.1) {
    const r = Math.pow(2, prof.detuneCents / 1200);
    postSteps.push(`asetrate=${Math.round(sr * r)},aresample=${sr},atempo=${(1 / r).toFixed(6)}`);
  }
  postSteps.push(`aformat=channel_layouts=mono,aresample=${sr}`);
  const postChain = postSteps.join(',');

  if (hasIr) {
    const [dryW, wetW] = prof.dryWet ?? [0.72, 0.28];
    args.push('-i', irPath);
    args.push(
      '-filter_complex',
      `[0:a]asplit=2[dry][wet_in];[wet_in][1:a]afir=dry=0:wet=10[wet];[dry][wet]amix=inputs=2:weights=${dryW} ${wetW}:normalize=0,${postChain}`,
    );
  } else {
    args.push('-af', postChain);
  }
  args.push('-f', 'f32le', 'pipe:1');

  const out = execFileSync('ffmpeg', args, { input: wav, maxBuffer: 256 * 1024 * 1024 });
  const pcm = new Float32Array(out.buffer, out.byteOffset, Math.floor(out.byteLength / 4));
  return normalizeMonoRms(pcm, 0.085);
}

function normalizeMonoRms(pcm, targetRms = 0.085) {
  const rms = computeRms(pcm, 0.002);
  if (rms < 1e-6) return pcm;
  let peak = 0;
  for (let i = 0; i < pcm.length; i++) {
    const a = Math.abs(pcm[i]);
    if (a > peak) peak = a;
  }
  const gain = Math.min(targetRms / rms, 0.92 / Math.max(1e-5, peak));
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) out[i] = pcm[i] * gain;
  return out;
}

function decodeMp3ToFloat32(mp3Path, extraFilter = null, irFile = null, dryWet = null) {
  const sr = FOLLOW_SAMPLE_RATE;
  const irPath = irFile ? resolvePublicAsset(path.join('irs', irFile)) : null;
  const hasIr = irPath && fs.existsSync(irPath);
  const args = ['-v', 'error', '-i', mp3Path];

  if (hasIr) {
    const [dryW, wetW] = dryWet ?? [0.5, 0.5];
    const pre = extraFilter ? `[0:a]${extraFilter}[src];` : '[0:a]acopy[src];';
    args.push('-i', irPath);
    args.push(
      '-filter_complex',
      `${pre}[src]asplit=2[dry][wet_in];[wet_in][1:a]afir=dry=0:wet=10[wet];[dry][wet]amix=inputs=2:weights=${dryW} ${wetW}:normalize=0,aformat=channel_layouts=mono,aresample=${sr}`,
    );
  } else {
    if (extraFilter) args.push('-af', extraFilter);
    args.push('-ac', '1', '-ar', String(sr));
  }
  args.push('-f', 'f32le', 'pipe:1');
  const buf = execFileSync('ffmpeg', args, { maxBuffer: 256 * 1024 * 1024 });
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
}

// ============================================================================
// Deterministic PCM16 Audio Disk Cache
// ============================================================================

async function getCachedPcm(cacheDir, cacheKey, useCache, builderFn) {
  if (!useCache) return await builderFn();
  fs.mkdirSync(cacheDir, { recursive: true });
  const digest = crypto
    .createHash('sha1')
    .update(`${CACHE_SCHEMA_VERSION}:${cacheKey}`)
    .digest('hex')
    .slice(0, 12);
  const safeName = cacheKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  const p = path.join(cacheDir, `${safeName}_${digest}.pcm16`);
  if (fs.existsSync(p)) {
    const raw = fs.readFileSync(p);
    const i16 = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.byteLength / 2));
    const f32 = new Float32Array(i16.length);
    for (let i = 0; i < i16.length; i++) f32[i] = i16[i] / 32768;
    return f32;
  }
  const f32 = await builderFn();
  const i16 = new Int16Array(f32.length);
  for (let i = 0; i < f32.length; i++) {
    i16[i] = Math.round(clamp(f32[i], -1, 0.999969) * 32767);
  }
  const tmp = `${p}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, Buffer.from(i16.buffer, i16.byteOffset, i16.byteLength));
  fs.renameSync(tmp, p);
  return f32;
}

// ============================================================================
// PERiScoPe / ASAP Alignment Readers & Monotonic Ground-Truth Mapping
// ============================================================================

function readNpyIntArray(buf) {
  const major = buf[6];
  const headerLen = major === 1 ? buf.readUInt16LE(8) : buf.readUInt32LE(8);
  const dataOffset = (major === 1 ? 10 : 12) + headerLen;
  const header = buf.subarray(major === 1 ? 10 : 12, dataOffset).toString('ascii');
  const descr = header.match(/'descr':\s*'([^']+)'/)?.[1] ?? '<i8';
  const itemBytes = descr.includes('8') ? 8 : 4;
  const count = Math.floor((buf.byteLength - dataOffset) / itemBytes);
  const out = new Int32Array(count);
  if (itemBytes === 8) {
    for (let i = 0; i < count; i++) out[i] = Number(buf.readBigInt64LE(dataOffset + i * 8));
  } else {
    for (let i = 0; i < count; i++) out[i] = buf.readInt32LE(dataOffset + i * 4);
  }
  return out;
}

function collectSortedMidiNotes(midi) {
  const arr = [];
  midi.tracks.forEach((tr, ti) => {
    if (tr.channel === 9) return;
    for (const n of tr.notes) {
      arr.push({
        ticks: n.ticks,
        midi: n.midi,
        time: n.time,
        duration: n.duration,
        velocity: n.velocity,
        track: ti,
      });
    }
  });
  arr.sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
  return arr;
}

function collectMidiCc64(midi) {
  const cc = [];
  for (const tr of midi.tracks) {
    for (const ev of tr.controlChanges[64] ?? []) {
      cc.push({ time: ev.time, value: ev.value });
    }
  }
  cc.sort((a, b) => a.time - b.time);
  return cc;
}

/**
 * Build exact monotonic piecewise-linear ground-truth converters `p2s(perfSec)` & `s2p(scoreSec)`
 * from aligned anchor pairs `Array<{ scoreSec, perfSec }>`.
 */
function buildMonotonicClock(rawAnchors) {
  // Sort by scoreSec and filter out slight local hand-roll inversions so interpolation is strictly bijective
  const sorted = [...rawAnchors].sort((a, b) => a.scoreSec - b.scoreSec);
  const anchors = [];
  for (const pt of sorted) {
    const prev = anchors.at(-1);
    if (!prev) {
      anchors.push({ scoreSec: pt.scoreSec, perfSec: pt.perfSec });
      continue;
    }
    if (pt.scoreSec <= prev.scoreSec + 0.008) continue;
    if (pt.perfSec <= prev.perfSec + 0.004) continue;
    anchors.push({ scoreSec: pt.scoreSec, perfSec: pt.perfSec });
  }
  if (anchors.length < 2) {
    return {
      anchors,
      p2s: (t) => t,
      s2p: (s) => s,
    };
  }

  const p2s = (perfSec) => {
    if (perfSec <= anchors[0].perfSec) {
      const a = anchors[0];
      const b = anchors[1];
      const slope = (b.scoreSec - a.scoreSec) / Math.max(1e-4, b.perfSec - a.perfSec);
      return Math.max(0, a.scoreSec + (perfSec - a.perfSec) * slope);
    }
    const last = anchors.at(-1);
    if (perfSec >= last.perfSec) {
      const prev = anchors[anchors.length - 2];
      const slope = (last.scoreSec - prev.scoreSec) / Math.max(1e-4, last.perfSec - prev.perfSec);
      return last.scoreSec + (perfSec - last.perfSec) * slope;
    }
    let lo = 0;
    let hi = anchors.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (anchors[mid].perfSec <= perfSec) lo = mid;
      else hi = mid;
    }
    const a = anchors[lo];
    const b = anchors[hi];
    const f = (perfSec - a.perfSec) / Math.max(1e-5, b.perfSec - a.perfSec);
    return a.scoreSec + f * (b.scoreSec - a.scoreSec);
  };

  const s2p = (scoreSec) => {
    if (scoreSec <= anchors[0].scoreSec) {
      const a = anchors[0];
      const b = anchors[1];
      const slope = (b.perfSec - a.perfSec) / Math.max(1e-4, b.scoreSec - a.scoreSec);
      return Math.max(0, a.perfSec + (scoreSec - a.scoreSec) * slope);
    }
    const last = anchors.at(-1);
    if (scoreSec >= last.scoreSec) {
      const prev = anchors[anchors.length - 2];
      const slope = (last.perfSec - prev.perfSec) / Math.max(1e-4, last.scoreSec - prev.scoreSec);
      return last.perfSec + (scoreSec - last.scoreSec) * slope;
    }
    let lo = 0;
    let hi = anchors.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (anchors[mid].scoreSec <= scoreSec) lo = mid;
      else hi = mid;
    }
    const a = anchors[lo];
    const b = anchors[hi];
    const f = (scoreSec - a.scoreSec) / Math.max(1e-5, b.scoreSec - a.scoreSec);
    return a.perfSec + f * (b.perfSec - a.perfSec);
  };

  return { anchors, p2s, s2p };
}

function buildAsapNpyClock(scoreMidi, perfMidi, alignIdx, leadInSec = 0.4) {
  const sn = collectSortedMidiNotes(scoreMidi);
  const pn = collectSortedMidiNotes(perfMidi);
  if (alignIdx.length !== sn.length) {
    throw new Error(`Alignment length mismatch: npy=${alignIdx.length} vs scoreNotes=${sn.length}`);
  }
  // Group score notes within 38ms chord window and take median aligned performance time
  const groups = [];
  let pitchMatches = 0;
  for (let i = 0; i < sn.length; i++) {
    const pi = alignIdx[i];
    if (pi < 0 || pi >= pn.length) continue;
    if (sn[i].midi === pn[pi].midi) pitchMatches++;
    const last = groups.at(-1);
    if (last && sn[i].time - last.scoreStart <= 0.038) {
      last.scoreTimes.push(sn[i].time);
      last.perfTimes.push(pn[pi].time + leadInSec);
    } else {
      groups.push({
        scoreStart: sn[i].time,
        scoreTimes: [sn[i].time],
        perfTimes: [pn[pi].time + leadInSec],
      });
    }
  }
  const pitchAcc = pitchMatches / Math.max(1, sn.length);
  if (pitchAcc < 0.95) {
    throw new Error(`Low pitch agreement in ASAP alignment: ${(pitchAcc * 100).toFixed(2)}%`);
  }
  const anchors = groups.map((g) => ({
    scoreSec: medianOf(g.scoreTimes),
    perfSec: medianOf(g.perfTimes),
  }));
  return buildMonotonicClock(anchors);
}

function buildAsapTxtBeatClock(scoreAnnPath, perfAnnPath, leadInSec = 0.4) {
  const parseAnn = (p) =>
    fs
      .readFileSync(p, 'utf8')
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('\t');
        return { time: Number(parts[0]), label: parts[2] ?? '' };
      });
  const scBeats = parseAnn(scoreAnnPath);
  const pfBeats = parseAnn(perfAnnPath);
  const n = Math.min(scBeats.length, pfBeats.length);
  const anchors = [];
  for (let i = 0; i < n; i++) {
    anchors.push({ scoreSec: scBeats[i].time, perfSec: pfBeats[i].time + leadInSec });
  }
  return buildMonotonicClock(anchors);
}

// ============================================================================
// Built-In Piece Asset Loader & Stand Layout Construction
// ============================================================================

function loadBuiltinPiece(id, composer = '') {
  const midiBytes = fs.readFileSync(path.join(ROOT, `src/assets/score-playback/${id}.mid`));
  const midi = new Midi(midiBytes);

  const pagesRaw = zlib.gunzipSync(
    fs.readFileSync(path.join(ROOT, `src/assets/listening/${id}.wide.bin`)),
  );
  const pages = JSON.parse(pagesRaw.toString('utf8')).data;

  const followScore = readFollowScore(pages);
  const scoreTimeline = followTimeline(followScore, midi, [], midi.duration, true);

  const ornamentSidecar = ORNAMENTS_JSON[id] ?? '';
  const ornaments = ornamentSidecar ? readLilyOrnaments(midi, ornamentSidecar, composer) : [];
  const arpeggios = ARPEGGIOS_JSON[id] ?? [];

  // Pass optional musical metadata forward-compatibly (unmodified scoreModel ignores extra arg;
  // upgraded P0/P2 scoreModel uses ornaments, arpeggios, composer automatically!).
  const compiled = compileScoreForFollow(midi, scoreTimeline, {
    ornaments,
    arpeggios,
    composer,
  });

  let sync = null;
  const syncPath = path.join(ROOT, `src/assets/records/full/${id}.sync.bin`);
  if (fs.existsSync(syncPath)) {
    sync = JSON.parse(zlib.gunzipSync(fs.readFileSync(syncPath)).toString('utf8'));
  }

  return { midi, sync, followScore, scoreTimeline, compiled, ornaments, arpeggios };
}

function makeStandLayoutFromFollowScore(followScore, systemsPerGroup = 2, half = true) {
  const rows = followScore.rows;
  const groupCount = Math.max(1, Math.ceil(rows.length / systemsPerGroup));
  const groupFirstBar = [];
  const groupLastBar = [];
  const groupFirstRow = [];
  const groupLastRow = [];
  for (let g = 0; g < groupCount; g++) {
    const r0 = g * systemsPerGroup;
    const r1 = Math.min(rows.length - 1, r0 + systemsPerGroup - 1);
    const ms = followScore.measures.filter((m) => m.row >= r0 && m.row <= r1);
    groupFirstBar.push(ms[0]?.number ?? 1);
    groupLastBar.push(ms.at(-1)?.number ?? ms[0]?.number ?? 1);
    groupFirstRow.push(r0);
    groupLastRow.push(r1);
  }
  return {
    systemsPerGroup,
    groupCount,
    groupFirstBar,
    groupLastBar,
    groupFirstRow,
    groupLastRow,
    half,
    first: 0,
    second: Math.min(1, groupCount - 1),
    base: 0,
    preview: false,
  };
}

/** Synthesize a realistic Stand half-page layout directly from `CompiledScore.bars` (for MIDI-only ASAP scores). */
function makeStandLayoutFromCompiled(compiled, systemsPerGroup = 2, half = true) {
  const maxRow = compiled.bars.reduce((m, b) => Math.max(m, b.rowIndex), 0);
  const rowCount = maxRow + 1;
  const groupCount = Math.max(1, Math.ceil(rowCount / systemsPerGroup));
  const groupFirstBar = [];
  const groupLastBar = [];
  const groupFirstRow = [];
  const groupLastRow = [];
  for (let g = 0; g < groupCount; g++) {
    const r0 = g * systemsPerGroup;
    const r1 = Math.min(rowCount - 1, r0 + systemsPerGroup - 1);
    const bs = compiled.bars.filter((b) => b.rowIndex >= r0 && b.rowIndex <= r1);
    groupFirstBar.push(bs[0]?.measureNumber ?? Math.max(1, r0 * 4 + 1));
    groupLastBar.push(
      bs.at(-1)?.measureNumber ?? bs[0]?.measureNumber ?? Math.max(1, (r1 + 1) * 4),
    );
    groupFirstRow.push(r0);
    groupLastRow.push(r1);
  }
  return {
    systemsPerGroup,
    groupCount,
    groupFirstBar,
    groupLastBar,
    groupFirstRow,
    groupLastRow,
    half,
    first: 0,
    second: Math.min(1, groupCount - 1),
    base: 0,
    preview: false,
  };
}

function applyStandTurn(layout, decision, score) {
  const totalPages = Math.ceil(layout.groupCount / 2);
  if (decision.action === 'turn_next') {
    const step = layout.base + Number(layout.preview) + (layout.half ? 1 : 2);
    if (step > (totalPages - 1) * 2) return false;
    const block = step;
    const base = block - (block % 2);
    const preview = layout.half && step % 2 === 1 && base + 2 < layout.groupCount;
    layout.base = base;
    layout.preview = preview;
    layout.first = preview ? base + 2 : base;
    layout.second = base + 1;
    return true;
  }
  if (decision.action === 'jump_bar' && decision.targetBar !== undefined) {
    const bar = score.bars.find((b) => b.measureNumber === decision.targetBar);
    const row = bar?.rowIndex ?? 0;
    const block = Math.floor(row / layout.systemsPerGroup);
    const base = block - (block % 2);
    layout.base = base;
    layout.preview = false;
    layout.first = base;
    layout.second = base + 1;
    return true;
  }
  return false;
}

// ============================================================================
// Core Causal Evaluation Engine + Transparent Scoring Formula
// ============================================================================

function computeScenarioScore(res) {
  const barScore = 0.45 * res.within1BarPct;
  const medScore = 25 * Math.exp(-Math.max(0, res.medErrMs - 15) / 140);
  const p90Score = 15 * Math.exp(-Math.max(0, res.p90ErrMs - 40) / 350);
  let turnScore = 15;
  if (res.expectedTurns > 0) {
    const recall = res.onTimeTurns / res.expectedTurns;
    const fpPenalty = 0.5 * (res.falseTurns / Math.max(1, res.expectedTurns));
    turnScore = 15 * clamp(recall - fpPenalty, 0, 1);
  } else {
    turnScore = Math.max(0, 15 - 7.5 * res.falseTurns);
  }
  const glitchPenalty = Math.min(15, res.glitches * 3.0);
  return Number(
    clamp(barScore + medScore + p90Score + turnScore - glitchPenalty, 0, 100).toFixed(1),
  );
}

async function evaluateScenario(
  meta,
  pcm,
  compiled,
  layoutInit,
  gtPerfToScore,
  gtScoreToPerf,
  opts = {},
) {
  const frontendKind = opts.frontend ?? 'neural';
  const engineKind = opts.engine ?? 'ort';
  const { frontend, useSync } = await createFrontend(frontendKind, engineKind, opts.modelPath);
  const engine = new ScoreAlignmentEngine(compiled, opts.handMode ?? 'both');
  const turner = new PageTurnController('smart');
  const layout = structuredClone(layoutInit);
  engine.setLayout?.(layout);

  const audioDur = pcm.length / FOLLOW_SAMPLE_RATE;
  const firstGtPerf = clamp(opts.firstPerfTime ?? 0.5, 0.05, Math.max(0.1, audioDur - 0.5));
  const lastGtPerf = clamp(opts.lastPerfTime ?? audioDur - 0.8, firstGtPerf + 0.5, audioDur - 0.05);

  const absScoreErrorsMs = [];
  const signedErrorsMs = [];
  let withinBarCount = 0;
  let totalEvaluated = 0;
  let frameCount = 0;
  let glitches = 0;
  let inGlitch = false;

  const turnEvents = [];
  let lastEstTuningCents = 0;
  const tStart = process.hrtime.bigint();

  const BLOCK = 2048;
  for (let offset = 0; offset < pcm.length; offset += BLOCK) {
    const slice = pcm.subarray(offset, Math.min(pcm.length, offset + BLOCK));
    const observations = useSync
      ? frontend.processSamples(slice, offset / FOLLOW_SAMPLE_RATE)
      : await frontend.processSamplesAsync(slice, offset / FOLLOW_SAMPLE_RATE);
    for (const obs of observations) {
      frameCount++;
      const est = engine.stepAudio(obs);
      if (Number.isFinite(est.tuningCents)) lastEstTuningCents = est.tuningCents;
      const dec = turner.evaluate(compiled, est, layout);
      if (dec.action !== 'none') {
        const prevState = { first: layout.first, second: layout.second, preview: layout.preview };
        if (applyStandTurn(layout, dec, compiled)) {
          engine.setLayout?.(layout);
          turnEvents.push({
            timeSec: obs.timeSec,
            action: dec.action,
            reason: dec.reason,
            estBar: est.measureNumber,
            estPass: est.pass,
            gtScoreTime: gtPerfToScore(obs.timeSec),
            prevState,
            newState: { first: layout.first, second: layout.second, preview: layout.preview },
          });
        }
      }

      if (obs.timeSec >= firstGtPerf && obs.timeSec <= lastGtPerf) {
        const gtScore = gtPerfToScore(obs.timeSec);
        const signedSec = est.scoreTime - gtScore;
        const errSec = Math.abs(signedSec);
        const denom = Math.max(0.3, est.tempoRatio);
        absScoreErrorsMs.push((errSec / denom) * 1000);
        signedErrorsMs.push((signedSec / denom) * 1000);

        const gtBar = compiled.bars.find(
          (b) => gtScore >= b.scoreStart - 0.06 && gtScore <= b.scoreEnd + 0.06,
        );
        if (gtBar) {
          const barDiff = Math.abs(est.timelineIndex - gtBar.timelineIndex);
          if (barDiff <= 1) {
            withinBarCount++;
            inGlitch = false;
          } else if (barDiff >= 3 && !inGlitch) {
            glitches++;
            inGlitch = true;
          }
        }
        totalEvaluated++;
      }
    }
  }

  const computeMs = hrMs(tStart);
  absScoreErrorsMs.sort((a, b) => a - b);
  signedErrorsMs.sort((a, b) => a - b);
  const medErrMs = absScoreErrorsMs[absScoreErrorsMs.length >> 1] ?? 0;
  const signedMedMs = signedErrorsMs[signedErrorsMs.length >> 1] ?? 0;
  const p90ErrMs = absScoreErrorsMs[Math.floor(absScoreErrorsMs.length * 0.9)] ?? 0;
  const within1BarPct = totalEvaluated ? (100 * withinBarCount) / totalEvaluated : 0;

  // Build full piece group sequence, then simulate an exact Oracle Stand layout up to `lastEvalScore`
  // so repeats within an already-visible spread (e.g. Goldberg Aria grp 0 -> 1 -> 0) require 0 turns,
  // and truncated-excerpt boundary pre-turns never inflate `onTimeTurns` above `expectedTurns`.
  const fullGroupSeq = [];
  for (const b of compiled.bars) {
    const g = Math.floor(b.rowIndex / layout.systemsPerGroup);
    if (fullGroupSeq.at(-1)?.group !== g) {
      fullGroupSeq.push({ group: g, pass: b.pass, startScore: b.scoreStart, endScore: b.scoreEnd });
    } else {
      fullGroupSeq.at(-1).endScore = b.scoreEnd;
    }
  }
  const lastEvalScore = gtPerfToScore(lastGtPerf);
  const oracle = structuredClone(layoutInit);
  const requiredTurnTargets = [];
  for (const seg of fullGroupSeq) {
    if (seg.startScore > lastEvalScore - 0.1) break;
    if (seg.group === oracle.first || seg.group === oracle.second) continue;
    requiredTurnTargets.push(seg.group);
    const nextTurnGroup = oracle.base + Number(oracle.preview) + (oracle.half ? 1 : 2);
    if (seg.group === nextTurnGroup || seg.group === oracle.base + 2) {
      applyStandTurn(oracle, { action: 'turn_next' }, compiled);
    } else {
      const targetBar = compiled.bars.find(
        (b) => Math.floor(b.rowIndex / oracle.systemsPerGroup) === seg.group,
      );
      applyStandTurn(
        oracle,
        { action: 'jump_bar', targetBar: targetBar?.measureNumber ?? 1 },
        compiled,
      );
    }
  }
  const expectedTurns = requiredTurnTargets.length;
  let onTimeTurns = 0;
  let boundaryPreTurns = 0;
  let falseTurns = 0;

  for (const ev of turnEvents) {
    const gtBar = compiled.bars.find(
      (b) => ev.gtScoreTime >= b.scoreStart - 0.15 && ev.gtScoreTime <= b.scoreEnd + 0.15,
    );
    const gtGroup = gtBar ? Math.floor(gtBar.rowIndex / layout.systemsPerGroup) : -1;

    if (ev.action === 'jump_bar') {
      const gtNext = gtPerfToScore(ev.timeSec + 0.35);
      const gtBarNext = compiled.bars.find(
        (b) => gtNext >= b.scoreStart - 0.15 && gtNext <= b.scoreEnd + 0.15,
      );
      const gtGroupNext = gtBarNext ? Math.floor(gtBarNext.rowIndex / layout.systemsPerGroup) : -1;
      const landedVisible =
        gtGroup === ev.newState.first ||
        gtGroup === ev.newState.second ||
        gtGroupNext === ev.newState.first ||
        gtGroupNext === ev.newState.second;
      if (landedVisible) onTimeTurns++;
      else falseTurns++;
      continue;
    }

    const prevTriggerGroup = ev.prevState.preview ? ev.prevState.first : ev.prevState.second;
    const seg =
      fullGroupSeq.find((s) => s.group === prevTriggerGroup && s.pass === ev.estPass) ??
      fullGroupSeq.find((s) => s.group === prevTriggerGroup);
    const idealEndPerf = seg ? gtScoreToPerf(seg.endScore) : -999;
    const leadSec = idealEndPerf - ev.timeSec;
    if (leadSec >= -2.0 && leadSec <= 7.0) {
      if (idealEndPerf > lastGtPerf && idealEndPerf <= lastGtPerf + 5.0) {
        // Legitimate pre-turn triggered in lookahead zone right before an excerpt cap
        boundaryPreTurns++;
      } else {
        onTimeTurns++;
      }
    } else {
      falseTurns++;
    }
  }
  onTimeTurns = Math.min(expectedTurns, onTimeTurns);

  const res = {
    id: meta.id,
    suite: meta.suite,
    category: meta.category,
    label: meta.label,
    acousticProfile: meta.acousticProfile,
    events: compiled.events.length,
    bars: compiled.bars.length,
    groups: layout.groupCount,
    evalSec: Number((lastGtPerf - firstGtPerf).toFixed(1)),
    medErrMs: Number(medErrMs.toFixed(1)),
    signedMedMs: Number(signedMedMs.toFixed(1)),
    p90ErrMs: Number(p90ErrMs.toFixed(1)),
    within1BarPct: Number(within1BarPct.toFixed(1)),
    expectedTurns,
    actualTurns: turnEvents.length,
    onTimeTurns,
    boundaryPreTurns,
    falseTurns,
    glitches,
    msPerFrame: Number((computeMs / Math.max(1, frameCount)).toFixed(3)),
    finalTuningCents: Number((lastEstTuningCents || (frontend['tuningCents'] ?? 0)).toFixed(1)),
  };
  res.scenarioScore = computeScenarioScore(res);
  return res;
}

// ============================================================================
// Suite A — ASAP Real Human Performance Alignment Subset (13 Diverse Works)
// ============================================================================

const ASAP_NPY_CASES = [
  {
    id: 'asap_beethoven_op110_2',
    label: 'Beethoven Sonata Op.110 II (Allegro molto)',
    composer: 'Ludwig van Beethoven',
    scoreRel:
      'Ludwig_van_Beethoven/Piano_Sonata_No._31_in_A-Flat_Major,_Op._110/II._Allegro_molto/score_ASAP.mid',
    perfRel:
      'Ludwig_van_Beethoven/Piano_Sonata_No._31_in_A-Flat_Major,_Op._110/II._Allegro_molto/ASAP_ADIG05M.mid',
    profile: 'concert_salon',
  },
  {
    id: 'asap_beethoven_op10_1_1',
    label: 'Beethoven Sonata Op.10 No.1 I (Allegro con brio)',
    composer: 'Ludwig van Beethoven',
    scoreRel:
      'Ludwig_van_Beethoven/Piano_Sonata_No.5_in_C_minor,_Op.10_No.1/1._Allegro_molto_e_con_brio/score_ASAP.mid',
    perfRel:
      'Ludwig_van_Beethoven/Piano_Sonata_No.5_in_C_minor,_Op.10_No.1/1._Allegro_molto_e_con_brio/ASAP_SunD02M.mid',
    profile: 'concert_hall',
  },
  {
    id: 'asap_chopin_ballade1',
    label: 'Chopin Ballade No.1 in G Minor Op.23',
    composer: 'Frederic Chopin',
    scoreRel: 'Frederic_Chopin/Ballade_No._1_in_G_Minor,_Op._23/score_ASAP.mid',
    perfRel: 'Frederic_Chopin/Ballade_No._1_in_G_Minor,_Op._23/ASAP_KimSuyeon04M.mid',
    profile: 'steinway_hall',
  },
  {
    id: 'asap_chopin_op35_4_presto',
    label: 'Chopin Sonata No.2 Op.35 IV (Presto Finale)',
    composer: 'Frederic Chopin',
    scoreRel:
      'Frederic_Chopin/Piano_Sonata_No.2_in_B_flat_minor,_Op.35/4._Finale_(Presto)/score_ASAP.mid',
    perfRel:
      'Frederic_Chopin/Piano_Sonata_No.2_in_B_flat_minor,_Op.35/4._Finale_(Presto)/ASAP_Knoll10.mid',
    profile: 'bright_opera',
  },
  {
    id: 'asap_chopin_berceuse',
    label: 'Chopin Berceuse Op.57 (Ornaments + Ostinato)',
    composer: 'Frederic Chopin',
    scoreRel: 'Frederic_Chopin/Berceuse_in_D_flat,_Op._57/score_ASAP.mid',
    perfRel: 'Frederic_Chopin/Berceuse_in_D_flat,_Op._57/ASAP_LeungM07M.mid',
    profile: 'upright_muffled',
  },
  {
    id: 'asap_bach_italian_conc',
    label: 'Bach Italian Concerto BWV 971',
    composer: 'Johann Sebastian Bach',
    scoreRel: 'Johann_Sebastian_Bach/Italian_Concerto,_BWV_971/score_ASAP.mid',
    perfRel: 'Johann_Sebastian_Bach/Italian_Concerto,_BWV_971/ASAP_LeeN07.mid',
    profile: 'salamander_salon',
  },
  {
    id: 'asap_debussy_reflets',
    label: "Debussy Images I: Reflets dans l'eau",
    composer: 'Claude Debussy',
    scoreRel: "Claude_Debussy/Images,_Book_1,_L._110/No._1,_Reflets_dans_l'eau/score_ASAP.mid",
    perfRel: "Claude_Debussy/Images,_Book_1,_L._110/No._1,_Reflets_dans_l'eau/ASAP_ParkJH13M.mid",
    profile: 'church_wash',
  },
  {
    id: 'asap_ravel_alborada',
    label: 'Ravel Miroirs IV: Alborada del gracioso',
    composer: 'Maurice Ravel',
    scoreRel: 'Maurice_Ravel/Miroirs,_M._43/No._4,_Alborada_del_gracioso/score_ASAP.mid',
    perfRel: 'Maurice_Ravel/Miroirs,_M._43/No._4,_Alborada_del_gracioso/ASAP_DupreeF21.mid',
    profile: 'bright_opera',
  },
  {
    id: 'asap_liszt_waldesrauschen',
    label: 'Liszt Concert Etude S.145 No.1 Waldesrauschen',
    composer: 'Franz Liszt',
    scoreRel: 'Franz_Liszt/2_Etudes_de_Concert,_S.145/No.1_Waldesrauschen/score_ASAP.mid',
    perfRel: 'Franz_Liszt/2_Etudes_de_Concert,_S.145/No.1_Waldesrauschen/ASAP_Woo02.mid',
    profile: 'salamander_hall',
  },
  {
    id: 'asap_schumann_kreisleriana7',
    label: 'Schumann Kreisleriana Op.16 VII (Sehr rasch)',
    composer: 'Robert Schumann',
    scoreRel: 'Robert_Schumann/Kreisleriana,_Op._16/VII._Sehr_rasch/score_ASAP.mid',
    perfRel: 'Robert_Schumann/Kreisleriana,_Op._16/VII._Sehr_rasch/ASAP_ParkJH10.mid',
    profile: 'upright_home_detuned',
  },
  {
    id: 'asap_rachmaninoff_op23_4',
    label: 'Rachmaninoff Prelude Op.23 No.4 in D Major',
    composer: 'Sergei Rachmaninoff',
    scoreRel: 'Sergei_Rachmaninoff/10_Preludes,_Op._23/No._4_in_D_Major/score_ASAP.mid',
    perfRel: 'Sergei_Rachmaninoff/10_Preludes,_Op._23/No._4_in_D_Major/ASAP_WuuE07M.mid',
    profile: 'church_wash',
  },
  {
    id: 'asap_mozart_k332_3',
    label: 'Mozart Sonata K.332 III (Allegro assai)',
    composer: 'Wolfgang Amadeus Mozart',
    scoreRel:
      'Wolfgang_Amadeus_Mozart/Piano_Sonata_No.12_in_F,_K.332/3._Allegro_assai/score_ASAP.mid',
    perfRel:
      'Wolfgang_Amadeus_Mozart/Piano_Sonata_No.12_in_F,_K.332/3._Allegro_assai/ASAP_MunA05M.mid',
    profile: 'phone_room_mic',
  },
];

async function runAsapSubset(cfg, onFirstRow) {
  const results = [];
  const skipped = [];
  const leadInSec = 0.4;
  let headerPrinted = false;
  const ensureHeader = () => {
    if (!headerPrinted) {
      headerPrinted = true;
      onFirstRow?.();
    }
  };

  // 1. Native ASAP beat/downbeat annotation piece: Bach WTC I Fugue in C (BWV 846, Shi05M)
  if (!cfg.caseFilter || 'asap_bach_bwv846_fugue'.includes(cfg.caseFilter)) {
    ensureHeader();
    const bwvDir = path.join(cfg.asapRawDir, 'Bach', 'Fugue', 'bwv_846');
    const scPath = path.join(bwvDir, 'midi_score.mid');
    const pfPath = path.join(bwvDir, 'Shi05M.mid');
    const scAnn = path.join(bwvDir, 'midi_score_annotations.txt');
    const pfAnn = path.join(bwvDir, 'Shi05M_annotations.txt');

    if (
      fs.existsSync(scPath) &&
      fs.existsSync(pfPath) &&
      fs.existsSync(scAnn) &&
      fs.existsSync(pfAnn)
    ) {
      const scoreMidi = new Midi(fs.readFileSync(scPath));
      const perfMidi = new Midi(fs.readFileSync(pfPath));
      const compiled = compileScoreForFollow(scoreMidi, undefined, {
        composer: 'Johann Sebastian Bach',
      });
      const layout = makeStandLayoutFromCompiled(compiled, 2, true);
      const clock = buildAsapTxtBeatClock(scAnn, pfAnn, leadInSec);

      const capSec = cfg.full
        ? perfMidi.duration + leadInSec
        : Math.min(perfMidi.duration + leadInSec, cfg.maxSec);
      const cacheKey = `asap_bach_bwv846_fugue_upright_${Math.round(capSec)}`;
      const pcm = await getCachedPcm(cfg.cacheDir, cacheKey, cfg.useCache, async () => {
        const notes = collectSortedMidiNotes(perfMidi).map((n) => ({
          ...n,
          time: n.time + leadInSec,
        }));
        const cc64 = collectMidiCc64(perfMidi).map((c) => ({ ...c, time: c.time + leadInSec }));
        return await renderPianoEventsToPcm(notes, cc64, capSec, 'upright_vintage_chateau', 846);
      });

      const firstPerf = Math.max(clock.anchors[0].perfSec + 0.4, 0.8);
      const lastPerf = Math.min(clock.anchors.at(-1).perfSec - 0.3, capSec - 0.6);
      const res = await evaluateScenario(
        {
          id: 'asap_bach_bwv846_fugue',
          suite: 'asap',
          category: 'asap',
          label: 'Bach WTC I Fugue BWV 846 (ASAP Beat-Txt, 0.38x)',
          acousticProfile: ACOUSTIC_PROFILES.upright_vintage_chateau.label,
        },
        pcm,
        compiled,
        layout,
        clock.p2s,
        clock.s2p,
        {
          frontend: cfg.frontend,
          engine: cfg.engine,
          modelPath: cfg.modelPath,
          firstPerfTime: firstPerf,
          lastPerfTime: lastPerf,
        },
      );
      results.push(res);
      printRow(res);
    } else {
      skipped.push({ id: 'asap_bach_bwv846_fugue', reason: `Missing ASAP raw dir: ${bwvDir}` });
    }
  }

  // 2. 12 diverse real human ASAP performances with note-exact `.npy` alignments
  for (let idx = 0; idx < ASAP_NPY_CASES.length; idx++) {
    const item = ASAP_NPY_CASES[idx];
    if (cfg.caseFilter && !item.id.includes(cfg.caseFilter)) continue;
    ensureHeader();

    const scPath = path.join(cfg.asapDir, item.scoreRel);
    const pfPath = path.join(cfg.asapDir, item.perfRel);
    const npyPath = pfPath.replace(/\.mid$/i, '.npy');

    if (!fs.existsSync(scPath) || !fs.existsSync(pfPath) || !fs.existsSync(npyPath)) {
      skipped.push({ id: item.id, reason: `Missing ASAP aligned files under ${cfg.asapDir}` });
      continue;
    }

    const scoreMidi = new Midi(fs.readFileSync(scPath));
    const perfMidi = new Midi(fs.readFileSync(pfPath));
    const alignIdx = readNpyIntArray(fs.readFileSync(npyPath));

    const compiled = compileScoreForFollow(scoreMidi, undefined, { composer: item.composer });
    const layout = makeStandLayoutFromCompiled(compiled, 2, true);
    const clock = buildAsapNpyClock(scoreMidi, perfMidi, alignIdx, leadInSec);

    const capSec = cfg.full
      ? perfMidi.duration + leadInSec
      : Math.min(perfMidi.duration + leadInSec, cfg.maxSec);
    const cacheKey = `${item.id}_${item.profile}_${Math.round(capSec)}`;
    const pcm = await getCachedPcm(cfg.cacheDir, cacheKey, cfg.useCache, async () => {
      const notes = collectSortedMidiNotes(perfMidi).map((n) => ({
        ...n,
        time: n.time + leadInSec,
      }));
      const cc64 = collectMidiCc64(perfMidi).map((c) => ({ ...c, time: c.time + leadInSec }));
      return await renderPianoEventsToPcm(notes, cc64, capSec, item.profile, 1000 + idx * 37);
    });

    const firstPerf = Math.max(clock.anchors[0].perfSec + 0.4, 0.8);
    const lastPerf = Math.min(clock.anchors.at(-1).perfSec - 0.3, capSec - 0.6);
    const res = await evaluateScenario(
      {
        id: item.id,
        suite: 'asap',
        category: 'asap',
        label: item.label,
        acousticProfile: ACOUSTIC_PROFILES[item.profile].label,
      },
      pcm,
      compiled,
      layout,
      clock.p2s,
      clock.s2p,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: firstPerf,
        lastPerfTime: lastPerf,
      },
    );
    results.push(res);
    printRow(res);
  }

  return { results, skipped };
}

// ============================================================================
// Suite B — Targeted Hard Stress Synthesizers & Scenarios (14 Scenarios)
// ============================================================================

/**
 * Synthesize realistic overlapping non-piano distractors (2-speaker gliding-F0 multi-formant
 * speech chatter + fricatives + percussive room knocks + optional accented woodblock metronome
 * + pink HVAC noise), calibrated to exact target SNR (dB) on top of `pianoPcm`.
 */
function mixOverlapDistractor(pianoPcm, targetSnrDb, opts = {}) {
  const sr = FOLLOW_SAMPLE_RATE;
  const n = pianoPcm.length;
  const rand = mulberry32(opts.seed ?? 7777);
  const dist = new Float32Array(n);

  // Two overlapping voices with realistic vocal-tract 2-pole resonant formant filters
  const voices = [
    {
      baseF0: 128,
      syllHz: 3.3,
      phase: 0.0,
      f1Base: 480,
      f2Base: 1250,
      f3Base: 2550,
      duty: 0.72,
      y1a: 0,
      y2a: 0,
      y1b: 0,
      y2b: 0,
      y1c: 0,
      y2c: 0,
    },
    {
      baseF0: 218,
      syllHz: 4.4,
      phase: 1.7,
      f1Base: 610,
      f2Base: 1750,
      f3Base: 2780,
      duty: 0.62,
      y1a: 0,
      y2a: 0,
      y1b: 0,
      y2b: 0,
      y1c: 0,
      y2c: 0,
    },
  ];
  const voicePhases = [0, 0];

  // Pink noise state + knocks
  let p0 = 0;
  let p1 = 0;
  let p2 = 0;
  const clickBpm = opts.metronomeBpm ?? 0;
  const clickInt = clickBpm > 0 ? Math.round((60 / clickBpm) * sr) : 0;

  // Deterministic knock timestamps every ~4.3s
  const knockSamples = new Set();
  if (opts.knocks) {
    for (let t = 2.4; t < n / sr - 1; t += 3.7 + rand() * 2.1) {
      knockSamples.add(Math.floor(t * sr));
    }
  }
  let knockEnv = 0;
  let knockFreq = 190;

  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const w = rand() * 2 - 1;
    p0 = 0.992 * p0 + 0.008 * w;
    p1 = 0.96 * p1 + 0.04 * w;
    p2 = 0.8 * p2 + 0.2 * w;
    let s = 0.14 * (0.5 * p0 + 0.35 * p1 + 0.15 * p2);

    // Multi-voice speech chatter
    for (let vi = 0; vi < voices.length; vi++) {
      const v = voices[vi];
      const phraseGate =
        Math.sin(2 * Math.PI * (0.19 + vi * 0.07) * t + v.phase) > 1 - 2 * v.duty ? 1 : 0;
      const syll =
        phraseGate * Math.pow(Math.max(0, Math.sin(2 * Math.PI * v.syllHz * t + v.phase)), 1.4);
      if (syll > 0.01) {
        const f0 =
          v.baseF0 *
          (1 +
            0.14 * Math.sin(2 * Math.PI * 0.85 * t + vi) +
            0.05 * Math.sin(2 * Math.PI * 5.2 * t));
        voicePhases[vi] = (voicePhases[vi] + f0 / sr) % 1;
        // Glottal saw/pulse rich excitation + breath aspiration
        const glot = (voicePhases[vi] < 0.08 ? 1.0 : -0.09) + 0.12 * w;

        // Time-varying F1, F2, F3 biquad resonators
        const f1 = v.f1Base + 160 * Math.sin(2 * Math.PI * 1.1 * t + vi);
        const f2 = v.f2Base + 420 * Math.sin(2 * Math.PI * 1.6 * t + vi * 2.1);
        const f3 = v.f3Base + 180 * Math.sin(2 * Math.PI * 0.7 * t);

        const r1 = 0.955;
        const c1 = 2 * r1 * Math.cos((2 * Math.PI * f1) / sr);
        const out1 = glot + c1 * v.y1a - r1 * r1 * v.y2a;
        v.y2a = v.y1a;
        v.y1a = out1;

        const r2 = 0.945;
        const c2 = 2 * r2 * Math.cos((2 * Math.PI * f2) / sr);
        const out2 = glot + c2 * v.y1b - r2 * r2 * v.y2b;
        v.y2b = v.y1b;
        v.y1b = out2;

        const r3 = 0.93;
        const c3 = 2 * r3 * Math.cos((2 * Math.PI * f3) / sr);
        const out3 = glot + c3 * v.y1c - r3 * r3 * v.y2c;
        v.y2c = v.y1c;
        v.y1c = out3;

        // Add occasional consonant fricative sibilance on syllable attack edges
        const fric = syll > 0.15 && syll < 0.45 ? 0.12 * (w - p2) : 0;
        s += syll * (0.045 * out1 + 0.032 * out2 + 0.015 * out3 + fric);
      }
    }

    // Accented woodblock metronome
    if (clickInt > 0) {
      const pos = i % clickInt;
      if (pos < 320) {
        const tc = pos / sr;
        const beatIdx = Math.floor(i / clickInt) % 4;
        const fClick = beatIdx === 0 ? 1560 : 1040;
        const accent = beatIdx === 0 ? 1.25 : 0.9;
        s += accent * 0.42 * Math.exp(-tc * 340) * Math.sin(2 * Math.PI * fClick * tc);
      }
    }

    // Occasional room knock / cough thump
    if (knockSamples.has(i)) {
      knockEnv = 0.9;
      knockFreq = 160 + rand() * 140;
    }
    if (knockEnv > 0.002) {
      s += knockEnv * (0.45 * Math.sin(2 * Math.PI * knockFreq * t) + 0.25 * w);
      knockEnv *= 0.9965;
    }

    dist[i] = s;
  }

  // Calibrate distractor RMS relative to active piano RMS to hit exact targetSnrDb
  const pianoRms = computeRms(pianoPcm, 0.008);
  const distRms = computeRms(dist, 0);
  const desiredDistRms = pianoRms / Math.pow(10, targetSnrDb / 20);
  const scale = distRms > 1e-8 ? desiredDistRms / distRms : 0;

  const mixed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    mixed[i] = clamp(pianoPcm[i] + dist[i] * scale, -0.99, 0.99);
  }
  return mixed;
}

/**
 * Build a deterministic heavy sustain-pedal Chopin performance with smooth Romantic rubato
 * and deliberate 2-bar overlapping damper-pedal wash.
 */
function buildHeavyPedalWashTake(midi, maxScoreSec, leadInSec = 0.4) {
  const raw = collectSortedMidiNotes(midi).filter((n) => n.time <= maxScoreSec);
  const barSec =
    (60 / (midi.header.tempos[0]?.bpm ?? 66)) *
    (midi.header.timeSignatures[0]?.timeSignature?.[0] ?? 12) *
    (4 / (midi.header.timeSignatures[0]?.timeSignature?.[1] ?? 8));

  // Smooth deterministic rubato curve: maps scoreSec -> perfSec monotonically
  const warp = (s) => {
    const phase = (2 * Math.PI * s) / Math.max(4, barSec * 2);
    return leadInSec + s * 1.03 + 0.14 * Math.sin(phase);
  };

  const notes = [];
  const anchors = [];
  for (const n of raw) {
    const pt = warp(n.time);
    const dur = Math.max(0.18, warp(n.time + n.duration) - pt) * 1.15;
    notes.push({
      midi: n.midi,
      time: pt,
      duration: dur,
      velocity: clamp(n.velocity * 0.95, 0.28, 0.9),
    });
    anchors.push({ scoreSec: n.time, perfSec: pt });
  }

  // Deliberate heavy damper pedal held across 2-bar spans (only quick half-pedal clear!)
  const cc64 = [{ time: 0, value: 1.0 }];
  const maxPerf = warp(maxScoreSec);
  const phraseSpan = Math.max(2.6, Math.min(5.2, barSec * 1.5));
  for (let t = phraseSpan; t < maxPerf; t += phraseSpan) {
    cc64.push({ time: t - 0.05, value: 0.28 }); // half-pedal dip (leaves low bass resonance ringing!)
    cc64.push({ time: t + 0.03, value: 1.0 });
  }
  cc64.push({ time: maxPerf + 1.5, value: 0.0 });

  return { notes, cc64, clock: buildMonotonicClock(anchors), maxPerf };
}

/**
 * Build an ornament & trill mismatch performance where written ornaments from `ornaments.json`
 * are realized with varied speeds, oscillation counts (5-11 notes), upper-auxiliary starts,
 * Nachschlag turns, and slight expressive agogic dwell stretch — while the score stays unexpanded!
 */
function buildOrnamentMismatchTake(midi, ornaments, maxScoreSec, opts = {}) {
  const rand = mulberry32(opts.seed ?? 3141);
  const leadInSec = 0.4;
  const raw = collectSortedMidiNotes(midi);

  // Map score note index (same sorted (ticks, pitch) order used by readLilyOrnaments!) -> ScoreOrnament
  const ornByIdx = new Map();
  for (const o of ornaments) ornByIdx.set(o.index, o);

  // Build cumulative expressive dwell shift so trills stretch slightly like real humans
  let extraDwell = 0;
  const notes = [];
  const anchors = [];

  for (let i = 0; i < raw.length; i++) {
    const n = raw[i];
    if (n.time > maxScoreSec) break;
    const basePerf = leadInSec + n.time * (opts.tempoScale ?? 1.0) + extraDwell;
    const orn = ornByIdx.get(i);

    if (orn) {
      const stretch = opts.trillStretchSec ?? 0.08;
      const baseDur = Math.max(0.22, n.duration * (opts.tempoScale ?? 1.0) + stretch);
      const upper = clamp(orn.upper ?? n.midi + 2, 21, 108);
      const lower = clamp(orn.lower ?? n.midi - 1, 21, 108);
      const main = n.midi;

      let seq = [];
      if (orn.kind === 'turn' || orn.kind === 'reverseturn') {
        seq =
          orn.kind === 'turn'
            ? [upper, main, lower, main, upper, main]
            : [lower, main, upper, main];
      } else if (orn.kind === 'mordent') {
        seq = [main, lower, main, lower, main];
      } else if (orn.kind === 'downprall') {
        const count = 6 + Math.floor(rand() * 4);
        seq = [upper + 1 <= 108 ? upper + 1 : upper, upper];
        for (let k = 0; k < count; k++) seq.push(k % 2 === 0 ? main : upper);
        seq.push(lower, main);
      } else {
        // Trill / prall / prallmordent: intentionally vary oscillation count (5..11) + start tone + Nachschlag!
        const oscillations =
          (opts.minOsc ?? 6) + Math.floor(rand() * ((opts.maxOsc ?? 11) - (opts.minOsc ?? 6) + 1));
        const startUpper = opts.baroqueUpperStart ? true : rand() < 0.7;
        for (let k = 0; k < oscillations; k++) {
          const isUp = startUpper ? k % 2 === 0 : k % 2 === 1;
          seq.push(isUp ? upper : main);
        }
        // Add Nachschlag turn on longer trills
        if (baseDur >= 0.35) seq.push(lower, main);
        else if (seq.at(-1) !== main) seq.push(main);
      }

      const stepDur = clamp(baseDur / seq.length, 0.042, 0.11);
      for (let k = 0; k < seq.length; k++) {
        const t = basePerf + k * stepDur;
        notes.push({
          midi: seq[k],
          time: t,
          duration:
            k === seq.length - 1 ? Math.max(stepDur, baseDur - k * stepDur) : stepDur * 1.15,
          velocity: clamp(n.velocity * (k === 0 ? 1.05 : 0.84 + 0.08 * rand()), 0.35, 0.92),
        });
      }
      anchors.push({ scoreSec: n.time, perfSec: basePerf });
      extraDwell += stretch * 0.5;
    } else {
      notes.push({
        midi: n.midi,
        time: basePerf,
        duration: Math.max(0.05, n.duration * (opts.tempoScale ?? 1.0)),
        velocity: clamp(n.velocity, 0.3, 0.9),
      });
      anchors.push({ scoreSec: n.time, perfSec: basePerf });
    }
  }

  const maxPerf = (anchors.at(-1)?.perfSec ?? 10) + 1.0;
  return { notes, cc64: [], clock: buildMonotonicClock(anchors), maxPerf };
}

/**
 * Build a performance with wide rolled arpeggios (110-175ms bottom-to-top spreads) AND
 * Romantic LH-before-RH hand asynchrony (70-130ms staggered melody attacks).
 */
function buildRolledAsyncTake(midi, arpeggios, maxScoreSec, opts = {}) {
  const rand = mulberry32(opts.seed ?? 9091);
  const leadInSec = 0.4;
  const rollMin = opts.rollMinSec ?? 0.11;
  const rollMax = opts.rollMaxSec ?? 0.165;
  const asyncMin = opts.asyncMinSec ?? 0.075;
  const asyncMax = opts.asyncMaxSec ?? 0.125;

  // Identify arpeggio onset times from written annotations if present
  const arpTimes = new Set();
  for (const a of arpeggios ?? []) {
    if (typeof a.num === 'number' && typeof a.den === 'number' && a.den > 0) {
      const tick = Math.round((a.num / a.den) * 4 * midi.header.ppq);
      arpTimes.add(Math.round(midi.header.ticksToSeconds(tick) * 20)); // 50ms bucket
    }
  }

  // Preserve track hand assignment (track 0 = RH, track 1 = LH for built-in 2-track scores)
  const raw = [];
  midi.tracks.forEach((tr, ti) => {
    for (const n of tr.notes) {
      if (n.time > maxScoreSec) continue;
      raw.push({
        ticks: n.ticks,
        midi: n.midi,
        time: n.time,
        duration: n.duration,
        velocity: n.velocity,
        hand: midi.tracks.length >= 2 ? (ti === 0 ? 'rh' : 'lh') : n.midi >= 60 ? 'rh' : 'lh',
      });
    }
  });
  raw.sort((a, b) => a.time - b.time || a.midi - b.midi);

  // Cluster simultaneous score chords (<= 30ms)
  const clusters = [];
  for (const n of raw) {
    const last = clusters.at(-1);
    if (last && n.time - last.scoreTime <= 0.03) last.notes.push(n);
    else clusters.push({ scoreTime: n.time, notes: [n] });
  }

  const notes = [];
  const anchors = [];
  const cc64 = [];

  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    const baseT = leadInSec + cl.scoreTime;
    const sorted = [...cl.notes].sort((a, b) => a.midi - b.midi);
    const span = sorted.length >= 2 ? sorted.at(-1).midi - sorted[0].midi : 0;
    const isMarkedArp = arpTimes.has(Math.round(cl.scoreTime * 20));
    const hasBothHands = sorted.some((n) => n.hand === 'rh') && sorted.some((n) => n.hand === 'lh');
    const nextGap = ci + 1 < clusters.length ? clusters[ci + 1].scoreTime - cl.scoreTime : 1.0;

    const perfTimes = [];
    if (isMarkedArp || (sorted.length >= 3 && span >= 14 && nextGap >= 0.28)) {
      // Wide bottom-to-top rolled arpeggio (110-175ms)
      const totalRoll = Math.min(nextGap * 0.72, rollMin + rand() * (rollMax - rollMin));
      for (let k = 0; k < sorted.length; k++) {
        const frac = sorted.length > 1 ? k / (sorted.length - 1) : 0;
        const pt = baseT + totalRoll * Math.pow(frac, 0.92);
        notes.push({
          midi: sorted[k].midi,
          time: pt,
          duration: Math.max(0.2, sorted[k].duration + totalRoll * (1 - frac)),
          velocity: clamp(sorted[k].velocity * (0.85 + 0.2 * frac), 0.3, 0.94),
        });
        perfTimes.push(pt);
      }
      cc64.push({ time: Math.max(0, baseT - 0.02), value: 0.0 });
      cc64.push({ time: baseT + 0.02, value: 1.0 });
    } else if (hasBothHands && nextGap >= 0.22) {
      // Romantic staggered LH -> RH hand asynchrony (75-130ms)
      const asyncDelay = Math.min(nextGap * 0.55, asyncMin + rand() * (asyncMax - asyncMin));
      for (const n of sorted) {
        const offset = n.hand === 'rh' ? asyncDelay : 0;
        const pt = baseT + offset;
        notes.push({
          midi: n.midi,
          time: pt,
          duration: Math.max(0.1, n.duration),
          velocity: clamp(n.velocity * (n.hand === 'rh' ? 1.06 : 0.86), 0.28, 0.94),
        });
        perfTimes.push(pt);
      }
    } else {
      for (const n of sorted) {
        notes.push({
          midi: n.midi,
          time: baseT,
          duration: Math.max(0.06, n.duration),
          velocity: clamp(n.velocity, 0.3, 0.92),
        });
        perfTimes.push(baseT);
      }
    }
    anchors.push({ scoreSec: cl.scoreTime, perfSec: medianOf(perfTimes) });
  }

  const maxPerf = (anchors.at(-1)?.perfSec ?? 10) + 1.2;
  return { notes, cc64, clock: buildMonotonicClock(anchors), maxPerf };
}

/**
 * Build a 1.15x fast virtuoso concert take with subtle micro-rubato and pedal phrasing.
 */
function buildFastVirtuosoTake(midi, maxScoreSec, speedFactor = 1.15, leadInSec = 0.4) {
  const raw = collectSortedMidiNotes(midi).filter((n) => n.time <= maxScoreSec);
  const warp = (s) => leadInSec + s / speedFactor + 0.035 * Math.sin((2 * Math.PI * s) / 8.0);
  const notes = [];
  const anchors = [];
  const cc64 = [];
  let lastPedal = -1;

  for (const n of raw) {
    const pt = warp(n.time);
    const dur = Math.max(0.04, warp(n.time + n.duration) - pt);
    notes.push({
      midi: n.midi,
      time: pt,
      duration: dur,
      velocity: clamp(n.velocity * 1.04, 0.35, 0.96),
    });
    anchors.push({ scoreSec: n.time, perfSec: pt });
    if (pt - lastPedal >= 1.6) {
      cc64.push({ time: Math.max(0, pt - 0.02), value: 0.0 });
      cc64.push({ time: pt + 0.02, value: 0.8 });
      lastPedal = pt;
    }
  }
  const maxPerf = warp(maxScoreSec) + 1.0;
  return { notes, cc64, clock: buildMonotonicClock(anchors), maxPerf };
}

/** Merge a 2-track piano MIDI into a single track to exercise Smart Hand Separation. */
function mergeMidiToSingleTrack(midi) {
  const merged = new Midi();
  merged.header.setTempo(midi.header.tempos[0]?.bpm ?? 120);
  if (midi.header.timeSignatures[0]) {
    merged.header.timeSignatures.push(structuredClone(midi.header.timeSignatures[0]));
  }
  const tr = merged.addTrack();
  tr.name = 'Piano';
  const all = collectSortedMidiNotes(midi);
  for (const n of all) {
    tr.addNote({ midi: n.midi, time: n.time, duration: n.duration, velocity: n.velocity });
  }
  return merged;
}

async function runHardStressSuite(cfg, onFirstRow) {
  const results = [];
  let headerPrinted = false;
  const want = (cat, id) => {
    if (cfg.categoryFilter && !cfg.categoryFilter.has(cat)) return false;
    if (cfg.caseFilter && !id.includes(cfg.caseFilter)) return false;
    if (!headerPrinted) {
      headerPrinted = true;
      onFirstRow?.();
    }
    return true;
  };

  // --- 1. EXTREME DETUNING (-65c, +65c, -100c Baroque A4=415Hz) on Real MP3s ---
  const detuneSpecs = [
    {
      id: 'detune_m65c_chopin',
      piece: 'chopin_op9_2',
      composer: 'Frederic Chopin',
      cents: -65,
      label: 'Extreme Detune -65c (Chopin Op.9 No.2 MP3)',
      trimSec: 65,
    },
    {
      id: 'detune_p65c_mozart',
      piece: 'mozart_sonata_k545_1',
      composer: 'Wolfgang Amadeus Mozart',
      cents: +65,
      label: 'Extreme Detune +65c (Mozart K.545 MP3)',
      trimSec: 65,
    },
    {
      id: 'detune_m100c_baroque_bach',
      piece: 'bach_wtc1_prelude1',
      composer: 'Johann Sebastian Bach',
      cents: -100,
      label: 'Baroque A4=415Hz -100c (Bach BWV 846 MP3)',
      trimSec: 65,
    },
  ];
  for (const spec of detuneSpecs) {
    if (!want('detune', spec.id)) continue;
    const { sync, followScore, compiled } = loadBuiltinPiece(spec.piece, spec.composer);
    const mp3 = path.join(ROOT, `src/assets/records/full/${spec.piece}.mp3`);
    const trim = cfg.full ? 999 : Math.min(spec.trimSec, cfg.maxSec);
    const ratio = Math.pow(2, spec.cents / 1200);
    const filter = `atrim=0:${trim},asetrate=${Math.round(44100 * ratio)},aresample=44100,atempo=${(1 / ratio).toFixed(6)}`;
    const pcm = await getCachedPcm(cfg.cacheDir, `${spec.id}_${trim}`, cfg.useCache, async () =>
      decodeMp3ToFloat32(mp3, filter),
    );
    const p2s = performanceToScoreTime(sync.notes);
    const s2p = scoreToPerformanceTime(sync.notes);
    const layout = makeStandLayoutFromFollowScore(followScore, 2, true);
    const res = await evaluateScenario(
      {
        id: spec.id,
        suite: 'stress',
        category: 'detune',
        label: spec.label,
        acousticProfile: `MP3 pitch ${spec.cents > 0 ? '+' : ''}${spec.cents}c`,
      },
      pcm,
      compiled,
      layout,
      p2s,
      s2p,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 2.0,
        lastPerfTime: Math.min(trim - 2.0, (sync.notes.at(-1)?.s ?? trim) - 0.5),
      },
    );
    results.push(res);
    printRow(res);
  }

  // --- 2. HEAVY SUSTAIN-PEDAL WASH / ROMANTIC RESONANCE ---
  if (want('pedal_wash', 'pedal_wash_clair_de_lune')) {
    const { sync, followScore, compiled } = loadBuiltinPiece('clair_de_lune', 'Claude Debussy');
    const mp3 = path.join(ROOT, 'src/assets/records/full/clair_de_lune.mp3');
    const trim = cfg.full ? 999 : Math.min(70, cfg.maxSec);
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `pedal_wash_clair_de_lune_${trim}`,
      cfg.useCache,
      async () =>
        decodeMp3ToFloat32(
          mp3,
          `atrim=0:${trim},equalizer=f=240:width_type=o:width=1.4:g=3.5`,
          'st_nicolaes_church.wav',
          [0.45, 0.55],
        ),
    );
    const res = await evaluateScenario(
      {
        id: 'pedal_wash_clair_de_lune',
        suite: 'stress',
        category: 'pedal_wash',
        label: 'Heavy Reverb/Pedal Wash (Clair de Lune MP3)',
        acousticProfile: 'MP3 + St. Nicolaes Church IR (55% wet)',
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      performanceToScoreTime(sync.notes),
      scoreToPerformanceTime(sync.notes),
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 2.0,
        lastPerfTime: Math.min(trim - 2.0, (sync.notes.at(-1)?.s ?? trim) - 0.5),
      },
    );
    results.push(res);
    printRow(res);
  }

  if (want('pedal_wash', 'pedal_wash_chopin_sf3')) {
    const { midi, followScore, compiled } = loadBuiltinPiece('chopin_op9_2', 'Frederic Chopin');
    const maxScore = cfg.full ? midi.duration : Math.min(65, cfg.maxSec);
    const take = buildHeavyPedalWashTake(midi, maxScore, 0.4);
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `pedal_wash_chopin_sf3_${Math.round(maxScore)}`,
      cfg.useCache,
      async () =>
        renderPianoEventsToPcm(take.notes, take.cc64, take.maxPerf, 'heavy_pedal_hall', 202),
    );
    const res = await evaluateScenario(
      {
        id: 'pedal_wash_chopin_sf3',
        suite: 'stress',
        category: 'pedal_wash',
        label: 'Over-Held 2-Bar Damper Pedal (Chopin Op.9 No.2)',
        acousticProfile: ACOUSTIC_PROFILES.heavy_pedal_hall.label,
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      take.clock.p2s,
      take.clock.s2p,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 1.0,
        lastPerfTime: take.maxPerf - 1.2,
      },
    );
    results.push(res);
    printRow(res);
  }

  // --- 3. OVERLAPPING SPEECH + ROOM CHATTER + METRONOME ON ACTIVE PIANO (SNR 6-9 dB) ---
  if (want('overlap_noise', 'overlap_speech_metronome_9db')) {
    const { sync, followScore, compiled } = loadBuiltinPiece(
      'mozart_sonata_k545_1',
      'Wolfgang Amadeus Mozart',
    );
    const mp3 = path.join(ROOT, 'src/assets/records/full/mozart_sonata_k545_1.mp3');
    const trim = cfg.full ? 999 : Math.min(65, cfg.maxSec);
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `overlap_speech_metronome_9db_${trim}`,
      cfg.useCache,
      async () => {
        const clean = decodeMp3ToFloat32(mp3, `atrim=0:${trim}`);
        return mixOverlapDistractor(clean, 9.0, { seed: 4101, metronomeBpm: 108, knocks: true });
      },
    );
    const res = await evaluateScenario(
      {
        id: 'overlap_speech_metronome_9db',
        suite: 'stress',
        category: 'overlap_noise',
        label: 'Overlap Speech+108BPM Metronome (Mozart +9dB SNR)',
        acousticProfile: 'MP3 + 2-Voice Chatter + Metronome (+9dB)',
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      performanceToScoreTime(sync.notes),
      scoreToPerformanceTime(sync.notes),
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 1.5,
        lastPerfTime: Math.min(trim - 1.5, (sync.notes.at(-1)?.s ?? trim) - 0.5),
      },
    );
    results.push(res);
    printRow(res);
  }

  if (want('overlap_noise', 'overlap_chatter_6db_chopin')) {
    const { sync, followScore, compiled } = loadBuiltinPiece('chopin_op9_2', 'Frederic Chopin');
    const mp3 = path.join(ROOT, 'src/assets/records/full/chopin_op9_2.mp3');
    const trim = cfg.full ? 999 : Math.min(65, cfg.maxSec);
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `overlap_chatter_6db_chopin_${trim}`,
      cfg.useCache,
      async () => {
        const clean = decodeMp3ToFloat32(mp3, `atrim=0:${trim}`);
        return mixOverlapDistractor(clean, 6.0, { seed: 4202, metronomeBpm: 0, knocks: true });
      },
    );
    const res = await evaluateScenario(
      {
        id: 'overlap_chatter_6db_chopin',
        suite: 'stress',
        category: 'overlap_noise',
        label: 'Overlap Room Chatter+Knocks (Chopin +6dB SNR)',
        acousticProfile: 'MP3 + Heavy Speech/Knocks (+6dB)',
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      performanceToScoreTime(sync.notes),
      scoreToPerformanceTime(sync.notes),
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 2.0,
        lastPerfTime: Math.min(trim - 1.5, (sync.notes.at(-1)?.s ?? trim) - 0.5),
      },
    );
    results.push(res);
    printRow(res);
  }

  // --- 4. ORNAMENTS & TRILLS MISMATCH ---
  if (want('ornaments', 'ornament_trill_goldberg')) {
    const { midi, followScore, compiled, ornaments } = loadBuiltinPiece(
      'bach_goldberg_aria',
      'Johann Sebastian Bach',
    );
    const maxScore = cfg.full ? midi.duration : Math.min(72, cfg.maxSec);
    const take = buildOrnamentMismatchTake(midi, ornaments, maxScore, {
      seed: 5101,
      baroqueUpperStart: true,
      minOsc: 5,
      maxOsc: 9,
      trillStretchSec: 0.09,
    });
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `ornament_trill_goldberg_${Math.round(maxScore)}`,
      cfg.useCache,
      async () =>
        renderPianoEventsToPcm(take.notes, take.cc64, take.maxPerf, 'concert_salon', 5101),
    );
    const res = await evaluateScenario(
      {
        id: 'ornament_trill_goldberg',
        suite: 'stress',
        category: 'ornaments',
        label: 'Baroque Ornaments Mismatch (Goldberg Aria)',
        acousticProfile: ACOUSTIC_PROFILES.concert_salon.label,
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      take.clock.p2s,
      take.clock.s2p,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 1.0,
        lastPerfTime: take.maxPerf - 1.2,
      },
    );
    results.push(res);
    printRow(res);
  }

  if (want('ornaments', 'ornament_trill_mismatch_mozart')) {
    const { midi, followScore, compiled, ornaments } = loadBuiltinPiece(
      'mozart_sonata_k545_1',
      'Wolfgang Amadeus Mozart',
    );
    const maxScore = cfg.full ? midi.duration : Math.min(62, cfg.maxSec);
    const take = buildOrnamentMismatchTake(midi, ornaments, maxScore, {
      seed: 5202,
      baroqueUpperStart: false,
      minOsc: 7,
      maxOsc: 11,
      trillStretchSec: 0.14,
    });
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `ornament_trill_mismatch_mozart_${Math.round(maxScore)}`,
      cfg.useCache,
      async () =>
        renderPianoEventsToPcm(take.notes, take.cc64, take.maxPerf, 'salamander_salon', 5202),
    );
    const res = await evaluateScenario(
      {
        id: 'ornament_trill_mismatch_mozart',
        suite: 'stress',
        category: 'ornaments',
        label: 'Classical Trill Count/Speed Mismatch (K.545)',
        acousticProfile: ACOUSTIC_PROFILES.salamander_salon.label,
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      take.clock.p2s,
      take.clock.s2p,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 0.9,
        lastPerfTime: take.maxPerf - 1.2,
      },
    );
    results.push(res);
    printRow(res);
  }

  // --- 5. WIDE ROLLED ARPEGGIOS & ROMANTIC HAND ASYNCHRONY (70-130ms) ---
  if (want('rolled_async', 'rolled_arp_tempest')) {
    const { midi, followScore, compiled, arpeggios } = loadBuiltinPiece(
      'beethoven_tempest_1',
      'Ludwig van Beethoven',
    );
    const maxScore = cfg.full ? midi.duration : Math.min(70, cfg.maxSec);
    const take = buildRolledAsyncTake(midi, arpeggios, maxScore, {
      seed: 6101,
      rollMinSec: 0.115,
      rollMaxSec: 0.165,
      asyncMinSec: 0.075,
      asyncMaxSec: 0.115,
    });
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `rolled_arp_tempest_${Math.round(maxScore)}`,
      cfg.useCache,
      async () =>
        renderPianoEventsToPcm(take.notes, take.cc64, take.maxPerf, 'steinway_hall', 6101),
    );
    const res = await evaluateScenario(
      {
        id: 'rolled_arp_tempest',
        suite: 'stress',
        category: 'rolled_async',
        label: 'Wide Rolled Arpeggios+Async (Tempest I, 115-165ms)',
        acousticProfile: ACOUSTIC_PROFILES.steinway_hall.label,
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      take.clock.p2s,
      take.clock.s2p,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 1.0,
        lastPerfTime: take.maxPerf - 1.2,
      },
    );
    results.push(res);
    printRow(res);
  }

  if (want('rolled_async', 'async_hands_liszt_consolation')) {
    const { midi, followScore, compiled, arpeggios } = loadBuiltinPiece(
      'liszt_consolation_4',
      'Franz Liszt',
    );
    const maxScore = cfg.full ? midi.duration : Math.min(72, cfg.maxSec);
    const take = buildRolledAsyncTake(midi, arpeggios, maxScore, {
      seed: 6202,
      rollMinSec: 0.12,
      rollMaxSec: 0.175,
      asyncMinSec: 0.085,
      asyncMaxSec: 0.13,
    });
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `async_hands_liszt_consolation_${Math.round(maxScore)}`,
      cfg.useCache,
      async () =>
        renderPianoEventsToPcm(take.notes, take.cc64, take.maxPerf, 'upright_muffled', 6202),
    );
    const res = await evaluateScenario(
      {
        id: 'async_hands_liszt_consolation',
        suite: 'stress',
        category: 'rolled_async',
        label: 'Romantic Hand Async+30 Arps (Liszt Consol. 4)',
        acousticProfile: ACOUSTIC_PROFILES.upright_muffled.label,
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      take.clock.p2s,
      take.clock.s2p,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 1.0,
        lastPerfTime: take.maxPerf - 1.2,
      },
    );
    results.push(res);
    printRow(res);
  }

  // --- 6. FAST VIRTUOSO PASSAGES AT 1.15x SPEED ---
  if (want('virtuoso', 'virtuoso_chopin_etude_115x')) {
    const { sync, followScore, compiled } = loadBuiltinPiece(
      'ks_chopin_etude_op25_no1',
      'Frederic Chopin',
    );
    const mp3 = path.join(ROOT, 'src/assets/records/full/ks_chopin_etude_op25_no1.mp3');
    const trim = cfg.full ? 999 : Math.min(75, cfg.maxSec);
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `virtuoso_chopin_etude_115x_${trim}`,
      cfg.useCache,
      async () => decodeMp3ToFloat32(mp3, `atrim=0:${trim},atempo=1.15`),
    );
    const baseP2S = performanceToScoreTime(sync.notes);
    const baseS2P = scoreToPerformanceTime(sync.notes);
    const lastSyncT = Math.min(trim, sync.notes.at(-1)?.s ?? trim) / 1.15 - 0.8;
    const res = await evaluateScenario(
      {
        id: 'virtuoso_chopin_etude_115x',
        suite: 'stress',
        category: 'virtuoso',
        label: 'Virtuoso 1.15x (Chopin Etude Op.25 No.1 MP3)',
        acousticProfile: 'MP3 atempo=1.15',
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      (t) => baseP2S(t * 1.15),
      (s) => baseS2P(s) / 1.15,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 1.0,
        lastPerfTime: lastSyncT,
      },
    );
    results.push(res);
    printRow(res);
  }

  if (want('virtuoso', 'virtuoso_pathetique_115x')) {
    const { midi, followScore, compiled } = loadBuiltinPiece(
      'beethoven_pathetique_3',
      'Ludwig van Beethoven',
    );
    const maxScore = cfg.full ? midi.duration : Math.min(72, cfg.maxSec);
    const take = buildFastVirtuosoTake(midi, maxScore, 1.15, 0.4);
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `virtuoso_pathetique_115x_${Math.round(maxScore)}`,
      cfg.useCache,
      async () => renderPianoEventsToPcm(take.notes, take.cc64, take.maxPerf, 'concert_hall', 7202),
    );
    const res = await evaluateScenario(
      {
        id: 'virtuoso_pathetique_115x',
        suite: 'stress',
        category: 'virtuoso',
        label: 'Virtuoso 1.15x (Beethoven Pathetique III, 248BPM)',
        acousticProfile: ACOUSTIC_PROFILES.concert_hall.label,
      },
      pcm,
      compiled,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      take.clock.p2s,
      take.clock.s2p,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        firstPerfTime: 0.9,
        lastPerfTime: take.maxPerf - 1.2,
      },
    );
    results.push(res);
    printRow(res);
  }

  // --- 7. SINGLE-TRACK VOICE-CROSSING RH-ONLY (Smart Hand Separation Test) ---
  if (want('hand_split', 'single_track_rh_crossing')) {
    const { midi, followScore, scoreTimeline } = loadBuiltinPiece(
      'chopin_op9_2',
      'Frederic Chopin',
    );
    const mergedScore = mergeMidiToSingleTrack(midi);
    const compiledMerged = compileScoreForFollow(mergedScore, scoreTimeline, {
      composer: 'Frederic Chopin',
    });
    const maxScore = cfg.full ? midi.duration : Math.min(55, cfg.maxSec);
    const leadInSec = 0.4;
    const rhNotes = (midi.tracks[0]?.notes ?? [])
      .filter((n) => n.time <= maxScore)
      .map((n) => ({
        midi: n.midi,
        time: n.time + leadInSec,
        duration: Math.max(0.08, n.duration),
        velocity: clamp(n.velocity, 0.35, 0.9),
      }));
    const maxPerf = (rhNotes.at(-1)?.time ?? 10) + 1.2;
    const pcm = await getCachedPcm(
      cfg.cacheDir,
      `single_track_rh_crossing_${Math.round(maxScore)}`,
      cfg.useCache,
      async () => renderPianoEventsToPcm(rhNotes, [], maxPerf, 'concert_salon', 8101),
    );
    const res = await evaluateScenario(
      {
        id: 'single_track_rh_crossing',
        suite: 'stress',
        category: 'hand_split',
        label: '1-Track Merged Score RH-Only (Chopin Op.9 No.2)',
        acousticProfile: ACOUSTIC_PROFILES.concert_salon.label,
      },
      pcm,
      compiledMerged,
      makeStandLayoutFromFollowScore(followScore, 2, true),
      (t) => Math.max(0, t - leadInSec),
      (s) => s + leadInSec,
      {
        frontend: cfg.frontend,
        engine: cfg.engine,
        modelPath: cfg.modelPath,
        handMode: 'both',
        firstPerfTime: 1.0,
        lastPerfTime: maxPerf - 1.2,
      },
    );
    results.push(res);
    printRow(res);
  }

  return results;
}

// ============================================================================
// Formatting, Aggregation & JSON Reporting
// ============================================================================

function printHeader(title) {
  console.log(`\n=== ${title} ===`);
  console.log(
    `  ${'Scenario'.padEnd(32)} | ${'MedMs'.padStart(7)} | ${'P90Ms'.padStart(7)} | ${'<=1bar'.padStart(6)} | ${'Turns (F)'.padStart(11)} | ${'Gl'.padStart(2)} | ${'ms/f'.padStart(6)} | ${'Tune'.padStart(6)} | ${'Score'.padStart(5)}`,
  );
  console.log('  ' + '-'.repeat(109));
}

function printRow(r) {
  const turnsStr = `${r.onTimeTurns}/${r.expectedTurns} (${r.falseTurns})`.padStart(11);
  const tuneStr = `${r.finalTuningCents >= 0 ? '+' : ''}${r.finalTuningCents.toFixed(0)}c`.padStart(
    6,
  );
  console.log(
    `  ${r.id.padEnd(32)} | ${r.medErrMs.toFixed(1).padStart(7)} | ${r.p90ErrMs.toFixed(1).padStart(7)} | ${(r.within1BarPct.toFixed(1) + '%').padStart(6)} | ${turnsStr} | ${String(r.glitches).padStart(2)} | ${r.msPerFrame.toFixed(3).padStart(6)} | ${tuneStr} | ${r.scenarioScore.toFixed(1).padStart(5)}`,
  );
}

function aggregate(rows) {
  if (!rows.length) {
    return {
      count: 0,
      medErrMs: 0,
      p90ErrMs: 0,
      within1BarPct: 0,
      onTimeTurns: 0,
      expectedTurns: 0,
      falseTurns: 0,
      glitches: 0,
      msPerFrame: 0,
      score: 0,
    };
  }
  const n = rows.length;
  return {
    count: n,
    medErrMs: Number((rows.reduce((s, r) => s + r.medErrMs, 0) / n).toFixed(1)),
    p90ErrMs: Number((rows.reduce((s, r) => s + r.p90ErrMs, 0) / n).toFixed(1)),
    within1BarPct: Number((rows.reduce((s, r) => s + r.within1BarPct, 0) / n).toFixed(1)),
    onTimeTurns: rows.reduce((s, r) => s + r.onTimeTurns, 0),
    expectedTurns: rows.reduce((s, r) => s + r.expectedTurns, 0),
    falseTurns: rows.reduce((s, r) => s + r.falseTurns, 0),
    glitches: rows.reduce((s, r) => s + r.glitches, 0),
    msPerFrame: Number((rows.reduce((s, r) => s + r.msPerFrame, 0) / n).toFixed(3)),
    score: Number((rows.reduce((s, r) => s + r.scenarioScore, 0) / n).toFixed(1)),
  };
}

function printSummaryLine(label, agg) {
  const turnsStr = `${agg.onTimeTurns}/${agg.expectedTurns} (${agg.falseTurns})`.padStart(11);
  console.log('  ' + '-'.repeat(109));
  console.log(
    `  ${label.padEnd(32)} | ${agg.medErrMs.toFixed(1).padStart(7)} | ${agg.p90ErrMs.toFixed(1).padStart(7)} | ${(agg.within1BarPct.toFixed(1) + '%').padStart(6)} | ${turnsStr} | ${String(agg.glitches).padStart(2)} | ${agg.msPerFrame.toFixed(3).padStart(6)} | ${' '.repeat(6)} | ${agg.score.toFixed(1).padStart(5)}`,
  );
}

async function runForFrontend(frontendKind, cfg, engineKind = null, activeModelPath = null) {
  const t0 = performance.now();
  const effEngine = frontendKind === 'neural' ? (engineKind ?? cfg.engine ?? 'ort') : null;
  const effModelPath = frontendKind === 'neural' ? (activeModelPath ?? cfg.modelPath) : null;
  const tag =
    frontendKind === 'neural' ? `NEURAL/${effEngine.toUpperCase()}` : frontendKind.toUpperCase();
  const runCfg = { ...cfg, frontend: frontendKind, engine: effEngine, modelPath: effModelPath };
  let asapRes = [];
  let asapSkipped = [];
  let stressRes = [];

  if (cfg.suite === 'all' || cfg.suite === 'asap') {
    if (!cfg.categoryFilter || cfg.categoryFilter.has('asap')) {
      const out = await runAsapSubset(runCfg, () =>
        printHeader(`Suite A — ASAP Real Human Performances [${tag}]`),
      );
      asapRes = out.results;
      asapSkipped = out.skipped;
      if (asapRes.length)
        printSummaryLine(`ASAP SUBSET AVG (${asapRes.length})`, aggregate(asapRes));
      for (const s of asapSkipped) console.log(`  [SKIP] ${s.id}: ${s.reason}`);
    }
  }

  if (cfg.suite === 'all' || cfg.suite === 'stress') {
    const stressCats = [
      'detune',
      'pedal_wash',
      'overlap_noise',
      'ornaments',
      'rolled_async',
      'virtuoso',
      'hand_split',
    ];
    if (!cfg.categoryFilter || stressCats.some((c) => cfg.categoryFilter.has(c))) {
      stressRes = await runHardStressSuite(runCfg, () =>
        printHeader(`Suite B — Targeted Hard Stress Suite [${tag}]`),
      );
      if (stressRes.length)
        printSummaryLine(`HARD STRESS AVG (${stressRes.length})`, aggregate(stressRes));
    }
  }

  const allRes = [...asapRes, ...stressRes];
  const asapAgg = aggregate(asapRes);
  const stressAgg = aggregate(stressRes);
  const allAgg = aggregate(allRes);
  const overallScore =
    asapRes.length && stressRes.length
      ? Number((0.5 * asapAgg.score + 0.5 * stressAgg.score).toFixed(1))
      : allAgg.score;

  // Per-category breakdown
  const byCategory = {};
  for (const r of allRes) {
    if (!byCategory[r.category]) byCategory[r.category] = [];
    byCategory[r.category].push(r);
  }
  const categorySummary = {};
  console.log(`\n=== Category Breakdown & Overall Score [${tag}] ===`);
  for (const [cat, rows] of Object.entries(byCategory)) {
    const agg = aggregate(rows);
    categorySummary[cat] = agg;
    console.log(
      `  ${cat.padEnd(16)} (${String(agg.count).padStart(2)}): med=${agg.medErrMs.toFixed(1).padStart(6)}ms  p90=${agg.p90ErrMs.toFixed(1).padStart(7)}ms  <=1bar=${agg.within1BarPct.toFixed(1).padStart(5)}%  turns=${agg.onTimeTurns}/${agg.expectedTurns} (false=${agg.falseTurns})  gl=${agg.glitches}  score=${agg.score.toFixed(1)}/100`,
    );
  }
  const wallSec = Number(((performance.now() - t0) / 1000).toFixed(1));
  const runnerEntry =
    frontendKind === 'neural' ? cachedNeuralRunners.get(`${effEngine}:${effModelPath}`) : null;
  const initSuffix = runnerEntry ? `, init=${runnerEntry.coldInitMs}ms` : '';
  console.log(
    `  >>> OVERALL HARD SCORE [${tag}]: ${overallScore.toFixed(1)} / 100  (ASAP=${asapAgg.score.toFixed(1)}, Stress=${stressAgg.score.toFixed(1)}, avg=${allAgg.msPerFrame.toFixed(3)}ms/f${initSuffix}, wall=${wallSec}s)`,
  );

  return {
    frontend: frontendKind,
    engine: effEngine,
    modelPath: effModelPath,
    coldInitMs: runnerEntry?.coldInitMs ?? null,
    modelBytes: runnerEntry?.modelBytes ?? null,
    wasmKernelBytes: runnerEntry?.wasmKernelBytes ?? null,
    wallSec,
    overallScore,
    summary: {
      all: allAgg,
      asap: asapAgg,
      stress: stressAgg,
      byCategory: categorySummary,
    },
    scenarios: allRes,
    skipped: asapSkipped,
  };
}

function buildAndPrintHeadToHead(ortRun, wasmRun) {
  const speedup =
    wasmRun.summary.all.msPerFrame > 0
      ? Number((ortRun.summary.all.msPerFrame / wasmRun.summary.all.msPerFrame).toFixed(2))
      : 0;
  const scoreDelta = Number((wasmRun.overallScore - ortRun.overallScore).toFixed(1));
  const initSpeedup =
    ortRun.coldInitMs && wasmRun.coldInitMs
      ? Number((ortRun.coldInitMs / wasmRun.coldInitMs).toFixed(1))
      : null;

  console.log('\n=== Head-to-Head Hard Suite Comparison: ORT WASM vs Hand-Written WASM SIMD ===');
  console.log(
    `  ${'Engine'.padEnd(22)} | ${'Overall'.padStart(7)} | ${'ASAP'.padStart(6)} | ${'Stress'.padStart(6)} | ${'<=1bar'.padStart(7)} | ${'Turns (F)'.padStart(11)} | ${'Gl'.padStart(3)} | ${'ms/f'.padStart(7)} | ${'Init'.padStart(8)} | ${'Speedup'.padStart(7)}`,
  );
  console.log('  ' + '-'.repeat(106));
  for (const [label, r, sp] of [
    ['ORT WASM (.onnx)', ortRun, '1.00x'],
    ['WASM SIMD (.bin)', wasmRun, `${speedup.toFixed(2)}x`],
  ]) {
    const a = r.summary.all;
    const turns = `${a.onTimeTurns}/${a.expectedTurns} (${a.falseTurns})`.padStart(11);
    const initStr = r.coldInitMs != null ? `${r.coldInitMs.toFixed(1)}ms` : 'N/A';
    console.log(
      `  ${label.padEnd(22)} | ${r.overallScore.toFixed(1).padStart(7)} | ${r.summary.asap.score.toFixed(1).padStart(6)} | ${r.summary.stress.score.toFixed(1).padStart(6)} | ${(a.within1BarPct.toFixed(1) + '%').padStart(7)} | ${turns} | ${String(a.glitches).padStart(3)} | ${a.msPerFrame.toFixed(3).padStart(7)} | ${initStr.padStart(8)} | ${sp.padStart(7)}`,
    );
  }
  console.log(
    `  >>> Delta: score=${scoreDelta >= 0 ? '+' : ''}${scoreDelta.toFixed(1)} pts | E2E speedup=${speedup.toFixed(2)}x` +
      (initSpeedup != null ? ` | cold init=${initSpeedup.toFixed(1)}x faster` : ''),
  );
  return { speedup, initSpeedup, scoreDelta };
}

// ============================================================================
// CLI Entrypoint
// ============================================================================

const argv = process.argv.slice(2);
function getArg(name) {
  const eq = argv.find((a) => a.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const idx = argv.indexOf(`--${name}`);
  if (idx >= 0 && idx + 1 < argv.length && !argv[idx + 1].startsWith('--')) return argv[idx + 1];
  return undefined;
}

const defaultBinModelPath = resolvePublicAsset(path.join('models', 'score_follow_stream.bin'));
const defaultOnnxModelPath = resolvePublicAsset(path.join('models', 'score_follow_stream.onnx'));
const explicitModel = getArg('model');
const binModelPath =
  getArg('bin-model') ??
  (explicitModel && explicitModel.endsWith('.bin') ? explicitModel : defaultBinModelPath);
const onnxModelPath =
  getArg('onnx-model') ??
  (explicitModel && explicitModel.endsWith('.onnx') ? explicitModel : defaultOnnxModelPath);

const engineArgRaw = getArg('engine');
const resolvedEngine = (() => {
  if (engineArgRaw) {
    const e = engineArgRaw.toLowerCase();
    if (e !== 'wasm' && e !== 'ort' && e !== 'both') {
      throw new Error(`Invalid --engine=${engineArgRaw}; expected wasm, ort, or both.`);
    }
    return e;
  }
  if (explicitModel) {
    if (explicitModel.endsWith('.onnx')) return 'ort';
    if (explicitModel.endsWith('.bin')) return 'wasm';
  }
  return fs.existsSync(binModelPath) ? 'wasm' : 'ort';
})();

const activeSingleModelPath =
  resolvedEngine === 'wasm'
    ? explicitModel && !explicitModel.endsWith('.onnx')
      ? explicitModel
      : binModelPath
    : explicitModel && !explicitModel.endsWith('.bin')
      ? explicitModel
      : onnxModelPath;
const hasAnyNeuralModel =
  fs.existsSync(binModelPath) ||
  fs.existsSync(onnxModelPath) ||
  Boolean(explicitModel && fs.existsSync(explicitModel));
const frontendArg = getArg('frontend') ?? (hasAnyNeuralModel ? 'neural' : 'dsp');
const suiteArg = getArg('suite') ?? 'all';
const catArg = getArg('category');
const categoryFilter = catArg
  ? new Set(
      catArg
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    )
  : null;
const caseFilter = getArg('case') ?? null;
const full = argv.includes('--full');
const maxSec = Number(getArg('max-sec') ?? 75);
const jsonPath = getArg('json') ?? null;
const cacheDir =
  getArg('cache-dir') ??
  path.join(os.tmpdir(), `opuslin-score-follow-bench-hard-${CACHE_SCHEMA_VERSION}`);
const useCache = !argv.includes('--no-cache');
const asapDir = getArg('asap-dir') ?? DEFAULT_ASAP_ALIGNED_DIR;
const asapRawDir = getArg('asap-raw-dir') ?? DEFAULT_ASAP_RAW_DIR;

const cfg = {
  modelPath: activeSingleModelPath,
  binModelPath,
  onnxModelPath,
  engine: resolvedEngine,
  suite: suiteArg,
  categoryFilter,
  caseFilter,
  full,
  maxSec,
  cacheDir,
  useCache,
  asapDir,
  asapRawDir,
};

let gitHead = 'unknown';
try {
  gitHead = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
} catch {
  // ignore
}

const report = {
  schemaVersion: 2,
  timestamp: new Date().toISOString(),
  gitHead,
  options: {
    frontend: frontendArg,
    engine: resolvedEngine,
    suite: suiteArg,
    maxSec: full ? null : maxSec,
    full,
  },
  runs: {},
};

try {
  if (frontendArg === 'dsp') {
    report.runs.dsp = await runForFrontend('dsp', cfg);
  } else if (frontendArg === 'both') {
    report.runs.dsp = await runForFrontend('dsp', cfg);
    if (resolvedEngine === 'both') {
      report.runs.neural_ort = await runForFrontend('neural', cfg, 'ort', onnxModelPath);
      report.runs.neural_wasm = await runForFrontend('neural', cfg, 'wasm', binModelPath);
      report.headToHead = buildAndPrintHeadToHead(report.runs.neural_ort, report.runs.neural_wasm);
    } else {
      report.runs.neural = await runForFrontend(
        'neural',
        cfg,
        resolvedEngine,
        activeSingleModelPath,
      );
    }
  } else if (resolvedEngine === 'both') {
    report.runs.neural_ort = await runForFrontend('neural', cfg, 'ort', onnxModelPath);
    report.runs.neural_wasm = await runForFrontend('neural', cfg, 'wasm', binModelPath);
    report.headToHead = buildAndPrintHeadToHead(report.runs.neural_ort, report.runs.neural_wasm);
  } else {
    report.runs.neural = await runForFrontend('neural', cfg, resolvedEngine, activeSingleModelPath);
  }

  if (jsonPath) {
    const absJson = path.resolve(jsonPath);
    fs.mkdirSync(path.dirname(absJson), { recursive: true });
    fs.writeFileSync(absJson, JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log(`\nWrote JSON report -> ${absJson}`);
  }
} finally {
  await viteServer.close();
}
