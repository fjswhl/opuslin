/**
 * Offline Full-Catalog Benchmark for Opuslin On-Device Classical Piano Identification ("听音识曲").
 *
 * Tests the exact browser TypeScript engine (`NeuralAcousticFrontend` via `onnxruntime-web` WASM +
 * `NeuralAttackCollector` + `ClassicalScoreIdentifier`) searching across ALL ~3,100 classical piano
 * scores in `public/models/score_id_index.bin`!
 *
 * Usage:
 *   node scripts/score-identify/benchmark_id.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import tone from '@tonejs/midi';
import { createServer } from 'vite';
import * as ort from 'onnxruntime-web';

const { Midi } = tone;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const vite = await createServer({
  root: ROOT,
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});

const { NeuralAcousticFrontend, NEURAL_SAMPLE_RATE } = await vite.ssrLoadModule(
  '/src/engine/scoreFollow/neuralFrontend.ts',
);
const { ClassicalScoreIdentifier, NeuralAttackCollector } = await vite.ssrLoadModule(
  '/src/engine/scoreIdentify/identifierEngine.ts',
);

const modelPath = path.join(ROOT, 'public/models/score_follow_stream.onnx');
const indexPath = path.join(ROOT, 'public/models/score_id_index.bin');

ort.env.wasm.numThreads = 1;
const session = await ort.InferenceSession.create(fs.readFileSync(modelPath), {
  executionProviders: ['wasm'],
  graphOptimizationLevel: 'all',
});
const runner = {
  async runStep(xWin, hIn) {
    const xT = new ort.Tensor('float32', xWin, [1, 2, 5, 192]);
    const hT = new ort.Tensor('float32', hIn, [2, 1, 256]);
    let out = null;
    try {
      out = await session.run({ x_win: xT, h_in: hT });
      return {
        onsetProb: new Float32Array(out.onset_prob.data),
        frameProb: new Float32Array(out.frame_prob.data),
        activityProb: out.activity_prob.data[0] ?? 0,
        hOut: new Float32Array(out.h_out.data),
      };
    } finally {
      xT.dispose();
      hT.dispose();
      out?.onset_prob?.dispose();
      out?.frame_prob?.dispose();
      out?.activity_prob?.dispose();
      out?.h_out?.dispose();
    }
  },
};

const tLoad = performance.now();
const idxBuf = fs.readFileSync(indexPath);
const ab = idxBuf.buffer.slice(idxBuf.byteOffset, idxBuf.byteOffset + idxBuf.byteLength);
const identifier = new ClassicalScoreIdentifier(ab);
console.log(
  `Loaded index: ${identifier.scores.length} scores, ${identifier.totalEvents.toLocaleString()} events in ${(performance.now() - tLoad).toFixed(1)} ms\n`,
);

function decodeClip(mp3Path, startSec, durSec, extraFilter = null) {
  const args = ['-v', 'error', '-ss', String(startSec), '-t', String(durSec), '-i', mp3Path];
  if (extraFilter) args.push('-af', extraFilter);
  args.push('-ac', '1', '-ar', String(NEURAL_SAMPLE_RATE), '-f', 'f32le', 'pipe:1');
  const buf = execFileSync('ffmpeg', args, { maxBuffer: 64 * 1024 * 1024 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength >> 2);
}

async function runQuery(pcm) {
  const nf = new NeuralAcousticFrontend(runner);
  const col = new NeuralAttackCollector();
  const obs = await nf.processSamplesAsync(pcm, 0);
  for (const o of obs) col.push(o);
  col.flush();
  const t0 = performance.now();
  const res = identifier.identify(col.events, 5);
  const queryMs = performance.now() - t0;
  return { ...res, nEvents: col.events.length, activeSec: col.activeSec, queryMs };
}

// Allow equivalent editions of the exact same musical work to be noted clearly (still score strict ID & same-work separately!)
const PIECES = [
  { id: 'bach_wtc1_prelude1', workHint: 'bwv\\s*846|prelude.*no\\.?\\s*1.*c\\s*major|c大调前奏曲' },
  { id: 'mozart_sonata_k545_1', workHint: 'k\\.?\\s*545' },
  { id: 'chopin_op9_2', workHint: 'op\\.\\s*9.*no\\.\\s*2|作品9.*第2|降e大调夜曲.*9' },
  { id: 'clair_de_lune', workHint: 'clair\\s+de\\s+lune|月光' },
  { id: 'satie_gymnopedie_1', workHint: 'gymnop.*1|裸体歌舞.*1|吉诺佩蒂' },
  { id: 'ks_chopin_etude_op25_no1', workHint: 'op\\.\\s*25.*no\\.\\s*1|aeolian|竖琴练习曲' },
];

function isSameWork(cand, target) {
  if (!cand) return false;
  if (cand.id === target.id) return true;
  const hay = `${cand.titleZh} ${cand.titleEn}`.toLowerCase();
  return new RegExp(target.workHint, 'i').test(hay);
}

console.log(
  '=== 1. Real Human Classical Recordings (18 Excerpts: Opening / Middle / Late, 8s clips) ===',
);
let top1Exact = 0;
let top1Work = 0;
let top3Work = 0;
let totalReal = 0;
let totalMs = 0;

for (const piece of PIECES) {
  const mp3 = path.join(ROOT, `src/assets/records/full/${piece.id}.mp3`);
  for (const [label, ss] of [
    ['open', 0],
    ['mid ', 28],
    ['late', 58],
  ]) {
    const pcm = decodeClip(mp3, ss, 8.5);
    const res = await runQuery(pcm);
    totalReal++;
    totalMs += res.queryMs;
    const c1 = res.candidates[0];
    const okExact = c1?.id === piece.id;
    const okWork1 = isSameWork(c1, piece);
    const okWork3 = res.candidates.slice(0, 3).some((c) => isSameWork(c, piece));
    if (okExact) top1Exact++;
    if (okWork1) top1Work++;
    if (okWork3) top3Work++;
    const tag = okExact ? 'EXACT' : okWork1 ? 'WORK1' : okWork3 ? 'TOP-3' : 'MISS ';
    console.log(
      `  [${tag}] ${piece.id.padEnd(25)} @${label}(${String(ss).padStart(2)}s) | ev=${String(res.nEvents).padStart(2)} | ${res.queryMs.toFixed(1).padStart(5)}ms | locked=${String(res.locked).padEnd(5)} | #1=${c1 ? `${c1.id} (m${c1.measureNumber}, conf=${(c1.confidence * 100).toFixed(0)}%, raw=${c1.rawScore})` : 'NONE'}`,
    );
  }
}
console.log(
  `\n  SUMMARY (18 real clips across ${identifier.scores.length} scores): Top-1 Exact=${top1Exact}/${totalReal} (${((100 * top1Exact) / totalReal).toFixed(1)}%), Top-1 Work=${top1Work}/${totalReal} (${((100 * top1Work) / totalReal).toFixed(1)}%), Top-3 Work=${top3Work}/${totalReal} (${((100 * top3Work) / totalReal).toFixed(1)}%), Avg query=${(totalMs / totalReal).toFixed(1)}ms\n`,
);

console.log(
  '=== 2. Degraded Practice Queries (Far-Field -18dB, +30c Detune, 0.6x Slow, RH-Only, 15% Wrong Notes, Noise Gate) ===',
);
// 2a. Far-Field -18dB phone mic on K.545 + Clair de Lune + Chopin Op.9 No.2
for (const piece of [PIECES[0], PIECES[1], PIECES[2], PIECES[3]]) {
  const mp3 = path.join(ROOT, `src/assets/records/full/${piece.id}.mp3`);
  const raw = decodeClip(mp3, 6, 9.0, 'highpass=f=240,aecho=0.8:0.8:40|85:0.35|0.2');
  const pcm = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) pcm[i] = raw[i] * 0.11 + (Math.random() * 2 - 1) * 0.0012;
  const res = await runQuery(pcm);
  const c1 = res.candidates[0];
  console.log(
    `  [FarField-18dB] ${piece.id.padEnd(22)} -> ${isSameWork(c1, piece) ? 'OK  ' : 'MISS'} | #1=${c1?.id ?? 'NONE'} (m${c1?.measureNumber ?? 0}, conf=${((c1?.confidence ?? 0) * 100).toFixed(0)}%, ${res.queryMs.toFixed(1)}ms)`,
  );
}

// 2b. +30 cent detuned Chopin Op.9 No.2
{
  const mp3 = path.join(ROOT, 'src/assets/records/full/chopin_op9_2.mp3');
  const ratio = Math.pow(2, 30 / 1200);
  const pcm = decodeClip(
    mp3,
    10,
    9.0,
    `asetrate=${Math.round(44100 * ratio)},aresample=44100,atempo=${(1 / ratio).toFixed(6)}`,
  );
  const res = await runQuery(pcm);
  const c1 = res.candidates[0];
  console.log(
    `  [+30c Detune  ] chopin_op9_2           -> ${isSameWork(c1, PIECES[2]) ? 'OK  ' : 'MISS'} | #1=${c1?.id ?? 'NONE'} (m${c1?.measureNumber ?? 0}, conf=${((c1?.confidence ?? 0) * 100).toFixed(0)}%)`,
  );
}

// 2c. 0.6x Slow Practice Bach Prelude 1
{
  const mp3 = path.join(ROOT, 'src/assets/records/full/bach_wtc1_prelude1.mp3');
  const pcm = decodeClip(mp3, 0, 12.0, 'atempo=0.6');
  const res = await runQuery(pcm);
  const c1 = res.candidates[0];
  console.log(
    `  [0.6x Slow    ] bach_wtc1_prelude1     -> ${isSameWork(c1, PIECES[0]) ? 'OK  ' : 'MISS'} | #1=${c1?.id ?? 'NONE'} (m${c1?.measureNumber ?? 0}, conf=${((c1?.confidence ?? 0) * 100).toFixed(0)}%)`,
  );
}

// 2d. Synthesized RH-Only & 15% Wrong Notes on K.545
function synthMidi(midPath, rhOnly, wrongProb, maxSec = 10) {
  const midi = new Midi(fs.readFileSync(midPath));
  const sr = NEURAL_SAMPLE_RATE;
  const pcm = new Float32Array(Math.ceil((maxSec + 1) * sr));
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const tracks = rhOnly ? midi.tracks.slice(0, 1) : midi.tracks;
  for (const tr of tracks) {
    for (const n of tr.notes) {
      if (n.time > maxSec) continue;
      let p = n.midi;
      if (wrongProb > 0 && rand() < wrongProb)
        p = Math.max(21, Math.min(108, p + (rand() < 0.5 ? 1 : -1)));
      const f0 = 440 * Math.pow(2, (p - 69) / 12);
      const s0 = Math.floor((n.time + 0.3) * sr);
      const len = Math.min(pcm.length - s0, Math.floor(1.2 * sr));
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = (1 - Math.exp(-t * 180)) * Math.exp(-t * 3.0);
        pcm[s0 + i] +=
          0.12 *
          env *
          (0.56 * Math.sin(2 * Math.PI * f0 * t) +
            0.26 * Math.sin(4 * Math.PI * f0 * t) +
            0.13 * Math.sin(6 * Math.PI * f0 * t));
      }
    }
  }
  return pcm;
}

{
  const k545Mid = path.join(ROOT, 'src/assets/score-playback/mozart_sonata_k545_1.mid');
  for (const [lbl, rh, wp] of [
    ['RH-Only     ', true, 0],
    ['15% Wrong   ', false, 0.15],
  ]) {
    const res = await runQuery(synthMidi(k545Mid, rh, wp, 9));
    const c1 = res.candidates[0];
    console.log(
      `  [${lbl}  ] mozart_sonata_k545_1   -> ${isSameWork(c1, PIECES[1]) ? 'OK  ' : 'MISS'} | #1=${c1?.id ?? 'NONE'} (m${c1?.measureNumber ?? 0}, conf=${((c1?.confidence ?? 0) * 100).toFixed(0)}%)`,
    );
  }
}

// 2e. Negative Noise + 100 BPM Metronome Gate (must NOT lock!)
{
  const sr = NEURAL_SAMPLE_RATE;
  const dist = new Float32Array(10 * sr);
  const clickInt = Math.round((60 / 100) * sr);
  for (let i = 0; i < dist.length; i++) {
    let s = (Math.random() * 2 - 1) * 0.015;
    const pos = i % clickInt;
    if (pos < 220)
      s += 0.18 * Math.exp(-(pos / sr) * 380) * Math.sin(2 * Math.PI * 1000 * (pos / sr));
    dist[i] = s;
  }
  const res = await runQuery(dist);
  console.log(
    `  [Noise+Metro  ] 10s distractor         -> ${!res.locked && res.candidates.length === 0 ? 'OK  ' : 'WARN'} | ev=${res.nEvents}, locked=${res.locked}, cands=${res.candidates.length}`,
  );
}

await vite.close();
