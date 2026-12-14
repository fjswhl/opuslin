/**
 * Dedicated Web Worker for Pianora on-device audio transcription
 * (MuScriptor-small Q4_32 & MuScriptor-medium Q4_32).
 *
 * Supports two workflows:
 *  1. `transcribe_file`: High-throughput batched decoding for uploaded audio/video files.
 *  2. `live_start` / `live_chunk` / `live_finish`: Real-time 5-second streaming B=1 decoding
 *     with `prelude_forcing` (tie prologue teacher forcing) across live mic/system chunks.
 *
 * Loads quantized weights through Pianora's `downloadBytes(releaseUrl(...))`
 * pipeline (automatically using 2 MiB SHA-256 verified gzipped packs + Cache API in production
 * and direct local/R2 fetch in development).
 */

import {
  transcriberReleases,
  releaseUrl,
  type TranscriberVariant,
} from '../assetRelease';
import { downloadBytes } from '../download';
import { buildMidiBytes, type TranscribedNote } from './midiWriter';
import {
  buildMT3Vocab,
  forbiddenTokenIds,
  FRAME_RATE,
  instrumentForProgram,
  MT3_FULL_PLUS_GROUP_NAMES,
  OpenNoteTracker,
  programForInstrument,
  tieSectionTokenIds,
  type MT3Vocab,
  type NoteAction,
} from './mt3';
import {
  MAX_SEQ,
  MuScriptorWebGPU,
  type WgpuQ4Meta,
} from './webgpuEngine';
import {
  mergeVocalWithAccompaniment,
  RmvpeVocalExtractor,
  segmentVocalContourToNotes,
  type VocalContour,
} from './vocalMelody';

const SEGMENT_SAMPLES = 16000 * 5; // 80,000 samples (5.0s @ 16kHz)
const MAX_GEN_LEN = 512;
const SILENCE_RMS_THRESHOLD = 0.0012;
const RECOVERY_RMS_THRESHOLD = 0.0035;
const MAX_TIE_OPEN_KEYS = 24; // Keeps promptTokens well inside MAX_PREFILL (560)
const MAX_NO_SHIFT_STREAK = 140;

function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / samples.length);
}

function buildSafeTieTokens(openKeys: Array<[number, number]>): number[] {
  const capped = openKeys.length > MAX_TIE_OPEN_KEYS
    ? openKeys.slice(openKeys.length - MAX_TIE_OPEN_KEYS)
    : openKeys;
  return tieSectionTokenIds(vocab, capped);
}

function isRepetitiveLoop(tokens: number[]): boolean {
  const len = tokens.length;
  if (len < 24) return false;
  for (const period of [1, 2, 3, 4]) {
    const needed = period * 6;
    if (len < needed) continue;
    let same = true;
    for (let i = 0; i < needed - period; i++) {
      if (tokens[len - 1 - i] !== tokens[len - 1 - period - i]) {
        same = false;
        break;
      }
    }
    if (same) return true;
  }
  return false;
}

function countDecodedNoteStarts(
  baseTracker: OpenNoteTracker,
  boundary: { seekTime: number; nextSeekTime: number | null },
  chunkTokens: number[],
): number {
  const probe = baseTracker.clone();
  probe.feedBoundary(boundary);
  let starts = 0;
  for (const tok of chunkTokens) {
    const acts = probe.feedToken(tok);
    for (const a of acts) {
      if (a.kind === 'start' || a.kind === 'drum') starts++;
    }
  }
  return starts;
}

