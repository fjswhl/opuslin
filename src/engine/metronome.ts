/**
 * Shared hardware-clock WebAudio metronome, click synthesizer, and count-in runner.
 * Schedules oscillator clicks directly on AudioContext.currentTime through a dedicated
 * dry GainNode connected straight to ctx.destination (bypassing hall convolution reverb).
 */

import type { BeatPoint, CountInPlan } from './scoreStructure';

export type MetronomeMode = 'beat' | 'downbeat';
export type CountInBars = 0 | 1 | 2;

export interface MetronomeSettings {
  enabled: boolean;
  mode: MetronomeMode;
  /** Linear gain multiplier in [0, 1]. */
  volume: number;
}

export interface MetronomePulse {
  beatInBar: number;
  beatsPerBar: number;
  isDownbeat: boolean;
  bar: number;
  isCountIn: boolean;
  countInIndex?: number;
  countInTotal?: number;
  audioTime: number;
}

export const DEFAULT_METRONOME_SETTINGS: MetronomeSettings = {
  enabled: false,
  mode: 'beat',
  volume: 0.7,
};

const DOWNBEAT_FREQ_HZ = 1180;
const BEAT_FREQ_HZ = 820;
const DOWNBEAT_BASE_GAIN = 0.22;
const BEAT_BASE_GAIN = 0.13;
const CLICK_DECAY_SEC = 0.045;
const CLICK_STOP_SEC = 0.05;

interface ScheduledClickNode {
  osc: OscillatorNode;
  gain: GainNode;
  stopAt: number;
}

export function clampMetronomeVolume(volume: number): number {
  if (!Number.isFinite(volume)) return DEFAULT_METRONOME_SETTINGS.volume;
  return Math.max(0, Math.min(1, volume));
}

/**
 * Schedule a single dry triangle-wave woodblock click at an exact AudioContext timestamp.
 */
export function scheduleMetronomeClick(
  ctx: AudioContext,
  destination: AudioNode,
  atTime: number,
  isDownbeat: boolean,
  volume = 1,
): ScheduledClickNode | null {
  const level = clampMetronomeVolume(volume);
  if (level <= 0.001) return null;
  const startAt = Math.max(ctx.currentTime, atTime);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const peak = (isDownbeat ? DOWNBEAT_BASE_GAIN : BEAT_BASE_GAIN) * level;

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(isDownbeat ? DOWNBEAT_FREQ_HZ : BEAT_FREQ_HZ, startAt);
  gain.gain.setValueAtTime(Math.max(0.0002, peak), startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + CLICK_DECAY_SEC);

  osc.connect(gain);
  gain.connect(destination);
  osc.start(startAt);
  const stopAt = startAt + CLICK_STOP_SEC;
  osc.stop(stopAt);
  return { osc, gain, stopAt };
}

/**
 * Dedicated dry output bus connected directly to ctx.destination.
 * Tracks every scheduled oscillator so stop/pause/seek/cancel silences pending clicks immediately.
 */
export class DryMetronomeBus {
  private ctx: AudioContext | null = null;
  private dryGain: GainNode | null = null;
  private activeNodes: ScheduledClickNode[] = [];

  private ensureBus(ctx: AudioContext): GainNode {
    if (this.ctx !== ctx || !this.dryGain) {
      this.cancelAll();
      this.ctx = ctx;
      const gain = ctx.createGain();
      gain.gain.value = 1;
      gain.connect(ctx.destination);
      this.dryGain = gain;
    }
    return this.dryGain;
  }

  scheduleClick(ctx: AudioContext, atTime: number, isDownbeat: boolean, volume: number): boolean {
    const bus = this.ensureBus(ctx);
    const now = ctx.currentTime;
    // Prune completed nodes
    if (this.activeNodes.length > 0) {
      this.activeNodes = this.activeNodes.filter((n) => n.stopAt > now - 0.01);
    }
    const node = scheduleMetronomeClick(ctx, bus, atTime, isDownbeat, volume);
    if (!node) return false;
    this.activeNodes.push(node);
    node.osc.onended = () => {
      const idx = this.activeNodes.indexOf(node);
      if (idx !== -1) this.activeNodes.splice(idx, 1);
      try {
        node.osc.disconnect();
        node.gain.disconnect();
      } catch { /* ignore already-disconnected nodes */ }
    };
    return true;
  }

  cancelAll(): void {
    const ctx = this.ctx;
    const nodes = this.activeNodes;
    this.activeNodes = [];
    if (!ctx || nodes.length === 0) return;
    const now = ctx.currentTime;
    for (const node of nodes) {
      node.osc.onended = null;
      try {
        node.gain.gain.cancelScheduledValues(now);
        node.gain.gain.setValueAtTime(0.0001, now);
        node.osc.stop(now);
      } catch { /* ignore oscillators that already stopped */ }
      try {
        node.osc.disconnect();
        node.gain.disconnect();
      } catch { /* ignore */ }
    }
  }
}

/**
 * Lookahead steady-BPM metronome scheduler on AudioContext.currentTime (zero setInterval drift).
 * Used by LiveMicCapture and standalone steady-tempo practice.
 */
