// Automated Golden Repertoire & Acoustic Regression Benchmark Suite.
// Evaluates OpuslinRubato v5 + NeuralOrnamentNetV5 + Acoustic Piano SoundBank across
// iconic Classical, Baroque, Romantic, and Impressionist pieces (plus optional external .mxl/.mid).
//
// Usage:
//   node scripts/eval-golden-suite.mjs
//   node scripts/eval-golden-suite.mjs --extra path/to/maidens_prayer.mxl --audio

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import tone from '@tonejs/midi';
import { DOMParser } from 'linkedom';
import { SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core';
import { createServer } from 'vite';
import { lilyEditions } from './lily-editions.mjs';

globalThis.DOMParser = DOMParser;

const GOLDEN_SCORES = [
  {
    id: 'chopin_op9_2',
    label: 'Chopin Nocturne Op.9 No.2',
    era: 'romantic',
    expectPedal: [40, 99],
    expectRhLh: [8, 36],
  },
  {
    id: 'clair_de_lune',
    label: 'Debussy Clair de lune',
    era: 'impressionist',
    expectPedal: [45, 99],
    expectRhLh: [4, 34],
  },
  {
    id: 'mozart_sonata_k545_1',
    label: 'Mozart Sonata K.545 (1st)',
    era: 'classical',
    expectPedal: [0, 48],
    expectRhLh: [4, 34],
  },
  {
    id: 'bach_wtc1_prelude1',
    label: 'Bach WTC1 Prelude No.1',
    era: 'baroque',
    expectPedal: [0, 65],
    expectRhLh: [-5, 28],
  },
  {
    id: 'beethoven_pathetique_2',
    label: 'Beethoven Pathetique (2nd)',
    era: 'classical',
    expectPedal: [30, 98],
    expectRhLh: [6, 36],
  },
  {
    id: 'ks_chopin_etude_op25_no1',
    label: 'Chopin Etude Op.25 No.1',
    era: 'romantic',
    expectPedal: [55, 100],
    expectRhLh: [4, 36],
  },
  {
    id: 'satie_gymnopedie_1',
    label: 'Satie Gymnopedie No.1',
    era: 'impressionist',
    expectPedal: [45, 100],
    expectRhLh: [4, 36],
  },
];

const { values: cli } = parseArgs({
  options: {
    extra: { type: 'string' },
    audio: { type: 'boolean', default: false },
    json: { type: 'boolean', default: false },
  },
});

const hash = (d) => createHash('sha256').update(d).digest('hex');
const localPart = async (path, digest) => {
  const bytes = await readFile('public' + path + '-' + digest + '.pack');
  if (hash(bytes) !== digest) throw Error('Invalid model part for ' + path);
  return { bytes, fromCache: true };
};

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((s.length - 1) * p))];
}

function analyzePerformance(score, perf, ornamented, sustained) {
  const notes = score.notes;
  const rhVels = [];
  const lhVels = [];
  const melodyVels = [];
  let continuousLongTotal = 0;
  let continuousLongBroken = 0;
  let graceTotal = 0;
  let graceBlur = 0;

  // Map scoreIndex -> sustained note (first occurrence if expanded by ornament)
  const sustByScoreIdx = new Map();
  for (const n of sustained) {
    if (n.scoreIndex !== undefined && !sustByScoreIdx.has(n.scoreIndex))
      sustByScoreIdx.set(n.scoreIndex, n);
  }

  for (let i = 0; i < notes.length; i++) {
    const sc = notes[i];
    const pf = perf.notes[i];
    if (!pf) continue;
    if (sc.p >= 64) rhVels.push(pf.v);
    else if (sc.p <= 56) lhVels.push(pf.v);
    if (sc.p >= 66 && sc.length >= 0.5) melodyVels.push({ s: pf.s, v: pf.v });

    const su = sustByScoreIdx.get(i) ?? pf;
    const isGrace = (sc.notation[8] ?? 0) > 0;
    const isStacc = (sc.notation[3] ?? 0) > 0;

    if (isGrace) {
      graceTotal++;
      // Find next non-grace note in same pitch neighborhood
      for (let j = i + 1; j < Math.min(notes.length, i + 12); j++) {
        if ((notes[j].notation[8] ?? 0) === 0 && notes[j].quarter > sc.quarter + 0.01) {
          const nextS = perf.notes[j].s;
          if (nextS - pf.s <= 0.25 && su.s + su.d > nextS + 0.045) graceBlur++;
          break;
        }
      }
    } else if (!isStacc && sc.length >= 0.75) {
      // Check if next note onset occurs without a written rest after sc
      let nextOnsetS = null;
      let hasRest = true;
      for (let j = i + 1; j < notes.length; j++) {
        if (notes[j].quarter > sc.quarter + 0.05) {
          if (notes[j].quarter <= sc.quarter + sc.length + 0.15) {
            hasRest = false;
            nextOnsetS = perf.notes[j].s;
          }
          break;
        }
      }
      if (!hasRest && nextOnsetS !== null) {
        const gap = nextOnsetS - pf.s;
        if (gap >= 0.4) {
          continuousLongTotal++;
          if (su.d < gap * 0.55) continuousLongBroken++;
        }
      }
    }
  }

  melodyVels.sort((a, b) => a.s - b.s);
  const velJumps = [];
  for (let i = 1; i < melodyVels.length; i++) {
    if (melodyVels[i].s - melodyVels[i - 1].s <= 1.5) {
      velJumps.push(Math.abs(melodyVels[i].v - melodyVels[i - 1].v));
    }
  }

  // Pedal duty cycle (CC64 >= 64)
  const cc64 = perf.pedals.filter((c) => c.number === 64).sort((a, b) => a.time - b.time);
  const totalDur = Math.max(
    1,
    sustained.reduce((m, n) => Math.max(m, n.s + n.d), 0),
  );
  let pedalSec = 0;
  let downAt = null;
  for (const c of cc64) {
    if (c.value >= 64 && downAt === null) downAt = c.time;
    else if (c.value < 64 && downAt !== null) {
      pedalSec += Math.max(0, c.time - downAt);
      downAt = null;
    }
  }
  if (downAt !== null) pedalSec += Math.max(0, totalDur - downAt);

  const softRepeats = ornamented.filter((n) => n.softRepeat).length;
  return {
    notes: notes.length,
    performed: ornamented.length,
    durationSec: Number(totalDur.toFixed(1)),
    rhLhGap: Number((median(rhVels) - median(lhVels)).toFixed(1)),
    disconnectPct: continuousLongTotal
      ? Number(((100 * continuousLongBroken) / continuousLongTotal).toFixed(1))
      : 0,
    graceBlurPct: graceTotal ? Number(((100 * graceBlur) / graceTotal).toFixed(1)) : 0,
    pedalDutyPct: Number(((100 * pedalSec) / totalDur).toFixed(1)),
    melodyVelJumpP95: Number(percentile(velJumps, 0.95).toFixed(1)),
    softRepeats,
  };
}