async function decodeSingleChunkTokens(
  gpu: MuScriptorWebGPU,
  chunk80k: Float32Array,
  instGroupIds: number[],
  initTok: number,
  tieTokens: number[],
  forbidden: Set<number>,
  eosId: number,
  isCancelled: () => boolean,
  suppressEarlyEos = false,
): Promise<{ tokens: number[]; generatedCount: number }> {
  const promptTokens = [initTok, ...tieTokens];
  const noEosForbidden = suppressEarlyEos ? new Set([...forbidden, eosId]) : null;
  let eosMasked = false;

  if (noEosForbidden) {
    gpu.setForbiddenMask(noEosForbidden);
    eosMasked = true;
  }

  try {
    const { firstToken, nextPos } = await gpu.prefillChunk(chunk80k, instGroupIds, promptTokens, 0);
    if (isCancelled()) return { tokens: [...tieTokens], generatedCount: 0 };

    const generatedTokens: number[] = [];
    let generatedCount = 1;
    let hitEos = firstToken === eosId;
    let lastTok = firstToken;
    let pos = nextPos;
    let noShiftStreak = 0;

    if (!hitEos) {
      generatedTokens.push(firstToken);
      if (vocab.events[firstToken]?.type !== 'shift') noShiftStreak = 1;
    }

    const seed = new Uint32Array(1);
    while (!isCancelled() && !hitEos && generatedCount < MAX_GEN_LEN && pos < MAX_SEQ - 1) {
      // Release early-EOS suppression once we have forced past the opening 5 tokens
      if (eosMasked && generatedCount >= 5) {
        gpu.setForbiddenMask(forbidden);
        eosMasked = false;
      }
      const maxSteps = eosMasked ? Math.min(4, 5 - generatedCount) : gpu.decodeChain;
      const steps = Math.min(maxSteps, MAX_GEN_LEN - generatedCount, MAX_SEQ - 1 - pos);
      if (steps <= 0) break;

      seed[0] = lastTok;
      const batch = await gpu.decodeBatchChained(seed, pos, steps, 1);
      for (let i = 0; i < batch.length; i++) {
        const tok = batch[i];
        generatedCount++;
        pos++;
        lastTok = tok;
        if (tok === eosId) {
          hitEos = true;
          break;
        }
        const evType = vocab.events[tok]?.type;
        if (evType === 'shift') {
          noShiftStreak = 0;
        } else {
          noShiftStreak++;
          if (noShiftStreak > MAX_NO_SHIFT_STREAK || (noShiftStreak >= 24 && isRepetitiveLoop(generatedTokens))) {
            hitEos = true;
            break;
          }
        }
        generatedTokens.push(tok);
      }
    }

    return { tokens: [...tieTokens, ...generatedTokens], generatedCount };
  } finally {
    if (eosMasked) {
      gpu.setForbiddenMask(forbidden);
    }
  }
}

/**
 * Decode a single 5s chunk with `prelude_forcing` and automatic Zero-Drop recovery:
 * if the audio clearly contains sound (`rms >= RECOVERY_RMS_THRESHOLD`) yet greedy decoding
 * outputs 0 new notes (e.g. premature EOS or stale tie confusion), automatically retries
 * with early-EOS suppression and clean-tie fallback so no musical passage is dropped.
 */
async function decodeChunkReliable(
  gpu: MuScriptorWebGPU,
  chunk80k: Float32Array,
  rms: number,
  chunkIndex: number,
  boundary: { seekTime: number; nextSeekTime: number | null },
  baseTracker: OpenNoteTracker,
  instGroupIds: number[],
  initTok: number,
  forbidden: Set<number>,
  eosId: number,
  isCancelled: () => boolean,
): Promise<{ tokens: number[]; generatedCount: number }> {
  // Compute open keys settled at this chunk boundary (matching official MuScriptor prelude_forcing)
  const settled = baseTracker.clone();
  settled.feedBoundary(boundary);
  const tieTokens = chunkIndex > 0 ? buildSafeTieTokens(settled.openKeys()) : [];

  let best = await decodeSingleChunkTokens(
    gpu,
    chunk80k,
    instGroupIds,
    initTok,
    tieTokens,
    forbidden,
    eosId,
    isCancelled,
    false,
  );
  if (isCancelled()) return best;

  let bestNotes = countDecodedNoteStarts(baseTracker, boundary, best.tokens);
  let totalGenerated = best.generatedCount;

  // Zero-Drop Recovery #1: non-silent chunk produced 0 new notes -> retry with early-EOS masked
  if (rms >= RECOVERY_RMS_THRESHOLD && bestNotes === 0) {
    const forcedTie = tieTokens.length > 0 ? tieTokens : [vocab.tieId];
    const retry1 = await decodeSingleChunkTokens(
      gpu,
      chunk80k,
      instGroupIds,
      initTok,
      forcedTie,
      forbidden,
      eosId,
      isCancelled,
      true,
    );
    totalGenerated += retry1.generatedCount;
    if (!isCancelled()) {
      const n1 = countDecodedNoteStarts(baseTracker, boundary, retry1.tokens);
      if (n1 > bestNotes) {
        best = retry1;
        bestNotes = n1;
      }
    }
  }

  // Zero-Drop Recovery #2: if stale sustained-note ties confused the model, retry with a clean empty tie
  if (!isCancelled() && rms >= RECOVERY_RMS_THRESHOLD && bestNotes === 0 && tieTokens.length > 1) {
    const retry2 = await decodeSingleChunkTokens(
      gpu,
      chunk80k,
      instGroupIds,
      initTok,
      [vocab.tieId],
      forbidden,
      eosId,
      isCancelled,
      true,
    );
    totalGenerated += retry2.generatedCount;
    if (!isCancelled()) {
      const n2 = countDecodedNoteStarts(baseTracker, boundary, retry2.tokens);
      if (n2 > bestNotes) {
        best = retry2;
      }
    }
  }

  return { tokens: best.tokens, generatedCount: totalGenerated };
}

