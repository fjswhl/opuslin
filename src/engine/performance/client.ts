import type { Midi } from '@tonejs/midi';
import type { RawArpeggioAnnotation } from '../arpeggio';
import type { ScoreOrnament } from '../ornaments';
import { velocityFeature } from './expression';
import { metronomeMidi, writtenPedalsByScore } from './holds';
import type {
  Backend,
  InputNote,
  ModelScore,
  Pedal,
  Performance,
  Progress,
  RenderRequest,
  PerformanceMarks,
  Update,
} from './types';

const ORNAMENT_KIND_ID: Record<string, number> = {
  trill: 1,
  prall: 1,
  upprall: 1,
  downprall: 1,
  turn: 2,
  reverseturn: 3,
  mordent: 4,
  prallmordent: 5,
  tremolo: 6,
};

function isTicksSorted(arr: readonly { ticks: number }[]): boolean {
  for (let i = 1; i < arr.length; i++) {
    if (!(arr[i].ticks >= arr[i - 1].ticks)) return false;
  }
  return true;
}

function findLastAtOrBefore<T extends { ticks: number }>(
  arr: readonly T[],
  sorted: boolean,
  ticks: number,
): T | undefined {
  const len = arr.length;
  if (len === 0) return undefined;
  if (!sorted) {
    for (let i = len - 1; i >= 0; i--) {
      if (arr[i].ticks <= ticks) return arr[i];
    }
    return undefined;
  }
  if (arr[0].ticks > ticks) return undefined;
  let lo = 0;
  let hi = len - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (arr[mid].ticks <= ticks) lo = mid;
    else hi = mid - 1;
  }
  return arr[lo].ticks <= ticks ? arr[lo] : undefined;
}

export function modelScore(
  midi: Midi,
  composer = '',
  marks?: PerformanceMarks,
  ornaments?: ScoreOrnament[],
  arpeggios?: RawArpeggioAnnotation[],
): ModelScore {
  const ppq = midi.header.ppq;
  const timeSignatures = midi.header.timeSignatures;
  const tempos = midi.header.tempos;
  const timeSignaturesSorted = isTicksSorted(timeSignatures);
  const temposSorted = isTicksSorted(tempos);
  const arpQuarterKeys = arpeggios?.length
    ? new Set(arpeggios.map((a) => Math.round(((4 * a.num) / a.den) * 12)))
    : null;
  const notes = midi.tracks
    .flatMap((tr, track) =>
      tr.notes.map((n): InputNote => {
        const mark = marks?.get(n);
        const meter = findLastAtOrBefore(timeSignatures, timeSignaturesSorted, n.ticks);
        const tempo = findLastAtOrBefore(tempos, temposSorted, n.ticks);
        const [numerator, denominator] = meter?.timeSignature ?? [4, 4];
        const quarter = n.ticks / ppq;
        const barLength = (numerator * 4) / denominator;
        const relative = Math.floor((quarter - (meter?.ticks ?? 0) / ppq) / barLength);
        const qKey = Math.round(quarter * 12);
        const isArp = Boolean(
          (mark?.notation?.[5] ?? 0) > 0 ||
            (arpQuarterKeys &&
              (arpQuarterKeys.has(qKey) ||
                arpQuarterKeys.has(qKey - 1) ||
                arpQuarterKeys.has(qKey + 1))),
        );
        return {
          p: n.midi,
          s: n.time,
          d: n.duration,
          v: Math.round(n.velocity * 127),
          quarter,
          length: n.durationTicks / ppq,
          voice: mark?.voice ?? track + 1,
          divisions: mark?.divisions ?? ppq,
          bar: mark?.measure ?? Math.floor(meter?.measures ?? 0) + relative,
          barStart:
            mark?.measureStart != null
              ? mark.measureStart / ppq
              : (meter?.ticks ?? 0) / ppq + relative * barLength,
          numerator,
          denominator,
          estimatedTempo: mark?.tempoHint != null,
          bpm: mark?.tempoHint ?? tempo?.bpm ?? 120,
          tempoStart: Math.min(
            quarter,
            Math.max((tempo?.ticks ?? 0) / ppq, mark?.directionStart ?? 0),
          ),
          dynamic: mark?.dynamic ?? velocityFeature(n.velocity),
          dynamicStart: mark?.dynamicStart ?? quarter,
          dynamicShape: mark?.dynamicShape,
          tempoWords: mark?.tempoWords,
          rubatoExpr: mark?.rubatoExpr,
          graceOrder: mark?.graceOrder,
          afterGrace: mark?.afterGrace,
          followingRest: mark?.followingRest,
          fermataRest: mark?.fermataRest,
          slurBeam: mark?.slurBeam ?? [],
          notation: mark?.notation ?? [],
          arpeggio: isArp || undefined,
          ornamentKind: (mark?.notation?.[0] ?? 0) > 0 ? 1 : undefined,
        };
      }),
    )
    .sort((a, b) => a.quarter - b.quarter || a.p - b.p);
  if (ornaments?.length) {
    for (const o of ornaments) {
      if (o.index >= 0 && o.index < notes.length) {
        const kid = ORNAMENT_KIND_ID[o.kind];
        if (kid) notes[o.index].ornamentKind = kid;
      }
    }
  }
  if (!notes.length) throw new Error('Empty piano score');
  const trackPedals: Pedal[] = midi.tracks.flatMap((tr) => [
    ...(tr.controlChanges[64] ?? []).map((cc) => ({
      time: cc.time,
      value: Math.round(cc.value * 127),
      number: 64 as const,
    })),
    ...(tr.controlChanges[67] ?? []).map((cc) => ({
      time: cc.time,
      value: Math.round(cc.value * 127),
      number: 67 as const,
    })),
  ]);
  const markupPedals = writtenPedalsByScore.get(midi);
  if (markupPedals?.length) {
    const hasTrack64 = trackPedals.some((p) => p.number === 64);
    const hasTrack67 = trackPedals.some((p) => p.number === 67);
    for (const p of markupPedals) {
      if ((p.number === 64 && !hasTrack64) || (p.number === 67 && !hasTrack67)) {
        trackPedals.push(p);
      }
    }
  }
  trackPedals.sort((a, b) => a.time - b.time);
  return {
    notes,
    composer,
    hasMetronome: metronomeMidi.has(midi),
    pedals: trackPedals,
  };
}

