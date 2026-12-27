/**
 * Offline Benchmark Harness for Opuslin Real-Time Piano Score Following & Auto Page-Turn.
 *
 * Runs the exact browser TypeScript engine (`DspAcousticFrontend` OR `NeuralAcousticFrontend`
 * via `onnxruntime-web` WASM + `ScoreAlignmentEngine` + `PageTurnController`) causally on all
 * 6 real human classical piano recordings in `src/assets/records/full/*.mp3`, PLUS real-world
 * piano practice stress tests:
 *   - 0.5x slow practice (time-stretched via ffmpeg atempo=0.5)
 *   - +30 cent detuned acoustic piano (pitch-shifted via ffmpeg asetrate)
 *   - Mid-piece jump-back relocalization (speed & accuracy)
 *   - Repeat skipped (K.545 exposition repeat skipped straight to development)
 *   - Single-hand practice (RH-only in automatic `'both'` mode)
 *   - Wrong-note practice (15% random wrong notes)
 *   - Mixed distractor gate (15s room noise + 100 BPM metronome + speech-like formants)
 *   - Far-field phone/laptop mic (-18 dB K.545 & -26 dB Clair de Lune)
 *
 * Usage:
 *   node scripts/score-follow/benchmark.mjs [--frontend=dsp|neural|both] [--piece=...] [--stress] [--model=...]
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
const PIECES = [
  'bach_wtc1_prelude1',
  'mozart_sonata_k545_1',
  'chopin_op9_2',
  'clair_de_lune',
  'satie_gymnopedie_1',
  'ks_chopin_etude_op25_no1',
];

let cachedOrtRunner = null;
async function getNodeNeuralRunner(modelPath) {
  if (cachedOrtRunner && cachedOrtRunner.modelPath === modelPath) return cachedOrtRunner.runner;
  const ort = await import('onnxruntime-web');
  ort.env.wasm.numThreads = 1;
  const bytes = fs.readFileSync(modelPath);
  const session = await ort.InferenceSession.create(bytes, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });
  const runner = {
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
  };
  cachedOrtRunner = { modelPath, runner };
  return runner;
}

async function createFrontend(kind, modelPath) {
  if (kind === 'neural') {
    const runner = await getNodeNeuralRunner(modelPath);
    return new NeuralAcousticFrontend(runner);
  }
  return new DspAcousticFrontend();
}

async function feedSamples(frontend, slice, startTimeSec) {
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
  const frontend = await createFrontend(frontendKind, opts.modelPath);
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
  const tStart = performance.now();

  const BLOCK = 2048;
  for (let offset = 0; offset < pcm.length; offset += BLOCK) {
    const slice = pcm.subarray(offset, Math.min(pcm.length, offset + BLOCK));
    const observations = await feedSamples(frontend, slice, offset / FOLLOW_SAMPLE_RATE);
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

  const computeMs = performance.now() - tStart;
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

async function runStressSuite(frontendKind, modelPath) {
  console.log(`\n=== Practice Stress Suite [${frontendKind.toUpperCase()}] ===`);
  const fOpts = { frontend: frontendKind, modelPath };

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
    const frontend = await createFrontend(frontendKind, modelPath);
    const engine = new ScoreAlignmentEngine(compiled, 'both');
    const jumpStartAudio = (seg1.length + pause.length) / sr;
    let relocLatencySec = -1;

    for (let off = 0; off < spliced.length; off += 2048) {
      const obsList = await feedSamples(
        frontend,
        spliced.subarray(off, Math.min(spliced.length, off + 2048)),
        off / sr,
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

      const frontend = await createFrontend(frontendKind, modelPath);
      const engine = new ScoreAlignmentEngine(compiled, 'both');
      let skipLockSec = -1;
      let devOk = 0;
      let devTot = 0;
      for (let off = 0; off < spliced.length; off += 2048) {
        for (const obs of await feedSamples(
          frontend,
          spliced.subarray(off, Math.min(spliced.length, off + 2048)),
          off / sr,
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

      const frontend = await createFrontend(frontendKind, modelPath);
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

    const frontend = await createFrontend(frontendKind, modelPath);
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

      const frontend = await createFrontend(frontendKind, modelPath);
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

      const frontend = await createFrontend(frontendKind, modelPath);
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
      const frontend = await createFrontend(frontendKind, modelPath);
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
    const frontend = await createFrontend(frontendKind, modelPath);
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
      )) {
        const est = engine.stepAudio(obs);
        if (est.eventIndex > maxEvent) maxEvent = est.eventIndex;
        if (turner.evaluate(compiled, est, layout).action !== 'none') falseTurns++;
      }
    }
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
}

async function runSuite(frontendKind, modelPath, targets, runStress) {
  console.log(
    `\n=== Opuslin Score-Following Benchmark [${frontendKind.toUpperCase()}] (${targets.length} Real Recordings) ===`,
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
      modelPath,
      firstPerfTime: sync.notes[0]?.s ?? 0.5,
      lastPerfTime: (sync.notes.at(-1)?.s ?? pcm.length / FOLLOW_SAMPLE_RATE) - 0.5,
    });
    rows.push(res);
    console.log(
      `  ${res.id.padEnd(26)} | med=${String(res.medianErrMs).padStart(6)}ms (bias=${String(res.signedMedMs).padStart(6)}ms, p90=${String(res.p90ErrMs).padStart(6)}ms) | <=1bar=${String(res.within1BarPct).padStart(5)}% | turns=${res.onTimeTurns}/${res.expectedTurns} (false=${res.falseTurns}, gl=${res.glitches}) | ${res.msPerFrame}ms/f`,
    );
  }

  if (rows.length > 1) {
    const avgMed = rows.reduce((s, r) => s + r.medianErrMs, 0) / rows.length;
    const avgBar = rows.reduce((s, r) => s + r.within1BarPct, 0) / rows.length;
    const totExpected = rows.reduce((s, r) => s + r.expectedTurns, 0);
    const totOnTime = rows.reduce((s, r) => s + r.onTimeTurns, 0);
    const totFalse = rows.reduce((s, r) => s + r.falseTurns, 0);
    const totGl = rows.reduce((s, r) => s + r.glitches, 0);
    const avgMs = rows.reduce((s, r) => s + r.msPerFrame, 0) / rows.length;
    console.log(
      '---------------------------------------------------------------------------------------------------------------',
    );
    console.log(
      `  AVERAGE (${rows.length} pieces)          | med=${avgMed.toFixed(1).padStart(6)}ms | <=1bar=${avgBar.toFixed(1).padStart(5)}% | turns=${totOnTime}/${totExpected} (false=${totFalse}, gl=${totGl}) | ${avgMs.toFixed(3)}ms/f`,
    );
  }

  if (runStress) {
    await runStressSuite(frontendKind, modelPath);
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

function resolveDefaultModelPath() {
  const local = path.join(ROOT, 'public/models/score_follow_stream.onnx');
  if (fs.existsSync(local)) return local;
  try {
    const commonDir = execFileSync('git', ['rev-parse', '--git-common-dir'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (commonDir) {
      const mainModel = path.join(
        path.dirname(path.resolve(ROOT, commonDir)),
        'public/models/score_follow_stream.onnx',
      );
      if (fs.existsSync(mainModel)) return mainModel;
    }
  } catch {
    // ignore
  }
  return local;
}

const pieceFilter = args.find((a) => a.startsWith('--piece='))?.split('=')[1];
const modelPath =
  args.find((a) => a.startsWith('--model='))?.split('=')[1] ?? resolveDefaultModelPath();
const frontendArg =
  args.find((a) => a.startsWith('--frontend='))?.split('=')[1] ??
  (fs.existsSync(modelPath) ? 'neural' : 'dsp');
const runStress = args.includes('--stress') || !pieceFilter;
const targets = pieceFilter ? [pieceFilter] : PIECES;

if (frontendArg === 'both') {
  await runSuite('dsp', modelPath, targets, runStress);
  await runSuite('neural', modelPath, targets, runStress);
} else {
  await runSuite(frontendArg, modelPath, targets, runStress);
}
await viteServer.close();
