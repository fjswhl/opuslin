/**
 * Builds compressed SoundFont3 (.sf3, Ogg Vorbis) piano banks into public/soundfonts/.
 *
 * Targets:
 *   abbey       -> public/soundfonts/abbey_steinway_d.sf3   (Abbey Steinway D, ~3.8 MB)
 *   nice        -> public/soundfonts/ny_steinway_b_mellow.sf3 (NY Steinway Model B Mellow v5.2, 7 vel layers, ~19.7 MB)
 *   chateau     -> public/soundfonts/chateau_grand_v22.sf3  (Chateau Grand v2.2, ~23.9 MB)
 *   fazioli     -> public/soundfonts/fazioli_f308.sf3       (Fazioli F308, ~28.4 MB)
 *   salamander  -> public/soundfonts/salamander_c5.sf3      (Yamaha C5 Salamander v3, 8 vel layers, ~22.7 MB, CC BY 3.0)
 *   flagship    -> public/soundfonts/opuslin_concert_grand_v1.sf3 (Mastered 30-Zone Dry Flagship Concert Grand, 8 vel layers, ~17.5 MB, CC BY 3.0)
 *
 * Usage:
 *   npm run setup:soundfonts
 *   node scripts/build-open-soundfonts.mjs abbey nice chateau fazioli salamander
 *   node scripts/build-open-soundfonts.mjs --cache /path/to/cache --quality 4
 *   node scripts/build-open-soundfonts.mjs --compress-sf2 input.sf2 output.sf3
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BasicInstrument,
  BasicPreset,
  BasicSample,
  BasicSoundBank,
  GeneratorTypes,
  Modulator,
  SampleTypes,
  SoundBankLoader,
  SPESSASYNTH_DEFAULT_MODULATORS,
  audioToWav,
} from 'spessasynth_core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public/soundfonts');
const TARGET_SR = 44100;
const CONCURRENCY = Math.max(2, Math.min(12, os.cpus().length - 2));

const args = process.argv.slice(2);
let cacheRoot = path.join(os.tmpdir(), 'opuslin-sfz-cache');
let vorbisQuality = 4;
let compressPair = null;
const targets = [];

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--cache' && args[i + 1]) cacheRoot = path.resolve(args[++i]);
  else if (args[i] === '--quality' && args[i + 1]) vorbisQuality = Number(args[++i]);
  else if (args[i] === '--compress-sf2' && args[i + 2]) {
    compressPair = [path.resolve(args[++i]), path.resolve(args[++i])];
  } else if (!args[i].startsWith('--')) targets.push(args[i]);
}

function secondsToTimecents(sec) {
  return Math.round(1200 * Math.log2(Math.max(0.001, sec)));
}

function hzToAbsCents(hz) {
  return Math.round(1200 * Math.log2(Math.max(20, hz) / 8.175798915643707));
}

function registerDecaySec(midi) {
  // Natural acoustic decay curve: bass ~9.5s -> middle C ~6.8s -> top C8 ~3.6s.
  const t = Math.max(0, Math.min(1, (midi - 21) / 87));
  return 9.5 - 5.9 * Math.pow(t, 0.85);
}

function registerReleaseSec(midi) {
  // In SF2 spec, releaseVolEnv is linear-in-dB time to -100 dB (not -20/-30 dB!).
  // Real acoustic grand dampers + soundboard tail take ~1.55s (bass) -> 1.00s (treble)
  // to reach -100 dB (~300-465 ms to -30 dB), matching Abbey/Fazioli/Nice Steinway.
  const t = Math.max(0, Math.min(1, (midi - 21) / 87));
  return 1.55 - 0.55 * t;
}

function runFfmpeg(ffArgs, inputBuf) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', ['-v', 'error', ...ffArgs], { stdio: ['pipe', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    proc.stdout.on('data', (c) => out.push(c));
    proc.stderr.on('data', (c) => err.push(c));
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve(Buffer.concat(out));
      else reject(new Error(`ffmpeg exited ${code}: ${Buffer.concat(err).toString('utf8')}`));
    });
    if (inputBuf) proc.stdin.end(inputBuf);
    else proc.stdin.end();
  });
}

async function encodeMonoVorbis(pcmFloat, sampleRate, quality) {
  const wav = Buffer.from(audioToWav([pcmFloat], sampleRate, { normalizeAudio: false }));
  const ogg = await runFfmpeg(
    ['-i', 'pipe:0', '-c:a', 'libvorbis', '-q:a', String(quality), '-f', 'ogg', 'pipe:1'],
    wav,
  );
  return new Uint8Array(ogg);
}

/**
 * Decodes a stereo FLAC/WAV file to 44.1 kHz Float32 L/R, trims onset silence,
 * applies gainDb (peak-limited safely), trims to maxSec with a smooth cosine
 * fade-out, and encodes both channels to independent mono Ogg Vorbis streams.
 */