class BackendError extends Error {}

export const WARM_IDLE_MS = 300_000;
export const WEBGPU_STARTUP_WATCHDOG_MS = 8_000;
export const WEBGPU_DOWNLOAD_STALL_MS = 20_000;

interface WarmSlot {
  worker: Worker;
  backend: Backend;
  busy: boolean;
  prewarming: boolean;
  idleTimer: ReturnType<typeof setTimeout> | null;
  draining?: Promise<void> | null;
}

let warmRubato: WarmSlot | null = null;
let nextRequestId = 1;
let webGpuDisabled = false;
let embeddedMicroGestureV12Active = false;
let playbackActiveFlag = false;
let playbackActivePredicate: (() => boolean) | null = null;

function isPlaybackActive(): boolean {
  if (playbackActiveFlag) return true;
  try {
    return Boolean(playbackActivePredicate?.());
  } catch {
    return false;
  }
}

export function setRubatoPlaybackActive(active: boolean): void {
  playbackActiveFlag = active;
  if (!active && warmRubato && !warmRubato.busy && !warmRubato.prewarming) {
    scheduleWarmReclaim(warmRubato);
  }
}

export function setRubatoPlaybackActivePredicate(predicate: (() => boolean) | null): void {
  playbackActivePredicate = predicate;
}

export function isWebGpuDisabledForSession(): boolean {
  return webGpuDisabled;
}

export function resetRubatoClientStateForTests(): void {
  disposeWarmRubato();
  webGpuDisabled = false;
  embeddedMicroGestureV12Active = false;
  playbackActiveFlag = false;
  playbackActivePredicate = null;
}

function disposeWarmRubato(slot: WarmSlot | null = warmRubato) {
  if (!slot) return;
  if (slot.idleTimer !== null) {
    clearTimeout(slot.idleTimer);
    slot.idleTimer = null;
  }
  slot.worker.terminate();
  if (warmRubato === slot) warmRubato = null;
}

function scheduleWarmReclaim(slot: WarmSlot) {
  if (slot.idleTimer !== null) clearTimeout(slot.idleTimer);
  slot.idleTimer = globalThis.setTimeout(() => {
    slot.idleTimer = null;
    if (slot.busy || slot.prewarming) return;
    if (isPlaybackActive()) {
      scheduleWarmReclaim(slot);
      return;
    }
    disposeWarmRubato(slot);
  }, WARM_IDLE_MS);
}

