/**
 * Dedicated Web Worker for Opuslin's solo-piano transcription pipeline:
 *   Stage 1: Transkun 2.0 (44.1 kHz audio -> expressive MIDI with velocity + CC64/CC67 pedals)
 *   Stage 2: MIDI2ScoreTransformer (performance MIDI -> grand-staff MusicXML 4.0)
 *
 * Uses `onnxruntime-web` with WebGPU acceleration for Transkun (automatic WASM fallback)
 * and Int8 WASM inference for MIDI2ScoreTransformer (~1-3s per full piece).
 */

import type * as Ort from 'onnxruntime-web';
import { pianoTranscriberRelease, releaseUrl } from '../assetRelease';
import { ortWasmPath, packedAsset, unpackAsset } from '../assetPacks';
import { downloadBytes } from '../download';
import { buildMidiBytes, type TranscribedControlChange, type TranscribedNote } from './midiWriter';
import {
  buildTranskunDspTables,
  computeTranskunMelChunk,
  type TranskunDspJson,
  type TranskunDspTables,
} from './transkunDsp';
import {
  buildAttributeInputs,
  decodeChunkEvents,
  TranskunEventMerger,
  viterbiBackwardSlice,
  type TranskunRawEvent,
} from './transkunViterbi';
import {
  decodeM2STLogitsRow,
  detokenizeM2STToMusicXml,
  M2ST_ROW_COLS,
  tokenizeNotesForM2ST,
  type M2STInputNote,
  type M2STMeta,
} from './m2stMusicXml';

type OrtModule = typeof Ort;

const SCORER_SYMBOL_SLICE = 15; // 90 / 15 = 6 slices -> peak scorer buffer <= 28.5 MB (safe for all WebGPU adapters)

let ortMod: OrtModule | null = null;
let dspTables: TranskunDspTables | null = null;
let m2stMeta: M2STMeta | null = null;

let transkunBackbone: Ort.InferenceSession | null = null;
let transkunScorer: Ort.InferenceSession | null = null;
let transkunAttrs: Ort.InferenceSession | null = null;
let m2stEncoder: Ort.InferenceSession | null = null;
let m2stStep: Ort.InferenceSession | null = null;

let transkunBackend: 'WebGPU' | 'WASM' = 'WASM';
let activeAdapterLabel = 'Transkun + M2ST (WASM)';
let loadPromise: Promise<void> | null = null;
let currentJobId = 0;

const workerPost = (msg: unknown, transfer?: Transferable[]) => {
  (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage(
    msg,
    transfer,
  );
};

function postStatus(
  phase: 'idle' | 'loading' | 'ready' | 'error',
  progress: number,
  message: string,
  adapter?: string,
) {
  workerPost({
    type: 'model_status',
    variant: 'piano',
    phase,
    progress,
    message,
    adapter,
  });
}

async function initOrtRuntime(): Promise<OrtModule> {
  if (ortMod) return ortMod;
  const ort = await import('onnxruntime-web');
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = { wasm: new URL(ortWasmPath, location.origin).href };
  const runtimePack = await packedAsset(ortWasmPath);
  if (runtimePack) {
    ort.env.wasm.wasmBinary = await unpackAsset(runtimePack);
  }
  ortMod = ort;
  return ort;
}

async function createSessionWithFallback(
  ort: OrtModule,
  bytes: Uint8Array,
  preferWebGpu: boolean,
): Promise<{ session: Ort.InferenceSession; ep: 'WebGPU' | 'WASM' }> {
  if (preferWebGpu && typeof navigator !== 'undefined' && 'gpu' in navigator && navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        const session = await ort.InferenceSession.create(bytes, {
          executionProviders: ['webgpu'],
        });
        return { session, ep: 'WebGPU' };
      }
    } catch (err) {
      console.warn('[pianora-piano] WebGPU session creation failed, falling back to WASM:', err);
    }
  }
  const session = await ort.InferenceSession.create(bytes, {
    executionProviders: ['wasm'],
  });
  return { session, ep: 'WASM' };
}