let engine: MuScriptorWebGPU | null = null;
let loadedVariant: TranscriberVariant | null = null;
let loadPromise: Promise<MuScriptorWebGPU> | null = null;
let loadingVariant: TranscriberVariant | null = null;
let vocalExtractor: RmvpeVocalExtractor | null = null;
let vocalLoadPromise: Promise<RmvpeVocalExtractor | null> | null = null;
const vocab: MT3Vocab = buildMT3Vocab();
let activeJobId = 0;

function variantLabel(variant: TranscriberVariant): string {
  return variant === 'medium' ? 'MuScriptor-medium Q4' : 'MuScriptor-small Q4';
}

function singleInstrumentProgram(instruments: string[]): number | null {
  if (instruments.length === 1 && instruments[0] !== 'drums') {
    return programForInstrument(instruments[0]);
  }
  return null;
}

function normalizeVariant(v: unknown): TranscriberVariant {
  return v === 'medium' ? 'medium' : 'small';
}

function post(msg: unknown, transfer?: Transferable[]) {
  (self as unknown as Worker).postMessage(msg, transfer ?? []);
}

async function ensureLoaded(variant: TranscriberVariant): Promise<MuScriptorWebGPU> {
  if (engine && loadedVariant === variant) return engine;
  if (loadPromise && loadingVariant === variant) return loadPromise;

  if (loadPromise && loadingVariant !== variant) {
    await loadPromise.catch(() => {});
  }

  if (engine && loadedVariant !== variant) {
    engine.destroy();
    engine = null;
    loadedVariant = null;
  }

  loadingVariant = variant;
  const label = variantLabel(variant);
  loadPromise = (async () => {
    try {
      post({
        type: 'model_status',
        variant,
        phase: 'loading',
        progress: 0.02,
        message: `正在加载 ${label} 模型配置…`,
      });
      const release = transcriberReleases[variant];
      const metaMod = await release.meta();
      const meta = (metaMod.default ?? metaMod) as WgpuQ4Meta;

      const url = releaseUrl(release.model);
      let weightsBytes: Uint8Array<ArrayBuffer> | null = await downloadBytes(url, (loaded, total) => {
        const frac = total > 0 ? loaded / total : 0;
        post({
          type: 'model_status',
          variant,
          phase: 'loading',
          progress: 0.05 + frac * 0.85,
          loadedMb: Number((loaded / 1048576).toFixed(1)),
          totalMb: Number((total / 1048576).toFixed(1)),
          message: `正在加载 ${label} (${(loaded / 1048576).toFixed(1)} / ${(total / 1048576).toFixed(1)} MB)…`,
        });
      });

      post({
        type: 'model_status',
        variant,
        phase: 'loading',
        progress: 0.93,
        message: `正在初始化 ${label} WebGPU 引擎…`,
      });

      const weightsBuf =
        weightsBytes.byteOffset === 0 && weightsBytes.byteLength === weightsBytes.buffer.byteLength
          ? weightsBytes.buffer
          : weightsBytes.slice().buffer;
      let createdRef: MuScriptorWebGPU | null = null;
      const created = await MuScriptorWebGPU.create(meta, weightsBuf, {
        onDeviceLost: (reason) => {
          if (engine === createdRef) {
            engine = null;
            loadedVariant = null;
          }
          post({
            type: 'model_status',
            variant,
            phase: 'error',
            progress: 0,
            message: `WebGPU 设备已重置（${reason}），请重试或切换回 Small 模型。`,
          });
        },
      });
      createdRef = created;
      // Release JS heap copy of weights (168 MB for Medium) immediately after GPU upload
      weightsBytes = null;

      engine = created;
      loadedVariant = variant;
      post({
        type: 'model_status',
        variant,
        phase: 'ready',
        progress: 1,
        adapter: created.adapterName,
        maxBatch: created.maxBatch,
        message: `${label} 已就绪 (WebGPU · ${created.adapterName})`,
      });
      return created;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      post({ type: 'model_status', variant, phase: 'error', progress: 0, message: msg });
      throw err;
    } finally {
      loadPromise = null;
      loadingVariant = null;
    }
  })();

  return loadPromise;
}