// Silently initialize the warm OpuslinRubato worker only if its model packs are
// already present in the local disk cache (never triggers new downloads).
export async function prewarmRubatoWorker() {
  if (warmRubato || typeof Worker === 'undefined' || typeof caches === 'undefined') return;
  let targetBackend: Backend | null = null;
  try {
    const cache = await caches.open('pianora-asset-packs-v1');
    const keys = await cache.keys();
    const hasGpu =
      !webGpuDisabled && typeof navigator !== 'undefined' && 'gpu' in navigator && !!navigator.gpu;
    if (
      hasGpu &&
      keys.some((k) => new URL(k.url).pathname.startsWith('/performance-packs/rubato_wg-'))
    ) {
      targetBackend = 'WebGPU';
    } else if (keys.some((k) => new URL(k.url).pathname.startsWith('/performance-packs/rubato-'))) {
      targetBackend = 'WASM';
    }
  } catch {
    return;
  }
  if (!targetBackend || warmRubato) return;
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const slot: WarmSlot = {
    worker,
    backend: targetBackend,
    busy: false,
    prewarming: true,
    idleTimer: null,
  };
  warmRubato = slot;
  const id = nextRequestId++;
  const onMessage = ({ data }: MessageEvent<Update>) => {
    if (data.id !== id) return;
    worker.removeEventListener('message', onMessage);
    worker.removeEventListener('error', onError);
    slot.prewarming = false;
    if (data.status === 'ready') {
      if (!slot.busy) scheduleWarmReclaim(slot);
    } else if (!slot.busy) {
      disposeWarmRubato(slot);
    }
  };
  const onError = () => {
    worker.removeEventListener('message', onMessage);
    worker.removeEventListener('error', onError);
    slot.prewarming = false;
    if (!slot.busy) disposeWarmRubato(slot);
  };
  worker.addEventListener('message', onMessage);
  worker.addEventListener('error', onError);
  worker.postMessage({ id, prewarmModel: 'rubato', backend: targetBackend });
}

// Keep a lightweight persistent worker for OpuslinRubato so style switches and
// consecutive pieces skip WASM/ONNX cold starts; reclaim automatically after 300 s idle.
export type PartialPerformanceCallback = (
  output: Performance & { backend: Backend },
  doneWindows: number,
  totalWindows: number,
  readyNotes: number,
) => void;