async function measureSoundBankCliffs(smoothFn) {
  const buf = await readFile('public/soundfonts/abbey_steinway_d_v3.sf3');
  const bank = SoundBankLoader.fromArrayBuffer(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
  );
  if (smoothFn) smoothFn(bank);
  const rate = 44100;
  const vels = [54, 58, 59, 64, 68, 69, 76, 85, 86, 92, 93, 100, 101, 108];
  const rows = [];
  for (const v of vels) {
    const synth = new SpessaSynthProcessor(rate, { effectsEnabled: false, eventsEnabled: false });
    synth.soundBankManager.addSoundBank(bank, 'main', 0);
    await synth.ready;
    synth.setSystemParameter('effectsEnabled', false);
    synth.controllerChange(0, 91, 0);
    synth.noteOn(0, 74, v);
    const N = 16384;
    const L = new Float32Array(N);
    const R = new Float32Array(N);
    for (let i = 0; i < N; i += 128) synth.process(L, R, i, Math.min(128, N - i));
    let rms = 0;
    let hpRms = 0;
    let prev = 0;
    for (let i = 0; i < N; i++) {
      const m = 0.5 * (L[i] + R[i]);
      rms += m * m;
      const d = m - prev;
      prev = m;
      hpRms += d * d;
    }
    rows.push({
      v,
      rmsDb: 10 * Math.log10(Math.max(1e-12, rms / N)),
      brightDb: 10 * Math.log10(Math.max(1e-12, hpRms / Math.max(1e-12, rms))),
    });
  }
  let maxBrightJumpPerStep = 0;
  let worstBrightAt = '';
  let maxRmsDrop = 0;
  let worstRmsAt = '';
  for (let i = 1; i < rows.length; i++) {
    const dv = rows[i].v - rows[i - 1].v;
    const dBright = Math.abs(rows[i].brightDb - rows[i - 1].brightDb);
    const dRms = rows[i].rmsDb - rows[i - 1].rmsDb;
    if (dv === 1 && dBright > maxBrightJumpPerStep) {
      maxBrightJumpPerStep = dBright;
      worstBrightAt = `${rows[i - 1].v}->${rows[i].v}`;
    }
    if (dRms < maxRmsDrop) {
      maxRmsDrop = dRms;
      worstRmsAt = `${rows[i - 1].v}->${rows[i].v}`;
    }
  }
  return {
    maxBrightJump1StepDb: Number(maxBrightJumpPerStep.toFixed(2)),
    worstBrightAt,
    maxRmsDropDb: Number(maxRmsDrop.toFixed(2)),
    worstRmsAt,
    rows,
  };
}

const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});

