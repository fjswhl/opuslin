/**
 * Dedicated Web Worker for Opuslin On-Device Classical Piano Identification ("听音识曲").
 *
 * Reuses the cached 1.37 MB `OpuslinStreamCRNN` (`score_follow_stream.onnx`) neural frontend
 * and caches `score_id_index.bin` (~2 MB packed) in the browser Cache API so repeat sessions
 * start almost instantaneously and work completely offline.
 */

import { downloadBytes } from '../download';
import { releaseUrl, scoreFollowRelease, scoreIdentifyRelease } from '../assetRelease';
import { NeuralAcousticFrontend } from '../scoreFollow/neuralFrontend';
import { createWebNeuralStepRunner } from '../scoreFollow/neuralRunnerWeb';
import type { MidiNoteInput } from '../scoreFollow/types';
import { ContinuousScoreTracker } from './continuousTracker';
import { ClassicalScoreIdentifier, NeuralAttackCollector } from './identifierEngine';
import type { IdentifySnapshot } from './types';

type WorkerInMessage =
  | { type: 'start'; useAudio?: boolean }
  | { type: 'audio'; pcm22k: Float32Array; startTimeSec: number }
  | { type: 'midi'; input: MidiNoteInput }
  | { type: 'reset' }
  | { type: 'stop' };

export type IdentifyWorkerOutMessage = { type: 'snapshot'; snapshot: IdentifySnapshot };

export const INDEX_CACHE_NAME = 'pianora-score-id-v1';

function isHtmlContentType(contentType: string | null): boolean {
  return /\btext\/html\b|\bapplication\/xhtml\+xml\b/i.test(contentType ?? '');
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as { name?: string; code?: number };
  return (
    candidate.name === 'QuotaExceededError' ||
    candidate.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    candidate.code === 22 ||
    candidate.code === 1014
  );
}

/**
 * Validates the `OPID` v1 header, JSON metadata array, and columnar event
 * payload bounds before accepting or caching `score_id_index.bin`.
 */
export function validateScoreIdIndexBytes(bytes: Uint8Array): void {
  if (bytes.byteLength < 20) {
    throw new Error('Truncated score_id_index.bin header');
  }
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    dv.getUint8(0) !== 0x4f ||
    dv.getUint8(1) !== 0x50 ||
    dv.getUint8(2) !== 0x49 ||
    dv.getUint8(3) !== 0x44
  ) {
    throw new Error('Invalid score_id_index.bin magic');
  }
  const version = dv.getUint32(4, true);
  if (version !== 1) {
    throw new Error(`Unsupported score_id_index version: ${version}`);
  }
  const numScores = dv.getUint32(8, true);
  const totalEvents = dv.getUint32(12, true);
  const metaJsonLen = dv.getUint32(16, true);
  if (20 + metaJsonLen > bytes.byteLength) {
    throw new Error('Truncated score_id_index.bin metadata');
  }
  const metaSlice = bytes.subarray(20, 20 + metaJsonLen);
  let parsedMeta: unknown;
  try {
    parsedMeta = JSON.parse(new TextDecoder('utf-8').decode(metaSlice));
  } catch {
    throw new Error('Corrupt score_id_index.bin metadata JSON');
  }
  if (!Array.isArray(parsedMeta) || parsedMeta.length < numScores) {
    throw new Error('Invalid score_id_index.bin metadata entries');
  }
  const padMeta = (4 - (metaJsonLen % 4)) % 4;
  let off = 20 + metaJsonLen + padMeta;
  off += totalEvents; // topMidi
  off += totalEvents; // bassMidi
  if (off % 2 !== 0) off++;
  off += totalEvents * 2; // chordIoi
  if (off > bytes.byteLength) {
    throw new Error('Truncated score_id_index.bin event tables');
  }
}