async function ensureModelsLoaded(): Promise<void> {
  if (
    transkunBackbone &&
    transkunScorer &&
    transkunAttrs &&
    m2stEncoder &&
    m2stStep &&
    dspTables &&
    m2stMeta
  ) {
    postStatus('ready', 1, '纯钢琴专用引擎已就绪', activeAdapterLabel);
    return;
  }
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      postStatus('loading', 0.01, '正在初始化纯钢琴推理运行时…');
      const [ort, dspMod, metaMod] = await Promise.all([
        initOrtRuntime(),
        pianoTranscriberRelease.transkun.dsp(),
        pianoTranscriberRelease.m2st.meta(),
      ]);
      dspTables = buildTranskunDspTables((dspMod.default ?? dspMod) as unknown as TranskunDspJson);
      m2stMeta = (metaMod.default ?? metaMod) as unknown as M2STMeta;

      const assets = [
        {
          key: 'bb',
          label: 'Transkun 声学主干',
          asset: pianoTranscriberRelease.transkun.backbone,
          weight: 0.46,
        },
        {
          key: 'sc',
          label: 'Transkun 区间解码器',
          asset: pianoTranscriberRelease.transkun.scorer,
          weight: 0.02,
        },
        {
          key: 'at',
          label: 'Transkun 力度/踏板头',
          asset: pianoTranscriberRelease.transkun.attrs,
          weight: 0.04,
        },
        {
          key: 'me',
          label: 'M2ST 打谱编码器',
          asset: pianoTranscriberRelease.m2st.encoder,
          weight: 0.24,
        },
        {
          key: 'ms',
          label: 'M2ST 打谱解码器',
          asset: pianoTranscriberRelease.m2st.step,
          weight: 0.24,
        },
      ] as const;

      const buffers: Record<string, Uint8Array> = {};
      let baseProgress = 0.02;
      const dlSpan = 0.84;

      for (const item of assets) {
        const url = releaseUrl(item.asset);
        const bytes = await downloadBytes(url, (loaded, total) => {
          const frac = total > 0 ? Math.min(1, loaded / total) : 0;
          const pct = baseProgress + dlSpan * item.weight * frac;
          postStatus(
            'loading',
            pct,
            `加载 ${item.label} · ${(loaded / 1e6).toFixed(1)} / ${(Math.max(loaded, total) / 1e6).toFixed(1)} MB`,
          );
        });
        buffers[item.key] = bytes;
        baseProgress += dlSpan * item.weight;
      }

      postStatus('loading', 0.88, '正在编译纯钢琴识别模型 (Transkun)…');
      const bbRes = await createSessionWithFallback(ort, buffers.bb, true);
      transkunBackbone = bbRes.session;
      transkunBackend = bbRes.ep;

      const scRes = await createSessionWithFallback(ort, buffers.sc, bbRes.ep === 'WebGPU');
      transkunScorer = scRes.session;

      const atRes = await createSessionWithFallback(ort, buffers.at, false);
      transkunAttrs = atRes.session;

      postStatus('loading', 0.94, '正在编译 AI 打谱模型 (MIDI2ScoreTransformer)…');
      m2stEncoder = await ort.InferenceSession.create(buffers.me, { executionProviders: ['wasm'] });
      m2stStep = await ort.InferenceSession.create(buffers.ms, { executionProviders: ['wasm'] });

      // Release cached wasm binary reference after sessions are constructed
      ort.env.wasm.wasmBinary = undefined;
      activeAdapterLabel = `Transkun (${transkunBackend}) + M2ST (WASM)`;
      postStatus('ready', 1, '纯钢琴专用引擎已就绪', activeAdapterLabel);
    } catch (err) {
      loadPromise = null;
      const msg = err instanceof Error ? err.message : String(err);
      postStatus('error', 0, msg);
      throw err;
    }
  })();

  return loadPromise;
}