try {
  const engine = (n) => server.ssrLoadModule('/src/engine/' + n + '.ts');
  const { unpackAsset } = await engine('assetPacks');
  const { loadGraphs } = await engine('performance/runtime');
  const { listeningSeed } = await engine('performance/listening');
  const { lilyExpression } = await engine('performance/lilyExpression');
  const { readLilyOrnaments, playOrnaments } = await engine('ornaments');
  const { ensureOrnamentNetV5 } = await engine('performance/ornamentNetV5');
  const { modelScore } = await engine('performance/client');
  const { defaultModel } = await engine('performance/types');
  const { predict } = await engine('performance/predict');
  const { applyWrittenPedals } = await engine('performance/pedaling');
  const { holdWrittenNotes } = await engine('performance/holds');
  const { withSustain } = await engine('performance/playback');

  const readPack = (a, r) => unpackAsset(a, r, undefined, localPart);
  const [run] = await Promise.all([
    loadGraphs(defaultModel, 'WASM', () => {}, readPack),
    ensureOrnamentNetV5(readPack),
  ]);

  const playback = 'src/assets/score-playback';
  const signs = JSON.parse(await readFile(playback + '/ornaments.json', 'utf8'));
  const rolls = JSON.parse(await readFile(playback + '/arpeggios.json', 'utf8'));
  const sources = new Map();
  for await (const { id, source } of lilyEditions()) sources.set(id, source);

  const report = [];
  for (const item of GOLDEN_SCORES) {
    const source = sources.get(item.id);
    if (!source) continue;
    const midi = new tone.Midi(await readFile(`${playback}/${item.id}.mid`));
    const expression = JSON.parse(await readFile(`${playback}/${item.id}.expression.json`, 'utf8'));
    const composer = source.match(/composer\s*=\s*"([^"]+)"/)?.[1] ?? '';
    const ornaments = readLilyOrnaments(midi, signs[item.id] ?? '', composer);
    const score = modelScore(
      midi,
      composer,
      lilyExpression(midi, source, expression),
      ornaments,
      rolls[item.id] ?? [],
    );
    const perf = await predict(
      { model: defaultModel, score, seed: listeningSeed, styleId: 0 },
      run,
      () => {},
    );
    perf.pedals = applyWrittenPedals(score, perf);
    const held = holdWrittenNotes(midi, perf.notes).map((n, scoreIndex) => ({ ...n, scoreIndex }));
    const ornamented = playOrnaments(held, ornaments, listeningSeed, 0, undefined, 0);
    const sustained = withSustain(ornamented, perf.pedals, true);
    const metrics = analyzePerformance(score, perf, ornamented, sustained);
    const warnings = [];
    const maxDisc = item.era === 'classical' && metrics.pedalDutyPct < 20 ? 22 : 12;
    if (metrics.disconnectPct > maxDisc) warnings.push(`disconnect=${metrics.disconnectPct}%`);
    if (metrics.graceBlurPct > 15) warnings.push(`graceBlur=${metrics.graceBlurPct}%`);
    if (metrics.pedalDutyPct < item.expectPedal[0] || metrics.pedalDutyPct > item.expectPedal[1]) {
      warnings.push(
        `pedal=${metrics.pedalDutyPct}% (expect ${item.expectPedal[0]}..${item.expectPedal[1]}%)`,
      );
    }
    if (metrics.rhLhGap < item.expectRhLh[0] || metrics.rhLhGap > item.expectRhLh[1]) {
      warnings.push(
        `rhLh=${metrics.rhLhGap} (expect ${item.expectRhLh[0]}..${item.expectRhLh[1]})`,
      );
    }
    report.push({
      id: item.id,
      label: item.label,
      ...metrics,
      status: warnings.length ? 'WARN: ' + warnings.join('; ') : 'PASS',
    });
  }

  let acoustic = null;
  if (cli.audio) {
    let smoothFn = null;
    try {
      const mod = await engine('soundBankSmoothing');
      smoothFn = mod.smoothPianoSoundBank;
    } catch {
      smoothFn = null;
    }
    acoustic = await measureSoundBankCliffs(smoothFn);
  }

  if (cli.json) {
    console.log(JSON.stringify({ pieces: report, acoustic }, null, 2));
  } else {
    console.log('\n=== OPUSLIN GOLDEN REPERTOIRE BENCHMARK ===');
    for (const r of report) {
      console.log(
        `${r.label.padEnd(28)} | dur=${String(r.durationSec).padStart(5)}s | RH-LH=${String(r.rhLhGap).padStart(5)} | disc=${String(r.disconnectPct).padStart(4)}% | gBlur=${String(r.graceBlurPct).padStart(4)}% | ped=${String(r.pedalDutyPct).padStart(5)}% | vJmp95=${String(r.melodyVelJumpP95).padStart(4)} | softTr=${String(r.softRepeats).padStart(3)} | ${r.status}`,
      );
    }
    if (acoustic) {
      console.log(
        `\n=== ABBEY STEINWAY D VELOCITY-LAYER ACOUSTIC CHECK ===\n  Worst 1-step brightness cliff: ${acoustic.maxBrightJump1StepDb} dB at ${acoustic.worstBrightAt}\n  Worst loudness reversal:       ${acoustic.maxRmsDropDb} dB at ${acoustic.worstRmsAt}`,
      );
    }
  }
} finally {
  await server.close();
}
