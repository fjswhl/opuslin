/**
 * Offline Benchmark Harness for Opuslin Real-Time Piano Score Following & Auto Page-Turn.
 *
 * Runs the exact browser TypeScript engine (`DspAcousticFrontend` OR `NeuralAcousticFrontend`
 * via Hand-Written WASM 128-bit SIMD `OSF2` OR `onnxruntime-web` WASM + `ScoreAlignmentEngine`
 * + `PageTurnController`) causally on all 6 real human classical piano recordings in
 * `src/assets/records/full/*.mp3`, PLUS 16 real-world piano practice stress tests:
 *   - 0.5x slow practice (time-stretched via ffmpeg atempo=0.5)
 *   - +30 cent detuned acoustic piano (pitch-shifted via ffmpeg asetrate)
 *   - Mid-piece jump-back relocalization (speed & accuracy)
 *   - Repeat skipped (K.545 exposition repeat skipped straight to development)
 *   - Single-hand practice (RH-only & LH-only in automatic `'both'` mode)
 *   - Drill-loop, choppy+noodle, hands-free restart/back-2-pages jumps
 *   - Wrong-note practice (15% random wrong notes)
 *   - Mixed distractor gate (15s room noise + 100 BPM metronome + speech-like formants)
 *   - Far-field phone/laptop mic (-18 dB K.545 & -26 dB Clair de Lune)
 *
 * Usage:
 *   node scripts/score-follow/benchmark.mjs
 *     [--frontend=dsp|neural|both]
 *     [--engine=wasm|ort|both]
 *     [--piece=...]
 *     [--stress]
 *     [--profile] [--profile-frames=500]
 *     [--model=...] [--bin-model=...] [--onnx-model=...]
 *     [--json=<out.json>]
 *     [--hard ...]
 */

import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import tone from '@tonejs/midi';
import { parseHTML } from 'linkedom';
import { createServer } from 'vite';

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