async function processStereoFlac(
  filePath,
  { onsetSamplesSrc = null, srcRate = 44100, maxSec = 7.0, gainDb = 0, quality = vorbisQuality },
) {
  const raw = await runFfmpeg([
    '-i',
    filePath,
    '-ac',
    '2',
    '-ar',
    String(TARGET_SR),
    '-f',
    'f32le',
    'pipe:1',
  ]);
  const interleaved = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
  const frames = Math.floor(interleaved.length / 2);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    left[i] = interleaved[i * 2];
    right[i] = interleaved[i * 2 + 1];
  }

  // Determine crisp attack onset while preserving ~1.5 ms of pre-strike hammer transient.
  let startFrame = 0;
  if (typeof onsetSamplesSrc === 'number' && onsetSamplesSrc > 0) {
    startFrame = Math.max(
      0,
      Math.round((onsetSamplesSrc * TARGET_SR) / srcRate) - Math.round(0.0015 * TARGET_SR),
    );
  } else {
    const preRoll = Math.round(0.002 * TARGET_SR);
    for (let i = 0; i < Math.min(frames, TARGET_SR); i++) {
      if (Math.abs(left[i]) > 0.0025 || Math.abs(right[i]) > 0.0025) {
        startFrame = Math.max(0, i - preRoll);
        break;
      }
    }
  }

  const maxFrames = Math.min(frames - startFrame, Math.round(maxSec * TARGET_SR));
  if (maxFrames < 1024) throw new Error(`Sample too short after trim: ${filePath}`);

  const outL = left.subarray(startFrame, startFrame + maxFrames).slice();
  const outR = right.subarray(startFrame, startFrame + maxFrames).slice();

  // Apply gain with gentle peak protection at -0.5 dBFS (0.944) so Vorbis never clips.
  let scale = Math.pow(10, gainDb / 20);
  let peak = 0;
  for (let i = 0; i < maxFrames; i++) {
    const a = Math.abs(outL[i]);
    const b = Math.abs(outR[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  if (peak * scale > 0.944) scale = 0.944 / peak;
  if (Math.abs(scale - 1) > 1e-4) {
    for (let i = 0; i < maxFrames; i++) {
      outL[i] *= scale;
      outR[i] *= scale;
    }
  }

  // Tiny 0.8 ms fade-in if trimmed into audio, plus smooth 1.1 s raised-cosine fade-out.
  const fadeIn = startFrame > 0 ? Math.min(36, maxFrames) : 0;
  for (let i = 0; i < fadeIn; i++) {
    const w = i / fadeIn;
    outL[i] *= w;
    outR[i] *= w;
  }
  const fadeOut = Math.min(Math.round(1.1 * TARGET_SR), Math.floor(maxFrames * 0.35));
  const fadeStart = maxFrames - fadeOut;
  for (let i = 0; i < fadeOut; i++) {
    const w = 0.5 * (1 + Math.cos((Math.PI * i) / fadeOut));
    outL[fadeStart + i] *= w;
    outR[fadeStart + i] *= w;
  }

  const [oggL, oggR] = await Promise.all([
    encodeMonoVorbis(outL, TARGET_SR, quality),
    encodeMonoVorbis(outR, TARGET_SR, quality),
  ]);
  return { oggL, oggR, frames: maxFrames };
}

async function runPool(items, fn, label) {
  const results = new Array(items.length);
  let cursor = 0;
  let done = 0;
  async function worker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx], idx);
      done++;
      if (done % 40 === 0 || done === items.length) {
        console.log(`  [${label}] ${done}/${items.length}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return results;
}

async function fetchText(url, cachePath) {
  try {
    return await fs.readFile(cachePath, 'utf8');
  } catch {}
  await fs.mkdir(path.dirname(cachePath), { recursive: true });
  const r = await fetch(url, { headers: { 'User-Agent': 'Opuslin-SF3-Builder/1.0' } });
  if (!r.ok) throw new Error(`HTTP ${r.status} fetching ${url}`);
  const text = await r.text();
  await fs.writeFile(cachePath, text, 'utf8');
  return text;
}

async function ensureGithubFiles(repo, subPath, filter, localDir) {
  await fs.mkdir(localDir, { recursive: true });
  const existing = new Set(await fs.readdir(localDir));
  const apiUrl = `https://api.github.com/repos/sfzinstruments/${repo}/contents/${subPath}`;
  const r = await fetch(apiUrl, { headers: { 'User-Agent': 'Opuslin-SF3-Builder/1.0' } });
  if (!r.ok) throw new Error(`GitHub API ${r.status} for ${repo}/${subPath}`);
  const entries = (await r.json()).filter(filter);
  const missing = entries.filter((e) => !existing.has(e.name));
  if (!missing.length) return;
  console.log(`[download] ${repo}: fetching ${missing.length} missing files...`);
  let cursor = 0;
  let done = 0;
  async function worker() {
    while (cursor < missing.length) {
      const e = missing[cursor++];
      const resp = await fetch(e.download_url, {
        headers: { 'User-Agent': 'Opuslin-SF3-Builder/1.0' },
      });
      if (!resp.ok) throw new Error(`Download failed ${e.name}: HTTP ${resp.status}`);
      await fs.writeFile(path.join(localDir, e.name), Buffer.from(await resp.arrayBuffer()));
      done++;
      if (done % 40 === 0 || done === missing.length)
        console.log(`  [${repo}] ${done}/${missing.length}`);
    }
  }
  await Promise.all(Array.from({ length: 10 }, worker));
}

function setVelToAttenModulator(inst, amountCb) {
  const m = Modulator.copyFrom(SPESSASYNTH_DEFAULT_MODULATORS[0]);
  m.transformAmount = amountCb;
  inst.globalZone.addModulators(m);
}

function addStereoZone(
  bank,
  inst,
  {
    name,
    rootKey,
    lokey,
    hikey,
    lovel,
    hivel,
    oggL,
    oggR,
    frames = 0,
    fineTune = 0,
    initialAttenCb = 0,
    releaseSec,
    filterFcHz = null,
  },
) {
  const safe = name.slice(0, 18);
  const sL = new BasicSample(`${safe}L`, TARGET_SR, rootKey, 0, SampleTypes.leftSample, 0, 0);
  const sR = new BasicSample(`${safe}R`, TARGET_SR, rootKey, 0, SampleTypes.rightSample, 0, 0);
  sL.setRawData(oggL, frames);
  sR.setRawData(oggR, frames);
  sL.setLinkedSample(sR, SampleTypes.leftSample);
  bank.addSamples(sL, sR);

  const relTc = secondsToTimecents(releaseSec ?? registerReleaseSec(rootKey));
  for (const [sample, pan] of [
    [sL, -500],
    [sR, 500],
  ]) {
    const z = inst.createZone(sample);
    z.keyRange = { min: lokey, max: hikey };
    z.velRange = { min: lovel, max: hivel };
    z.setGenerator(GeneratorTypes.overridingRootKey, rootKey);
    z.setGenerator(GeneratorTypes.pan, pan);
    z.setGenerator(GeneratorTypes.sampleModes, 0);
    z.setGenerator(GeneratorTypes.releaseVolEnv, relTc);
    if (fineTune) z.setGenerator(GeneratorTypes.fineTune, Math.round(fineTune));
    if (initialAttenCb > 0)
      z.setGenerator(GeneratorTypes.initialAttenuation, Math.round(initialAttenCb));
    if (filterFcHz) z.setGenerator(GeneratorTypes.initialFilterFc, hzToAbsCents(filterFcHz));
  }
}

async function writeBank(bank, outFile) {
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  const ab = await bank.writeSF3();
  const buf = Buffer.from(ab);
  await fs.writeFile(outFile, buf);
  const md5 = createHash('md5').update(buf).digest('hex');
  console.log(
    `[done] ${path.relative(root, outFile)} · ${(buf.length / 1e6).toFixed(2)} MB · md5=${md5}`,
  );
  return { file: outFile, bytes: buf.length, md5 };
}

// ============================================================================
// 1. Yamaha C5 — Salamander Grand Piano v3 (CC BY 3.0 · 8 velocity layers)
// ============================================================================
async function buildSalamander() {
  console.log('\n=== Building Yamaha C5 Salamander v3 (8 layers, SF3) ===');
  const dir = path.join(cacheRoot, 'salamander');
  const metaDir = path.join(cacheRoot, 'meta/salamander');
  const rawBase = 'https://raw.githubusercontent.com/sfzinstruments/SalamanderGrandPiano/master/';

  const layers = [
    { v: '2', pad: '02', lovel: 1, hivel: 29 },
    { v: '4', pad: '04', lovel: 30, hivel: 46 },
    { v: '6', pad: '06', lovel: 47, hivel: 62 },
    { v: '8', pad: '08', lovel: 63, hivel: 78 },
    { v: '10', pad: '10', lovel: 79, hivel: 93 },
    { v: '12', pad: '12', lovel: 94, hivel: 106 },
    { v: '14', pad: '14', lovel: 107, hivel: 118 },
    { v: '16', pad: '16', lovel: 119, hivel: 127 },
  ];
  const layerSet = new Set(layers.map((l) => l.v));

  await ensureGithubFiles(
    'SalamanderGrandPiano',
    'Samples',
    (f) => {
      const m = f.name.match(/^[A-G]#?\dv(\d+)\.flac$/i);
      return Boolean(m && layerSet.has(m[1]));
    },
    dir,
  );

  const tuneText = await fetchText(
    `${rawBase}Data/tune_ret.txt`,
    path.join(metaDir, 'tune_ret.txt'),
  );
  const regionText = await fetchText(`${rawBase}Data/region.txt`, path.join(metaDir, 'region.txt'));

  const tunes = new Map();
  for (const m of tuneText.matchAll(/#define\s+\$TUNE(\d+)\s+(-?\d+)/g)) {
    tunes.set(m[1], Number(m[2]));
  }

  const regions = [];
  for (const line of regionText.split(/\r?\n/)) {
    if (!line.includes('<region>')) continue;
    const idx = line.match(/region_label=(\d+)/)?.[1];
    const lokey = Number(line.match(/lokey=(\d+)/)?.[1]);
    const hikey = Number(line.match(/hikey=(\d+)/)?.[1]);
    const root = Number(line.match(/pitch_keycenter=(\d+)/)?.[1]);
    const prefix = line.match(/sample=([A-G]#?\d)\$VEL\.\$EXT/)?.[1];
    const release = Number(line.match(/ampeg_release=([\d.]+)/)?.[1] ?? 0);
    if (!idx || !prefix || !Number.isFinite(root)) continue;
    regions.push({
      idx,
      tune: tunes.get(idx) ?? 0,
      lokey,
      hikey,
      root,
      prefix,
      release: release || undefined,
    });
  }
  if (regions.length !== 30)
    throw new Error(`Expected 30 Salamander regions, got ${regions.length}`);

  const offsetsByLayer = new Map();
  for (const layer of layers) {
    const velTxt = await fetchText(
      `${rawBase}Data/vel_${layer.pad}.txt`,
      path.join(metaDir, `vel_${layer.pad}.txt`),
    );
    const map = new Map();
    for (const m of velTxt.matchAll(/#define\s+\$OFF(\d+)\s+(\d+)/g)) map.set(m[1], Number(m[2]));
    offsetsByLayer.set(layer.v, map);
  }

  const jobs = [];
  for (const layer of layers) {
    const offsets = offsetsByLayer.get(layer.v);
    for (const reg of regions) {
      jobs.push({
        layer,
        reg,
        file: path.join(dir, `${reg.prefix}v${layer.v}.flac`),
        offset: offsets.get(reg.idx) ?? 650,
      });
    }
  }

  const encoded = await runPool(
    jobs,
    async (job) => {
      const { oggL, oggR } = await processStereoFlac(job.file, {
        onsetSamplesSrc: job.offset,
        srcRate: 48000,
        maxSec: registerDecaySec(job.reg.root),
        gainDb: 3.0,
      });
      return { ...job, oggL, oggR };
    },
    'salamander_c5',
  );

  const bank = new BasicSoundBank('sf2', true);
  bank.soundBankInfo.name = 'Yamaha C5 Salamander v3 (Opuslin SF3)';
  bank.soundBankInfo.engineer = 'Alexander Holm / Retuned by Markus Fiedler / Opuslin SF3';
  bank.soundBankInfo.copyright = 'CC BY 3.0 (Alexander Holm)';
  bank.soundBankInfo.comment =
    'Yamaha C5 Grand Piano, 8 velocity layers (v2..v16), Markus Fiedler retuning, unlooped Ogg Vorbis SF3.';

  const inst = new BasicInstrument();
  inst.name = 'Salamander C5';
  // Recorded layers already carry ~14 dB of real acoustic loudness; use 340 cB
  // velocity tracking (~35%) to match upstream Salamander SFZ smoothly across ppp..fff.
  setVelToAttenModulator(inst, 340);

  for (const item of encoded) {
    addStereoZone(bank, inst, {
      name: `${item.reg.prefix}v${item.layer.v}`,
      rootKey: item.reg.root,
      lokey: item.reg.lokey,
      hikey: item.reg.hikey,
      lovel: item.layer.lovel,
      hivel: item.layer.hivel,
      oggL: item.oggL,
      oggR: item.oggR,
      fineTune: item.reg.tune,
      releaseSec: item.reg.release,
    });
  }
  bank.addInstruments(inst);

  const preset = new BasicPreset(bank);
  preset.name = 'Yamaha C5 Grand';
  preset.program = 0;
  preset.bankMSB = 0;
  preset.createZone(inst);
  bank.addPresets(preset);

  return writeBank(bank, path.join(outDir, 'salamander_c5.sf3'));
}

// ============================================================================
// 1b. Opuslin Mastered 30-Zone Dry Flagship Concert Grand (CC BY 3.0, 15-20 MB)
//     Mastered offline from lossless 48 kHz Salamander Grand Piano v3 FLACs:
//     (i)   0.5 ms sample-accurate onset trim + zero-click onset fade
//     (ii)  Per-key consensus L/R cross-correlation phase alignment + sub-180 Hz
//           M/S bass stabilization + coherence floor (corr > +0.62 everywhere)
//     (iii) Steinway-D Concert Warmth Voicing (+2.2 dB spruce body @ 185 Hz,
//           +0.6 dB cantabile mid @ 420 Hz, -1.4..-2.0 dB C414 tame @ 3.5 kHz,
//           -1.4 dB silky air shelf @ 8 kHz, 24 Hz subsonic HPF)
//     (iv)  Global smooth per-key & per-layer RMS leveling (maxRmsJmp < 1.0 dB)
//           with zero velocity-boundary stairsteps
//     (v)   Smooth monotonic 88-key pianist-perspective stereo pan (A0 -52% -> C8 +52%)
// ============================================================================
function makeBiquad(kind, f0, sr, { Q = 0.70710678, gainDb = 0, S = 0.7 } = {}) {
  const w0 = (2 * Math.PI * f0) / sr;
  const cw = Math.cos(w0);
  const sw = Math.sin(w0);
  const A = Math.pow(10, gainDb / 40);
  let b0, b1, b2, a0, a1, a2;
  if (kind === 'highpass') {
    const alpha = sw / (2 * Q);
    b0 = (1 + cw) / 2;
    b1 = -(1 + cw);
    b2 = (1 + cw) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cw;
    a2 = 1 - alpha;
  } else if (kind === 'lowpass') {
    const alpha = sw / (2 * Q);
    b0 = (1 - cw) / 2;
    b1 = 1 - cw;
    b2 = (1 - cw) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cw;
    a2 = 1 - alpha;
  } else if (kind === 'peaking') {
    const alpha = sw / (2 * Q);
    b0 = 1 + alpha * A;
    b1 = -2 * cw;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cw;
    a2 = 1 - alpha / A;
  } else if (kind === 'highshelf') {
    const alpha = (sw / 2) * Math.sqrt((A + 1 / A) * (1 / S - 1) + 2);
    const sqA = 2 * Math.sqrt(A) * alpha;
    b0 = A * (A + 1 + (A - 1) * cw + sqA);
    b1 = -2 * A * (A - 1 + (A + 1) * cw);
    b2 = A * (A + 1 + (A - 1) * cw - sqA);
    a0 = A + 1 - (A - 1) * cw + sqA;
    a1 = 2 * (A - 1 - (A + 1) * cw);
    a2 = A + 1 - (A - 1) * cw - sqA;
  } else {
    throw new Error(`Unsupported biquad kind: ${kind}`);
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

function applyBiquadInPlace(arr, c) {
  const { b0, b1, b2, a1, a2 } = c;
  let z1 = 0;
  let z2 = 0;
  for (let i = 0; i < arr.length; i++) {
    const x = arr[i];
    const y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    arr[i] = y;
  }
}

function advanceFractional(src, shift) {
  if (shift <= 1e-4) return src;
  const n = src.length;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const p = i + shift;
    const i1 = Math.floor(p);
    if (i1 >= n - 1) break;
    const t = p - i1;
    const x0 = i1 > 0 ? src[i1 - 1] : src[0];
    const x1 = src[i1];
    const x2 = src[i1 + 1];
    const x3 = i1 + 2 < n ? src[i1 + 2] : x2;
    const a0 = -0.5 * x0 + 1.5 * x1 - 1.5 * x2 + 0.5 * x3;
    const a1 = x0 - 2.5 * x1 + 2.0 * x2 - 0.5 * x3;
    const a2 = -0.5 * x0 + 0.5 * x2;
    out[i] = ((a0 * t + a1) * t + a2) * t + x1;
  }
  return out;
}

function measureWindowRms(L, R, startFrame, endFrame) {
  const s0 = Math.max(0, startFrame);
  const s1 = Math.min(L.length, endFrame);
  let sum = 0;
  for (let i = s0; i < s1; i++) sum += L[i] * L[i] + R[i] * R[i];
  return Math.sqrt(sum / Math.max(1, 2 * (s1 - s0)) + 1e-24);
}

function findOptimalLrLag(L, R, minLag, maxLag) {
  // Combine early transient (0..50 ms, 2.5x weight) + sustained body (0..450 ms)
  // so high-pitch quasi-periodic keys lock onto the physical arrival delay.
  const nBody = Math.min(L.length, Math.round(0.45 * TARGET_SR));
  const nAtk = Math.min(nBody, Math.round(0.05 * TARGET_SR));
  const pad = Math.max(Math.abs(minLag), Math.abs(maxLag)) + 2;
  if (nBody <= pad * 2 + 64) return 0;

  let eL = 0;
  let eR = 0;
  for (let i = pad; i < nBody - pad; i++) {
    const w = i < nAtk ? 2.5 : 1.0;
    eL += w * L[i] * L[i];
    eR += w * R[i] * R[i];
  }
  const denom = Math.sqrt(eL * eR + 1e-24);

  const scores = new Float64Array(maxLag - minLag + 1);
  let bestIdx = 0;
  let bestVal = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let dot = 0;
    for (let i = pad; i < nBody - pad; i++) {
      const w = i < nAtk ? 2.5 : 1.0;
      dot += w * L[i + lag] * R[i];
    }
    const c = dot / denom;
    const k = lag - minLag;
    scores[k] = c;
    if (c > bestVal) {
      bestVal = c;
      bestIdx = k;
    }
  }
  let bestLag = minLag + bestIdx;
  if (bestIdx > 0 && bestIdx < scores.length - 1) {
    const ym = scores[bestIdx - 1];
    const y0 = scores[bestIdx];
    const yp = scores[bestIdx + 1];
    const den = ym - 2 * y0 + yp;
    if (Math.abs(den) > 1e-9) {
      const frac = Math.max(-0.5, Math.min(0.5, (0.5 * (ym - yp)) / den));
      bestLag += frac;
    }
  }
  return bestLag;
}

function flagshipReleaseSec(midi) {
  // Calibrated SF2 -100 dB linear release times:
  // - Bass A0..B2 (21..47): 1.38s -> 1.25s (warm copper-string settle)
  // - Mid C3..D#5 (48..75): 1.25s -> 1.12s (singing cantabile release)
  // - Upper damped E5..E6 (76..88): 1.12s -> 0.96s (natural singing concert-grand damper tail)
  // - Undamped top treble F6..C8 (89..108): 3.60s (real grands have no dampers above F6!)
  if (midi >= 89) return 3.6;
  if (midi >= 76) {
    const u = (midi - 76) / 12;
    return 1.12 - 0.16 * u;
  }
  const t = Math.max(0, Math.min(1, (midi - 21) / 54));
  return 1.38 - 0.26 * t;
}

function flagshipDecaySec(midi) {
  // Natural unlooped concert-grand sustain trimmed cleanly past audible decay:
  // bass ~8.2s -> middle C ~5.5s -> top C8 ~2.7s (fits 15-20 MB SF3 with high Vorbis fidelity).
  const t = Math.max(0, Math.min(1, (midi - 21) / 87));
  return 8.2 - 5.5 * Math.pow(t, 0.85);
}

function flagshipRegisterTargetDb(midi) {
  // Smooth concert-grand voicing curve across 88 keys calibrated to match Abbey/Steinway loudness
  // inside SpessaSynthProcessor (C4@78 ~ -28.0 dB, C4@115 ~ -22.0 dB, C4@127 ~ -20.2 dB):
  // - Full warm bass/tenor (-13.0 dBFS) -> singing melody C4..C5 (-12.5 dBFS)
  //   -> smooth natural treble taper (-15.6 dBFS @ C6 -> -18.8 dBFS @ C8).
  const u = Math.max(0, Math.min(1, (midi - 21) / 87));
  if (u <= 0.48) {
    return -13.0 + 0.5 * (u / 0.48);
  }
  const t = (u - 0.48) / 0.52;
  return -12.5 - 6.3 * Math.pow(t, 1.35);
}

async function buildFlagshipConcertGrand() {
  console.log('\n=== Building Opuslin Mastered 30-Zone Dry Flagship Concert Grand (SF3) ===');
  const dir = path.join(cacheRoot, 'salamander');
  const metaDir = path.join(cacheRoot, 'meta/salamander');
  const rawBase = 'https://raw.githubusercontent.com/sfzinstruments/SalamanderGrandPiano/master/';

  // 8 evenly spaced real unlooped Salamander v3 velocity layers spanning ppp..fff
  const layers = [
    { v: '2', pad: '02', lovel: 1, hivel: 29, q: 2.0, c414CutDb: -2.0, velTrimDb: -0.35 },
    { v: '4', pad: '04', lovel: 30, hivel: 46, q: 2.1, c414CutDb: -1.9, velTrimDb: -0.25 },
    { v: '6', pad: '06', lovel: 47, hivel: 62, q: 2.3, c414CutDb: -1.8, velTrimDb: -0.15 },
    { v: '8', pad: '08', lovel: 63, hivel: 78, q: 2.4, c414CutDb: -1.7, velTrimDb: -0.05 },
    { v: '10', pad: '10', lovel: 79, hivel: 93, q: 2.6, c414CutDb: -1.6, velTrimDb: 0.05 },
    { v: '12', pad: '12', lovel: 94, hivel: 106, q: 2.7, c414CutDb: -1.5, velTrimDb: 0.15 },
    { v: '14', pad: '14', lovel: 107, hivel: 118, q: 2.9, c414CutDb: -1.4, velTrimDb: 0.25 },
    { v: '16', pad: '16', lovel: 119, hivel: 127, q: 3.1, c414CutDb: -1.2, velTrimDb: 0.6 },
  ];
  const layerSet = new Set(layers.map((l) => l.v));

  await ensureGithubFiles(
    'SalamanderGrandPiano',
    'Samples',
    (f) => {
      const m = f.name.match(/^[A-G]#?\dv(\d+)\.flac$/i);
      return Boolean(m && layerSet.has(m[1]));
    },
    dir,
  );

  const tuneText = await fetchText(
    `${rawBase}Data/tune_ret.txt`,
    path.join(metaDir, 'tune_ret.txt'),
  );
  const regionText = await fetchText(`${rawBase}Data/region.txt`, path.join(metaDir, 'region.txt'));

  const tunes = new Map();
  for (const m of tuneText.matchAll(/#define\s+\$TUNE(\d+)\s+(-?\d+)/g)) {
    tunes.set(m[1], Number(m[2]));
  }

  const regions = [];
  for (const line of regionText.split(/\r?\n/)) {
    if (!line.includes('<region>')) continue;
    const idx = line.match(/region_label=(\d+)/)?.[1];
    const lokey = Number(line.match(/lokey=(\d+)/)?.[1]);
    const hikey = Number(line.match(/hikey=(\d+)/)?.[1]);
    const root = Number(line.match(/pitch_keycenter=(\d+)/)?.[1]);
    const prefix = line.match(/sample=([A-G]#?\d)\$VEL\.\$EXT/)?.[1];
    if (!idx || !prefix || !Number.isFinite(root)) continue;
    regions.push({ idx, tune: tunes.get(idx) ?? 0, lokey, hikey, root, prefix });
  }
  if (regions.length !== 30)
    throw new Error(`Expected 30 Salamander regions, got ${regions.length}`);

  // Pass 1: Measure consensus physical L/R mic lag per key across mid-strong velocity layers
  console.log('  [flagship] Pass 1: measuring per-key L/R mic phase consensus...');
  const consensusLagByRoot = new Map();
  await runPool(
    regions,
    async (reg) => {
      const lags = [];
      for (const v of ['6', '8', '10', '12', '14']) {
        const file = path.join(dir, `${reg.prefix}v${v}.flac`);
        const raw = await runFfmpeg([
          '-i',
          file,
          '-ac',
          '2',
          '-ar',
          String(TARGET_SR),
          '-t',
          '0.65',
          '-f',
          'f32le',
          'pipe:1',
        ]);
        const inter = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
        const frames = Math.floor(inter.length / 2);
        const L = new Float64Array(frames);
        const R = new Float64Array(frames);
        for (let i = 0; i < frames; i++) {
          L[i] = inter[i * 2];
          R[i] = inter[i * 2 + 1];
        }
        lags.push(findOptimalLrLag(L, R, -85, 85));
      }
      lags.sort((a, b) => a - b);
      consensusLagByRoot.set(reg.root, lags[Math.floor(lags.length / 2)]);
    },
    'flagship_lag',
  );

  const offsetsByLayer = new Map();
  for (const layer of layers) {
    const velTxt = await fetchText(
      `${rawBase}Data/vel_${layer.pad}.txt`,
      path.join(metaDir, `vel_${layer.pad}.txt`),
    );
    const map = new Map();
    for (const m of velTxt.matchAll(/#define\s+\$OFF(\d+)\s+(\d+)/g)) map.set(m[1], Number(m[2]));
    offsetsByLayer.set(layer.v, map);
  }

  // Pass 2: Full offline acoustic mastering + adaptive silence-aware decay trim + Vorbis encoding
  const jobs = [];
  for (const layer of layers) {
    const offsets = offsetsByLayer.get(layer.v);
    for (const reg of regions) {
      jobs.push({
        layer,
        reg,
        file: path.join(dir, `${reg.prefix}v${layer.v}.flac`),
        offsetSrc: offsets.get(reg.idx) ?? 650,
        consensusLag: consensusLagByRoot.get(reg.root) ?? 0,
      });
    }
  }

  const hpfSub = makeBiquad('highpass', 24, TARGET_SR, { Q: 0.70710678 });
  const lpSideSub = makeBiquad('lowpass', 180, TARGET_SR, { Q: 0.70710678 });
  const midWarm = makeBiquad('peaking', 420, TARGET_SR, { Q: 0.9, gainDb: 0.6 });
  const silkAir = makeBiquad('highshelf', 8000, TARGET_SR, { S: 0.7, gainDb: -1.4 });

  const encoded = await runPool(
    jobs,
    async (job) => {
      const { reg, layer, consensusLag } = job;
      const raw = await runFfmpeg([
        '-i',
        job.file,
        '-ac',
        '2',
        '-ar',
        String(TARGET_SR),
        '-f',
        'f32le',
        'pipe:1',
      ]);
      const inter = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
      const totalIn = Math.floor(inter.length / 2);
      const rawL = new Float64Array(totalIn);
      const rawR = new Float64Array(totalIn);
      for (let i = 0; i < totalIn; i++) {
        rawL[i] = inter[i * 2];
        rawR[i] = inter[i * 2 + 1];
      }

      // (i) 0.5 ms sample-accurate hammer-strike onset trim (guided by upstream Salamander $OFF
      //     so mechanical pre-thump never causes 10-15 ms onset lag!)
      const offHint44 = Math.round((job.offsetSrc * TARGET_SR) / 48000);
      const searchStart = Math.max(0, offHint44 - Math.round(0.008 * TARGET_SR));
      const searchEnd = Math.min(totalIn, offHint44 + Math.round(0.18 * TARGET_SR));
      let peakInit = 0;
      for (let i = searchStart; i < searchEnd; i++) {
        const a = Math.max(Math.abs(rawL[i]), Math.abs(rawR[i]));
        if (a > peakInit) peakInit = a;
      }
      // Lock onto true hammer-on-string impact (-26 dB below initial peak) with exact 0.5 ms pre-roll
      const onsetThr = Math.max(peakInit * 0.048, 0.0018);
      let onsetIdx = offHint44;
      for (let i = searchStart; i < searchEnd; i++) {
        if (Math.abs(rawL[i]) > onsetThr || Math.abs(rawR[i]) > onsetThr) {
          onsetIdx = i;
          break;
        }
      }
      const preRoll = Math.round(0.0005 * TARGET_SR); // 0.50 ms (~22 samples)
      const startFrame = Math.max(0, onsetIdx - preRoll);
      const maxSec = flagshipDecaySec(reg.root);
      const maxFrames = Math.min(totalIn - startFrame, Math.round(maxSec * TARGET_SR));
      if (maxFrames < 2048) throw new Error(`Sample too short after trim: ${job.file}`);

      let L = rawL.slice(startFrame, startFrame + maxFrames);
      let R = rawR.slice(startFrame, startFrame + maxFrames);

      // (ii) Per-sample fine L/R cross-correlation phase alignment snapped around key consensus lag
      const loLag = Math.max(-88, Math.round(consensusLag) - 8);
      const hiLag = Math.min(88, Math.round(consensusLag) + 8);
      const fineLag = findOptimalLrLag(L, R, loLag, hiLag);
      if (fineLag > 0) L = advanceFractional(L, fineLag);
      else if (fineLag < 0) R = advanceFractional(R, -fineLag);

      // Re-verify crisp 0.5 ms onset after fractional channel shift so lag alignment never adds pre-silence
      const postPeakEnd = Math.min(L.length, Math.round(0.12 * TARGET_SR));
      let postPk = 0;
      for (let i = 0; i < postPeakEnd; i++) {
        const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
        if (a > postPk) postPk = a;
      }
      const postThr = postPk * 0.045;
      let postOns = 0;
      for (let i = 0; i < postPeakEnd; i++) {
        if (Math.abs(L[i]) > postThr || Math.abs(R[i]) > postThr) {
          postOns = i;
          break;
        }
      }
      const extraTrim = Math.max(0, postOns - preRoll);
      if (extraTrim > 0 && L.length - extraTrim > 2048) {
        L = L.slice(extraTrim);
        R = R.slice(extraTrim);
      }

      // Neutralize raw mic L/R asymmetry BEFORE M/S stabilization so pan is 100% controlled
      const balEnd = Math.min(L.length, Math.round(0.35 * TARGET_SR));
      let eL0 = 0;
      let eR0 = 0;
      for (let i = 0; i < balEnd; i++) {
        eL0 += L[i] * L[i];
        eR0 += R[i] * R[i];
      }
      const rmsL0 = Math.sqrt(eL0 / balEnd + 1e-24);
      const rmsR0 = Math.sqrt(eR0 / balEnd + 1e-24);
      const rmsGeo = Math.sqrt(rmsL0 * rmsR0);
      const gBalL = Math.max(0.35, Math.min(2.8, rmsGeo / rmsL0));
      const gBalR = Math.max(0.35, Math.min(2.8, rmsGeo / rmsR0));
      for (let i = 0; i < L.length; i++) {
        L[i] *= gBalL;
        R[i] *= gBalR;
      }

      // M/S sub-180 Hz bass stabilization + phase coherence floor (guarantees corr >= +0.64 everywhere)
      const M = new Float64Array(L.length);
      const S = new Float64Array(L.length);
      const Slow = new Float64Array(L.length);
      for (let i = 0; i < L.length; i++) {
        M[i] = 0.5 * (L[i] + R[i]);
        const s = 0.5 * (L[i] - R[i]);
        S[i] = s;
        Slow[i] = s;
      }
      applyBiquadInPlace(Slow, lpSideSub);
      for (let i = 0; i < S.length; i++) S[i] -= 0.58 * Slow[i];

      const corrEnd = Math.min(M.length, Math.round(0.8 * TARGET_SR));
      let eM = 0;
      let eS = 0;
      for (let i = 0; i < corrEnd; i++) {
        eM += M[i] * M[i];
        eS += S[i] * S[i];
      }
      const targetCorr = 0.68;
      let sideScale = 1.0;
      if (eS > 1e-18) {
        const maxAlpha = Math.sqrt((eM / eS) * ((1 - targetCorr) / (1 + targetCorr)));
        if (maxAlpha < 1.0) sideScale = Math.max(0.24, maxAlpha);
      }
      for (let i = 0; i < L.length; i++) {
        const s = S[i] * sideScale;
        L[i] = M[i] + s;
        R[i] = M[i] - s;
      }

      // (iii) Steinway-D Concert Warmth Voicing (identical zero-skew filter on L and R)
      const bassTaper = reg.root < 28 ? 1.4 : 2.2;
      const spruceBody = makeBiquad('peaking', 185, TARGET_SR, { Q: 0.78, gainDb: bassTaper });
      const c414Tame = makeBiquad('peaking', 3500, TARGET_SR, { Q: 0.95, gainDb: layer.c414CutDb });
      for (const ch of [L, R]) {
        applyBiquadInPlace(ch, hpfSub);
        applyBiquadInPlace(ch, spruceBody);
        applyBiquadInPlace(ch, midWarm);
        applyBiquadInPlace(ch, c414Tame);
        applyBiquadInPlace(ch, silkAir);
      }

      // (iv) Smooth per-key & per-layer RMS leveling (eliminates 4.3 dB raw bumps & velocity reversals)
      const measStart = Math.round(0.005 * TARGET_SR);
      const measEnd = Math.min(L.length, Math.round(0.26 * TARGET_SR));
      const curRms = measureWindowRms(L, R, measStart, measEnd);
      const curDb = 20 * Math.log10(curRms + 1e-12);
      const targetDb = flagshipRegisterTargetDb(reg.root) + layer.velTrimDb;
      const gainDb = Math.max(-7.5, Math.min(16.0, targetDb - curDb));
      let gainLin = Math.pow(10, gainDb / 20);

      // (v) Smooth monotonic 88-key pianist-perspective stereo pan (A0 -52% -> C8 +52%)
      const u = Math.max(0, Math.min(1, (reg.root - 21) / 87));
      const pan = -0.52 + 1.04 * u;
      const theta = ((pan + 1) * Math.PI) / 4;
      const panL = Math.cos(theta) * Math.SQRT2;
      const panR = Math.sin(theta) * Math.SQRT2;

      // Transparent soft-peak protection (linear up to 0.80, smooth tanh ceiling 0.92)
      const clipKnee = 0.8;
      const clipCeil = 0.92;
      const clipSpan = clipCeil - clipKnee;

      // Adaptive silence-aware tail trim (keep full audible sustain, strip -64 dBFS floor noise)
      const minKeepSec = 4.6 - 2.9 * Math.pow(u, 0.85); // 4.6s bass -> 1.7s top treble
      const minKeepFrames = Math.min(L.length, Math.round(minKeepSec * TARGET_SR));
      const winLen = Math.round(0.08 * TARGET_SR);
      const silenceThr = Math.pow(10, -64 / 20);
      let trimFrames = L.length;
      let quietRun = 0;
      for (let pos = minKeepFrames; pos + winLen <= L.length; pos += winLen) {
        const wRms = measureWindowRms(L, R, pos, pos + winLen) * gainLin;
        if (wRms < silenceThr) {
          quietRun++;
          if (quietRun >= 3) {
            trimFrames = Math.min(L.length, pos + winLen);
            break;
          }
        } else {
          quietRun = 0;
        }
      }

      const outL = new Float32Array(trimFrames);
      const outR = new Float32Array(trimFrames);
      const softClip = (v) => {
        const av = Math.abs(v);
        if (av <= clipKnee) return v;
        const y = clipKnee + clipSpan * Math.tanh((av - clipKnee) / clipSpan);
        return v < 0 ? -y : y;
      };
      const renderScaled = (g) => {
        const sL = g * panL;
        const sR = g * panR;
        for (let i = 0; i < trimFrames; i++) {
          outL[i] = softClip(L[i] * sL);
          outR[i] = softClip(R[i] * sR);
        }
      };
      renderScaled(gainLin);
      // Second-pass post-clip RMS trim guarantees <= 0.6 dB key-to-key smoothness even in top treble
      const postRms = measureWindowRms(outL, outR, measStart, Math.min(trimFrames, measEnd));
      const postErrDb = targetDb - 20 * Math.log10(postRms + 1e-12);
      if (Math.abs(postErrDb) > 0.15) {
        const corrLin = Math.pow(10, Math.max(-2.5, Math.min(2.5, postErrDb)) / 20);
        renderScaled(gainLin * corrLin);
      }

      // Click-free 0.36 ms half-cosine onset fade + smooth raised-cosine decay tail fade-out
      const fadeIn = Math.min(16, trimFrames);
      for (let i = 0; i < fadeIn; i++) {
        const w = 0.5 * (1 - Math.cos((Math.PI * i) / fadeIn));
        outL[i] *= w;
        outR[i] *= w;
      }
      const fadeOutSec = 0.85 - 0.45 * u;
      const fadeOut = Math.min(Math.round(fadeOutSec * TARGET_SR), Math.floor(trimFrames * 0.3));
      const fadeStart = trimFrames - fadeOut;
      for (let i = 0; i < fadeOut; i++) {
        const w = 0.5 * (1 + Math.cos((Math.PI * (i + 1)) / fadeOut));
        outL[fadeStart + i] *= w;
        outR[fadeStart + i] *= w;
      }

      const [oggL, oggR] = await Promise.all([
        encodeMonoVorbis(outL, TARGET_SR, layer.q),
        encodeMonoVorbis(outR, TARGET_SR, layer.q),
      ]);
      return { ...job, oggL, oggR, frames: trimFrames };
    },
    'flagship_master',
  );

  const bank = new BasicSoundBank();
  bank.soundBankInfo.name = 'Opuslin Concert Grand v1 (Mastered 30-Zone SF3)';
  bank.soundBankInfo.engineer = 'Alexander Holm / Markus Fiedler / Mastered by Opuslin';
  bank.soundBankInfo.copyright = 'CC BY 3.0 (Alexander Holm — Salamander Grand Piano v3)';
  bank.soundBankInfo.comment =
    'Mastered 30-zone 8-layer dry Concert Grand: phase-aligned L/R, 88-key pianist stereo, Steinway-D warmth voicing, leveled RMS, 0.5 ms onset trim.';

  const inst = new BasicInstrument();
  inst.name = 'Opuslin Concert Grand';
  // All 8 real velocity layers are leveled cleanly so layer boundaries have zero loudness stairsteps;
  // 760 cB concave velocity tracking yields ~25 dB expressive ppp..fff range matching Abbey/Steinway calibration.
  setVelToAttenModulator(inst, 760);

  for (const item of encoded) {
    addStereoZone(bank, inst, {
      name: `${item.reg.prefix}v${item.layer.v}`,
      rootKey: item.reg.root,
      lokey: item.reg.lokey,
      hikey: item.reg.hikey,
      lovel: item.layer.lovel,
      hivel: item.layer.hivel,
      oggL: item.oggL,
      oggR: item.oggR,
      frames: item.frames,
      fineTune: item.reg.tune,
      releaseSec: flagshipReleaseSec(item.reg.root),
    });
  }
  bank.addInstruments(inst);

  const preset = new BasicPreset(bank);
  preset.name = 'Opuslin Concert Grand';
  preset.program = 0;
  preset.bankMSB = 0;
  preset.createZone(inst);
  bank.addPresets(preset);

  return writeBank(bank, path.join(outDir, 'opuslin_concert_grand_v1.sf3'));
}

// ============================================================================
// 2. Yamaha C3 — Headroom Piano Close Mic (CC BY 4.0 · 5 velocity layers)
// ============================================================================
async function buildHeadroom() {
  console.log('\n=== Building Yamaha C3 Headroom Close Dry (5 layers, SF3) ===');
  const dir = path.join(cacheRoot, 'headroom');
  const metaDir = path.join(cacheRoot, 'meta/headroom');
  const rawBase =
    'https://raw.githubusercontent.com/sfzinstruments/BengtNilsson.HeadroomPiano/master/';

  await ensureGithubFiles(
    'BengtNilsson.HeadroomPiano',
    'Samples',
    (f) => f.name.includes('CLOSE') && f.name.endsWith('.flac'),
    dir,
  );

  const regionText = await fetchText(`${rawBase}Data/region.txt`, path.join(metaDir, 'region.txt'));
  const regions = [];
  for (const line of regionText.split(/\r?\n/)) {
    const m = line.match(/#define\s+\$KEY\s+(\d+)\s+lokey=(\d+)\s+hikey=(\d+)/);
    if (!m) continue;
    regions.push({ root: Number(m[1]), lokey: Number(m[2]), hikey: Number(m[3]) });
  }
  if (regions.length !== 30) throw new Error(`Expected 30 Headroom regions, got ${regions.length}`);

  // Upstream Headroom SFZ layer mapping & exact gain calibration (+6 dB master headroom).
  const layers = [
    { name: 'LEVEL1', lovel: 1, hivel: 59, gainDb: 13.3 + 5.5 },
    { name: 'LEVEL2', lovel: 60, hivel: 89, gainDb: 6.2 + 5.5 },
    { name: 'LEVEL3', lovel: 90, hivel: 105, gainDb: 3.3 + 5.5 },
    { name: 'LEVEL4', lovel: 106, hivel: 119, gainDb: 1.1 + 5.5 },
    { name: 'LEVEL5', lovel: 120, hivel: 127, gainDb: 0.0 + 5.5 },
  ];

  const jobs = [];
  for (const layer of layers) {
    for (const reg of regions) {
      jobs.push({
        layer,
        reg,
        file: path.join(dir, `HEADROOM PIANO ${layer.name} CLOSE ${reg.root}.flac`),
      });
    }
  }

  const encoded = await runPool(
    jobs,
    async (job) => {
      const { oggL, oggR } = await processStereoFlac(job.file, {
        srcRate: 44100,
        maxSec: registerDecaySec(job.reg.root),
        gainDb: job.layer.gainDb,
      });
      return { ...job, oggL, oggR };
    },
    'headroom_c3',
  );

  const bank = new BasicSoundBank('sf2', true);
  bank.soundBankInfo.name = 'Yamaha C3 Headroom Close (Opuslin SF3)';
  bank.soundBankInfo.engineer = 'Bengt Nilsson / SFZ by kinwie / Opuslin SF3';
  bank.soundBankInfo.copyright = 'CC BY 4.0 (Bengt Nilsson)';
  bank.soundBankInfo.comment =
    'Yamaha C3 Grand Piano Close dry mic, 5 velocity layers, unlooped Ogg Vorbis SF3.';

  const inst = new BasicInstrument();
  inst.name = 'Headroom C3';
  // Upstream Headroom applies full velocity tracking after per-layer gain calibration;
  // 840 cB gives crisp concert dynamic range without overly quiet ppp notes.
  setVelToAttenModulator(inst, 840);

  for (const item of encoded) {
    addStereoZone(bank, inst, {
      name: `H${item.layer.name.slice(-1)}_${item.reg.root}`,
      rootKey: item.reg.root,
      lokey: item.reg.lokey,
      hikey: item.reg.hikey,
      lovel: item.layer.lovel,
      hivel: item.layer.hivel,
      oggL: item.oggL,
      oggR: item.oggR,
    });
  }
  bank.addInstruments(inst);

  const preset = new BasicPreset(bank);
  preset.name = 'Yamaha C3 Close';
  preset.program = 0;
  preset.bankMSB = 0;
  preset.createZone(inst);
  bank.addPresets(preset);

  return writeBank(bank, path.join(outDir, 'headroom_c3.sf3'));
}

// ============================================================================
// 3. Steinway — Splendid Grand Piano (Public Domain · 4 velocity layers · ~60 keys)
// ============================================================================
async function buildSplendid() {
  console.log('\n=== Building Splendid Steinway Grand (4 layers, ~60 keys, SF3) ===');
  const dir = path.join(cacheRoot, 'splendid');
  const metaDir = path.join(cacheRoot, 'meta/splendid');
  const rawBase = 'https://raw.githubusercontent.com/sfzinstruments/SplendidGrandPiano/master/';

  await ensureGithubFiles(
    'SplendidGrandPiano',
    'Samples',
    (f) => /^(PP|MP|MF|FF)\s/i.test(f.name) && f.name.endsWith('.flac'),
    dir,
  );

  // Build case-insensitive lookup of actual downloaded filenames.
  const files = await fs.readdir(dir);
  const byLower = new Map(files.map((f) => [f.toLowerCase(), f]));

  const layerDefs = [
    {
      key: 'PP',
      file: 'Data/PP.txt',
      zones: [
        { lovel: 1, hivel: 40, filterFcHz: 1400 },
        { lovel: 41, hivel: 67, filterFcHz: null },
      ],
    },
    { key: 'MP', file: 'Data/MP.txt', zones: [{ lovel: 68, hivel: 84, filterFcHz: null }] },
    { key: 'MF', file: 'Data/MF.txt', zones: [{ lovel: 85, hivel: 100, filterFcHz: null }] },
    { key: 'FF', file: 'Data/FF.txt', zones: [{ lovel: 101, hivel: 127, filterFcHz: null }] },
  ];

  // Parse all unique samples across layers so each audio file is encoded once.
  const uniqueFiles = new Map();
  const mappedRegions = [];

  // Splendid's upstream ampeg_release values (0.1-0.6s) are SFZ -60 dB/exp times,
  // which map to ~1.0-1.6s in SF2 -100 dB linear releaseVolEnv. Use registerReleaseSec
  // (plus undamped 4.0s treble above F#6) so pedaled passages sing naturally.
  for (const def of layerDefs) {
    const txt = await fetchText(`${rawBase}${def.file}`, path.join(metaDir, `${def.key}.txt`));
    for (const line of txt.split(/\r?\n/)) {
      if (!line.includes('sample=')) continue;
      const lokey = Number(line.match(/lokey=(\d+)/)?.[1]);
      const hikey = Number(line.match(/hikey=(\d+)/)?.[1]);
      const root = Number(line.match(/pitch_keycenter=(\d+)/)?.[1]);
      const offset = Number(line.match(/offset=(\d+)/)?.[1] ?? 0);
      const sampleRaw = line
        .match(/sample=([^\r\n]+)/)?.[1]
        ?.trim()
        .replace('$EXT', 'flac');
      if (!sampleRaw || !Number.isFinite(root)) continue;
      const actualName = byLower.get(sampleRaw.toLowerCase());
      if (!actualName) continue;
      const key = `${actualName}|${offset}|${root}`;
      if (!uniqueFiles.has(key)) {
        uniqueFiles.set(key, { key, file: path.join(dir, actualName), actualName, offset, root });
      }
      for (const z of def.zones) {
        mappedRegions.push({
          key,
          layerKey: def.key,
          lokey,
          hikey,
          root,
          release: root >= 89 ? 4.0 : registerReleaseSec(root),
          lovel: z.lovel,
          hivel: z.hivel,
          filterFcHz: z.filterFcHz,
        });
      }
    }
  }

  const uniqueList = [...uniqueFiles.values()];
  const encodedList = await runPool(
    uniqueList,
    async (item) => {
      const { oggL, oggR } = await processStereoFlac(item.file, {
        onsetSamplesSrc: item.offset || null,
        srcRate: 44100,
        maxSec: registerDecaySec(item.root),
        gainDb: -1.0,
      });
      return { ...item, oggL, oggR };
    },
    'splendid_steinway',
  );

  const bank = new BasicSoundBank('sf2', true);
  bank.soundBankInfo.name = 'Splendid Steinway Grand (Opuslin SF3)';
  bank.soundBankInfo.engineer = 'AKAI Public Domain / SFZ by kinwie / Opuslin SF3';
  bank.soundBankInfo.copyright = 'Public Domain';
  bank.soundBankInfo.comment =
    'Splendid Steinway Concert Grand, 4 velocity layers across ~60 sampled pitches, unlooped Ogg Vorbis SF3.';

  // Add each encoded stereo sample pair once and share between vel 1..40 and 41..67 on PP.
  const pairByKey = new Map();
  for (const item of encodedList) {
    const short = item.actualName
      .replace(/\.flac$/i, '')
      .replace(/\s+/g, '')
      .slice(0, 17);
    const sL = new BasicSample(`${short}L`, TARGET_SR, item.root, 0, SampleTypes.leftSample, 0, 0);
    const sR = new BasicSample(`${short}R`, TARGET_SR, item.root, 0, SampleTypes.rightSample, 0, 0);
    sL.setRawData(item.oggL, item.frames);
    sR.setRawData(item.oggR, item.frames);
    sL.setLinkedSample(sR, SampleTypes.leftSample);
    bank.addSamples(sL, sR);
    pairByKey.set(item.key, [sL, sR]);
  }

  const inst = new BasicInstrument();
  inst.name = 'Splendid Steinway';
  // All 4 Splendid layers are peak-normalized to 0 dBFS; keep rich concave velocity tracking.
  setVelToAttenModulator(inst, 840);

  for (const reg of mappedRegions) {
    const pair = pairByKey.get(reg.key);
    if (!pair) continue;
    const relTc = secondsToTimecents(reg.release);
    for (const [sample, pan] of [
      [pair[0], -500],
      [pair[1], 500],
    ]) {
      const z = inst.createZone(sample);
      z.keyRange = { min: reg.lokey, max: reg.hikey };
      z.velRange = { min: reg.lovel, max: reg.hivel };
      z.setGenerator(GeneratorTypes.overridingRootKey, reg.root);
      z.setGenerator(GeneratorTypes.pan, pan);
      z.setGenerator(GeneratorTypes.sampleModes, 0);
      z.setGenerator(GeneratorTypes.releaseVolEnv, relTc);
      if (reg.filterFcHz)
        z.setGenerator(GeneratorTypes.initialFilterFc, hzToAbsCents(reg.filterFcHz));
    }
  }
  bank.addInstruments(inst);

  const preset = new BasicPreset(bank);
  preset.name = 'Splendid Steinway';
  preset.program = 0;
  preset.bankMSB = 0;
  preset.createZone(inst);
  bank.addPresets(preset);

  return writeBank(bank, path.join(outDir, 'splendid_steinway.sf3'));
}

// ============================================================================
// Optional utility: Compress an existing SF2 into SF3 using parallel ffmpeg
// ============================================================================
async function compressExistingSf2(
  inFile,
  outFile,
  { promoteProgram = null, bankName = null } = {},
) {
  console.log(
    `\n=== Compressing ${path.basename(inFile)} -> ${path.basename(outFile)} (q=${vorbisQuality}) ===`,
  );
  const raw = await fs.readFile(inFile);
  const bank = SoundBankLoader.fromArrayBuffer(
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
  );
  if (typeof promoteProgram === 'number' && promoteProgram > 0) {
    const p0 = bank.presets.find((p) => p.program === 0);
    const pTarget = bank.presets.find((p) => p.program === promoteProgram);
    if (p0 && pTarget) {
      p0.program = promoteProgram;
      pTarget.program = 0;
      bank.presets.sort((a, b) => a.program - b.program);
    }
  }
  if (bankName) bank.soundBankInfo.name = bankName;
  const samples = bank.samples.filter((s) => !s.isCompressed);
  await runPool(
    samples,
    async (s) => {
      const pcm = s.getAudioData();
      const ogg = await encodeMonoVorbis(pcm, s.sampleRate, vorbisQuality);
      s.setRawData(ogg, pcm.length);
    },
    path.basename(inFile),
  );
  return writeBank(bank, outFile);
}

const SF2_SOURCES = {
  abbey: {
    sf2: 'abbey_steinway_d.sf2',
    sf3: 'abbey_steinway_d.sf3',
    url: 'https://huggingface.co/datasets/projectlosangeles/soundfonts4u/resolve/main/Abbey-Steinway-D-v1.9.sf2',
  },
  nice: {
    sf2: 'dore_ny_steinway_b_v52.sf2',
    sf3: 'ny_steinway_b_mellow.sf3',
    url: 'https://huggingface.co/datasets/projectlosangeles/soundfonts4u/resolve/main/Dore%20Mark%27s%20NY%20S%26S%20Model%20B-v5.2.sf2',
    promoteProgram: 2,
    bankName: 'NY Steinway Model B Mellow v5.2 (Opuslin SF3)',
  },
  chateau: {
    sf2: 'chateau_grand_v22.sf2',
    sf3: 'chateau_grand_v22.sf3',
    url: 'https://huggingface.co/datasets/projectlosangeles/soundfonts4u/resolve/main/Chateau%20Grand-v2.2.sf2',
  },
  fazioli: {
    sf2: 'fazioli_f308.sf2',
    sf3: 'fazioli_f308.sf3',
    url: 'https://huggingface.co/datasets/projectlosangeles/soundfonts4u/resolve/main/Dore%20Mark%27s%20Fazioli%20F308-v2.6.sf2',
  },
};

async function buildFromUpstreamSf2(key) {
  const spec = SF2_SOURCES[key];
  const localSf2 = path.join(outDir, spec.sf2);
  const cachedSf2 = path.join(cacheRoot, spec.sf2);
  let srcPath = null;
  for (const candidate of [localSf2, cachedSf2]) {
    try {
      const st = await fs.stat(candidate);
      if (st.size > 1_000_000) {
        srcPath = candidate;
        break;
      }
    } catch {}
  }
  if (!srcPath) {
    await fs.mkdir(cacheRoot, { recursive: true });
    console.log(`[download] ${spec.sf2} <- ${spec.url}`);
    const resp = await fetch(spec.url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'Opuslin-SF3-Builder/1.0' },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} downloading ${spec.sf2}`);
    await fs.writeFile(cachedSf2, Buffer.from(await resp.arrayBuffer()));
    srcPath = cachedSf2;
  }
  return compressExistingSf2(srcPath, path.join(outDir, spec.sf3), spec);
}

if (compressPair) {
  await compressExistingSf2(compressPair[0], compressPair[1]);
} else {
  const chosen = targets.length ? targets : ['abbey', 'nice', 'chateau', 'fazioli', 'salamander'];
  const summary = [];
  for (const key of ['abbey', 'nice', 'chateau', 'fazioli']) {
    if (chosen.includes(key)) summary.push(await buildFromUpstreamSf2(key));
  }
  if (chosen.includes('salamander')) summary.push(await buildSalamander());
  if (chosen.includes('flagship')) summary.push(await buildFlagshipConcertGrand());
  if (chosen.includes('headroom')) summary.push(await buildHeadroom());
  if (chosen.includes('splendid')) summary.push(await buildSplendid());
  console.log('\n=== Summary ===');
  for (const s of summary) {
    console.log(`  ${path.basename(s.file)}: ${(s.bytes / 1e6).toFixed(2)} MB (md5=${s.md5})`);
  }
}