/** Run Transkun on a single padded 16-second 44.1 kHz slice. */
async function runTranskunChunk(
  slice44k: Float32Array,
  forcedStartPos: number[],
  lastFrameIdx: number,
): Promise<{ events: TranskunRawEvent[]; lastP: number[] }> {
  const ort = ortMod!;
  const dsp = dspTables!;
  const mel = computeTranskunMelChunk(slice44k, dsp);
  const T = dsp.nFrames;
  const nSym = dsp.targetMidiPitch.length;

  const melTensor = new ort.Tensor('float32', mel, [1, T, dsp.nMels, dsp.nChannels]);
  let bbOut: Ort.InferenceSession.OnnxValueMapType;
  try {
    bbOut = await transkunBackbone!.run({ mel: melTensor });
  } finally {
    melTensor.dispose();
  }
  const ctxTensor = bbOut.ctx;
  const ctxData = new Float32Array(ctxTensor.data as Float32Array);
  const D = ctxTensor.dims[2];
  ctxTensor.dispose();

  // Score + Semi-CRF backward Viterbi in bounded slices of 15 symbols
  const allPaths: Array<Array<[number, number]>> = new Array(nSym);
  const symStride = T * D;

  for (let p0 = 0; p0 < nSym; p0 += SCORER_SYMBOL_SLICE) {
    const pCount = Math.min(SCORER_SYMBOL_SLICE, nSym - p0);
    const sliceBuf = ctxData.subarray(p0 * symStride, (p0 + pCount) * symStride);
    const scIn = new ort.Tensor('float32', sliceBuf, [pCount, T, D]);
    let scOut: Ort.InferenceSession.OnnxValueMapType;
    try {
      scOut = await transkunScorer!.run({ ctx_slice: scIn });
    } finally {
      scIn.dispose();
    }
    const scoreTensor = scOut.score;
    const scoreData = scoreTensor.data as Float32Array;
    const slicePaths = viterbiBackwardSlice(
      scoreData,
      pCount,
      T,
      forcedStartPos.slice(p0, p0 + pCount),
    );
    scoreTensor.dispose();
    for (let k = 0; k < pCount; k++) {
      allPaths[p0 + k] = slicePaths[k];
    }
  }

  const { attrInput, count } = buildAttributeInputs(ctxData, T, D, allPaths);
  if (count === 0) {
    return { events: [], lastP: new Array(nSym).fill(0) };
  }

  const atIn = new ort.Tensor('float32', attrInput, [count, 3 * D]);
  let atOut: Ort.InferenceSession.OnnxValueMapType;
  try {
    atOut = await transkunAttrs!.run({ attr_input: atIn });
  } finally {
    atIn.dispose();
  }
  const velData = new Float32Array(atOut.velocity_logits.data as Float32Array);
  const ofData = new Float32Array(atOut.refined_of.data as Float32Array);
  atOut.velocity_logits.dispose();
  atOut.refined_of.dispose();

  return decodeChunkEvents(
    allPaths,
    dsp.targetMidiPitch,
    velData,
    ofData,
    dsp.hopSize / dsp.fs,
    lastFrameIdx,
  );
}