/**
 * Resolve gitignored runtime assets (models, ORT wasm, packs) from current repo first,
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
      return path.dirname(path.resolve(ROOT, commonDir));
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

function resolveNodeModuleAsset(relPath) {
  const local = path.join(ROOT, 'node_modules', relPath);
  if (fs.existsSync(local)) return local;
  const fallback = path.join(MAIN_REPO_ROOT, 'node_modules', relPath);
  if (fs.existsSync(fallback)) return fallback;
  return local;
}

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
const { NeuralAcousticFrontend, NEURAL_HOP_SIZE } = await viteServer.ssrLoadModule(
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
const HOP_DURATION_MS = ((NEURAL_HOP_SIZE ?? 512) / FOLLOW_SAMPLE_RATE) * 1000; // 23.22 ms
const PIECES = [
  'bach_wtc1_prelude1',
  'mozart_sonata_k545_1',
  'chopin_op9_2',
  'clair_de_lune',
  'satie_gymnopedie_1',
  'ks_chopin_etude_op25_no1',
];

let cachedOrtModule = null;
let cachedWasmModule = null;
const cachedNeuralRunners = new Map();

function hrMs(startNs) {
  return Number(process.hrtime.bigint() - startNs) / 1e6;
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

function formatBytes(bytes) {
  if (bytes == null || !Number.isFinite(bytes)) return 'N/A';
  if (bytes >= 1024 * 1024)
    return `${bytes.toLocaleString('en-US')} B (${(bytes / (1024 * 1024)).toFixed(2)} MiB)`;
  if (bytes >= 1024) return `${bytes.toLocaleString('en-US')} B (${(bytes / 1024).toFixed(2)} KiB)`;
  return `${bytes.toLocaleString('en-US')} B`;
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

function getWasmKernelRawBytes(mod) {
  if (typeof mod?.getStreamCrnnWasmBinary === 'function') {
    const b = mod.getStreamCrnnWasmBinary();
    if (b instanceof Uint8Array) return b;
  }
  return null;
}

async function createFreshOrtRunner(modelPath) {
  if (!fs.existsSync(modelPath)) {
    throw new Error(`ONNX model not found: ${modelPath}`);
  }
  const tImport0 = process.hrtime.bigint();
  const ort = await loadOrtModule();
  const importMs = hrMs(tImport0);

  const tRead0 = process.hrtime.bigint();
  const bytes = fs.readFileSync(modelPath);
  const readMs = hrMs(tRead0);

  const tInit0 = process.hrtime.bigint();
  const session = await ort.InferenceSession.create(bytes, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });
  const initMs = hrMs(tInit0);
  const totalColdInitMs = readMs + initMs;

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
    dispose() {
      void session.release?.().catch(() => {});
    },
  };

  return {
    engine: 'ort',
    modelPath,
    runner,
    importMs,
    readMs,
    initMs,
    totalColdInitMs,
    modelBytes: bytes.byteLength,
    wasmKernelBytes: null,
  };
}

async function createFreshWasmRunner(modelPath) {
  if (!fs.existsSync(modelPath)) {
    throw new Error(`OSF2 binary model not found: ${modelPath}`);
  }
  const tImport0 = process.hrtime.bigint();
  const mod = await loadStreamCrnnWasmModule();
  const importMs = hrMs(tImport0);

  const tRead0 = process.hrtime.bigint();
  const rawBuf = fs.readFileSync(modelPath);
  const bytes = new Uint8Array(rawBuf.buffer, rawBuf.byteOffset, rawBuf.byteLength);
  const readMs = hrMs(tRead0);

  const tInit0 = process.hrtime.bigint();
  const runner = mod.createStreamCrnnWasmRunner(bytes);
  const initMs = hrMs(tInit0);
  const totalColdInitMs = readMs + initMs;
  const wasmKernelBytes = inspectWasmKernelBytes(mod, runner);

  return {
    engine: 'wasm',
    backend: runner.backend ?? 'wasm-simd',
    modelPath,
    runner,
    importMs,
    readMs,
    initMs,
    totalColdInitMs,
    modelBytes: bytes.byteLength,
    wasmKernelBytes,
  };
}

async function getNodeNeuralRunnerEntry(engineKind, modelPath) {
  const key = `${engineKind}:${modelPath}`;
  if (cachedNeuralRunners.has(key)) return cachedNeuralRunners.get(key);
  const entry =
    engineKind === 'wasm'
      ? await createFreshWasmRunner(modelPath)
      : await createFreshOrtRunner(modelPath);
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

async function feedSamples(frontend, slice, startTimeSec, useSync = false) {
  if (useSync && typeof frontend.processSamples === 'function') {
    return frontend.processSamples(slice, startTimeSec);
  }
  if (typeof frontend.processSamplesAsync === 'function') {
    return await frontend.processSamplesAsync(slice, startTimeSec);
  }
  return frontend.processSamples(slice, startTimeSec);
}

function decodeMp3ToFloat32(mp3Path, extraFilter = null) {
  const args = ['-v', 'error', '-i', mp3Path];
  if (extraFilter) args.push('-af', extraFilter);
  args.push('-ac', '1', '-ar', String(FOLLOW_SAMPLE_RATE), '-f', 'f32le', 'pipe:1');
  const buf = execFileSync('ffmpeg', args, { maxBuffer: 256 * 1024 * 1024 });
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
}

function loadPieceAssets(id) {
  const midiBytes = fs.readFileSync(path.join(ROOT, `src/assets/score-playback/${id}.mid`));
  const midi = new Midi(midiBytes);

  const syncRaw = zlib.gunzipSync(
    fs.readFileSync(path.join(ROOT, `src/assets/records/full/${id}.sync.bin`)),
  );
  const sync = JSON.parse(syncRaw.toString('utf8'));

  const pagesRaw = zlib.gunzipSync(
    fs.readFileSync(path.join(ROOT, `src/assets/listening/${id}.wide.bin`)),
  );
  const pages = JSON.parse(pagesRaw.toString('utf8')).data;

  const followScore = readFollowScore(pages);
  const scoreTimeline = followTimeline(followScore, midi, [], midi.duration, true);
  const compiled = compileScoreForFollow(midi, scoreTimeline);

  return { midi, sync, followScore, scoreTimeline, compiled };
}

/** Build a Stand-like half-page layout (2 systems per group, matching iPad portrait/landscape Stand). */
function makeStandLayout(followScore, systemsPerGroup = 2, half = true) {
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

function applyStandTurn(layout, decision, score) {
  const totalPages = Math.ceil(layout.groupCount / 2);
  if (decision.action === 'turn_next') {
    const step = layout.base + Number(layout.preview) + (layout.half ? 1 : 2);
    if (step > (totalPages - 1) * 2) return false;
    const targetGroup = step;
    const block = targetGroup;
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

async function evaluateRun(
  id,
  pcm,
  compiled,
  followScore,
  gtPerfToScore,
  gtScoreToPerf,
  opts = {},
) {
  const frontendKind = opts.frontend ?? 'dsp';
  const engineKind = opts.engine ?? 'ort';
  const { frontend, useSync } = await createFrontend(frontendKind, engineKind, opts.modelPath);
  const engine = new ScoreAlignmentEngine(compiled, opts.handMode ?? 'both');
  const turner = new PageTurnController('smart');
  const layout = makeStandLayout(followScore, 2, true);
  engine.setLayout?.(layout);

  const firstGtPerf = opts.firstPerfTime ?? 0.5;
  const lastGtPerf = opts.lastPerfTime ?? pcm.length / FOLLOW_SAMPLE_RATE - 1.0;

  const absScoreErrorsMs = [];
  const signedErrorsMs = [];
  let withinBarCount = 0;
  let totalEvaluated = 0;
  let frameCount = 0;
  let glitches = 0;
  let inGlitch = false;

  // Track page turn accuracy
  const turnEvents = [];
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
          (b) => gtScore >= b.scoreStart - 0.05 && gtScore <= b.scoreEnd + 0.05,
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
  const medianErrMs = absScoreErrorsMs[absScoreErrorsMs.length >> 1] ?? 0;
  const signedMedMs = signedErrorsMs[signedErrorsMs.length >> 1] ?? 0;
  const signedP10Ms = signedErrorsMs[Math.floor(signedErrorsMs.length * 0.1)] ?? 0;
  const p90ErrMs = absScoreErrorsMs[Math.floor(absScoreErrorsMs.length * 0.9)] ?? 0;
  const within1BarPct = totalEvaluated ? (100 * withinBarCount) / totalEvaluated : 0;

  const gtGroupSeq = [];
  for (const b of compiled.bars) {
    const g = Math.floor(b.rowIndex / layout.systemsPerGroup);
    if (gtGroupSeq.at(-1)?.group !== g) {
      gtGroupSeq.push({ group: g, pass: b.pass, startScore: b.scoreStart, endScore: b.scoreEnd });
    } else {
      gtGroupSeq.at(-1).endScore = b.scoreEnd;
    }
  }
  const expectedTurns = Math.max(0, gtGroupSeq.length - 2);
  let onTimeTurns = 0;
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
      gtGroupSeq.find((s) => s.group === prevTriggerGroup && s.pass === ev.estPass) ??
      gtGroupSeq.find((s) => s.group === prevTriggerGroup);
    const idealEndPerf = seg ? gtScoreToPerf(seg.endScore) : 0;
    const leadSec = idealEndPerf - ev.timeSec;
    if (leadSec >= -1.8 && leadSec <= 6.0) {
      onTimeTurns++;
    } else {
      falseTurns++;
    }
  }

  return {
    id,
    events: compiled.events.length,
    bars: compiled.bars.length,
    groups: layout.groupCount,
    medianErrMs: Number(medianErrMs.toFixed(1)),
    signedMedMs: Number(signedMedMs.toFixed(1)),
    signedP10Ms: Number(signedP10Ms.toFixed(1)),
    p90ErrMs: Number(p90ErrMs.toFixed(1)),
    within1BarPct: Number(within1BarPct.toFixed(1)),
    expectedTurns,
    actualTurns: turnEvents.length,
    onTimeTurns,
    falseTurns,
    glitches,
    msPerFrame: Number((computeMs / Math.max(1, frameCount)).toFixed(3)),
    finalTuningCents: Number((frontend['tuningCents'] ?? 0).toFixed(1)),
  };
}

/** Synthesize polyphonic piano audio directly from MIDI notes (used for single-hand & wrong-note stress tests). */
function synthesizeHandAudio(midi, hand, wrongNoteProb = 0) {
  const sr = FOLLOW_SAMPLE_RATE;
  const dur = Math.min(45, midi.duration + 1.0);
  const pcm = new Float32Array(Math.ceil(dur * sr));
  const compiled = compileScoreForFollow(midi);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (const ev of compiled.events) {
    if (ev.scoreTime > dur - 1.0) break;
    const pitches =
      hand === 'rh' ? ev.rhOnsetPitches : hand === 'lh' ? ev.lhOnsetPitches : ev.onsetPitches;
    for (let p of pitches) {
      if (wrongNoteProb > 0 && rand() < wrongNoteProb) {
        const shift = rand() < 0.5 ? (rand() < 0.5 ? -1 : 1) : rand() < 0.5 ? -2 : 2;
        p = Math.max(21, Math.min(108, p + shift));
      }
      const f0 = 440 * Math.pow(2, (p - 69) / 12);
      const startSample = Math.floor((ev.scoreTime + 0.4) * sr);
      const lenSamples = Math.min(pcm.length - startSample, Math.floor(1.4 * sr));
      for (let i = 0; i < lenSamples; i++) {
        const t = i / sr;
        const env = (1 - Math.exp(-t * 180)) * Math.exp(-t * 3.0);
        const s =
          0.56 * Math.sin(2 * Math.PI * f0 * t) +
          0.26 * Math.sin(2 * Math.PI * 2 * f0 * t) +
          0.13 * Math.sin(2 * Math.PI * 3 * f0 * t) +
          0.07 * Math.sin(2 * Math.PI * 4 * f0 * t) +
          0.03 * Math.sin(2 * Math.PI * 5 * f0 * t);
        pcm[startSample + i] += 0.14 * env * s;
      }
    }
  }
  return pcm;
}

async function runStressSuite(frontendKind, engineKind, modelPath) {
  const tag =
    frontendKind === 'neural' ? `NEURAL/${engineKind.toUpperCase()}` : frontendKind.toUpperCase();
  console.log(`\n=== Practice Stress Suite [${tag}] ===`);
  const fOpts = { frontend: frontendKind, engine: engineKind, modelPath };
  const stressSummary = {};

  // 1. Slow practice 0.5x on Bach Prelude 1
  {
    const id = 'bach_wtc1_prelude1';
    const { sync, followScore, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const pcmSlow = decodeMp3ToFloat32(mp3, 'atrim=0:35,atempo=0.5');
    const baseP2S = performanceToScoreTime(sync.notes);
    const baseS2P = scoreToPerformanceTime(sync.notes);
    const res = await evaluateRun(
      `${id} [0.5x slow]`,
      pcmSlow,
      compiled,
      followScore,
      (t) => baseP2S(t * 0.5),
      (s) => baseS2P(s) * 2.0,
      { ...fOpts, firstPerfTime: 1.5, lastPerfTime: 66 },
    );
    console.log(
      `  [0.5x Slow]      ${id}: median=${res.medianErrMs}ms  p90=${res.p90ErrMs}ms  <=1bar=${res.within1BarPct}%  glitches=${res.glitches}`,
    );
  }

  // 2. Detuned acoustic piano (+30 cents) on Chopin Op.9 No.2
  {
    const id = 'chopin_op9_2';
    const { sync, followScore, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const ratio = Math.pow(2, 30 / 1200);
    const pcmDetuned = decodeMp3ToFloat32(
      mp3,
      `atrim=0:65,asetrate=${Math.round(44100 * ratio)},aresample=44100,atempo=${(1 / ratio).toFixed(6)}`,
    );
    const p2s = performanceToScoreTime(sync.notes);
    const s2p = scoreToPerformanceTime(sync.notes);
    const res = await evaluateRun(
      `${id} [+30c detuned]`,
      pcmDetuned,
      compiled,
      followScore,
      p2s,
      s2p,
      { ...fOpts, firstPerfTime: 2.0, lastPerfTime: 62 },
    );
    console.log(
      `  [+30c Detune]    ${id}: median=${res.medianErrMs}ms  p90=${res.p90ErrMs}ms  <=1bar=${res.within1BarPct}%  glitches=${res.glitches}`,
    );
  }

  // 3. Jump-back relocalization test: play Mozart K.545 0..22s, pause 0.8s, jump back to 8..28s
  {
    const id = 'mozart_sonata_k545_1';
    const { sync, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const full = decodeMp3ToFloat32(mp3, 'atrim=0:30');
    const sr = FOLLOW_SAMPLE_RATE;
    const seg1 = full.subarray(0, 22 * sr);
    const pause = new Float32Array(Math.floor(0.8 * sr));
    const seg2 = full.subarray(8 * sr, 28 * sr);
    const spliced = new Float32Array(seg1.length + pause.length + seg2.length);
    spliced.set(seg1, 0);
    spliced.set(pause, seg1.length);
    spliced.set(seg2, seg1.length + pause.length);

    const p2s = performanceToScoreTime(sync.notes);
    const { frontend, useSync } = await createFrontend(frontendKind, engineKind, modelPath);
    const engine = new ScoreAlignmentEngine(compiled, 'both');
    const jumpStartAudio = (seg1.length + pause.length) / sr;
    let relocLatencySec = -1;

    for (let off = 0; off < spliced.length; off += 2048) {
      const obsList = await feedSamples(
        frontend,
        spliced.subarray(off, Math.min(spliced.length, off + 2048)),
        off / sr,
        useSync,
      );
      for (const obs of obsList) {
        const est = engine.stepAudio(obs);
        if (obs.timeSec > jumpStartAudio + 0.3 && relocLatencySec < 0) {
          const gtScore = p2s(8 + (obs.timeSec - jumpStartAudio));
          if (Math.abs(est.scoreTime - gtScore) < 0.8) {
            relocLatencySec = obs.timeSec - jumpStartAudio;
          }
        }
      }
    }
    console.log(
      `  [Jump-Back]      ${id}: relocalized in ${relocLatencySec >= 0 ? relocLatencySec.toFixed(2) + 's' : 'FAILED'}`,
    );
  }

  // 4. Repeat-Skipped test on Mozart K.545: play exposition pass 0 (m1..m28), then SKIP repeat straight to development (m29..m40)
  {
    const id = 'mozart_sonata_k545_1';
    const { sync, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const s2p = scoreToPerformanceTime(sync.notes);
    const p2s = performanceToScoreTime(sync.notes);
    const bar28Pass0 = compiled.bars.find((b) => b.measureNumber === 28 && b.pass === 0);
    const bar29Dev = compiled.bars.find((b) => b.measureNumber === 29);
    const bar40Dev = compiled.bars.find((b) => b.measureNumber === 40);
    if (bar28Pass0 && bar29Dev && bar40Dev) {
      const full = decodeMp3ToFloat32(mp3);
      const sr = FOLLOW_SAMPLE_RATE;
      const tEndExpo = s2p(bar28Pass0.scoreEnd);
      const tStartDev = s2p(bar29Dev.scoreStart);
      const tEndDev = s2p(bar40Dev.scoreEnd);
      const segA = full.subarray(0, Math.min(full.length, Math.floor(tEndExpo * sr)));
      const segB = full.subarray(
        Math.floor(tStartDev * sr),
        Math.min(full.length, Math.floor(tEndDev * sr)),
      );
      const spliced = new Float32Array(segA.length + segB.length);
      spliced.set(segA, 0);
      spliced.set(segB, segA.length);
      const skipAudioT = segA.length / sr;

      const { frontend, useSync } = await createFrontend(frontendKind, engineKind, modelPath);
      const engine = new ScoreAlignmentEngine(compiled, 'both');
      let skipLockSec = -1;
      let devOk = 0;
      let devTot = 0;
      for (let off = 0; off < spliced.length; off += 2048) {
        for (const obs of await feedSamples(
          frontend,
          spliced.subarray(off, Math.min(spliced.length, off + 2048)),
          off / sr,
          useSync,
        )) {
          const est = engine.stepAudio(obs);
          if (obs.timeSec > skipAudioT + 0.15) {
            const gtScore = p2s(tStartDev + (obs.timeSec - skipAudioT));
            const gtBar = compiled.bars.find(
              (b) => gtScore >= b.scoreStart - 0.05 && gtScore <= b.scoreEnd + 0.05,
            );
            if (gtBar) {
              devTot++;
              if (Math.abs(est.timelineIndex - gtBar.timelineIndex) <= 1) {
                devOk++;
                if (skipLockSec < 0) skipLockSec = obs.timeSec - skipAudioT;
              }
            }
          }
        }
      }
      const devPct = devTot ? (100 * devOk) / devTot : 0;
      console.log(
        `  [Repeat-Skip]    ${id}: locked dev in ${skipLockSec >= 0 ? skipLockSec.toFixed(2) + 's' : 'FAILED'}, dev <=1bar=${devPct.toFixed(1)}%`,
      );
    }
  }

  // 5. Single-hand RH-only practice on Mozart K.545 (45s, includes 2-bar RH rest at m13-14!) in auto 'both' mode
  {
    const id = 'mozart_sonata_k545_1';
    const { midi, followScore, compiled } = loadPieceAssets(id);
    const pcmRh = synthesizeHandAudio(midi, 'rh', 0);
    const res = await evaluateRun(
      `${id} [RH-only / auto]`,
      pcmRh,
      compiled,
      followScore,
      (t) => Math.max(0, t - 0.4),
      (s) => s + 0.4,
      { ...fOpts, handMode: 'both', firstPerfTime: 0.8, lastPerfTime: 42 },
    );
    console.log(
      `  [RH-Only/auto]   ${id}: median=${res.medianErrMs}ms  p90=${res.p90ErrMs}ms  <=1bar=${res.within1BarPct}%  glitches=${res.glitches}  falseTurns=${res.falseTurns}`,
    );
  }

  // 5b. Single-hand LH-only practice on Mozart K.545 (45s, pure Alberti bass accompaniment!) in auto 'both' mode
  {
    const id = 'mozart_sonata_k545_1';
    const { midi, followScore, compiled } = loadPieceAssets(id);
    const pcmLh = synthesizeHandAudio(midi, 'lh', 0);
    const res = await evaluateRun(
      `${id} [LH-only / auto]`,
      pcmLh,
      compiled,
      followScore,
      (t) => Math.max(0, t - 0.4),
      (s) => s + 0.4,
      { ...fOpts, handMode: 'both', firstPerfTime: 0.8, lastPerfTime: 42 },
    );
    console.log(
      `  [LH-Only/auto]   ${id}: median=${res.medianErrMs}ms  p90=${res.p90ErrMs}ms  <=1bar=${res.within1BarPct}%  glitches=${res.glitches}  falseTurns=${res.falseTurns}`,
    );
  }

  // 5c. Single-hand RH-only on Chopin Nocturne Op.9 No.2 (40s) in auto 'both' mode
  {
    const id = 'chopin_op9_2';
    const { midi, followScore, compiled } = loadPieceAssets(id);
    const pcmRh = synthesizeHandAudio(midi, 'rh', 0);
    const res = await evaluateRun(
      `${id} [RH-only / auto]`,
      pcmRh,
      compiled,
      followScore,
      (t) => Math.max(0, t - 0.4),
      (s) => s + 0.4,
      { ...fOpts, handMode: 'both', firstPerfTime: 1.0, lastPerfTime: 38 },
    );
    console.log(
      `  [RH-Only/auto]   ${id}: median=${res.medianErrMs}ms  p90=${res.p90ErrMs}ms  <=1bar=${res.within1BarPct}%  glitches=${res.glitches}  falseTurns=${res.falseTurns}`,
    );
  }

  // 5d. Local passage drill loop: play K.545 m1-m6, then loop m4-m6 FOUR times with 1.2s pauses, then continue m7-m14!
  {
    const id = 'mozart_sonata_k545_1';
    const { sync, followScore, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const full = decodeMp3ToFloat32(mp3, 'atrim=0:35');
    const sr = FOLLOW_SAMPLE_RATE;
    const s2p = scoreToPerformanceTime(sync.notes);
    const p2s = performanceToScoreTime(sync.notes);
    const b1 = compiled.bars.find((b) => b.measureNumber === 1 && b.pass === 0);
    const b4 = compiled.bars.find((b) => b.measureNumber === 4 && b.pass === 0);
    const b6 = compiled.bars.find((b) => b.measureNumber === 6 && b.pass === 0);
    const b14 = compiled.bars.find((b) => b.measureNumber === 14 && b.pass === 0);
    if (b1 && b4 && b6 && b14) {
      const t4 = s2p(b4.scoreStart);
      const t6End = s2p(b6.scoreEnd);
      const t14End = s2p(b14.scoreEnd);
      const segIntro = full.subarray(0, Math.floor(t6End * sr));
      const segLoop = full.subarray(Math.floor(t4 * sr), Math.floor(t6End * sr));
      const pause = new Float32Array(Math.floor(1.2 * sr));
      const segTail = full.subarray(
        Math.floor(t4 * sr),
        Math.min(full.length, Math.floor(t14End * sr)),
      );
      const parts = [segIntro, pause, segLoop, pause, segLoop, pause, segLoop, pause, segTail];
      const totalLen = parts.reduce((a, b) => a + b.length, 0);
      const spliced = new Float32Array(totalLen);
      const segments = [];
      let pos = 0;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        spliced.set(p, pos);
        const t0 = pos / sr;
        const t1 = (pos + p.length) / sr;
        if (i === 0) segments.push({ t0, t1, perfOffset: 0, isLoop: false });
        else if (i === parts.length - 1) segments.push({ t0, t1, perfOffset: t4, isLoop: false });
        else if (i % 2 === 0) segments.push({ t0, t1, perfOffset: t4, isLoop: true });
        pos += p.length;
      }

      const { frontend, useSync } = await createFrontend(frontendKind, engineKind, modelPath);
      const engine = new ScoreAlignmentEngine(compiled, 'both');
      const turner = new PageTurnController('smart');
      const layout = makeStandLayout(followScore, 2, true);
      engine.setLayout?.(layout);

      let offPageTurnsDuringLoop = 0;
      let maxBarDuringLoop = 0;
      let loopOk = 0;
      let loopTot = 0;
      let tailOk = 0;
      let tailTot = 0;
      const loopEndTime = segments.at(-1).t0;

      for (let off = 0; off < spliced.length; off += 2048) {
        for (const obs of await feedSamples(
          frontend,
          spliced.subarray(off, Math.min(spliced.length, off + 2048)),
          off / sr,
          useSync,
        )) {
          const est = engine.stepAudio(obs);
          const dec = turner.evaluate(compiled, est, layout);
          if (dec.action !== 'none') {
            if (applyStandTurn(layout, dec, compiled)) {
              engine.setLayout?.(layout);
              if (obs.timeSec < loopEndTime) offPageTurnsDuringLoop++;
            }
          }
          if (obs.timeSec < loopEndTime && est.measureNumber > maxBarDuringLoop) {
            maxBarDuringLoop = est.measureNumber;
          }
          const seg = segments.find(
            (s) => obs.timeSec >= s.t0 + 0.45 && obs.timeSec <= s.t1 - 0.15,
          );
          if (seg) {
            const gtScore = p2s(seg.perfOffset + (obs.timeSec - seg.t0));
            const gtBar = compiled.bars.find(
              (b) => gtScore >= b.scoreStart - 0.05 && gtScore <= b.scoreEnd + 0.05,
            );
            if (gtBar) {
              const ok = Math.abs(est.measureNumber - gtBar.measureNumber) <= 1;
              if (seg.isLoop) {
                loopTot++;
                if (ok) loopOk++;
              } else if (obs.timeSec >= loopEndTime) {
                tailTot++;
                if (ok) tailOk++;
              }
            }
          }
        }
      }
      const loopPct = loopTot ? (100 * loopOk) / loopTot : 0;
      const tailPct = tailTot ? (100 * tailOk) / tailTot : 0;
      console.log(
        `  [Drill-Loop]     ${id} (4x m4-m6): loopTurns=${offPageTurnsDuringLoop}  maxBar=${maxBarDuringLoop}  loop<=1bar=${loopPct.toFixed(1)}%  continue<=1bar=${tailPct.toFixed(1)}%`,
      );
    }
  }

  // 5e. Unfamiliar slow choppy practice: K.545 first 10 bars at choppy 0.45x-0.85x speed + 1.8s hesitation pauses + 25% wrong notes + 6s random noodling
  {
    const id = 'mozart_sonata_k545_1';
    const { midi, followScore, compiled } = loadPieceAssets(id);
    const sr = FOLLOW_SAMPLE_RATE;
    // Synthesize choppy practice: bars 1-10 with varying tempo, 1.5s pauses at bars 3, 5, 7, 25% wrong notes, and a 5s off-score noodling detour after bar 4!
    let seed = 4242;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const b10 = compiled.bars.find((b) => b.measureNumber === 10 && b.pass === 0);
    const maxScoreT = b10 ? b10.scoreEnd : 18.0;
    const noteSpecs = [];
    const gtMap = []; // { audioT, scoreT, bar }
    let audioT = 0.5;
    let prevScoreT = 0;
    let prevBar = 1;
    let noodled = false;
    const barTempos = [0.55, 0.45, 0.7, 0.42, 0.85, 0.5, 0.65, 0.48, 0.8, 0.6];
    for (const ev of compiled.events) {
      if (ev.scoreTime > maxScoreT) break;
      const barNo = ev.measureNumber;
      if (barNo !== prevBar) {
        if (barNo === 3 || barNo === 7) audioT += 1.5; // hesitation pause
        if (barNo === 5 && !noodled) {
          noodled = true;
          audioT += 0.6;
          // 4.5s of off-score random noodling chords/notes (unrelated pitches like F#3, C#4, Bb4, Eb5)
          const randomPitches = [54, 61, 70, 75, 58, 66, 73, 63, 56, 68];
          for (let n = 0; n < 10; n++) {
            noteSpecs.push({ t: audioT + n * 0.42, p: randomPitches[n] });
            noteSpecs.push({
              t: audioT + n * 0.42,
              p: randomPitches[(n + 3) % randomPitches.length],
            });
          }
          audioT += 4.8;
        }
        prevBar = barNo;
      }
      const locTempo = barTempos[Math.min(barTempos.length - 1, Math.max(0, barNo - 1))];
      audioT += (ev.scoreTime - prevScoreT) / locTempo;
      prevScoreT = ev.scoreTime;
      gtMap.push({ audioT, scoreT: ev.scoreTime, bar: barNo });
      for (let p of ev.onsetPitches) {
        if (rand() < 0.25) {
          const shift = rand() < 0.5 ? (rand() < 0.5 ? -1 : 1) : rand() < 0.5 ? -2 : 2;
          p = Math.max(21, Math.min(108, p + shift));
        }
        noteSpecs.push({ t: audioT, p });
      }
    }
    const totalSec = audioT + 1.5;
    const pcm = new Float32Array(Math.ceil(totalSec * sr));
    for (const ns of noteSpecs) {
      const f0 = 440 * Math.pow(2, (ns.p - 69) / 12);
      const s0 = Math.floor(ns.t * sr);
      const len = Math.min(pcm.length - s0, Math.floor(1.2 * sr));
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = (1 - Math.exp(-t * 180)) * Math.exp(-t * 3.0);
        pcm[s0 + i] +=
          0.13 *
          env *
          (0.56 * Math.sin(2 * Math.PI * f0 * t) +
            0.26 * Math.sin(4 * Math.PI * f0 * t) +
            0.13 * Math.sin(6 * Math.PI * f0 * t) +
            0.07 * Math.sin(8 * Math.PI * f0 * t));
      }
    }

    const { frontend, useSync } = await createFrontend(frontendKind, engineKind, modelPath);
    const engine = new ScoreAlignmentEngine(compiled, 'both');
    const turner = new PageTurnController('smart');
    const layout = makeStandLayout(followScore, 2, true);
    engine.setLayout?.(layout);
    let falsePageJumps = 0;
    let maxSeenBar = 0;
    let okFrames = 0;
    let totFrames = 0;
    for (let off = 0; off < pcm.length; off += 2048) {
      for (const obs of await feedSamples(
        frontend,
        pcm.subarray(off, Math.min(pcm.length, off + 2048)),
        off / sr,
        useSync,
      )) {
        const est = engine.stepAudio(obs);
        const dec = turner.evaluate(compiled, est, layout);
        if (dec.action !== 'none') {
          if (applyStandTurn(layout, dec, compiled)) {
            engine.setLayout?.(layout);
            // Bars 1-10 ALL fit on initial visible spread [1-6 | 7-12], so any jump/turn off page 1 (beyond pre-turn) is a false jump!
            if (dec.action === 'jump_bar' || layout.base > 0) falsePageJumps++;
          }
        }
        if (est.measureNumber > maxSeenBar) maxSeenBar = est.measureNumber;
        // Find active GT entry (skip the 5s noodling gap)
        let gt = null;
        for (let i = gtMap.length - 1; i >= 0; i--) {
          if (gtMap[i].audioT <= obs.timeSec) {
            gt = gtMap[i];
            break;
          }
        }
        if (gt && obs.timeSec - gt.audioT < 1.2) {
          totFrames++;
          if (Math.abs(est.measureNumber - gt.bar) <= 1) okFrames++;
        }
      }
    }
    const okPct = totFrames ? (100 * okFrames) / totFrames : 0;
    console.log(
      `  [Choppy+Noodle]  ${id} (25% err+noodle): maxBar=${maxSeenBar}  falsePageJumps=${falsePageJumps}  <=1bar=${okPct.toFixed(1)}%`,
    );
  }

  // 5f. Hands-free Restart to Bar 1 from Page 4 (K.545 Development m29-36 -> pause 1.2s -> play m1-8 real MP3)
  {
    const id = 'mozart_sonata_k545_1';
    const { sync, followScore, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const full = decodeMp3ToFloat32(mp3);
    const sr = FOLLOW_SAMPLE_RATE;
    const s2p = scoreToPerformanceTime(sync.notes);
    const p2s = performanceToScoreTime(sync.notes);
    const b29 = compiled.bars.find((b) => b.measureNumber === 29);
    const b36 = compiled.bars.find((b) => b.measureNumber === 36);
    const b1 = compiled.bars.find((b) => b.measureNumber === 1 && b.pass === 0);
    const b8 = compiled.bars.find((b) => b.measureNumber === 8 && b.pass === 0);
    if (b29 && b36 && b1 && b8) {
      const t29 = s2p(b29.scoreStart);
      const t36End = s2p(b36.scoreEnd);
      const t1 = s2p(b1.scoreStart);
      const t8End = s2p(b8.scoreEnd);
      const segA = full.subarray(Math.floor(t29 * sr), Math.floor(t36End * sr));
      const pause = new Float32Array(Math.floor(1.2 * sr));
      const segB = full.subarray(Math.floor(t1 * sr), Math.floor(t8End * sr));
      const spliced = new Float32Array(segA.length + pause.length + segB.length);
      spliced.set(segA, 0);
      spliced.set(segB, segA.length + pause.length);
      const restartStartT = (segA.length + pause.length) / sr;

      const { frontend, useSync } = await createFrontend(frontendKind, engineKind, modelPath);
      const engine = new ScoreAlignmentEngine(compiled, 'both');
      const turner = new PageTurnController('smart');
      const layout = makeStandLayout(followScore, 2, true);
      applyStandTurn(layout, { action: 'jump_bar', targetBar: 29, targetPreview: false }, compiled);
      engine.setLayout?.(layout);
      engine.reanchorToMeasure(29);

      let page1TurnSec = -1;
      let wrongJumps = 0;
      let postOk = 0;
      let postTot = 0;
      for (let off = 0; off < spliced.length; off += 2048) {
        for (const obs of await feedSamples(
          frontend,
          spliced.subarray(off, Math.min(spliced.length, off + 2048)),
          off / sr,
          useSync,
        )) {
          const est = engine.stepAudio(obs);
          const dec = turner.evaluate(compiled, est, layout);
          if (dec.action !== 'none' && applyStandTurn(layout, dec, compiled)) {
            engine.setLayout?.(layout);
            if (obs.timeSec >= restartStartT) {
              if (layout.first === 0 || layout.second === 0) {
                if (page1TurnSec < 0) page1TurnSec = obs.timeSec - restartStartT;
              } else if (page1TurnSec < 0 || dec.action === 'jump_bar') {
                wrongJumps++;
              }
            }
          }
          if (page1TurnSec >= 0 && obs.timeSec >= restartStartT + page1TurnSec + 0.15) {
            const gtScore = p2s(t1 + (obs.timeSec - restartStartT));
            const gtBar = compiled.bars.find(
              (b) => b.pass === 0 && gtScore >= b.scoreStart - 0.05 && gtScore <= b.scoreEnd + 0.05,
            );
            if (gtBar) {
              postTot++;
              if (Math.abs(est.measureNumber - gtBar.measureNumber) <= 1) postOk++;
            }
          }
        }
      }
      const postPct = postTot ? (100 * postOk) / postTot : 0;
      console.log(
        `  [Restart-Bar1]   ${id} (m29-36 -> m1-8): turnedIn=${page1TurnSec >= 0 ? page1TurnSec.toFixed(2) + 's' : 'NONE'}  wrongJumps=${wrongJumps}  post<=1bar=${postPct.toFixed(1)}%`,
      );
    }
  }

  // 5g. Hands-free Back-2-Pages arbitrary phrase jump (K.545 m33-41 -> pause 1.0s -> play m14-22 real MP3, NOT a repeat!)
  {
    const id = 'mozart_sonata_k545_1';
    const { sync, followScore, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const full = decodeMp3ToFloat32(mp3);
    const sr = FOLLOW_SAMPLE_RATE;
    const s2p = scoreToPerformanceTime(sync.notes);
    const p2s = performanceToScoreTime(sync.notes);
    const b33 = compiled.bars.find((b) => b.measureNumber === 33);
    const b41 = compiled.bars.find((b) => b.measureNumber === 41);
    const b14 = compiled.bars.find((b) => b.measureNumber === 14 && b.pass === 0);
    const b22 = compiled.bars.find((b) => b.measureNumber === 22 && b.pass === 0);
    if (b33 && b41 && b14 && b22) {
      const t33 = s2p(b33.scoreStart);
      const t41End = s2p(b41.scoreEnd);
      const t14 = s2p(b14.scoreStart);
      const t22End = s2p(b22.scoreEnd);
      const segA = full.subarray(Math.floor(t33 * sr), Math.floor(t41End * sr));
      const pause = new Float32Array(Math.floor(1.0 * sr));
      const segB = full.subarray(Math.floor(t14 * sr), Math.floor(t22End * sr));
      const spliced = new Float32Array(segA.length + pause.length + segB.length);
      spliced.set(segA, 0);
      spliced.set(segB, segA.length + pause.length);
      const jumpStartT = (segA.length + pause.length) / sr;

      const { frontend, useSync } = await createFrontend(frontendKind, engineKind, modelPath);
      const engine = new ScoreAlignmentEngine(compiled, 'both');
      const turner = new PageTurnController('smart');
      const layout = makeStandLayout(followScore, 2, true);
      applyStandTurn(layout, { action: 'jump_bar', targetBar: 33, targetPreview: false }, compiled);
      engine.setLayout?.(layout);
      engine.reanchorToMeasure(33);

      const targetGroup = Math.floor(b14.rowIndex / layout.systemsPerGroup);
      let jumpedSec = -1;
      let wrongJumps = 0;
      let postOk = 0;
      let postTot = 0;
      for (let off = 0; off < spliced.length; off += 2048) {
        for (const obs of await feedSamples(
          frontend,
          spliced.subarray(off, Math.min(spliced.length, off + 2048)),
          off / sr,
          useSync,
        )) {
          const est = engine.stepAudio(obs);
          const dec = turner.evaluate(compiled, est, layout);
          if (dec.action !== 'none' && applyStandTurn(layout, dec, compiled)) {
            engine.setLayout?.(layout);
            if (obs.timeSec >= jumpStartT) {
              const hitTarget =
                Math.abs(layout.first - targetGroup) <= 1 ||
                Math.abs(layout.second - targetGroup) <= 1;
              if (hitTarget) {
                if (jumpedSec < 0) jumpedSec = obs.timeSec - jumpStartT;
              } else {
                wrongJumps++;
              }
            }
          }
          if (jumpedSec >= 0 && obs.timeSec >= jumpStartT + jumpedSec + 0.15) {
            const gtScore = p2s(t14 + (obs.timeSec - jumpStartT));
            const gtBar = compiled.bars.find(
              (b) => b.pass === 0 && gtScore >= b.scoreStart - 0.05 && gtScore <= b.scoreEnd + 0.05,
            );
            if (gtBar) {
              postTot++;
              if (Math.abs(est.measureNumber - gtBar.measureNumber) <= 1) postOk++;
            }
          }
        }
      }
      const postPct = postTot ? (100 * postOk) / postTot : 0;
      console.log(
        `  [Back2Pages]     ${id} (m33-41 -> m14-22): turnedIn=${jumpedSec >= 0 ? jumpedSec.toFixed(2) + 's' : 'NONE'}  wrongJumps=${wrongJumps}  post<=1bar=${postPct.toFixed(1)}%`,
      );
    }
  }

  // 5h. Hands-free Single-Hand cross-page jump (K.545 on Page 4 m29 -> pause 1.0s -> play m5-12 RH-only!)
  {
    const id = 'mozart_sonata_k545_1';
    const { midi, followScore, compiled } = loadPieceAssets(id);
    const sr = FOLLOW_SAMPLE_RATE;
    const b5 = compiled.bars.find((b) => b.measureNumber === 5 && b.pass === 0);
    const b12 = compiled.bars.find((b) => b.measureNumber === 12 && b.pass === 0);
    if (b5 && b12) {
      const t5 = b5.scoreStart;
      const t12End = b12.scoreEnd;
      const dur = t12End - t5;
      const pcm = new Float32Array(Math.ceil((dur + 2.0) * sr));
      const rhNotes = midi.tracks[0]?.notes ?? [];
      for (const n of rhNotes) {
        if (n.time < t5 - 0.01 || n.time >= t12End - 0.01) continue;
        const f0 = 440 * Math.pow(2, (n.midi - 69) / 12);
        const s0 = Math.floor((n.time - t5 + 0.8) * sr);
        const len = Math.min(pcm.length - s0, Math.floor(Math.min(1.4, n.duration + 0.35) * sr));
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const env = (1 - Math.exp(-t * 180)) * Math.exp(-t * 3.0);
          pcm[s0 + i] +=
            0.14 *
            env *
            (0.56 * Math.sin(2 * Math.PI * f0 * t) +
              0.26 * Math.sin(4 * Math.PI * f0 * t) +
              0.13 * Math.sin(6 * Math.PI * f0 * t));
        }
      }
      const { frontend, useSync } = await createFrontend(frontendKind, engineKind, modelPath);
      const engine = new ScoreAlignmentEngine(compiled, 'both');
      const turner = new PageTurnController('smart');
      const layout = makeStandLayout(followScore, 2, true);
      applyStandTurn(layout, { action: 'jump_bar', targetBar: 29, targetPreview: false }, compiled);
      engine.setLayout?.(layout);
      engine.reanchorToMeasure(29);

      let jumpedSec = -1;
      let wrongJumps = 0;
      let postOk = 0;
      let postTot = 0;
      for (let off = 0; off < pcm.length; off += 2048) {
        for (const obs of await feedSamples(
          frontend,
          pcm.subarray(off, Math.min(pcm.length, off + 2048)),
          off / sr,
          useSync,
        )) {
          const est = engine.stepAudio(obs);
          const dec = turner.evaluate(compiled, est, layout);
          if (dec.action !== 'none' && applyStandTurn(layout, dec, compiled)) {
            engine.setLayout?.(layout);
            if (layout.first === 0 || layout.second === 0) {
              if (jumpedSec < 0) jumpedSec = obs.timeSec - 0.8;
            } else if (jumpedSec < 0 || dec.action === 'jump_bar') {
              wrongJumps++;
            }
          }
          if (jumpedSec >= 0 && obs.timeSec >= 0.8 + jumpedSec + 0.15) {
            const gtScore = t5 + (obs.timeSec - 0.8);
            const gtBar = compiled.bars.find(
              (b) => b.pass === 0 && gtScore >= b.scoreStart - 0.05 && gtScore <= b.scoreEnd + 0.05,
            );
            if (gtBar) {
              postTot++;
              if (Math.abs(est.measureNumber - gtBar.measureNumber) <= 1) postOk++;
            }
          }
        }
      }
      const postPct = postTot ? (100 * postOk) / postTot : 0;
      console.log(
        `  [Back2Pages-RH]  ${id} (m29 -> RH m5-12): turnedIn=${jumpedSec >= 0 ? jumpedSec.toFixed(2) + 's' : 'NONE'}  wrongJumps=${wrongJumps}  post<=1bar=${postPct.toFixed(1)}%`,
      );
    }
  }

  // 6. Wrong-note practice (15% random ±1..2 semitone wrong notes) on Mozart K.545
  {
    const id = 'mozart_sonata_k545_1';
    const { midi, followScore, compiled } = loadPieceAssets(id);
    const pcmWrong = synthesizeHandAudio(midi, 'both', 0.15);
    const res = await evaluateRun(
      `${id} [15% wrong notes]`,
      pcmWrong,
      compiled,
      followScore,
      (t) => Math.max(0, t - 0.4),
      (s) => s + 0.4,
      { ...fOpts, handMode: 'both', firstPerfTime: 0.8, lastPerfTime: 42 },
    );
    console.log(
      `  [15% WrongNotes] ${id}: median=${res.medianErrMs}ms  p90=${res.p90ErrMs}ms  <=1bar=${res.within1BarPct}%  glitches=${res.glitches}`,
    );
  }

  // 7. Mixed distractor gate (15s room noise + 100 BPM metronome clicks + speech-like formants -> 0 moves, 0 false turns)
  {
    const id = 'bach_wtc1_prelude1';
    const { followScore, compiled } = loadPieceAssets(id);
    const sr = FOLLOW_SAMPLE_RATE;
    const dist = new Float32Array(15 * sr);
    const clickInt = Math.round((60 / 100) * sr);
    for (let i = 0; i < dist.length; i++) {
      let s = (Math.random() * 2 - 1) * 0.015;
      // 100 BPM woodblock/metronome click
      const pos = i % clickInt;
      if (pos < 220) {
        const tc = pos / sr;
        const fClick = Math.floor(i / clickInt) % 4 === 0 ? 1500 : 1000;
        s += 0.18 * Math.exp(-tc * 380) * Math.sin(2 * Math.PI * fClick * tc);
      }
      // Speech-like vibrato formant burst at 6..11s
      const t = i / sr;
      if (t >= 6 && t <= 11) {
        const syll = Math.max(0, Math.sin(2 * Math.PI * 3.5 * t));
        const f0 = 165 + 22 * Math.sin(2 * Math.PI * 1.4 * t);
        s +=
          0.045 *
          syll *
          (Math.sin(2 * Math.PI * f0 * t) +
            0.7 * Math.sin(2 * Math.PI * 3.2 * f0 * t) +
            0.4 * Math.sin(2 * Math.PI * 7.1 * f0 * t));
      }
      dist[i] = s;
    }
    const { frontend, useSync } = await createFrontend(frontendKind, engineKind, modelPath);
    const engine = new ScoreAlignmentEngine(compiled, 'both');
    const turner = new PageTurnController('smart');
    const layout = makeStandLayout(followScore, 2, true);
    let falseTurns = 0;
    let maxEvent = 0;
    for (let off = 0; off < dist.length; off += 2048) {
      for (const obs of await feedSamples(
        frontend,
        dist.subarray(off, Math.min(dist.length, off + 2048)),
        off / sr,
        useSync,
      )) {
        const est = engine.stepAudio(obs);
        if (est.eventIndex > maxEvent) maxEvent = est.eventIndex;
        if (turner.evaluate(compiled, est, layout).action !== 'none') falseTurns++;
      }
    }
    stressSummary.distractorGate = { maxEvent, falseTurns };
    console.log(
      `  [DistractorGate] 15s noise+metronome+speech -> maxEvent=${maxEvent}, falseTurns=${falseTurns}`,
    );
  }

  // 8. Far-field phone/laptop mic (-18 dB K.545 + laptop speaker HP + room echo + room noise)
  {
    const id = 'mozart_sonata_k545_1';
    const { sync, followScore, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const raw = decodeMp3ToFloat32(mp3, 'atrim=0:30,highpass=f=240,aecho=0.8:0.8:40|85:0.35|0.2');
    const sr = FOLLOW_SAMPLE_RATE;
    const pre = 2 * sr;
    const pcm = new Float32Array(pre + raw.length);
    for (let i = 0; i < pre; i++) pcm[i] = (Math.random() * 2 - 1) * 0.0012;
    for (let i = 0; i < raw.length; i++)
      pcm[pre + i] = raw[i] * 0.11 + (Math.random() * 2 - 1) * 0.0012;
    const baseP2S = performanceToScoreTime(sync.notes);
    const baseS2P = scoreToPerformanceTime(sync.notes);
    const res = await evaluateRun(
      `${id} [far-field -18dB]`,
      pcm,
      compiled,
      followScore,
      (t) => baseP2S(Math.max(0, t - 2.0)),
      (s) => baseS2P(s) + 2.0,
      { ...fOpts, firstPerfTime: 3.0, lastPerfTime: 30.0 },
    );
    console.log(
      `  [Far-Field-18dB] ${id}: median=${res.medianErrMs}ms  <=1bar=${res.within1BarPct}%  falseTurns=${res.falseTurns}`,
    );
  }

  // 9. Very quiet Far-Field (-26 dB Clair de Lune pp + 280 Hz HP + echo + room noise)
  {
    const id = 'clair_de_lune';
    const { sync, followScore, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const raw = decodeMp3ToFloat32(mp3, 'atrim=0:45,highpass=f=280,aecho=0.8:0.8:55|110:0.4|0.22');
    const sr = FOLLOW_SAMPLE_RATE;
    const pre = 2 * sr;
    const pcm = new Float32Array(pre + raw.length);
    for (let i = 0; i < pre; i++) pcm[i] = (Math.random() * 2 - 1) * 0.0008;
    for (let i = 0; i < raw.length; i++)
      pcm[pre + i] = raw[i] * 0.05 + (Math.random() * 2 - 1) * 0.0008;
    const baseP2S = performanceToScoreTime(sync.notes);
    const baseS2P = scoreToPerformanceTime(sync.notes);
    const res = await evaluateRun(
      `${id} [far-field -26dB]`,
      pcm,
      compiled,
      followScore,
      (t) => baseP2S(Math.max(0, t - 2.0)),
      (s) => baseS2P(s) + 2.0,
      { ...fOpts, firstPerfTime: 3.5, lastPerfTime: 44.0 },
    );
    console.log(
      `  [Far-Field-26dB] ${id}: median=${res.medianErrMs}ms  <=1bar=${res.within1BarPct}%  falseTurns=${res.falseTurns}`,
    );
  }
  return stressSummary;
}

function collectBinarySizeInfo({
  binModelPath,
  onnxModelPath,
  wasmKernelRawBytes,
  wasmKernelBytes,
}) {
  const ortJsepPath = fs.existsSync(
    resolvePublicAsset(path.join('ort', 'ort-wasm-simd-threaded.jsep.wasm')),
  )
    ? resolvePublicAsset(path.join('ort', 'ort-wasm-simd-threaded.jsep.wasm'))
    : resolveNodeModuleAsset(
        path.join('onnxruntime-web', 'dist', 'ort-wasm-simd-threaded.jsep.wasm'),
      );
  const ortMinPath = fs.existsSync(
    resolvePublicAsset(path.join('ort', 'ort-wasm-simd-threaded.wasm')),
  )
    ? resolvePublicAsset(path.join('ort', 'ort-wasm-simd-threaded.wasm'))
    : resolveNodeModuleAsset(path.join('onnxruntime-web', 'dist', 'ort-wasm-simd-threaded.wasm'));

  const ortJsepBytes = fs.existsSync(ortJsepPath) ? fs.statSync(ortJsepPath).size : null;
  const ortMinBytes = fs.existsSync(ortMinPath) ? fs.statSync(ortMinPath).size : null;

  // Measure ORT JSEP packed gzip size from public/packs/manifest.json if available (fast, no 30MB re-gzip)
  let ortJsepGzipBytes = null;
  const manifestPath = resolvePublicAsset(path.join('packs', 'manifest.json'));
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      const entry = manifest['/ort/ort-wasm-simd-threaded.jsep.wasm'];
      if (entry?.parts?.length) {
        let sum = 0;
        let allFound = true;
        for (const digest of entry.parts) {
          const p = resolvePublicAsset(
            path.join('packs', `ort-wasm-simd-threaded.jsep.wasm-${digest}.pack`),
          );
          if (!fs.existsSync(p)) {
            allFound = false;
            break;
          }
          sum += fs.statSync(p).size;
        }
        if (allFound) ortJsepGzipBytes = sum;
      }
    } catch {
      // ignore malformed manifest
    }
  }

  let onnxBytes = null;
  let onnxGzipBytes = null;
  if (onnxModelPath && fs.existsSync(onnxModelPath)) {
    const buf = fs.readFileSync(onnxModelPath);
    onnxBytes = buf.byteLength;
    onnxGzipBytes = zlib.gzipSync(buf, { level: 6 }).byteLength;
  }

  let binBytes = null;
  let binGzipBytes = null;
  if (binModelPath && fs.existsSync(binModelPath)) {
    const buf = fs.readFileSync(binModelPath);
    binBytes = buf.byteLength;
    binGzipBytes = zlib.gzipSync(buf, { level: 6 }).byteLength;
  }

  const kernelBytes =
    wasmKernelRawBytes instanceof Uint8Array
      ? wasmKernelRawBytes.byteLength
      : typeof wasmKernelBytes === 'number'
        ? wasmKernelBytes
        : null;
  const kernelGzipBytes =
    wasmKernelRawBytes instanceof Uint8Array
      ? zlib.gzipSync(wasmKernelRawBytes, { level: 6 }).byteLength
      : null;

  const ortAppTotalBytes =
    ortJsepBytes != null && onnxBytes != null ? ortJsepBytes + onnxBytes : null;
  const ortMinTotalBytes =
    ortMinBytes != null && onnxBytes != null ? ortMinBytes + onnxBytes : null;
  const ortAppTotalGzipBytes =
    ortJsepGzipBytes != null && onnxGzipBytes != null ? ortJsepGzipBytes + onnxGzipBytes : null;
  const wasmTotalBytes = binBytes != null ? binBytes + (kernelBytes ?? 0) : null;
  const wasmTotalGzipBytes = binGzipBytes != null ? binGzipBytes + (kernelGzipBytes ?? 0) : null;

  return {
    ortJsepPath,
    ortJsepBytes,
    ortJsepGzipBytes,
    ortMinPath,
    ortMinBytes,
    onnxModelPath,
    onnxBytes,
    onnxGzipBytes,
    ortAppTotalBytes,
    ortMinTotalBytes,
    ortAppTotalGzipBytes,
    binModelPath,
    binBytes,
    binGzipBytes,
    kernelBytes,
    kernelGzipBytes,
    wasmTotalBytes,
    wasmTotalGzipBytes,
  };
}

/**
 * Extract the newest single frame `[2, 192]` (ch0[192], ch1[192]) from a `[2, 5, 192]` causal feature window.
 */
function extractNewestFrame(xWin) {
  const frame = new Float32Array(2 * 192);
  frame.set(xWin.subarray(4 * 192, 5 * 192), 0);
  frame.set(xWin.subarray(5 * 192 + 4 * 192, 5 * 192 + 5 * 192), 192);
  return frame;
}

/**
 * Build a direct zero-overhead step invoker for pure neural step() micro-benchmarking.
 * Returns `{ isSync, call(xWin, xFrame, hState) }` so synchronous WASM SIMD steps are timed
 * without any Promise / async microtask overhead.
 */
function makeDirectStepInvoker(engineKind, runner) {
  if (
    engineKind === 'wasm' &&
    typeof runner.runStepSync === 'function' &&
    runner.xFrameView instanceof Float32Array
  ) {
    const xFrameView = runner.xFrameView;
    return {
      isSync: true,
      call(_xWin, xFrame) {
        xFrameView.set(xFrame);
        return runner.runStepSync();
      },
    };
  }
  return {
    isSync: false,
    async call(xWin, _xFrame, hState) {
      const out = await runner.runStep(xWin, hState);
      if (out?.hOut && out.hOut !== hState) hState.set(out.hOut);
      return out;
    },
  };
}

/**
 * Dedicated Head-to-Head Inference Micro-Benchmark (`--profile`):
 *   1. Cold Init Time (ms): ORT vs Hand-Written WASM SIMD
 *   2. Pure Neural step() latency (mean, p50, p95, p99 ms/frame) on real piano audio features
 *   3. End-to-End pipeline latency (Feature extraction + Neural step + HSMM alignment + Page turner)
 *   4. Exact Binary Size Comparison (OSF2 .bin + .wasm kernel vs ORT .wasm + .onnx)
 *   5. Numerical output parity between WASM SIMD & ORT INT8 across real piano frames
 */
async function runProfileBenchmark({
  engines,
  binModelPath,
  onnxModelPath,
  profileFrames = 500,
  warmupFrames = 60,
  pieceId = 'mozart_sonata_k545_1',
}) {
  console.log(`\n=== Opuslin Neural Inference Micro-Benchmark (--profile) ===`);
  console.log(
    `  Fixture: ${pieceId}.mp3 (${FOLLOW_SAMPLE_RATE} Hz, hop=${NEURAL_HOP_SIZE ?? 512} = ${HOP_DURATION_MS.toFixed(2)} ms/frame budget)`,
  );

  // 1. Measure truly cold init BEFORE caching runners
  const initResults = {};
  let wasmKernelRawBytes = null;
  let wasmKernelBytes = null;
  const freshEntries = {};

  for (const eng of engines) {
    const mp = eng === 'wasm' ? binModelPath : onnxModelPath;
    if (!fs.existsSync(mp)) {
      console.log(`  [SKIP] ${eng.toUpperCase()}: model not found at ${mp}`);
      continue;
    }
    try {
      const entry =
        eng === 'wasm' ? await createFreshWasmRunner(mp) : await createFreshOrtRunner(mp);
      freshEntries[eng] = entry;
      // Populate shared cache so any subsequent suite run doesn't pay cold init twice
      cachedNeuralRunners.set(`${eng}:${mp}`, entry);
      if (eng === 'wasm') {
        wasmKernelBytes = entry.wasmKernelBytes;
        wasmKernelRawBytes = getWasmKernelRawBytes(cachedWasmModule);
      }
      initResults[eng] = {
        backend: entry.backend ?? eng,
        modelPath: mp,
        importMs: Number(entry.importMs.toFixed(2)),
        readMs: Number(entry.readMs.toFixed(2)),
        initMs: Number(entry.initMs.toFixed(2)),
        totalColdInitMs: Number(entry.totalColdInitMs.toFixed(2)),
      };
    } catch (err) {
      console.log(`  [SKIP] ${eng.toUpperCase()}: ${err.message}`);
    }
  }

  const activeEngines = engines.filter((e) => Boolean(freshEntries[e]));
  if (!activeEngines.length) {
    console.log('  No runnable neural engines found for --profile.');
    return null;
  }

  // Prepare real piano audio once
  const { sync, followScore, compiled } = loadPieceAssets(pieceId);
  const mp3 = path.join(ROOT, `src/assets/records/full/${pieceId}.mp3`);
  const pcmFull = decodeMp3ToFloat32(mp3);
  const totalNeededFrames = warmupFrames + profileFrames;
  const clipSamples = Math.min(
    pcmFull.length,
    (totalNeededFrames + 12) * (NEURAL_HOP_SIZE ?? 512) + 2048,
  );
  const pcmClip = pcmFull.subarray(0, clipSamples);

  // Capture exact real audio feature frames (xWin [2, 5, 192] & xFrame [2, 192]) using NeuralAcousticFrontend
  const capturedXWin = [];
  const capturedXFrame = [];
  {
    const zeroOnset = new Float32Array(88);
    const zeroFrame = new Float32Array(88);
    const captureRunner = {
      async runStep(xWin, hIn) {
        const copy = new Float32Array(xWin);
        capturedXWin.push(copy);
        capturedXFrame.push(extractNewestFrame(copy));
        return {
          onsetProb: zeroOnset,
          frameProb: zeroFrame,
          activityProb: 0.9,
          hOut: hIn,
        };
      },
    };
    const capFe = new NeuralAcousticFrontend(captureRunner);
    for (
      let off = 0;
      off < pcmClip.length && capturedXWin.length < totalNeededFrames;
      off += 2048
    ) {
      await capFe.processSamplesAsync(
        pcmClip.subarray(off, Math.min(pcmClip.length, off + 2048)),
        off / FOLLOW_SAMPLE_RATE,
      );
    }
  }
  const actualWarmup = Math.min(warmupFrames, Math.max(0, capturedXWin.length - 10));
  const actualTimed = Math.max(1, capturedXWin.length - actualWarmup);

  // Measure pure Feature Extraction (FFT + 192-bin log-semitone filterbank + AGC + chroma post-proc)
  // directly using a zero-cost no-op runner (no neural inference).
  let pureFeatMeanMs = 0;
  {
    const zeroOnset = new Float32Array(88);
    const zeroFrame = new Float32Array(88);
    const noopResult = { onsetProb: zeroOnset, frameProb: zeroFrame, activityProb: 0.9 };
    const noopRunner = {
      xFrameView: new Float32Array(2 * 192),
      runStepSync() {
        return noopResult;
      },
      async runStep(_xWin, hIn) {
        return { onsetProb: zeroOnset, frameProb: zeroFrame, activityProb: 0.9, hOut: hIn };
      },
    };
    const fe = new NeuralAcousticFrontend(noopRunner);
    const useSyncNoop = canFrontendRunSync(fe, noopRunner);
    let featFrames = 0;
    const tFeat0 = process.hrtime.bigint();
    for (let off = 0; off < pcmClip.length; off += 2048) {
      const sl = pcmClip.subarray(off, Math.min(pcmClip.length, off + 2048));
      const obs = useSyncNoop
        ? fe.processSamples(sl, off / FOLLOW_SAMPLE_RATE)
        : await fe.processSamplesAsync(sl, off / FOLLOW_SAMPLE_RATE);
      featFrames += obs.length;
    }
    pureFeatMeanMs = hrMs(tFeat0) / Math.max(1, featFrames);
  }

  // 2. Pure neural step() micro-benchmark (ns precision via hrtime.bigint, sync loop for WASM SIMD)
  const stepResults = {};
  const capturedOutputs = {};

  for (const eng of activeEngines) {
    const runner = freshEntries[eng].runner;
    runner.reset?.();
    const hState = new Float32Array(2 * 256);
    const invoker = makeDirectStepInvoker(eng, runner);
    const timesMs = [];
    const outs = [];

    if (invoker.isSync) {
      for (let i = 0; i < actualWarmup; i++) {
        invoker.call(capturedXWin[i], capturedXFrame[i], hState);
      }
      for (let i = actualWarmup; i < actualWarmup + actualTimed; i++) {
        const t0 = process.hrtime.bigint();
        const res = invoker.call(capturedXWin[i], capturedXFrame[i], hState);
        const dt = hrMs(t0);
        timesMs.push(dt);
        outs.push({
          onsetProb: new Float32Array(res.onsetProb),
          frameProb: new Float32Array(res.frameProb),
          activityProb: Number(res.activityProb ?? 0),
        });
      }
    } else {
      for (let i = 0; i < actualWarmup; i++) {
        await invoker.call(capturedXWin[i], capturedXFrame[i], hState);
      }
      for (let i = actualWarmup; i < actualWarmup + actualTimed; i++) {
        const t0 = process.hrtime.bigint();
        const res = await invoker.call(capturedXWin[i], capturedXFrame[i], hState);
        const dt = hrMs(t0);
        timesMs.push(dt);
        outs.push({
          onsetProb: new Float32Array(res.onsetProb),
          frameProb: new Float32Array(res.frameProb),
          activityProb: Number(res.activityProb ?? 0),
        });
      }
    }

    const sorted = [...timesMs].sort((a, b) => a - b);
    const meanMs = timesMs.reduce((s, v) => s + v, 0) / timesMs.length;
    stepResults[eng] = {
      frames: timesMs.length,
      meanMs: Number(meanMs.toFixed(4)),
      p50Ms: Number(percentile(sorted, 0.5).toFixed(4)),
      p95Ms: Number(percentile(sorted, 0.95).toFixed(4)),
      p99Ms: Number(percentile(sorted, 0.99).toFixed(4)),
      minMs: Number(sorted[0].toFixed(4)),
      maxMs: Number(sorted[sorted.length - 1].toFixed(4)),
      budgetPct: Number(((meanMs / HOP_DURATION_MS) * 100).toFixed(2)),
    };
    capturedOutputs[eng] = outs;
  }

  // 3. End-to-End pipeline benchmark (Feature extraction + Neural step + HSMM alignment + Page turner)
  //    Timed cleanly with 1 hrtime per 2048-sample chunk (~4 frames) to avoid inner-loop timer bias.
  const e2eResults = {};

  for (const eng of activeEngines) {
    const entry = freshEntries[eng];
    entry.runner.reset?.();
    const frontend = new NeuralAcousticFrontend(entry.runner);
    const useSync = canFrontendRunSync(frontend, entry.runner);
    const alignEngine = new ScoreAlignmentEngine(compiled, 'both');
    const turner = new PageTurnController('smart');
    const layout = makeStandLayout(followScore, 2, true);
    alignEngine.setLayout?.(layout);

    let totalFrames = 0;
    let totalFeStepMs = 0;
    let totalAlignTurnMs = 0;
    const perChunkFrameMs = [];

    const tAll0 = process.hrtime.bigint();
    const BLOCK = 2048;
    for (let off = 0; off < pcmFull.length; off += BLOCK) {
      const slice = pcmFull.subarray(off, Math.min(pcmFull.length, off + BLOCK));
      const tChunk0 = process.hrtime.bigint();
      const obsList = useSync
        ? frontend.processSamples(slice, off / FOLLOW_SAMPLE_RATE)
        : await frontend.processSamplesAsync(slice, off / FOLLOW_SAMPLE_RATE);
      const tAfterFe = process.hrtime.bigint();
      totalFeStepMs += Number(tAfterFe - tChunk0) / 1e6;

      for (let j = 0; j < obsList.length; j++) {
        totalFrames++;
        const est = alignEngine.stepAudio(obsList[j]);
        const dec = turner.evaluate(compiled, est, layout);
        if (dec.action !== 'none' && applyStandTurn(layout, dec, compiled)) {
          alignEngine.setLayout?.(layout);
        }
      }

      const tChunkEnd = process.hrtime.bigint();
      totalAlignTurnMs += Number(tChunkEnd - tAfterFe) / 1e6;
      if (obsList.length > 0) {
        perChunkFrameMs.push(Number(tChunkEnd - tChunk0) / 1e6 / obsList.length);
      }
    }
    const totalWallMs = hrMs(tAll0);
    const sortedChunk = [...perChunkFrameMs].sort((a, b) => a - b);
    const e2eMeanMs = totalWallMs / Math.max(1, totalFrames);
    const fePlusStepMeanMs = totalFeStepMs / Math.max(1, totalFrames);
    const alignTurnMeanMs = totalAlignTurnMs / Math.max(1, totalFrames);

    e2eResults[eng] = {
      frames: totalFrames,
      featMs: Number(pureFeatMeanMs.toFixed(4)),
      fePlusStepMs: Number(fePlusStepMeanMs.toFixed(4)),
      alignTurnMs: Number(alignTurnMeanMs.toFixed(4)),
      e2eMeanMs: Number(e2eMeanMs.toFixed(4)),
      e2eP50Ms: Number(percentile(sortedChunk, 0.5).toFixed(4)),
      e2eP95Ms: Number(percentile(sortedChunk, 0.95).toFixed(4)),
      budgetPct: Number(((e2eMeanMs / HOP_DURATION_MS) * 100).toFixed(2)),
      realtimeFactor: Number((HOP_DURATION_MS / Math.max(1e-6, e2eMeanMs)).toFixed(1)),
    };
  }

  // 4. Binary size comparison
  const sizes = collectBinarySizeInfo({
    binModelPath,
    onnxModelPath,
    wasmKernelRawBytes,
    wasmKernelBytes,
  });

  // 5. Numerical parity (when both ORT and WASM ran)
  let parity = null;
  if (capturedOutputs.ort && capturedOutputs.wasm) {
    const n = Math.min(capturedOutputs.ort.length, capturedOutputs.wasm.length);
    let maxOn = 0,
      sumOn = 0,
      maxFr = 0,
      sumFr = 0,
      maxAct = 0,
      sumAct = 0;
    for (let i = 0; i < n; i++) {
      const a = capturedOutputs.ort[i];
      const b = capturedOutputs.wasm[i];
      for (let k = 0; k < 88; k++) {
        const dOn = Math.abs(a.onsetProb[k] - b.onsetProb[k]);
        const dFr = Math.abs(a.frameProb[k] - b.frameProb[k]);
        if (dOn > maxOn) maxOn = dOn;
        if (dFr > maxFr) maxFr = dFr;
        sumOn += dOn;
        sumFr += dFr;
      }
      const dAct = Math.abs(a.activityProb - b.activityProb);
      if (dAct > maxAct) maxAct = dAct;
      sumAct += dAct;
    }
    parity = {
      frames: n,
      onsetMaxAbsDiff: Number(maxOn.toFixed(5)),
      onsetMeanAbsDiff: Number((sumOn / Math.max(1, n * 88)).toFixed(6)),
      frameMaxAbsDiff: Number(maxFr.toFixed(5)),
      frameMeanAbsDiff: Number((sumFr / Math.max(1, n * 88)).toFixed(6)),
      activityMaxAbsDiff: Number(maxAct.toFixed(5)),
      activityMeanAbsDiff: Number((sumAct / Math.max(1, n)).toFixed(6)),
    };
  }

  // Pretty-print tables
  const labelOf = (eng) => (eng === 'wasm' ? 'Hand-Written WASM SIMD' : 'ORT WASM (onnxruntime)');
  const baseInitMs = initResults.ort?.initMs;
  const baseTotalInitMs = initResults.ort?.totalColdInitMs;
  const baseStepMean = stepResults.ort?.meanMs;
  const baseE2eMean = e2eResults.ort?.e2eMeanMs;

  console.log(
    '\n  [1] Cold Init Time (ms, Disk Read + Compile/Init; excludes Vite dev SSR transpile)',
  );
  console.log(
    `      ${'Engine'.padEnd(24)} | ${'Disk Read'.padStart(10)} | ${'Compile/Init'.padStart(13)} | ${'Total Cold'.padStart(11)} | ${'Speedup'.padStart(8)}`,
  );
  console.log('      ' + '-'.repeat(78));
  for (const eng of activeEngines) {
    const r = initResults[eng];
    const sp =
      baseTotalInitMs && r.totalColdInitMs > 0
        ? `${(baseTotalInitMs / r.totalColdInitMs).toFixed(1)}x`
        : '-';
    console.log(
      `      ${labelOf(eng).padEnd(24)} | ${(r.readMs.toFixed(2) + ' ms').padStart(10)} | ${(r.initMs.toFixed(2) + ' ms').padStart(13)} | ${(r.totalColdInitMs.toFixed(2) + ' ms').padStart(11)} | ${sp.padStart(8)}`,
    );
  }
  if (baseTotalInitMs && initResults.wasm?.totalColdInitMs) {
    console.log(
      `      >>> Compile/Init speedup: ${(baseInitMs / Math.max(1e-4, initResults.wasm.initMs)).toFixed(1)}x | Total Cold speedup: ${(baseTotalInitMs / Math.max(1e-4, initResults.wasm.totalColdInitMs)).toFixed(1)}x`,
    );
  }

  console.log(
    `\n  [2] Pure Neural step() Latency (ms/frame, ${actualWarmup} warmup + ${actualTimed} real piano frames)`,
  );
  console.log(
    `      ${'Engine'.padEnd(24)} | ${'Mean'.padStart(8)} | ${'p50'.padStart(8)} | ${'p95'.padStart(8)} | ${'p99'.padStart(8)} | ${'Budget%'.padStart(8)} | ${'Speedup'.padStart(8)}`,
  );
  console.log('      ' + '-'.repeat(88));
  for (const eng of activeEngines) {
    const r = stepResults[eng];
    const sp = baseStepMean && r.meanMs > 0 ? `${(baseStepMean / r.meanMs).toFixed(2)}x` : '-';
    console.log(
      `      ${labelOf(eng).padEnd(24)} | ${r.meanMs.toFixed(3).padStart(8)} | ${r.p50Ms.toFixed(3).padStart(8)} | ${r.p95Ms.toFixed(3).padStart(8)} | ${r.p99Ms.toFixed(3).padStart(8)} | ${(r.budgetPct.toFixed(2) + '%').padStart(8)} | ${sp.padStart(8)}`,
    );
  }

  console.log(
    `\n  [3] End-to-End Pipeline Latency (ms/frame on full ${pieceId}, ${e2eResults[activeEngines[0]].frames} frames)`,
  );
  console.log(
    `      ${'Engine'.padEnd(24)} | ${'Feat/FFT'.padStart(8)} | ${'Fe+Step'.padStart(8)} | ${'Align+Tr'.padStart(8)} | ${'E2E Mean'.padStart(8)} | ${'E2E p50'.padStart(8)} | ${'E2E p95'.padStart(8)} | ${'RTx'.padStart(6)} | ${'Speedup'.padStart(8)}`,
  );
  console.log('      ' + '-'.repeat(112));
  for (const eng of activeEngines) {
    const r = e2eResults[eng];
    const sp = baseE2eMean && r.e2eMeanMs > 0 ? `${(baseE2eMean / r.e2eMeanMs).toFixed(2)}x` : '-';
    console.log(
      `      ${labelOf(eng).padEnd(24)} | ${r.featMs.toFixed(3).padStart(8)} | ${r.fePlusStepMs.toFixed(3).padStart(8)} | ${r.alignTurnMs.toFixed(3).padStart(8)} | ${r.e2eMeanMs.toFixed(3).padStart(8)} | ${r.e2eP50Ms.toFixed(3).padStart(8)} | ${r.e2eP95Ms.toFixed(3).padStart(8)} | ${(r.realtimeFactor.toFixed(0) + 'x').padStart(6)} | ${sp.padStart(8)}`,
    );
  }

  console.log('\n  [4] Exact Binary Size Comparison');
  console.log(
    `      ${'Artifact'.padEnd(40)} | ${'Uncompressed'.padStart(25)} | ${'Gzipped (Wire)'.padStart(25)}`,
  );
  console.log('      ' + '-'.repeat(96));
  console.log(
    `      ${'ORT Runtime (jsep.wasm, app default)'.padEnd(40)} | ${formatBytes(sizes.ortJsepBytes).padStart(25)} | ${formatBytes(sizes.ortJsepGzipBytes).padStart(25)}`,
  );
  console.log(
    `      ${'ORT Runtime (cpu-only .wasm min)'.padEnd(40)} | ${formatBytes(sizes.ortMinBytes).padStart(25)} | ${'N/A'.padStart(25)}`,
  );
  console.log(
    `      ${'ORT Model (score_follow_stream.onnx)'.padEnd(40)} | ${formatBytes(sizes.onnxBytes).padStart(25)} | ${formatBytes(sizes.onnxGzipBytes).padStart(25)}`,
  );
  console.log(
    `      ${'ORT TOTAL (jsep.wasm + .onnx)'.padEnd(40)} | ${formatBytes(sizes.ortAppTotalBytes).padStart(25)} | ${formatBytes(sizes.ortAppTotalGzipBytes).padStart(25)}`,
  );
  console.log(
    `      ${'ORT TOTAL (cpu .wasm + .onnx)'.padEnd(40)} | ${formatBytes(sizes.ortMinTotalBytes).padStart(25)} | ${'N/A'.padStart(25)}`,
  );
  console.log('      ' + '-'.repeat(96));
  console.log(
    `      ${'Hand-Written WASM SIMD Kernel (.wasm)'.padEnd(40)} | ${formatBytes(sizes.kernelBytes).padStart(25)} | ${formatBytes(sizes.kernelGzipBytes).padStart(25)}`,
  );
  console.log(
    `      ${'OSF2 Weights (score_follow_stream.bin)'.padEnd(40)} | ${formatBytes(sizes.binBytes).padStart(25)} | ${formatBytes(sizes.binGzipBytes).padStart(25)}`,
  );
  console.log(
    `      ${'WASM SIMD TOTAL (.wasm + .bin)'.padEnd(40)} | ${formatBytes(sizes.wasmTotalBytes).padStart(25)} | ${formatBytes(sizes.wasmTotalGzipBytes).padStart(25)}`,
  );
  if (sizes.ortAppTotalBytes && sizes.wasmTotalBytes) {
    const appRatio = (sizes.ortAppTotalBytes / sizes.wasmTotalBytes).toFixed(2);
    const minRatio = sizes.ortMinTotalBytes
      ? (sizes.ortMinTotalBytes / sizes.wasmTotalBytes).toFixed(2)
      : null;
    const wireRatio =
      sizes.ortAppTotalGzipBytes && sizes.wasmTotalGzipBytes
        ? (sizes.ortAppTotalGzipBytes / sizes.wasmTotalGzipBytes).toFixed(2)
        : null;
    console.log(
      `      >>> Footprint Reduction: ${appRatio}x smaller uncompressed vs app ORT` +
        (minRatio ? ` (${minRatio}x vs CPU-only ORT)` : '') +
        (wireRatio ? `, ${wireRatio}x smaller over-the-wire gzip!` : ''),
    );
  }

  if (parity) {
    console.log(
      `\n  [5] Output Parity (WASM SIMD vs ORT INT8 across ${parity.frames} real piano frames)`,
    );
    console.log(
      `      onsetProb: maxAbsDiff=${parity.onsetMaxAbsDiff} (mean=${parity.onsetMeanAbsDiff}) | ` +
        `frameProb: maxAbsDiff=${parity.frameMaxAbsDiff} (mean=${parity.frameMeanAbsDiff}) | ` +
        `activityProb: maxAbsDiff=${parity.activityMaxAbsDiff} (mean=${parity.activityMeanAbsDiff})`,
    );
  }

  return {
    pieceId,
    hopDurationMs: Number(HOP_DURATION_MS.toFixed(3)),
    init: initResults,
    pureStep: stepResults,
    endToEnd: e2eResults,
    binarySizes: sizes,
    parity,
  };
}

async function runSuite(frontendKind, engineKind, modelPath, targets, runStress) {
  const tag =
    frontendKind === 'neural' ? `NEURAL/${engineKind.toUpperCase()}` : frontendKind.toUpperCase();
  console.log(
    `\n=== Opuslin Score-Following Benchmark [${tag}] (${targets.length} Real Recordings) ===`,
  );
  const rows = [];
  for (const id of targets) {
    const { sync, followScore, compiled } = loadPieceAssets(id);
    const mp3 = path.join(ROOT, `src/assets/records/full/${id}.mp3`);
    const pcm = decodeMp3ToFloat32(mp3);
    const p2s = performanceToScoreTime(sync.notes);
    const s2p = scoreToPerformanceTime(sync.notes);
    const res = await evaluateRun(id, pcm, compiled, followScore, p2s, s2p, {
      frontend: frontendKind,
      engine: engineKind,
      modelPath,
      firstPerfTime: sync.notes[0]?.s ?? 0.5,
      lastPerfTime: (sync.notes.at(-1)?.s ?? pcm.length / FOLLOW_SAMPLE_RATE) - 0.5,
    });
    rows.push(res);
    console.log(
      `  ${res.id.padEnd(26)} | med=${String(res.medianErrMs).padStart(6)}ms (bias=${String(res.signedMedMs).padStart(6)}ms, p90=${String(res.p90ErrMs).padStart(6)}ms) | <=1bar=${String(res.within1BarPct).padStart(5)}% | turns=${res.onTimeTurns}/${res.expectedTurns} (false=${res.falseTurns}, gl=${res.glitches}) | ${res.msPerFrame}ms/f`,
    );
  }

  let avg = null;
  if (rows.length > 0) {
    const avgMed = rows.reduce((s, r) => s + r.medianErrMs, 0) / rows.length;
    const avgP90 = rows.reduce((s, r) => s + r.p90ErrMs, 0) / rows.length;
    const avgBar = rows.reduce((s, r) => s + r.within1BarPct, 0) / rows.length;
    const totExpected = rows.reduce((s, r) => s + r.expectedTurns, 0);
    const totOnTime = rows.reduce((s, r) => s + r.onTimeTurns, 0);
    const totFalse = rows.reduce((s, r) => s + r.falseTurns, 0);
    const totGl = rows.reduce((s, r) => s + r.glitches, 0);
    const avgMs = rows.reduce((s, r) => s + r.msPerFrame, 0) / rows.length;
    avg = {
      pieces: rows.length,
      avgMedMs: Number(avgMed.toFixed(1)),
      avgP90Ms: Number(avgP90.toFixed(1)),
      avgWithin1BarPct: Number(avgBar.toFixed(1)),
      onTimeTurns: totOnTime,
      expectedTurns: totExpected,
      falseTurns: totFalse,
      glitches: totGl,
      avgMsPerFrame: Number(avgMs.toFixed(3)),
    };
    if (rows.length > 1) {
      console.log(
        '---------------------------------------------------------------------------------------------------------------',
      );
      console.log(
        `  AVERAGE (${rows.length} pieces)          | med=${avgMed.toFixed(1).padStart(6)}ms | <=1bar=${avgBar.toFixed(1).padStart(5)}% | turns=${totOnTime}/${totExpected} (false=${totFalse}, gl=${totGl}) | ${avgMs.toFixed(3)}ms/f`,
      );
    }
  }

  let runtimeMeta = null;
  if (frontendKind === 'neural') {
    const entry = cachedNeuralRunners.get(`${engineKind}:${modelPath}`);
    if (entry) {
      runtimeMeta = {
        engine: engineKind,
        modelPath,
        modelBytes: entry.modelBytes,
        wasmKernelBytes: entry.wasmKernelBytes,
        coldInitMs: Number(entry.initMs.toFixed(2)),
      };
      const kStr =
        entry.wasmKernelBytes != null ? ` + ${formatBytes(entry.wasmKernelBytes)} wasm` : '';
      const bStr = entry.backend ? ` [${entry.backend}]` : '';
      console.log(
        `  [Runtime ${tag}${bStr}] init=${entry.initMs.toFixed(2)}ms | model=${path.basename(modelPath)} (${formatBytes(entry.modelBytes)}${kStr}) | avg=${avg?.avgMsPerFrame?.toFixed(3) ?? '0.000'}ms/f (${(((avg?.avgMsPerFrame ?? 0) / HOP_DURATION_MS) * 100).toFixed(1)}% of ${HOP_DURATION_MS.toFixed(1)}ms hop)`,
      );
    }
  }

  let stress = null;
  if (runStress) {
    stress = await runStressSuite(frontendKind, engineKind, modelPath);
  }
  return {
    frontend: frontendKind,
    engine: frontendKind === 'neural' ? engineKind : null,
    runtime: runtimeMeta,
    rows,
    avg,
    stress,
  };
}

function printHeadToHeadSummary(ortRun, wasmRun) {
  if (!ortRun?.avg || !wasmRun?.avg) return;
  const speedup =
    wasmRun.avg.avgMsPerFrame > 0 ? ortRun.avg.avgMsPerFrame / wasmRun.avg.avgMsPerFrame : 0;
  const initSpeedup =
    ortRun.runtime?.coldInitMs && wasmRun.runtime?.coldInitMs
      ? ortRun.runtime.coldInitMs / wasmRun.runtime.coldInitMs
      : null;
  console.log('\n=== Head-to-Head Summary: ORT WASM vs Hand-Written WASM SIMD ===');
  console.log(
    `  ${'Engine'.padEnd(20)} | ${'Avg Med'.padStart(8)} | ${'<=1bar'.padStart(7)} | ${'Turns (F)'.padStart(11)} | ${'Gl'.padStart(3)} | ${'E2E ms/f'.padStart(9)} | ${'Init ms'.padStart(9)} | ${'Speedup'.padStart(8)}`,
  );
  console.log('  ' + '-'.repeat(92));
  for (const [label, r, sp] of [
    ['ORT WASM (.onnx)', ortRun, '1.00x'],
    ['WASM SIMD (.bin)', wasmRun, `${speedup.toFixed(2)}x`],
  ]) {
    const a = r.avg;
    const turns = `${a.onTimeTurns}/${a.expectedTurns} (${a.falseTurns})`.padStart(11);
    const initStr = r.runtime?.coldInitMs != null ? `${r.runtime.coldInitMs.toFixed(1)}ms` : 'N/A';
    console.log(
      `  ${label.padEnd(20)} | ${(a.avgMedMs.toFixed(1) + 'ms').padStart(8)} | ${(a.avgWithin1BarPct.toFixed(1) + '%').padStart(7)} | ${turns} | ${String(a.glitches).padStart(3)} | ${a.avgMsPerFrame.toFixed(3).padStart(9)} | ${initStr.padStart(9)} | ${sp.padStart(8)}`,
    );
  }
  if (initSpeedup != null) {
    console.log(
      `  >>> E2E Speedup: ${speedup.toFixed(2)}x faster | Cold Init: ${initSpeedup.toFixed(1)}x faster`,
    );
  }
}

// CLI entry
const args = process.argv.slice(2);
if (args.includes('--hard')) {
  await viteServer.close();
  const forwarded = args.filter((a) => a !== '--hard');
  const hardScript = path.join(ROOT, 'scripts/score-follow/benchmark_hard.mjs');
  const child = spawnSync(process.execPath, [hardScript, ...forwarded], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  process.exit(child.status ?? 1);
}

function getArg(name) {
  const eq = args.find((a) => a.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const idx = args.indexOf(`--${name}`);
  if (idx >= 0 && idx + 1 < args.length && !args[idx + 1].startsWith('--')) return args[idx + 1];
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

const pieceFilter = getArg('piece');
const frontendExplicit = getArg('frontend');
const hasAnyNeuralModel =
  fs.existsSync(binModelPath) ||
  fs.existsSync(onnxModelPath) ||
  Boolean(explicitModel && fs.existsSync(explicitModel));
const frontendArg = frontendExplicit ?? (hasAnyNeuralModel ? 'neural' : 'dsp');
const profileFlag = args.includes('--profile');
const profileFrames = Number(getArg('profile-frames') ?? 500);
const jsonPath = getArg('json') ?? null;
const hasStressFlag = args.includes('--stress');
const runSuiteAfterProfile =
  !profileFlag || hasStressFlag || Boolean(pieceFilter) || Boolean(frontendExplicit);
const runStress = hasStressFlag || !pieceFilter;
const targets = pieceFilter ? [pieceFilter] : PIECES;

const report = {
  schemaVersion: 2,
  timestamp: new Date().toISOString(),
  options: {
    frontend: frontendArg,
    engine: resolvedEngine,
    piece: pieceFilter ?? null,
    stress: runStress,
    profile: profileFlag,
  },
  profile: null,
  runs: {},
};

try {
  if (profileFlag) {
    const profileEngines =
      engineArgRaw === 'wasm' ? ['wasm'] : engineArgRaw === 'ort' ? ['ort'] : ['ort', 'wasm'];
    report.profile = await runProfileBenchmark({
      engines: profileEngines,
      binModelPath,
      onnxModelPath,
      profileFrames,
      pieceId: pieceFilter ?? 'mozart_sonata_k545_1',
    });
  }

  if (runSuiteAfterProfile) {
    const runNeuralEngine = async (eng) => {
      const mp =
        eng === 'wasm'
          ? explicitModel && !explicitModel.endsWith('.onnx')
            ? explicitModel
            : binModelPath
          : explicitModel && !explicitModel.endsWith('.bin')
            ? explicitModel
            : onnxModelPath;
      return await runSuite('neural', eng, mp, targets, runStress);
    };

    if (frontendArg === 'dsp') {
      report.runs.dsp = await runSuite('dsp', 'dsp', null, targets, runStress);
    } else if (frontendArg === 'both') {
      report.runs.dsp = await runSuite('dsp', 'dsp', null, targets, runStress);
      if (resolvedEngine === 'both') {
        report.runs.neural_ort = await runNeuralEngine('ort');
        report.runs.neural_wasm = await runNeuralEngine('wasm');
        printHeadToHeadSummary(report.runs.neural_ort, report.runs.neural_wasm);
      } else {
        report.runs.neural = await runNeuralEngine(resolvedEngine);
      }
    } else if (resolvedEngine === 'both') {
      report.runs.neural_ort = await runNeuralEngine('ort');
      report.runs.neural_wasm = await runNeuralEngine('wasm');
      printHeadToHeadSummary(report.runs.neural_ort, report.runs.neural_wasm);
    } else {
      report.runs.neural = await runNeuralEngine(resolvedEngine);
    }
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