export class SteadyMetronomeScheduler {
  private readonly bus = new DryMetronomeBus();
  private timer: ReturnType<typeof setInterval> | null = null;
  private ctx: AudioContext | null = null;
  private beatIndex = 0;
  private nextBeatAudioTime = 0;
  private beatIntervalSec = 0.5;
  private beatsPerBar = 4;
  private volume = 0.65;
  private mode: MetronomeMode = 'beat';
  private active = false;

  start(
    ctx: AudioContext,
    bpm: number,
    beatsPerBar = 4,
    options?: { volume?: number; mode?: MetronomeMode; startAtAudioTime?: number },
  ): void {
    this.stop();
    const clampedBpm = Math.max(30, Math.min(240, Number.isFinite(bpm) ? bpm : 120));
    this.ctx = ctx;
    this.beatIntervalSec = 60 / clampedBpm;
    this.beatsPerBar = Math.max(1, Math.round(beatsPerBar || 4));
    this.volume = clampMetronomeVolume(options?.volume ?? 0.65);
    this.mode = options?.mode ?? 'beat';
    this.beatIndex = 0;
    this.nextBeatAudioTime = Math.max(ctx.currentTime + 0.005, options?.startAtAudioTime ?? ctx.currentTime + 0.005);
    this.active = true;

    const pump = () => {
      if (!this.active || !this.ctx) return;
      const horizon = this.ctx.currentTime + 0.14;
      while (this.nextBeatAudioTime <= horizon) {
        const isDownbeat = this.beatIndex % this.beatsPerBar === 0;
        if (this.mode === 'beat' || isDownbeat) {
          this.bus.scheduleClick(this.ctx, this.nextBeatAudioTime, isDownbeat, this.volume);
        }
        this.beatIndex++;
        this.nextBeatAudioTime += this.beatIntervalSec;
      }
    };

    pump();
    this.timer = globalThis.setInterval(pump, 30);
  }

  stop(): void {
    this.active = false;
    if (this.timer !== null) {
      globalThis.clearInterval(this.timer);
      this.timer = null;
    }
    this.bus.cancelAll();
    this.ctx = null;
  }
}

/**
 * Score-aligned beat-grid metronome scheduler synchronized to StudioGrandPianoPlayer's
 * hardware AudioContext playback anchor (genAnchorAudioTime for SF2 or startAudioSec for preview).
 */
export class ScoreMetronomeScheduler {
  private readonly bus = new DryMetronomeBus();
  private beats: BeatPoint[] = [];
  private settings: MetronomeSettings = { ...DEFAULT_METRONOME_SETTINGS };
  private nextBeatIdx = 0;
  private lastScheduledBeatIdx = -1;
  private pulseTimers: Array<ReturnType<typeof setTimeout>> = [];
  private onPulse?: (pulse: MetronomePulse | null) => void;

  constructor(onPulse?: (pulse: MetronomePulse | null) => void) {
    this.onPulse = onPulse;
  }

  getSettings(): MetronomeSettings {
    return { ...this.settings };
  }

  getBeats(): readonly BeatPoint[] {
    return this.beats;
  }

  setBeats(beats: BeatPoint[], currentSongSec?: number): void {
    this.beats = beats;
    if (currentSongSec !== undefined) {
      this.resetToSongTime(currentSongSec);
    } else {
      this.nextBeatIdx = 0;
      this.lastScheduledBeatIdx = -1;
    }
  }

  setSettings(patch: Partial<MetronomeSettings>, currentSongSec?: number): void {
    const prevEnabled = this.settings.enabled;
    const prevMode = this.settings.mode;
    this.settings = {
      enabled: patch.enabled ?? this.settings.enabled,
      mode: patch.mode ?? this.settings.mode,
      volume: patch.volume !== undefined ? clampMetronomeVolume(patch.volume) : this.settings.volume,
    };
    if (!this.settings.enabled) {
      this.cancelScheduled();
      return;
    }
    if ((!prevEnabled || prevMode !== this.settings.mode) && currentSongSec !== undefined) {
      this.resetToSongTime(currentSongSec);
    }
  }