/** Run MIDI2ScoreTransformer (chunk=512, overlap=64) to engrave performance notes into MusicXML 4.0. */
async function runM2ST(
  notes: M2STInputNote[],
  title: string,
  bpm: number,
  jobId: number,
  onProgress?: (done: number, total: number) => void,
): Promise<string> {
  const ort = ortMod!;
  const meta = m2stMeta!;
  const { tokens, count } = tokenizeNotesForM2ST(notes);
  if (count === 0) {
    return detokenizeM2STToMusicXml(new Int32Array(0), 0, { title, bpm });
  }

  const chunk = meta.chunk;
  const overlap = meta.overlap;
  const numLayers = meta.numLayers;
  const numHeads = meta.numHeads;
  const headDim = meta.headDim;
  const slices = meta.vocabSlices;

  const fullRows = new Int32Array(count * M2ST_ROW_COLS);
  let filled = 0;

  for (let start = 0; start < Math.max(count - overlap, 1); start += chunk - overlap) {
    if (jobId !== currentJobId) throw new Error('aborted');
    const end = Math.min(count, start + chunk);
    const tLen = end - start;
    const chunkEnc = tokens.slice(start * 4, end * 4);

    const encIn = new ort.Tensor('int64', chunkEnc, [1, tLen, 4]);
    let encOut: Ort.InferenceSession.OnnxValueMapType;
    try {
      encOut = await m2stEncoder!.run({ enc_tokens: encIn });
    } finally {
      encIn.dispose();
    }
    const crossKv = encOut.cross_kv;

    // Slot 0 is always a masked dummy slot so self_past never has length 0
    let selfPast: Ort.Tensor = new ort.Tensor(
      'float32',
      new Float32Array(numLayers * 2 * numHeads * 1 * headDim),
      [numLayers * 2, 1, numHeads, 1, headDim],
    );

    const decBuf = new BigInt64Array(13);
    const posBuf = new BigInt64Array(1);
    const rowTmp = new Int32Array(M2ST_ROW_COLS);
    let pos = 0;
    let prevOffset = -1;

    try {
      // Teacher-force `overlap` prefix rows from previous chunk
      const prefixLen = start === 0 ? 0 : Math.min(overlap, filled);
      const prefixStartRow = filled - prefixLen;

      for (let oi = 0; oi < prefixLen; oi++) {
        if (jobId !== currentJobId) throw new Error('aborted');
        const pastLen = selfPast.dims[3];
        const maskArr = new Float32Array(pastLen + 1);
        maskArr[0] = -1e9;
        posBuf[0] = BigInt(pos);

        const decIn = new ort.Tensor('int64', decBuf, [1, 13]);
        const posIn = new ort.Tensor('int64', posBuf, [1]);
        const maskIn = new ort.Tensor('float32', maskArr, [1, 1, 1, pastLen + 1]);
        let stepOut: Ort.InferenceSession.OnnxValueMapType;
        try {
          stepOut = await m2stStep!.run({
            dec_tokens: decIn,
            pos: posIn,
            cross_kv: crossKv,
            self_past: selfPast,
            self_mask: maskIn,
          });
        } finally {
          decIn.dispose();
          posIn.dispose();
          maskIn.dispose();
        }
        stepOut.logits.dispose();
        selfPast.dispose();
        selfPast = stepOut.self_present;

        const rBase = (prefixStartRow + oi) * M2ST_ROW_COLS;
        for (let c = 0; c < M2ST_ROW_COLS; c++) decBuf[c] = BigInt(fullRows[rBase + c]);
        prevOffset = fullRows[rBase];
        pos++;
      }

      // Autoregressively decode remaining notes in this chunk
      const toGen = tLen - prefixLen;
      for (let gi = 0; gi < toGen; gi++) {
        if (jobId !== currentJobId) throw new Error('aborted');
        const pastLen = selfPast.dims[3];
        const maskArr = new Float32Array(pastLen + 1);
        maskArr[0] = -1e9;
        posBuf[0] = BigInt(pos);

        const decIn = new ort.Tensor('int64', decBuf, [1, 13]);
        const posIn = new ort.Tensor('int64', posBuf, [1]);
        const maskIn = new ort.Tensor('float32', maskArr, [1, 1, 1, pastLen + 1]);
        let stepOut: Ort.InferenceSession.OnnxValueMapType;
        try {
          stepOut = await m2stStep!.run({
            dec_tokens: decIn,
            pos: posIn,
            cross_kv: crossKv,
            self_past: selfPast,
            self_mask: maskIn,
          });
        } finally {
          decIn.dispose();
          posIn.dispose();
          maskIn.dispose();
        }

        const logits = stepOut.logits.data as Float32Array;
        prevOffset = decodeM2STLogitsRow(logits, slices, pos > 0, prevOffset, rowTmp);
        stepOut.logits.dispose();
        selfPast.dispose();
        selfPast = stepOut.self_present;

        if (filled < count) {
          fullRows.set(rowTmp, filled * M2ST_ROW_COLS);
          filled++;
        }
        for (let c = 0; c < M2ST_ROW_COLS; c++) decBuf[c] = BigInt(rowTmp[c]);
        pos++;

        if ((gi & 31) === 31 || gi === toGen - 1) {
          onProgress?.(filled, count);
        }
      }
    } finally {
      selfPast.dispose();
      crossKv.dispose();
    }
  }

  return detokenizeM2STToMusicXml(fullRows, filled, { title, bpm });
}