async function ensureVocalLoaded(
  variant: TranscriberVariant,
  gpu: MuScriptorWebGPU,
): Promise<RmvpeVocalExtractor | null> {
  if (vocalExtractor) return vocalExtractor;
  if (vocalLoadPromise) return vocalLoadPromise;

  const label = variantLabel(variant);
  vocalLoadPromise = (async () => {
    try {
      post({
        type: 'model_status',
        variant,
        phase: 'loading',
        progress: 0.02,
        message: '正在加载人声旋律模型 RMVPE-Q4…',
      });
      const created = await RmvpeVocalExtractor.create({
        preferWasm: gpu.isConstrainedGpu,
        onProgress: (loaded, total) => {
          const frac = total > 0 ? loaded / total : 0;
          post({
            type: 'model_status',
            variant,
            phase: 'loading',
            progress: 0.05 + frac * 0.85,
            loadedMb: Number((loaded / 1048576).toFixed(1)),
            totalMb: Number((total / 1048576).toFixed(1)),
            message: `正在加载人声旋律模型 RMVPE-Q4 (${(loaded / 1048576).toFixed(1)} / ${(total / 1048576).toFixed(1)} MB)…`,
          });
        },
      });
      vocalExtractor = created;
      post({
        type: 'model_status',
        variant,
        phase: 'ready',
        progress: 1,
        adapter: gpu.adapterName,
        maxBatch: gpu.maxBatch,
        message: `${label} + RMVPE 人声引擎已就绪 (${gpu.adapterName})`,
      });
      return created;
    } catch (err) {
      console.warn('[transcribe.worker] RMVPE vocal extractor unavailable, continuing with MuScriptor only:', err);
      post({
        type: 'model_status',
        variant,
        phase: 'ready',
        progress: 1,
        adapter: gpu.adapterName,
        maxBatch: gpu.maxBatch,
        message: `${label} 已就绪 (WebGPU · ${gpu.adapterName})`,
      });
      return null;
    } finally {
      vocalLoadPromise = null;
    }
  })();

  return vocalLoadPromise;
}

// ---------------------------------------------------------------------------
// Shared Note Emitter Helper
// ---------------------------------------------------------------------------

interface NoteCollector {
  finishedNotes: TranscribedNote[];
  emitActions: (actions: NoteAction[]) => void;
  emitStaticNotes: (notes: TranscribedNote[]) => void;
}