async function pruneSupersededIndexRevisions(cache: Cache, currentUrl: string): Promise<number> {
  if (typeof cache.keys !== 'function') return 0;
  const base =
    typeof location !== 'undefined' && location.href ? location.href : 'http://localhost/';
  const current = new URL(currentUrl, base);
  const keys = await cache.keys().catch(() => [] as readonly Request[]);
  let deleted = 0;
  for (const req of keys) {
    try {
      const parsed = new URL(req.url, current.origin);
      if (parsed.pathname === current.pathname && parsed.href !== current.href) {
        if (await cache.delete(req).catch(() => false)) deleted++;
      }
    } catch {
      // Ignore malformed cache keys.
    }
  }
  return deleted;
}

let identifier: ClassicalScoreIdentifier | null = null;
let neuralFrontend: NeuralAcousticFrontend | null = null;
let loadPromise: Promise<void> | null = null;

const collector = new NeuralAttackCollector();
const tracker = new ContinuousScoreTracker(collector);
const audioQueue: { pcm22k: Float32Array; startTimeSec: number }[] = [];
let draining = false;
let sessionGen = 0;
let active = false;
let lastPostMs = 0;
let lastLevel = 0;
let lastListening = false;
let lastActivePitches: number[] = [];
let midiActivePitches = new Set<number>();
let lastSnapshot: IdentifySnapshot = {
  phase: 'idle',
  activeSec: 0,
  detectedNotes: 0,
  level: 0,
  listeningActive: false,
  candidates: [],
  locked: false,
  matchSeq: 0,
  switching: false,
  activePitches: [],
};

function postSnapshot(snap: IdentifySnapshot) {
  lastSnapshot = snap;
  (self as unknown as { postMessage(m: IdentifyWorkerOutMessage): void }).postMessage({
    type: 'snapshot',
    snapshot: snap,
  });
}

export async function fetchCachedBinary(
  url: string,
  onProgress?: (p: number) => void,
): Promise<Uint8Array<ArrayBuffer>> {
  let cache: Cache | null = null;
  if (typeof caches !== 'undefined') {
    try {
      cache = await caches.open(INDEX_CACHE_NAME);
      const hit = await cache.match(url);
      if (hit && hit.ok) {
        try {
          if (isHtmlContentType(hit.headers.get('content-type'))) {
            throw new Error('Poisoned HTML response in score_id_index cache');
          }
          const cachedBytes = new Uint8Array(await hit.arrayBuffer());
          validateScoreIdIndexBytes(cachedBytes);
          onProgress?.(1);
          return cachedBytes;
        } catch {
          // Evict corrupt/poisoned cache entry and fall through to network refetch.
          await cache.delete(url).catch(() => {});
        }
      }
    } catch {
      /* Private mode / disabled Cache API */
      cache = null;
    }
  }

  const bytes = await downloadBytes(url, (loaded, total) => {
    if (total > 0) onProgress?.(Math.min(1, loaded / total));
  });
  // Validate OPID header & bounds BEFORE writing to Cache Storage so HTML fallbacks or
  // truncated payloads can never poison the 10.5 MB cache.
  validateScoreIdIndexBytes(bytes);

  if (cache) {
    const makeResponse = () =>
      new Response(bytes, {
        headers: {
          'Content-Type': 'application/octet-stream',
          Date: new Date().toUTCString(),
        },
      });
    try {
      try {
        await cache.put(url, makeResponse());
      } catch (err) {
        if (!isQuotaExceededError(err)) throw err;
        const reclaimed = await pruneSupersededIndexRevisions(cache, url);
        if (reclaimed > 0) {
          await cache.put(url, makeResponse());
        } else {
          throw err;
        }
      }
      await pruneSupersededIndexRevisions(cache, url);
    } catch {
      /* Quota exceeded — continue cleanly in memory */
    }
  }
  onProgress?.(1);
  return bytes;
}