function finalizeToMidiAndM2STInput(
  events: TranskunRawEvent[],
  opts: { bpm: number | null; timeSigNum: number; timeSigDen: number },
): {
  midiBytes: Uint8Array<ArrayBuffer>;
  bpm: number;
  noteCount: number;
  m2stNotes: M2STInputNote[];
} {
  const notes: TranscribedNote[] = [];
  const controlChanges: TranscribedControlChange[] = [];
  const m2stNotes: M2STInputNote[] = [];

  for (const e of events) {
    if (e.pitch > 0) {
      const vel = Math.max(1, Math.min(127, Math.round(e.velocity)));
      notes.push({
        instrument: 'acoustic_piano',
        pitch: e.pitch,
        start: e.start,
        end: e.end,
        velocity: vel,
      });
      m2stNotes.push({
        pitch: e.pitch,
        start: e.start,
        end: e.end,
        velocity: vel,
      });
    } else if (e.pitch < 0) {
      const ccNum = -e.pitch;
      controlChanges.push({
        number: ccNum,
        value: Math.max(1, Math.min(127, Math.round(e.velocity))),
        time: e.start,
      });
      controlChanges.push({ number: ccNum, value: 0, time: e.end });
    }
  }

  const built = buildMidiBytes(notes, {
    bpm: opts.bpm,
    timeSigNum: opts.timeSigNum,
    timeSigDen: opts.timeSigDen,
    pianoOnly: true,
    controlChanges,
  });

  return {
    midiBytes: built.bytes,
    bpm: built.bpm,
    noteCount: built.noteCount,
    m2stNotes,
  };
}

// ---------------------------------------------------------------------------
// Live streaming state for 44.1 kHz mic / desktop system audio capture
// ---------------------------------------------------------------------------

interface LivePianoSession {
  jobId: number;
  bpm: number | null;
  timeSigNum: number;
  timeSigDen: number;
  title: string;
  chunks: Float32Array[];
  totalSamples: number;
  processedChunks: number;
  merger: TranskunEventMerger;
  startPos: number[];
  nextEmitIndex: number;
  queue: Promise<void>;
  t0: number;
}

let liveSession: LivePianoSession | null = null;