function createCollector(jobId: number): NoteCollector {
  const openStartMap = new Map<string, { index: number; pitch: number; start: number; instrument: string }>();
  const finishedNotes: TranscribedNote[] = [];
  let nextIndex = 0;

  const emitActions = (actions: NoteAction[]) => {
    const batchOut: Array<
      | { type: 'start'; pitch: number; start: number; index: number; instrument: string }
      | { type: 'end'; end: number; index: number }
    > = [];
    for (const act of actions) {
      if (act.kind === 'drum') {
        const idx = nextIndex++;
        batchOut.push({ type: 'start', pitch: act.pitch, start: act.time, index: idx, instrument: 'drums' });
        batchOut.push({ type: 'end', end: act.time + 0.01, index: idx });
        finishedNotes.push({ instrument: 'drums', pitch: act.pitch, start: act.time, end: act.time + 0.01 });
      } else if (act.kind === 'start') {
        const idx = nextIndex++;
        const inst = instrumentForProgram(act.program);
        openStartMap.set(`${act.program}:${act.pitch}`, { index: idx, pitch: act.pitch, start: act.time, instrument: inst });
        batchOut.push({ type: 'start', pitch: act.pitch, start: act.time, index: idx, instrument: inst });
      } else if (act.kind === 'end') {
        const k = `${act.program}:${act.pitch}`;
        const st = openStartMap.get(k);
        if (!st) continue;
        openStartMap.delete(k);
        batchOut.push({ type: 'end', end: act.time, index: st.index });
        finishedNotes.push({ instrument: st.instrument, pitch: st.pitch, start: st.start, end: act.time });
      }
    }
    if (batchOut.length > 0) {
      post({ type: 'notes', jobId, events: batchOut });
    }
  };

  const emitStaticNotes = (notes: TranscribedNote[]) => {
    if (notes.length === 0) return;
    const batchOut: Array<
      | { type: 'start'; pitch: number; start: number; index: number; instrument: string }
      | { type: 'end'; end: number; index: number }
    > = [];
    for (const n of notes) {
      const idx = nextIndex++;
      batchOut.push({ type: 'start', pitch: n.pitch, start: n.start, index: idx, instrument: n.instrument });
      batchOut.push({ type: 'end', end: n.end, index: idx });
    }
    post({ type: 'notes', jobId, events: batchOut });
  };

  return { finishedNotes, emitActions, emitStaticNotes };
}

// ---------------------------------------------------------------------------
// Workflow 1: Batched B=4 Audio File Transcription
// ---------------------------------------------------------------------------

