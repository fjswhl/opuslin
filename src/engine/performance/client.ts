import type { Midi } from '@tonejs/midi';
import type { RawArpeggioAnnotation } from '../arpeggio';
import type { ScoreOrnament } from '../ornaments';
import { velocityFeature } from './expression';
import { metronomeMidi } from './holds';
import type { Backend, InputNote, ModelScore, Performance, Progress, RenderRequest, PerformanceMarks, Update } from './types';

const ORNAMENT_KIND_ID: Record<string, number> = {
  trill: 1,
  prall: 1,
  upprall: 1,
  downprall: 1,
  turn: 2,
  reverseturn: 3,
  mordent: 4,
  prallmordent: 5,
};

export function modelScore(
  midi: Midi,
  composer = '',
  marks?: PerformanceMarks,
  ornaments?: ScoreOrnament[],
  arpeggios?: RawArpeggioAnnotation[],
): ModelScore {
  const ppq = midi.header.ppq;
  const arpQuarterKeys = arpeggios?.length
    ? new Set(arpeggios.map((a) => Math.round(((4 * a.num) / a.den) * 12)))
    : null;
  const notes = midi.tracks
    .flatMap((tr, track) =>
      tr.notes.map((n): InputNote => {
        const mark = marks?.get(n);
        const meter = midi.header.timeSignatures.filter((s) => s.ticks <= n.ticks).at(-1);
        const tempo = midi.header.tempos.filter((s) => s.ticks <= n.ticks).at(-1);
        const [numerator, denominator] = meter?.timeSignature ?? [4, 4];
        const quarter = n.ticks / ppq;
        const barLength = (numerator * 4) / denominator;
        const relative = Math.floor((quarter - (meter?.ticks ?? 0) / ppq) / barLength);
        const qKey = Math.round(quarter * 12);
        const isArp = Boolean(
          (mark?.notation?.[5] ?? 0) > 0 ||
            (arpQuarterKeys && (arpQuarterKeys.has(qKey) || arpQuarterKeys.has(qKey - 1) || arpQuarterKeys.has(qKey + 1))),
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
          barStart: mark?.measureStart != null ? mark.measureStart / ppq : (meter?.ticks ?? 0) / ppq + relative * barLength,
          numerator,
          denominator,
          estimatedTempo: mark?.tempoHint != null,
          bpm: mark?.tempoHint ?? tempo?.bpm ?? 120,
          tempoStart: Math.min(quarter, Math.max((tempo?.ticks ?? 0) / ppq, mark?.directionStart ?? 0)),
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
  return {
    notes,
    composer,
    hasMetronome: metronomeMidi.has(midi),
    pedals: midi.tracks
      .flatMap((tr) => [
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
      ])
      .sort((a, b) => a.time - b.time),
  };
}

class BackendError extends Error {}

const WARM_IDLE_MS = 60_000;
interface WarmSlot {
  worker: Worker;
  backend: Backend;
  busy: boolean;
  prewarming: boolean;
  idleTimer: number | null;
  draining?: Promise<void> | null;
}

let warmRubato: WarmSlot | null = null;
let nextRequestId = 1;

export function isRubatoWorkerBusy(): boolean {
  return Boolean(warmRubato && (warmRubato.busy || warmRubato.draining));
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
  slot.idleTimer = window.setTimeout(() => {
    if (!slot.busy && !slot.prewarming) disposeWarmRubato(slot);
  }, WARM_IDLE_MS);
}

// Silently initialize the warm OpuslinRubato worker during idle time only if its
// model packs are already present in the local disk cache (never triggers new downloads).
export async function prewarmRubatoWorker() {
  if (warmRubato || typeof Worker === 'undefined' || typeof caches === 'undefined') return;
  let targetBackend: Backend | null = null;
  try {
    const cache = await caches.open('pianora-asset-packs-v1');
    const keys = await cache.keys();
    const hasGpu = typeof navigator !== 'undefined' && 'gpu' in navigator && !!navigator.gpu;
    if (hasGpu && keys.some((k) => new URL(k.url).pathname.startsWith('/performance-packs/rubato_wg-'))) {
      targetBackend = 'WebGPU';
    } else if (keys.some((k) => new URL(k.url).pathname.startsWith('/performance-packs/rubato-'))) {
      targetBackend = 'WASM';
    }
  } catch {
    return;
  }
  if (!targetBackend || warmRubato) return;
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const slot: WarmSlot = { worker, backend: targetBackend, busy: false, prewarming: true, idleTimer: null };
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
// consecutive pieces skip WASM/ONNX cold starts; reclaim automatically after 60 s idle.
// Heavy models still terminate immediately after completion to release memory.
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
  onPartial?: (output: Performance, doneWindows: number, totalWindows: number, readyNotes: number) => void,
): Promise<Performance> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const reusable = request.model === 'rubato';
    let slot: WarmSlot | null = null;
    let worker: Worker;

    const run = async () => {
      if (reusable && warmRubato?.backend === backend && warmRubato.draining) {
        await warmRubato.draining.catch(() => {});
        if (signal.aborted) return reject(signal.reason);
      }
      if (reusable && warmRubato?.backend === backend && !warmRubato.busy) {
        slot = warmRubato;
        if (slot.idleTimer !== null) {
          clearTimeout(slot.idleTimer);
          slot.idleTimer = null;
        }
        slot.busy = true;
        worker = slot.worker;
      } else {
        if (reusable && warmRubato && !warmRubato.busy) disposeWarmRubato(warmRubato);
        worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
        if (reusable && !warmRubato) {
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
        request.model === 'rubato' &&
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
        for (const p of helperPorts) try { p.close(); } catch {}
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
        if (slot && backend === 'WebGPU') {
          detach();
          const s = slot;
          s.draining = new Promise<void>((done) => {
            const end = (drop: boolean) => {
              clearTimeout(t);
              worker.removeEventListener('message', onMsg);
              worker.removeEventListener('error', onErr);
              s.draining = null;
              if (drop) disposeWarmRubato(s);
              else { s.busy = false; scheduleWarmReclaim(s); }
              done();
            };
            const onMsg = ({ data }: MessageEvent<Update>) => {
              if ((data.id === undefined || data.id === id) &&
                  (data.status === 'cancelled' || data.status === 'result' || data.status === 'error' || data.status === 'backend-error')) {
                end(data.status === 'backend-error');
              }
            };
            const onErr = () => end(true);
            const t = window.setTimeout(() => end(true), 800);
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
      const onMessage = ({ data }: MessageEvent<Update>) => {
        if (settled || (data.id !== undefined && data.id !== id)) return;
        if (data.status === 'progress') return progress(data.done, data.total, data.loading);
        if (data.status === 'partial') return onPartial?.(data.output, data.doneWindows, data.totalWindows, data.readyNotes);
        if (data.status === 'ready') return;
        settled = true;
        if (data.status === 'result') { finish(); return resolve(data.output); }
        if (data.status === 'cancelled') { finish(); return reject(new DOMException('Aborted', 'AbortError')); }
        kill();
        reject(data.status === 'backend-error' ? new BackendError(data.message) : new Error(data.message));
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
  const ornReady =
    request.model === 'rubato' ? import('./ornamentNetV5').then((m) => m.ensureOrnamentNetV5()).catch(() => null) : null;
  const forwardPartial = (backend: Backend) =>
    onPartial
      ? (out: Performance, doneW: number, totalW: number, readyNotes: number) => {
          const emit = () => {
            if (!signal.aborted) onPartial({ ...out, backend }, doneW, totalW, readyNotes);
          };
          if (ornReady) void ornReady.then(emit);
          else emit();
        }
      : undefined;
  if (preferGPU && (request.model === 'rubato' || request.model === 'dexter') && 'gpu' in navigator && navigator.gpu) {
    try {
      const output = await runWorker(request, 'WebGPU', progress, signal, forwardPartial('WebGPU'));
      if (ornReady) await ornReady;
      return { ...output, backend: 'WebGPU' };
    } catch (error) {
      signal.throwIfAborted();
      if (!(error instanceof BackendError)) throw error;
      console.warn(`${request.model} WebGPU unavailable; retrying the same take on WASM:`, error);
    }
  }
  const output = await runWorker(request, 'WASM', progress, signal, forwardPartial('WASM'));
  if (ornReady) await ornReady;
  return { ...output, backend: 'WASM' };
}