  resetToSongTime(songSec: number): void {
    this.cancelScheduled();
    const target = Math.max(0, songSec - 0.005);
    let lo = 0;
    let hi = this.beats.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.beats[mid].time < target) lo = mid + 1;
      else hi = mid;
    }
    this.nextBeatIdx = lo;
    this.lastScheduledBeatIdx = lo - 1;
  }

  scheduleAhead(
    ctx: AudioContext,
    anchorAudioTime: number,
    anchorSongSec: number,
    lookaheadSec = 0.22,
    playbackRate = 1,
  ): number {
    if (!this.settings.enabled || !this.beats.length) return 0;
    const rate = Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1;
    const nowAudio = ctx.currentTime;
    const horizonAudio = nowAudio + lookaheadSec;
    let scheduled = 0;

    while (this.nextBeatIdx < this.beats.length) {
      const beat = this.beats[this.nextBeatIdx];
      const targetAudio = anchorAudioTime + (beat.time - anchorSongSec) / rate;
      if (targetAudio > horizonAudio) break;
      this.nextBeatIdx++;

      // Skip beats that are already well in the past (> 25 ms ago)
      if (targetAudio < nowAudio - 0.025) continue;
      if (this.nextBeatIdx - 1 <= this.lastScheduledBeatIdx) continue;
      this.lastScheduledBeatIdx = this.nextBeatIdx - 1;

      if (this.settings.mode === 'downbeat' && !beat.isDownbeat) continue;

      const clampedAudio = Math.max(nowAudio + 0.002, targetAudio);
      if (this.bus.scheduleClick(ctx, clampedAudio, beat.isDownbeat, this.settings.volume)) {
        scheduled++;
      }

      if (this.onPulse) {
        const delayMs = Math.max(0, Math.round((clampedAudio - ctx.currentTime) * 1000));
        const pulse: MetronomePulse = {
          beatInBar: beat.beatInBar,
          beatsPerBar: beat.beatsPerBar,
          isDownbeat: beat.isDownbeat,
          bar: beat.bar,
          isCountIn: false,
          audioTime: clampedAudio,
        };
        if (delayMs === 0) {
          this.onPulse(pulse);
        } else {
          const id = globalThis.setTimeout(() => {
            const idx = this.pulseTimers.indexOf(id);
            if (idx !== -1) this.pulseTimers.splice(idx, 1);
            this.onPulse?.(pulse);
          }, delayMs);
          this.pulseTimers.push(id);
        }
      }
    }
    return scheduled;
  }

  cancelScheduled(): void {
    this.bus.cancelAll();
    for (const id of this.pulseTimers) globalThis.clearTimeout(id);
    this.pulseTimers.length = 0;
    this.onPulse?.(null);
  }

  stop(): void {
    this.cancelScheduled();
    this.nextBeatIdx = 0;
    this.lastScheduledBeatIdx = -1;
  }
}

/**
 * Hardware-clock count-in runner that plays 1 or 2 full bars in the target bar's
 * time signature and local tempo, emitting visual pulses and resolving on the exact downbeat.
 */
export class CountInRunner {
  private readonly bus = new DryMetronomeBus();
  private generation = 0;
  private timers: Array<ReturnType<typeof setTimeout>> = [];
  private activeResolve: ((completed: boolean) => void) | null = null;
  private onPulse?: (pulse: MetronomePulse | null) => void;

  constructor(onPulse?: (pulse: MetronomePulse | null) => void) {
    this.onPulse = onPulse;
  }

  get isActive(): boolean {
    return this.activeResolve !== null;
  }

  async start(ctx: AudioContext, plan: CountInPlan, volume: number): Promise<boolean> {
    this.cancel();
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const gen = ++this.generation;
    const totalBeats = Math.max(1, plan.totalBeats);
    const beatsPerBar = Math.max(1, plan.beatsPerBar);
    const beatDur = Math.max(0.15, Math.min(2.5, plan.beatDuration));
    const clickVol = Math.max(0.25, clampMetronomeVolume(volume));
    const startAudio = ctx.currentTime + 0.03;

    return new Promise<boolean>((resolve) => {
      this.activeResolve = resolve;

      // Schedule every count-in click directly on AudioContext.currentTime (zero JS timer jitter)
      for (let i = 0; i < totalBeats; i++) {
        const beatInBar = i % beatsPerBar;
        const isDownbeat = beatInBar === 0;
        const beatAudioTime = startAudio + i * beatDur;
        this.bus.scheduleClick(ctx, beatAudioTime, isDownbeat, clickVol);

        const delayMs = Math.max(0, Math.round((beatAudioTime - ctx.currentTime) * 1000));
        const pulse: MetronomePulse = {
          beatInBar,
          beatsPerBar,
          isDownbeat,
          bar: plan.startBar,
          isCountIn: true,
          countInIndex: i + 1,
          countInTotal: totalBeats,
          audioTime: beatAudioTime,
        };
        const timerId = globalThis.setTimeout(() => {
          if (gen !== this.generation) return;
          this.onPulse?.(pulse);
        }, delayMs);
        this.timers.push(timerId);
      }

      // Resolve on the exact downbeat after the final count-in beat
      const endAudioTime = startAudio + totalBeats * beatDur;
      const totalMs = Math.max(0, Math.round((endAudioTime - ctx.currentTime) * 1000));
      const doneTimer = globalThis.setTimeout(() => {
        if (gen !== this.generation) return;
        this.clearTimers();
        this.activeResolve = null;
        this.onPulse?.(null);
        resolve(true);
      }, totalMs);
      this.timers.push(doneTimer);
    });
  }

  cancel(): void {
    this.generation++;
    this.clearTimers();
    this.bus.cancelAll();
    const resolve = this.activeResolve;
    this.activeResolve = null;
    this.onPulse?.(null);
    if (resolve) resolve(false);
  }

  private clearTimers(): void {
    for (const id of this.timers) globalThis.clearTimeout(id);
    this.timers.length = 0;
  }
}