function runWorker(
  request: RenderRequest,
  backend: Backend,
  progress: Progress,
  signal: AbortSignal,
  onPartial?: (
    output: Performance,
    doneWindows: number,
    totalWindows: number,
    readyNotes: number,
  ) => void,
): Promise<Performance> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    let slot: WarmSlot | null = null;
    let worker: Worker;

    const run = async () => {
      if (warmRubato?.backend === backend && warmRubato.draining) {
        await warmRubato.draining.catch(() => {});
        if (signal.aborted) return reject(signal.reason);
      }
      if (warmRubato?.backend === backend && !warmRubato.busy) {
        slot = warmRubato;
        if (slot.idleTimer !== null) {
          clearTimeout(slot.idleTimer);
          slot.idleTimer = null;
        }
        slot.busy = true;
        worker = slot.worker;
      } else {
        if (warmRubato && !warmRubato.busy) disposeWarmRubato(warmRubato);
        worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
        if (!warmRubato) {
          slot = { worker, backend, busy: true, prewarming: false, idleTimer: null };
          warmRubato = slot;
        }
      }

      const helpers: Worker[] = [];
      const helperPorts: MessagePort[] = [];
      // When streaming alongside live playback, keep WASM to a single worker so
      // background inference never saturates multiple CPU cores or starves audio!
      const isStreaming = Boolean(onPartial) || Boolean(request.stream);
      if (
        !isStreaming &&
        backend === 'WASM' &&
        request.score.notes.length > 1024 &&
        typeof MessageChannel !== 'undefined' &&
        !(typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated) &&
        (navigator.hardwareConcurrency || 1) >= 4 &&
        ((navigator as { deviceMemory?: number }).deviceMemory ?? 4) >= 4
      ) {
        const helperCount = (navigator.hardwareConcurrency || 4) >= 8 ? 2 : 1;
        for (let h = 0; h < helperCount; h++) {
          const hw = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
          const ch = new MessageChannel();
          hw.postMessage({ helperPort: ch.port2 }, [ch.port2]);
          helpers.push(hw);
          helperPorts.push(ch.port1);
        }
      }

      const id = nextRequestId++;
      let settled = false;
      const detach = () => {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
        signal.removeEventListener('abort', onAbort);
        for (const p of helperPorts)
          try {
            p.close();
          } catch {}
        for (const hw of helpers) hw.terminate();
        helpers.length = helperPorts.length = 0;
      };
      const kill = () => {
        detach();
        if (slot) disposeWarmRubato(slot);
        else worker.terminate();
      };
      const finish = () => {
        detach();
        if (slot) {
          slot.busy = false;
          scheduleWarmReclaim(slot);
        } else {
          worker.terminate();
        }
      };
      const onAbort = () => {
        if (settled) return;
        settled = true;
        if (slot && backend === 'WebGPU' && !(signal.reason instanceof BackendError)) {
          detach();
          const s = slot;
          s.draining = new Promise<void>((done) => {
            const end = (drop: boolean) => {
              clearTimeout(t);
              worker.removeEventListener('message', onMsg);
              worker.removeEventListener('error', onErr);
              s.draining = null;
              if (drop) disposeWarmRubato(s);
              else {
                s.busy = false;
                scheduleWarmReclaim(s);
              }
              done();
            };
            const onMsg = ({ data }: MessageEvent<Update>) => {
              if (
                (data.id === undefined || data.id === id) &&
                (data.status === 'cancelled' ||
                  data.status === 'result' ||
                  data.status === 'error' ||
                  data.status === 'backend-error')
              ) {
                end(data.status === 'backend-error');
              }
            };
            const onErr = () => end(true);
            const t = globalThis.setTimeout(() => end(true), 800);
            worker.addEventListener('message', onMsg);
            worker.addEventListener('error', onErr);
            worker.postMessage({ cancelId: id });
          });
          return reject(signal.reason);
        }
        kill();
        reject(signal.reason);
      };
      const onError = (e: ErrorEvent) => {
        if (settled) return;
        settled = true;
        kill();
        reject(new BackendError(e.message));
      };
      let v12ActivationChain: Promise<void> = Promise.resolve();
      const ensureEmbeddedMicroGesture = (perf: Performance): Promise<void> | null => {
        const isV12 = perf.rubatoVersion === 12 || Boolean(perf.microGesturePreds);
        if (!isV12 && !embeddedMicroGestureV12Active) return null;
        embeddedMicroGestureV12Active = isV12;
        return import('./ornamentNetV6')
          .then((mod) => {
            if (typeof mod.activateEmbeddedMicroGestureV12 === 'function') {
              mod.activateEmbeddedMicroGestureV12(isV12);
            }
          })
          .catch(() => {});
      };

      const onMessage = ({ data }: MessageEvent<Update>) => {
        if (settled || (data.id !== undefined && data.id !== id)) return;
        if (data.status === 'progress') return progress(data.done, data.total, data.loading);
        if (data.status === 'partial') {
          const act = ensureEmbeddedMicroGesture(data.output);
          if (act) {
            v12ActivationChain = v12ActivationChain
              .then(() => act)
              .then(() => {
                if (!settled && !signal.aborted) {
                  onPartial?.(data.output, data.doneWindows, data.totalWindows, data.readyNotes);
                }
              });
          } else {
            onPartial?.(data.output, data.doneWindows, data.totalWindows, data.readyNotes);
          }
          return;
        }
        if (data.status === 'ready') return;
        settled = true;
        if (data.status === 'result') {
          finish();
          const act = ensureEmbeddedMicroGesture(data.output);
          if (act) {
            void v12ActivationChain.then(() => act).then(() => resolve(data.output));
          } else {
            resolve(data.output);
          }
          return;
        }
        if (data.status === 'cancelled') {
          finish();
          return reject(new DOMException('Aborted', 'AbortError'));
        }
        kill();
        reject(
          data.status === 'backend-error'
            ? new BackendError(data.message)
            : new Error(data.message),
        );
      };

      signal.addEventListener('abort', onAbort, { once: true });
      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      const msg = { ...request, stream: Boolean(onPartial) || request.stream, id, backend };
      if (helperPorts.length) worker.postMessage({ ...msg, helperPorts }, helperPorts);
      else worker.postMessage(msg);
    };
    void run();
  });
}

