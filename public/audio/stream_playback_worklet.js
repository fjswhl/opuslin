/**
 * Ultra-lightweight real-time AudioWorklet ring-buffer player for Opuslin.
 *
 * All SoundFont synthesis, Vorbis decoding, sample-accurate note/pedal
 * scheduling, and sympathetic string resonance run inside `pianoSynthWorker.ts`
 * with an adaptive pre-rendered PCM jitter buffer (~106–170 ms default, expanding
 * up to ~680 ms if an OS/Bluetooth audio sink pulls giant synchronous bursts).
 *
 * This processor does only flat TypedArray copies (< 0.01 ms per 128-sample
 * quantum) with monotonic sequence-based credit accounting so chunks can never
 * leak across generation races or underruns.
 */

const CHUNK_FRAMES = 1024;
const RING_CAP = 48;
const MAX_TARGET_CHUNKS = 32;
const FADE_SAMPLES = 64;

class StreamPlaybackProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const opts = options?.processorOptions ?? {};
    const target = Number(opts.targetChunks);
    this.targetChunks = Number.isFinite(target)
      ? Math.max(4, Math.min(MAX_TARGET_CHUNKS, Math.round(target)))
      : 8;
    const minPrime = Number(opts.minPrimeChunks);
    this.minPrimeChunks = Number.isFinite(minPrime)
      ? Math.max(1, Math.min(this.targetChunks, Math.round(minPrime)))
      : 2;

    // Pre-allocated circular queue (zero real-time GC)
    this.ringBufs = new Array(RING_CAP).fill(null);
    this.ringSeq = new Int32Array(RING_CAP);
    this.ringStartSec = new Float64Array(RING_CAP);
    this.ringEndSec = new Float64Array(RING_CAP);
    this.ringFrames = new Int32Array(RING_CAP);
    this.ringEnded = new Uint8Array(RING_CAP);
    this.head = 0;
    this.tail = 0;
    this.count = 0;
    this.readOffset = 0;
    this.chunkClockSent = false;

    this.generation = 0;
    this.primed = false;
    this.active = false;
    this.workerPort = null;
    this.lastConsumedSeq = 0;
    this.underrunCount = 0;
    this.inUnderrun = false;

    // Smooth click-free micro-fade state for pause/stop/seek or extreme underrun
    this.lastL = 0;
    this.lastR = 0;
    this.fadeRem = 0;
    this.fadeLen = FADE_SAMPLES;
    this.fadeStartL = 0;
    this.fadeStartR = 0;

    this.port.onmessage = (e) => {
      const msg = e.data;
      if (!msg) return;
      if (msg.type === 'connectPort' && e.ports && e.ports[0]) {
        this.bindWorkerPort(e.ports[0]);
      } else if (msg.type === 'flush') {
        const nextGen = (msg.generation ?? this.generation + 1) | 0;
        if (nextGen < this.generation) return;
        this.flush(nextGen, false);
      } else if (msg.type === 'start') {
        const nextGen = (msg.generation ?? this.generation + 1) | 0;
        if (nextGen < this.generation) return;
        // Worker chunks for nextGen may already have arrived on workerPort before
        // this control message reached streamNode.port — never discard them.
        if (nextGen === this.generation && this.active) return;
        this.flush(nextGen, true);
      }
    };
  }

  bindWorkerPort(port) {
    this.workerPort = port;
    port.onmessage = (e) => {
      const msg = e.data;
      if (!msg || !msg.buf) return;
      const gen = msg.generation | 0;
      if (gen < this.generation) {
        this.recycleBuffer(msg.buf, false);
        return;
      }
      if (gen > this.generation) {
        this.flush(gen, true);
      }
      if (!this.active) {
        this.recycleBuffer(msg.buf, false);
        return;
      }
      if (this.count >= RING_CAP) {
        // Queue unexpectedly full — recycle without losing ownership.
        this.recycleBuffer(msg.buf, false);
        return;
      }
      const idx = this.tail;
      this.ringBufs[idx] = msg.buf;
      this.ringSeq[idx] = msg.seq | 0;
      this.ringStartSec[idx] = msg.startSongSec ?? 0;
      this.ringEndSec[idx] = msg.endSongSec ?? 0;
      this.ringFrames[idx] = msg.frames > 0 ? msg.frames : CHUNK_FRAMES;
      this.ringEnded[idx] = msg.ended ? 1 : 0;
      this.tail = (idx + 1) % RING_CAP;
      this.count++;
      if (!this.primed && (this.count >= this.minPrimeChunks || msg.ended)) {
        this.primed = true;
      }
    };
  }

  recycleBuffer(buf, requestMore) {
    if (!buf || !this.workerPort) return;
    try {
      this.workerPort.postMessage(
        {
          type: requestMore ? 'needChunk' : 'recycle',
          generation: this.generation,
          consumedSeq: this.lastConsumedSeq,
          queuedChunks: this.count,
          targetChunks: this.targetChunks,
          buf,
        },
        [buf.buffer],
      );
    } catch {
      /* port closed */
    }
  }

  notifyUnderrun() {
    if (!this.workerPort) return;
    this.underrunCount++;
    // Adaptively expand jitter buffer if an OS/Bluetooth audio sink pulls giant bursts.
    if (this.targetChunks < MAX_TARGET_CHUNKS) {
      this.targetChunks = Math.min(MAX_TARGET_CHUNKS, this.targetChunks + 4);
    }
    try {
      this.workerPort.postMessage({
        type: 'underrun',
        generation: this.generation,
        consumedSeq: this.lastConsumedSeq,
        queuedChunks: this.count,
        targetChunks: this.targetChunks,
      });
    } catch {
      /* port closed */
    }
  }

  startFadeOut() {
    if (Math.abs(this.lastL) > 1e-5 || Math.abs(this.lastR) > 1e-5) {
      this.fadeStartL = this.lastL;
      this.fadeStartR = this.lastR;
      this.fadeLen = FADE_SAMPLES;
      this.fadeRem = FADE_SAMPLES;
    } else {
      this.fadeRem = 0;
    }
  }

  flush(nextGeneration, keepActive) {
    if (this.active) this.startFadeOut();
    this.generation = nextGeneration | 0;
    this.primed = false;
    this.active = Boolean(keepActive);
    this.readOffset = 0;
    this.chunkClockSent = false;
    this.lastConsumedSeq = 0;
    this.underrunCount = 0;
    this.inUnderrun = false;
    while (this.count > 0) {
      const idx = this.head;
      const buf = this.ringBufs[idx];
      this.ringBufs[idx] = null;
      this.head = (idx + 1) % RING_CAP;
      this.count--;
      this.recycleBuffer(buf, false);
    }
  }

  process(_inputs, outputs) {
    const output = outputs[0];
    if (!output || output.length === 0) return true;
    const outL = output[0];
    const outR = output[1] || outL;
    const n = outL.length;

    // Drain any click-free fade-out first when stopped or switching seek position
    if (this.fadeRem > 0 && (!this.active || !this.primed || this.count === 0)) {
      const total = this.fadeLen;
      for (let i = 0; i < n; i++) {
        if (this.fadeRem > 0) {
          this.fadeRem--;
          const gain = this.fadeRem / total;
          outL[i] = this.fadeStartL * gain;
          outR[i] = this.fadeStartR * gain;
        } else {
          outL[i] = 0;
          outR[i] = 0;
        }
      }
      this.lastL = outL[n - 1];
      this.lastR = outR[n - 1];
      return true;
    }

    if (!this.active || !this.primed || this.count === 0) {
      if (this.active && this.primed && this.count === 0 && !this.inUnderrun) {
        this.inUnderrun = true;
        this.notifyUnderrun();
      }
      // If active playback briefly starves, micro-fade to 0 instead of hard step click
      if (Math.abs(this.lastL) > 1e-5 || Math.abs(this.lastR) > 1e-5) {
        const len = Math.min(n, 32);
        for (let i = 0; i < len; i++) {
          const g = 1 - (i + 1) / len;
          outL[i] = this.lastL * g;
          outR[i] = this.lastR * g;
        }
        for (let i = len; i < n; i++) {
          outL[i] = 0;
          outR[i] = 0;
        }
      } else {
        outL.fill(0);
        outR.fill(0);
      }
      this.lastL = 0;
      this.lastR = 0;
      return true;
    }

    this.inUnderrun = false;

    // Copy samples from ring queue (cross-chunk safe even if block size != 128)
    let written = 0;
    while (written < n && this.count > 0) {
      const idx = this.head;
      const buf = this.ringBufs[idx];
      const frames = this.ringFrames[idx];

      if (!this.chunkClockSent) {
        this.chunkClockSent = true;
        this.port.postMessage({
          type: 'clock',
          generation: this.generation,
          songSec: this.ringStartSec[idx],
          audioTime: currentTime + written / sampleRate,
          queued: this.count,
          target: this.targetChunks,
          underruns: this.underrunCount,
        });
      }

      const avail = frames - this.readOffset;
      const take = Math.min(n - written, avail);
      const srcOffL = this.readOffset;
      const srcOffR = CHUNK_FRAMES + this.readOffset;
      for (let i = 0; i < take; i++) {
        outL[written + i] = buf[srcOffL + i];
        outR[written + i] = buf[srcOffR + i];
      }
      written += take;
      this.readOffset += take;

      if (this.readOffset >= frames) {
        const ended = this.ringEnded[idx] === 1;
        this.lastConsumedSeq = this.ringSeq[idx];
        this.ringBufs[idx] = null;
        this.head = (idx + 1) % RING_CAP;
        this.count--;
        this.readOffset = 0;
        this.chunkClockSent = false;
        this.recycleBuffer(buf, !ended);
        if (ended) {
          this.active = false;
          this.primed = false;
          this.port.postMessage({ type: 'ended', generation: this.generation });
          break;
        }
      }
    }

    if (written < n) {
      for (let i = written; i < n; i++) {
        outL[i] = 0;
        outR[i] = 0;
      }
    }

    // If a brief seek crossfade was still active on the first 64 samples, blend smoothly
    if (this.fadeRem > 0) {
      const total = this.fadeLen;
      for (let i = 0; i < n && this.fadeRem > 0; i++) {
        this.fadeRem--;
        const gOld = this.fadeRem / total;
        const gNew = 1 - gOld;
        outL[i] = outL[i] * gNew + this.fadeStartL * gOld;
        outR[i] = outR[i] * gNew + this.fadeStartR * gOld;
      }
    }

    this.lastL = outL[n - 1];
    this.lastR = outR[n - 1];
    return true;
  }
}

registerProcessor('stream-playback-processor', StreamPlaybackProcessor);