async function runFileTranscription(
  jobId: number,
  variant: TranscriberVariant,
  pcm16k: Float32Array,
  instruments: string[],
  bpm: number | null,
  timeSigNum: number,
  timeSigDen: number,
  pianoOnly: boolean,
  vocalToPiano: boolean,
): Promise<void> {
  const gpu = await ensureLoaded(variant);
  if (jobId !== activeJobId) return;

  const vocal = vocalToPiano ? await ensureVocalLoaded(variant, gpu) : null;
  if (jobId !== activeJobId) return;

  const numChunks = Math.max(1, Math.ceil(pcm16k.length / SEGMENT_SAMPLES));
  const vocalChunks = vocal ? Math.max(1, Math.ceil(pcm16k.length / (16000 * 10))) : 0;
  const totalProgressUnits = numChunks + vocalChunks;

  const instGroupIds = instruments
    .map((n) => MT3_FULL_PLUS_GROUP_NAMES[n])
    .filter((id) => id !== undefined);
  const forbidden = forbiddenTokenIds(vocab, instruments);
  gpu.setForbiddenMask(forbidden);

  const defaultProgram = singleInstrumentProgram(instruments);
  const decodeTracker = new OpenNoteTracker(vocab, FRAME_RATE, defaultProgram);
  const { finishedNotes, emitActions, emitStaticNotes } = createCollector(jobId);
  const eosId = gpu.meta.eos_token_id;
  const initTok = gpu.meta.initial_token_id;
  const chunkBuf = new Float32Array(SEGMENT_SAMPLES);

  post({ type: 'progress', jobId, completed: 0, total: totalProgressUnits });
  const t0 = performance.now();
  let totalTokens = 0;

  const makeBoundary = (chunkIndex: number) => ({
    seekTime: chunkIndex * 5.0,
    nextSeekTime: chunkIndex + 1 < numChunks ? (chunkIndex + 1) * 5.0 : null,
  });

  // Sequential chunk decoding with teacher-forced tie prologues (`prelude_forcing`)
  // and automatic zero-drop recovery on non-silent chunks: guarantees seamless instrument
  // continuity and prevents sudden 5-second blank segments.
  for (let c = 0; c < numChunks; c++) {
    if (jobId !== activeJobId) return;
    const startSample = c * SEGMENT_SAMPLES;
    const endSample = Math.min(pcm16k.length, startSample + SEGMENT_SAMPLES);
    chunkBuf.fill(0);
    chunkBuf.set(pcm16k.subarray(startSample, endSample), 0);

    const rms = computeRms(chunkBuf);
    const boundary = makeBoundary(c);

    if (rms < SILENCE_RMS_THRESHOLD) {
      emitActions(decodeTracker.feedBoundary(boundary));
      emitActions(decodeTracker.feedToken(vocab.tieId));
      post({ type: 'progress', jobId, completed: c + 1, total: totalProgressUnits });
      continue;
    }

    const { tokens, generatedCount } = await decodeChunkReliable(
      gpu,
      chunkBuf,
      rms,
      c,
      boundary,
      decodeTracker,
      instGroupIds,
      initTok,
      forbidden,
      eosId,
      () => jobId !== activeJobId,
    );
    if (jobId !== activeJobId) return;
    totalTokens += generatedCount;

    emitActions(decodeTracker.feedBoundary(boundary));
    for (const tok of tokens) {
      emitActions(decodeTracker.feedToken(tok));
    }

    post({ type: 'progress', jobId, completed: c + 1, total: totalProgressUnits });
  }

  if (jobId !== activeJobId) return;
  emitActions(decodeTracker.finish());

  let finalNotes = finishedNotes;
  let vocalNoteCount = 0;
  if (vocalToPiano) {
    let vocalNotes: TranscribedNote[] = [];
    if (vocal) {
      const contour = await vocal.extractFullContour(
        pcm16k,
        (done, tot) => {
          post({ type: 'progress', jobId, completed: numChunks + done, total: numChunks + tot });
        },
        () => jobId !== activeJobId,
      );
      if (jobId !== activeJobId) return;
      vocalNotes = segmentVocalContourToNotes(contour, { applyTrackGate: true });
      vocalNoteCount = vocalNotes.length;
      if (vocalNotes.length > 0) {
        emitStaticNotes(vocalNotes);
      }
    }
    finalNotes = mergeVocalWithAccompaniment(finishedNotes, vocalNotes, true);
  }

  const elapsedSec = (performance.now() - t0) / 1000;
  const { bytes, bpm: resolvedBpm, noteCount } = buildMidiBytes(finalNotes, {
    bpm,
    timeSigNum,
    timeSigDen,
    pianoOnly,
    vocalToPiano,
  });

  post(
    {
      type: 'complete',
      jobId,
      variant,
      midiBytes: bytes,
      bpm: resolvedBpm,
      noteCount,
      vocalNoteCount,
      elapsedSec,
      tokens: totalTokens,
      adapter: gpu.adapterName,
    },
    [bytes.buffer],
  );
}

// ---------------------------------------------------------------------------
// Workflow 2: Live Microphone Streaming (B=1 + prelude_forcing per 5s chunk)
// ---------------------------------------------------------------------------

interface LiveSessionState {
  jobId: number;
  variant: TranscriberVariant;
  instGroupIds: number[];
  forbidden: Set<number>;
  bpm: number | null;
  timeSigNum: number;
  timeSigDen: number;
  pianoOnly: boolean;
  vocalToPiano: boolean;
  vocalContours: Array<{ chunkIndex: number; contour: VocalContour }>;
  decodeTracker: OpenNoteTracker;
  collector: NoteCollector;
  queue: Array<{ pcm16k: Float32Array; chunkIndex: number; rms: number }>;
  finishing: boolean;
  processing: boolean;
  processedChunks: number;
  startedAt: number;
  totalTokens: number;
}

let liveSession: LiveSessionState | null = null;