export async function renderLocal(
  request: RenderRequest,
  progress: Progress,
  signal: AbortSignal,
  preferGPU = true,
  onPartial?: PartialPerformanceCallback,
): Promise<Performance & { backend: Backend }> {
  const forwardPartial = (backend: Backend) =>
    onPartial
      ? (out: Performance, doneW: number, totalW: number, readyNotes: number) => {
          if (!signal.aborted) onPartial({ ...out, backend }, doneW, totalW, readyNotes);
        }
      : undefined;
  if (
    preferGPU &&
    !webGpuDisabled &&
    typeof navigator !== 'undefined' &&
    'gpu' in navigator &&
    navigator.gpu
  ) {
    const gpuAbort = new AbortController();
    const onCallerAbort = () => gpuAbort.abort(signal.reason);
    if (signal.aborted) {
      gpuAbort.abort(signal.reason);
    } else {
      signal.addEventListener('abort', onCallerAbort, { once: true });
    }
    let watchdogDisarmed = false;
    let downloadPhase = false;
    let lastLoadingBytes = -1;
    let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
    const clearWatchdog = () => {
      if (watchdogTimer !== null) {
        globalThis.clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
    };
    const disarmWatchdog = () => {
      watchdogDisarmed = true;
      clearWatchdog();
    };
    const armWatchdog = (timeoutMs = WEBGPU_STARTUP_WATCHDOG_MS, disableGpuOnTimeout = true) => {
      clearWatchdog();
      if (watchdogDisarmed || gpuAbort.signal.aborted) return;
      watchdogTimer = globalThis.setTimeout(() => {
        watchdogTimer = null;
        if (watchdogDisarmed || signal.aborted) return;
        if (disableGpuOnTimeout) {
          webGpuDisabled = true;
        }
        gpuAbort.abort(
          new BackendError(
            disableGpuOnTimeout
              ? `WebGPU startup timed out after ${timeoutMs}ms`
              : `WebGPU asset download stalled after ${timeoutMs}ms`,
          ),
        );
      }, timeoutMs);
    };
    const gpuProgress: Progress = (done, total, loading) => {
      if (loading) {
        if (total > 0 && done >= total) {
          // Download finished: switch to GPU initialization / cold shader-compile watchdog.
          downloadPhase = false;
          lastLoadingBytes = done;
          armWatchdog(WEBGPU_STARTUP_WATCHDOG_MS, true);
        } else if (!downloadPhase || done > lastLoadingBytes) {
          // Active network download: allow generous stall window and never ban WebGPU on slow networks.
          downloadPhase = true;
          if (done > lastLoadingBytes) lastLoadingBytes = done;
          armWatchdog(WEBGPU_DOWNLOAD_STALL_MS, false);
        }
      } else {
        downloadPhase = false;
        if (done >= 2) {
          disarmWatchdog();
        } else if (done >= 1) {
          // Refresh GPU watchdog after adapter/shader compile + TempoCalibrator finish.
          armWatchdog(WEBGPU_STARTUP_WATCHDOG_MS, true);
        }
      }
      progress(done, total, loading);
    };
    const gpuPartial = onPartial
      ? (out: Performance, doneW: number, totalW: number, readyNotes: number) => {
          disarmWatchdog();
          forwardPartial('WebGPU')?.(out, doneW, totalW, readyNotes);
        }
      : undefined;
    armWatchdog();
    try {
      const output = await runWorker(request, 'WebGPU', gpuProgress, gpuAbort.signal, gpuPartial);
      disarmWatchdog();
      return { ...output, backend: 'WebGPU' };
    } catch (error) {
      disarmWatchdog();
      signal.throwIfAborted();
      if (!(error instanceof BackendError)) throw error;
      console.warn(`${request.model} WebGPU unavailable; retrying the same take on WASM:`, error);
    } finally {
      disarmWatchdog();
      signal.removeEventListener('abort', onCallerAbort);
    }
  }
  const output = await runWorker(request, 'WASM', progress, signal, forwardPartial('WASM'));
  return { ...output, backend: 'WASM' };
}