async function handleFileTranscribe(msg: {
  pcm44k: Float32Array;
  bpm: number | null;
  timeSigNum: number;
  timeSigDen: number;
  title?: string;
}) {
  const jobId = ++currentJobId;
  const t0 = performance.now();

  await ensureModelsLoaded();
  if (jobId !== currentJobId) return;

  const dsp = dspTables!;
  const padTime = dsp.segmentSizeInSecond - dsp.segmentHopSizeInSecond; // 8s
  const padSamples = Math.ceil(padTime * dsp.fs);
  const stepSize = Math.ceil((dsp.segmentHopSizeInSecond * dsp.fs) / dsp.hopSize) * dsp.hopSize;
  const segSize = Math.ceil(dsp.segmentSizeInSecond * dsp.fs);
  const lastFrameIdx = Math.round(segSize / dsp.hopSize);
  const stepFrames = Math.trunc(stepSize / dsp.hopSize);

  const padded = new Float32Array(msg.pcm44k.length + 2 * padSamples);
  padded.set(msg.pcm44k, padSamples);
  const nSample = padded.length;

  const numChunks = Math.ceil(nSample / stepSize);
  // Reserve 1 extra progress unit for MIDI2ScoreTransformer engraving
  const totalSteps = numChunks + 1;
  self.postMessage({ type: 'progress', completed: 0, total: totalSteps });

  const startFrameIdx = Math.floor((padTime * dsp.fs) / dsp.hopSize);
  let startPos = new Array(dsp.targetMidiPitch.length).fill(startFrameIdx);
  const merger = new TranskunEventMerger();
  let emitIndex = 0;

  for (let c = 0, i = 0; i < nSample; c++, i += stepSize) {
    if (jobId !== currentJobId) return;
    const j = Math.min(i + segSize, nSample);
    const beginTime = i / dsp.fs - padTime;

    const slice = new Float32Array(segSize);
    slice.set(padded.subarray(i, j), 0);

    const { events, lastP } = await runTranskunChunk(slice, startPos, lastFrameIdx);
    if (jobId !== currentJobId) return;

    startPos = lastP.map((k) => Math.max(k - stepFrames, 0));
    const confirmed = merger.addChunk(events, beginTime);
    if (confirmed.length > 0) {
      const batch = confirmed.flatMap((n) => {
        const idx = emitIndex++;
        return [
          {
            type: 'start' as const,
            index: idx,
            pitch: n.pitch,
            start: n.start,
            instrument: 'acoustic_piano',
          },
          { type: 'end' as const, index: idx, end: n.end },
        ];
      });
      self.postMessage({ type: 'notes', events: batch });
    }
    self.postMessage({ type: 'progress', completed: c + 1, total: totalSteps });
  }

  const finalEvents = merger.finalize();
  const { midiBytes, bpm, noteCount, m2stNotes } = finalizeToMidiAndM2STInput(finalEvents, {
    bpm: msg.bpm,
    timeSigNum: msg.timeSigNum,
    timeSigDen: msg.timeSigDen,
  });

  // Stage 2: MIDI2ScoreTransformer -> publication-grade grand-staff MusicXML 4.0
  let musicXml: string | undefined;
  if (m2stNotes.length > 0) {
    try {
      musicXml = await runM2ST(m2stNotes, msg.title || '', bpm, jobId);
    } catch (err) {
      if (jobId !== currentJobId) return;
      console.warn('[pianora-piano] M2ST engraving failed, will fallback to JS engraver:', err);
    }
  }
  if (jobId !== currentJobId) return;

  self.postMessage({ type: 'progress', completed: totalSteps, total: totalSteps });
  const elapsedSec = (performance.now() - t0) / 1000;
  workerPost(
    {
      type: 'complete',
      variant: 'piano',
      midiBytes,
      musicXml,
      bpm,
      noteCount,
      elapsedSec,
      tokens: m2stNotes.length,
      adapter: activeAdapterLabel,
    },
    [midiBytes.buffer],
  );
}

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data;
  try {
    if (msg.type === 'preload') {
      await ensureModelsLoaded();
      return;
    }

    if (msg.type === 'abort') {
      currentJobId++;
      liveSession = null;
      return;
    }

    if (msg.type === 'transcribe_file') {
      await handleFileTranscribe(msg);
      return;
    }

    if (msg.type === 'live_start') {
      const jobId = ++currentJobId;
      await ensureModelsLoaded();
      if (jobId !== currentJobId) return;
      const dsp = dspTables!;
      const padTime = dsp.segmentSizeInSecond - dsp.segmentHopSizeInSecond;
      const startFrameIdx = Math.floor((padTime * dsp.fs) / dsp.hopSize);
      liveSession = {
        jobId,
        bpm: msg.bpm ?? null,
        timeSigNum: msg.timeSigNum ?? 4,
        timeSigDen: msg.timeSigDen ?? 4,
        title: msg.title ?? '',
        chunks: [],
        totalSamples: 0,
        processedChunks: 0,
        merger: new TranskunEventMerger(),
        startPos: new Array(dsp.targetMidiPitch.length).fill(startFrameIdx),
        nextEmitIndex: 0,
        queue: Promise.resolve(),
        t0: performance.now(),
      };
      self.postMessage({ type: 'live_ready' });
      return;
    }

    if (msg.type === 'live_chunk') {
      const sess = liveSession;
      if (!sess || sess.jobId !== currentJobId) return;
      const chunk = msg.pcm44k as Float32Array;
      sess.chunks.push(chunk);
      sess.totalSamples += chunk.length;
      const chunkIdx = sess.chunks.length - 1;
      const queued = sess.chunks.length - sess.processedChunks;
      self.postMessage({ type: 'live_progress', processed: sess.processedChunks, queued });

      // Run a live 16s window centered on the newly arrived 8s chunk for real-time note feedback
      sess.queue = sess.queue.then(async () => {
        if (!liveSession || liveSession.jobId !== sess.jobId || sess.jobId !== currentJobId) return;
        const dsp = dspTables!;
        const segSize = Math.ceil(dsp.segmentSizeInSecond * dsp.fs);
        const hopSamples = Math.ceil(dsp.segmentHopSizeInSecond * dsp.fs);
        const lastFrameIdx = Math.round(segSize / dsp.hopSize);
        const stepFrames = Math.trunc(
          (Math.ceil((dsp.segmentHopSizeInSecond * dsp.fs) / dsp.hopSize) * dsp.hopSize) /
            dsp.hopSize,
        );

        const slice = new Float32Array(segSize);
        if (chunkIdx > 0) {
          const prev = sess.chunks[chunkIdx - 1];
          const takePrev = Math.min(prev.length, hopSamples);
          slice.set(prev.subarray(prev.length - takePrev), hopSamples - takePrev);
        }
        const takeCur = Math.min(chunk.length, segSize - hopSamples);
        slice.set(chunk.subarray(0, takeCur), hopSamples);

        const beginTime = chunkIdx * dsp.segmentHopSizeInSecond - dsp.segmentHopSizeInSecond;
        const { events, lastP } = await runTranskunChunk(slice, sess.startPos, lastFrameIdx);
        if (sess.jobId !== currentJobId) return;

        sess.startPos = lastP.map((k) => Math.max(k - stepFrames, 0));
        const confirmed = sess.merger.addChunk(events, beginTime);
        if (confirmed.length > 0) {
          const batch = confirmed.flatMap((n) => {
            const idx = sess.nextEmitIndex++;
            return [
              {
                type: 'start' as const,
                index: idx,
                pitch: n.pitch,
                start: n.start,
                instrument: 'acoustic_piano',
              },
              { type: 'end' as const, index: idx, end: n.end },
            ];
          });
          self.postMessage({ type: 'notes', events: batch });
        }
        sess.processedChunks++;
        self.postMessage({
          type: 'live_progress',
          processed: sess.processedChunks,
          queued: Math.max(0, sess.chunks.length - sess.processedChunks),
        });
      });
      return;
    }

    if (msg.type === 'live_finish') {
      const sess = liveSession;
      if (!sess || sess.jobId !== currentJobId) return;
      await sess.queue;
      if (sess.jobId !== currentJobId) return;

      // Flush final trailing half-window so notes at the very end get proper offsets
      const dsp = dspTables!;
      const segSize = Math.ceil(dsp.segmentSizeInSecond * dsp.fs);
      const hopSamples = Math.ceil(dsp.segmentHopSizeInSecond * dsp.fs);
      const lastFrameIdx = Math.round(segSize / dsp.hopSize);
      if (sess.chunks.length > 0) {
        const lastChunk = sess.chunks[sess.chunks.length - 1];
        const tailSlice = new Float32Array(segSize);
        const take = Math.min(lastChunk.length, hopSamples);
        tailSlice.set(lastChunk.subarray(lastChunk.length - take), hopSamples - take);
        const beginTime = (sess.chunks.length - 1) * dsp.segmentHopSizeInSecond;
        const { events } = await runTranskunChunk(tailSlice, sess.startPos, lastFrameIdx);
        sess.merger.addChunk(events, beginTime);
      }
      if (sess.jobId !== currentJobId) return;

      const finalEvents = sess.merger.finalize();
      const { midiBytes, bpm, noteCount, m2stNotes } = finalizeToMidiAndM2STInput(finalEvents, {
        bpm: sess.bpm,
        timeSigNum: sess.timeSigNum,
        timeSigDen: sess.timeSigDen,
      });

      let musicXml: string | undefined;
      if (m2stNotes.length > 0) {
        try {
          musicXml = await runM2ST(m2stNotes, sess.title, bpm, sess.jobId);
        } catch (err) {
          if (sess.jobId !== currentJobId) return;
          console.warn('[pianora-piano] M2ST live engraving failed:', err);
        }
      }
      if (sess.jobId !== currentJobId) return;

      const elapsedSec = (performance.now() - sess.t0) / 1000;
      liveSession = null;
      workerPost(
        {
          type: 'complete',
          variant: 'piano',
          midiBytes,
          musicXml,
          bpm,
          noteCount,
          elapsedSec,
          tokens: m2stNotes.length,
          adapter: activeAdapterLabel,
        },
        [midiBytes.buffer],
      );
      return;
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'aborted') return;
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    });
  }
};