async function drainLiveQueue(): Promise<void> {
  const s = liveSession;
  if (!s || s.processing) return;
  s.processing = true;

  try {
    const gpu = await ensureLoaded(s.variant);
    const eosId = gpu.meta.eos_token_id;
    const initTok = gpu.meta.initial_token_id;

    while (liveSession === s && s.queue.length > 0) {
      const item = s.queue.shift()!;
      const boundary = {
        seekTime: item.chunkIndex * 5.0,
        nextSeekTime: (item.chunkIndex + 1) * 5.0,
      };

      // Skip near-silent chunks to save battery and prevent room-noise hallucinations
      if (item.rms < SILENCE_RMS_THRESHOLD) {
        s.collector.emitActions(s.decodeTracker.feedBoundary(boundary));
        s.collector.emitActions(s.decodeTracker.feedToken(vocab.tieId));
        s.processedChunks++;
        post({
          type: 'live_progress',
          jobId: s.jobId,
          processed: s.processedChunks,
          queued: s.queue.length,
        });
        continue;
      }

      const { tokens, generatedCount } = await decodeChunkReliable(
        gpu,
        item.pcm16k,
        item.rms,
        item.chunkIndex,
        boundary,
        s.decodeTracker,
        s.instGroupIds,
        initTok,
        s.forbidden,
        eosId,
        () => liveSession !== s,
      );
      if (liveSession !== s) return;
      s.totalTokens += generatedCount;

      s.collector.emitActions(s.decodeTracker.feedBoundary(boundary));
      for (const tok of tokens) {
        s.collector.emitActions(s.decodeTracker.feedToken(tok));
      }

      if (s.vocalToPiano && vocalExtractor) {
        try {
          const segContour = await vocalExtractor.extractSegmentContour(item.pcm16k);
          if (liveSession !== s) return;
          s.vocalContours.push({ chunkIndex: item.chunkIndex, contour: segContour });
          const previewVocal = segmentVocalContourToNotes(segContour, {
            timeOffsetSec: item.chunkIndex * 5.0,
            applyTrackGate: false,
          });
          if (previewVocal.length > 0) {
            s.collector.emitStaticNotes(previewVocal);
          }
        } catch {
          // Ignore single-chunk vocal extraction errors during live capture
        }
      }

      s.processedChunks++;
      post({
        type: 'live_progress',
        jobId: s.jobId,
        processed: s.processedChunks,
        queued: s.queue.length,
      });
    }

    if (liveSession === s && s.finishing && s.queue.length === 0) {
      s.collector.emitActions(s.decodeTracker.finish());
      let finalNotes = s.collector.finishedNotes;
      let vocalNoteCount = 0;
      if (s.vocalToPiano) {
        let vocalNotes: TranscribedNote[] = [];
        if (s.vocalContours.length > 0) {
          const maxChunk = s.vocalContours.reduce((mx, c) => Math.max(mx, c.chunkIndex), 0);
          const totalFrames = (maxChunk + 1) * 500 + 2;
          const midiAll = new Float32Array(totalFrames);
          const confAll = new Float32Array(totalFrames);
          for (const { chunkIndex, contour } of s.vocalContours) {
            const base = chunkIndex * 500;
            const len = Math.min(500, contour.midi.length);
            for (let f = 0; f < len && base + f < totalFrames; f++) {
              midiAll[base + f] = contour.midi[f];
              confAll[base + f] = contour.conf[f];
            }
          }
          vocalNotes = segmentVocalContourToNotes(
            { midi: midiAll, conf: confAll },
            { applyTrackGate: true },
          );
          vocalNoteCount = vocalNotes.length;
        }
        finalNotes = mergeVocalWithAccompaniment(s.collector.finishedNotes, vocalNotes, true);
      }

      const elapsedSec = (performance.now() - s.startedAt) / 1000;
      const { bytes, bpm: resolvedBpm, noteCount } = buildMidiBytes(finalNotes, {
        bpm: s.bpm,
        timeSigNum: s.timeSigNum,
        timeSigDen: s.timeSigDen,
        pianoOnly: s.pianoOnly,
        vocalToPiano: s.vocalToPiano,
      });
      const finishedJobId = s.jobId;
      const finishedVariant = s.variant;
      const totalTokens = s.totalTokens;
      liveSession = null;
      post(
        {
          type: 'complete',
          jobId: finishedJobId,
          variant: finishedVariant,
          midiBytes: bytes,
          bpm: resolvedBpm,
          noteCount,
          vocalNoteCount,
          elapsedSec,
          tokens: totalTokens,
          adapter: gpu.adapterName,
        },
        [bytes.buffer],
      );
    }
  } catch (err) {
    if (liveSession === s) {
      const msg = err instanceof Error ? err.message : String(err);
      liveSession = null;
      post({ type: 'error', jobId: s.jobId, message: msg });
    }
  } finally {
    if (liveSession === s) s.processing = false;
  }
}