async function ensureReady(useAudio: boolean): Promise<void> {
  if (identifier && (!useAudio || neuralFrontend)) return;
  if (!loadPromise) {
    loadPromise = (async () => {
      const idxUrl = releaseUrl(scoreIdentifyRelease.index);
      const modelUrl = releaseUrl(scoreFollowRelease.model);

      let pIndex = identifier ? 1 : 0;
      let pModel = !useAudio || neuralFrontend ? 1 : 0;
      const emitProgress = () => {
        postSnapshot({
          ...lastSnapshot,
          phase: 'loading',
          loadProgress: Math.min(0.98, pIndex * 0.6 + pModel * 0.4),
        });
      };
      emitProgress();

      const tasks: Promise<void>[] = [];
      if (!identifier) {
        tasks.push(
          fetchCachedBinary(idxUrl, (p) => {
            pIndex = p;
            emitProgress();
          }).then((bytes) => {
            const buf =
              bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
                ? bytes.buffer
                : bytes.slice().buffer;
            identifier = new ClassicalScoreIdentifier(buf);
          }),
        );
      }
      if (useAudio && !neuralFrontend) {
        tasks.push(
          createWebNeuralStepRunner(modelUrl).then((runner) => {
            neuralFrontend = new NeuralAcousticFrontend(runner);
            pModel = 1;
            emitProgress();
          }),
        );
      }

      await Promise.all(tasks);
    })().catch((err) => {
      loadPromise = null;
      throw err;
    });
  }
  await loadPromise;
  if (useAudio && !neuralFrontend) {
    const runner = await createWebNeuralStepRunner(releaseUrl(scoreFollowRelease.model));
    neuralFrontend = new NeuralAcousticFrontend(runner);
  }
}

function extractLivePitches(onset88: Float32Array, frame88: Float32Array): number[] {
  const scored: [number, number][] = [];
  for (let k = 0; k < 88; k++) {
    const s = Math.max(onset88[k] * 1.15, frame88[k]);
    if (s >= 0.45) scored.push([k + 21, s]);
  }
  if (scored.length > 8) {
    scored.sort((a, b) => b[1] - a[1]);
    scored.length = 8;
  }
  return scored.map((x) => x[0]).sort((a, b) => a - b);
}

function runIdentification(nowSec: number, force = false): void {
  if (!identifier || !active) return;
  const { queried, state } = tracker.maybeQuery(identifier, nowSec, force);
  const nowMs = performance.now();
  if (!queried && nowMs - lastPostMs < 75) return;

  lastPostMs = nowMs;
  postSnapshot({
    phase: state.phase,
    activeSec: Number(collector.activeSec.toFixed(1)),
    detectedNotes: collector.events.length,
    level: lastLevel,
    listeningActive: lastListening,
    activePitches: lastActivePitches,
    catalogCount: identifier.scores.length,
    candidates: state.candidates,
    locked: state.locked,
    matchSeq: state.matchSeq,
    switching: state.switching,
  });
}

async function drainAudioQueue(gen: number): Promise<void> {
  if (draining) return;
  draining = true;
  try {
    while (gen === sessionGen && active && neuralFrontend && audioQueue.length > 0) {
      const chunk = audioQueue.shift()!;
      const obsList = await neuralFrontend.processSamplesAsync(chunk.pcm22k, chunk.startTimeSec);
      if (gen !== sessionGen || !active) break;
      for (let i = 0; i < obsList.length; i++) {
        const obs = obsList[i];
        lastLevel = Math.min(1, obs.rms * 4.5);
        lastListening = !obs.isSilent && obs.pianoActivity >= 0.35;
        lastActivePitches = lastListening ? extractLivePitches(obs.onset88, obs.frame88) : [];
        tracker.pushObservation(obs);
        runIdentification(obs.timeSec);
      }
    }
  } catch (err) {
    if (gen === sessionGen) {
      const msg = err instanceof Error ? err.message : String(err);
      postSnapshot({ ...lastSnapshot, phase: 'error', error: msg || '听音识曲引擎运行异常' });
    }
  } finally {
    draining = false;
  }
}

