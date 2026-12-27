/**
 * Builds compressed SoundFont3 (.sf3, Ogg Vorbis) piano banks into public/soundfonts/.
 *
 * Targets:
 *   abbey       -> public/soundfonts/abbey_steinway_d.sf3   (Abbey Steinway D, ~3.8 MB)
 *   nice        -> public/soundfonts/ny_steinway_b_mellow.sf3 (NY Steinway Model B Mellow v5.2, 7 vel layers, ~19.7 MB)
 *   chateau     -> public/soundfonts/chateau_grand_v22.sf3  (Chateau Grand v2.2, ~23.9 MB)
 *   fazioli     -> public/soundfonts/fazioli_f308.sf3       (Fazioli F308, ~28.4 MB)
 *   salamander  -> public/soundfonts/salamander_c5.sf3      (Yamaha C5 Salamander v3, 8 vel layers, ~22.7 MB, CC BY 3.0)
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
    fineTune = 0,
    initialAttenCb = 0,
    releaseSec,
    filterFcHz = null,
  },
) {
  const safe = name.slice(0, 18);
  const sL = new BasicSample(`${safe}L`, TARGET_SR, rootKey, 0, SampleTypes.leftSample, 0, 0);
  const sR = new BasicSample(`${safe}R`, TARGET_SR, rootKey, 0, SampleTypes.rightSample, 0, 0);
  sL.setCompressedData(oggL);
  sR.setCompressedData(oggR);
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
  const ab = bank.writeSF2();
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
    sL.setCompressedData(item.oggL);
    sR.setCompressedData(item.oggR);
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
      s.setCompressedData(ogg);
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
  if (chosen.includes('headroom')) summary.push(await buildHeadroom());
  if (chosen.includes('splendid')) summary.push(await buildSplendid());
  console.log('\n=== Summary ===');
  for (const s of summary) {
    console.log(`  ${path.basename(s.file)}: ${(s.bytes / 1e6).toFixed(2)} MB (md5=${s.md5})`);
  }
}