// ---------------------------------------------------------------------------
// Message Dispatcher
// ---------------------------------------------------------------------------

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data;
  if (msg.type === 'preload') {
    await ensureLoaded(normalizeVariant(msg.variant)).catch(() => {});
  } else if (msg.type === 'abort') {
    activeJobId++;
    liveSession = null;
  } else if (msg.type === 'transcribe_file') {
    liveSession = null;
    const jobId = ++activeJobId;
    const variant = normalizeVariant(msg.variant);
    post({ type: 'accepted', jobId });
    try {
      await runFileTranscription(
        jobId,
        variant,
        msg.pcm16k as Float32Array,
        (msg.instruments as string[]) ?? ['acoustic_piano'],
        (msg.bpm as number | null) ?? null,
        (msg.timeSigNum as number) ?? 4,
        (msg.timeSigDen as number) ?? 4,
        Boolean(msg.pianoOnly ?? true),
        Boolean(msg.vocalToPiano ?? false),
      );
    } catch (err) {
      if (jobId === activeJobId) {
        post({ type: 'error', jobId, message: err instanceof Error ? err.message : String(err) });
      }
    }
  } else if (msg.type === 'live_start') {
    const jobId = ++activeJobId;
    const variant = normalizeVariant(msg.variant);
    const instruments = (msg.instruments as string[]) ?? ['acoustic_piano'];
    const vocalToPiano = Boolean(msg.vocalToPiano ?? false);
    const instGroupIds = instruments
      .map((n) => MT3_FULL_PLUS_GROUP_NAMES[n])
      .filter((id) => id !== undefined);
    try {
      const gpu = await ensureLoaded(variant);
      if (vocalToPiano) {
        await ensureVocalLoaded(variant, gpu);
      }
      const forbidden = forbiddenTokenIds(vocab, instruments);
      gpu.setForbiddenMask(forbidden);
      const defaultProgram = singleInstrumentProgram(instruments);
      liveSession = {
        jobId,
        variant,
        instGroupIds,
        forbidden,
        bpm: (msg.bpm as number | null) ?? null,
        timeSigNum: (msg.timeSigNum as number) ?? 4,
        timeSigDen: (msg.timeSigDen as number) ?? 4,
        pianoOnly: Boolean(msg.pianoOnly ?? true),
        vocalToPiano,
        vocalContours: [],
        decodeTracker: new OpenNoteTracker(vocab, FRAME_RATE, defaultProgram),
        collector: createCollector(jobId),
        queue: [],
        finishing: false,
        processing: false,
        processedChunks: 0,
        startedAt: performance.now(),
        totalTokens: 0,
      };
      post({ type: 'live_ready', jobId });
    } catch (err) {
      post({ type: 'error', jobId, message: err instanceof Error ? err.message : String(err) });
    }
  } else if (msg.type === 'live_chunk') {
    if (!liveSession) return;
    liveSession.queue.push({
      pcm16k: msg.pcm16k as Float32Array,
      chunkIndex: msg.chunkIndex as number,
      rms: msg.rms as number,
    });
    post({
      type: 'live_progress',
      jobId: liveSession.jobId,
      processed: liveSession.processedChunks,
      queued: liveSession.queue.length,
    });
    void drainLiveQueue();
  } else if (msg.type === 'live_finish') {
    if (!liveSession) return;
    liveSession.finishing = true;
    void drainLiveQueue();
  }
};