if (typeof self !== 'undefined') {
  self.onmessage = (e: MessageEvent<WorkerInMessage>) => {
    const msg = e.data;
    if (msg.type === 'start') {
      sessionGen++;
      const gen = sessionGen;
      active = true;
      tracker.reset();
      neuralFrontend?.reset();
      audioQueue.length = 0;
      midiActivePitches.clear();
      lastPostMs = 0;
      lastLevel = 0;
      lastListening = false;
      lastActivePitches = [];

      const useAudio = msg.useAudio !== false;
      postSnapshot({
        phase: identifier && (!useAudio || neuralFrontend) ? 'listening' : 'loading',
        activeSec: 0,
        detectedNotes: 0,
        level: 0,
        listeningActive: false,
        candidates: [],
        locked: false,
        loadProgress: identifier && (!useAudio || neuralFrontend) ? 1 : 0.05,
      });

      void ensureReady(useAudio)
        .then(() => {
          if (gen !== sessionGen || !active) return;
          neuralFrontend?.reset();
          postSnapshot({
            phase: 'listening',
            activeSec: 0,
            detectedNotes: 0,
            level: 0,
            listeningActive: false,
            candidates: [],
            locked: false,
            activePitches: [],
            catalogCount: identifier?.scores.length,
            loadProgress: 1,
          });
          if (audioQueue.length > 0 && !draining) {
            void drainAudioQueue(gen);
          }
        })
        .catch((err) => {
          if (gen !== sessionGen) return;
          const text = err instanceof Error ? err.message : String(err);
          postSnapshot({
            ...lastSnapshot,
            phase: 'error',
            error: text || '加载曲库索引或听音模型失败，请检查网络后重试。',
          });
        });
      return;
    }

    if (msg.type === 'reset') {
      tracker.reset();
      neuralFrontend?.reset();
      audioQueue.length = 0;
      midiActivePitches.clear();
      lastActivePitches = [];
      postSnapshot({
        phase: 'listening',
        activeSec: 0,
        detectedNotes: 0,
        level: 0,
        listeningActive: false,
        activePitches: [],
        catalogCount: identifier?.scores.length,
        candidates: [],
        locked: false,
        matchSeq: 0,
        switching: false,
      });
      return;
    }

    if (msg.type === 'stop') {
      sessionGen++;
      active = false;
      audioQueue.length = 0;
      tracker.reset();
      neuralFrontend?.reset();
      midiActivePitches.clear();
      lastActivePitches = [];
      return;
    }

    if (msg.type === 'audio') {
      if (!active) return;
      audioQueue.push({ pcm22k: msg.pcm22k, startTimeSec: msg.startTimeSec });
      if (audioQueue.length > 32) {
        audioQueue.splice(0, audioQueue.length - 8);
      }
      if (neuralFrontend && identifier && !draining) {
        void drainAudioQueue(sessionGen);
      }
      return;
    }

    if (msg.type === 'midi') {
      if (!active || !identifier) return;
      const input = msg.input;
      if (input.pitch < 21 || input.pitch > 108) return;
      if (input.isNoteOn && input.velocity > 0) {
        midiActivePitches.add(input.pitch);
      } else {
        midiActivePitches.delete(input.pitch);
        return;
      }
      const onset88 = new Float32Array(88);
      const frame88 = new Float32Array(88);
      const chroma12 = new Float32Array(12);
      onset88[input.pitch - 21] = 1.0;
      for (const p of midiActivePitches) {
        frame88[p - 21] = 1.0;
        chroma12[p % 12] += 1.0;
      }
      let cn = 0;
      for (let c = 0; c < 12; c++) cn += chroma12[c] * chroma12[c];
      if (cn > 0) {
        const inv = 1 / Math.sqrt(cn);
        for (let c = 0; c < 12; c++) chroma12[c] *= inv;
      }
      lastLevel = Math.min(1, input.velocity / 127);
      lastListening = true;
      lastActivePitches = [...midiActivePitches].sort((a, b) => a - b);
      tracker.pushObservation({
        timeSec: input.timeSec,
        onset88,
        frame88,
        chroma12,
        onsetStrength: 3.5,
        rms: lastLevel,
        pianoActivity: 1.0,
        tuningCents: 0,
        isSilent: false,
        isNeural: true,
      });
      collector.flush();
      runIdentification(input.timeSec, collector.events.length >= 6);
    }
  };
}
