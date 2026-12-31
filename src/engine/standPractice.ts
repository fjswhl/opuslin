import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from './arpeggio';
import type { followTimeline } from './followScore';
import { splitSingleTrackPianoMidi } from './midiHandSplit';
import { withSustain } from './performance/playback';
import type { Pedal } from './performance/types';
import type { HandPracticeMode } from './scoreFollow/types';
import { handsFor, measureGrid, staffByMidi } from './scoreStructure';

export type PracticeTimeline = ReturnType<typeof followTimeline>;
export type PracticeHand = 'left' | 'right';
export type CountInBars = 0 | 1 | 2;

export interface PracticeTrack {
  notes: SimpleNote[];
  pedals: Pedal[];
  handByNote: Map<SimpleNote, PracticeHand>;
  duration: number;
  handsEstimated: boolean;
  hasLeftHand: boolean;
  hasRightHand: boolean;
}

export interface PracticePlayback {
  notes: SimpleNote[];
  pedals: Pedal[];
  duration: number;
  tempoPct: number;
  tempoScale: number;
  handMode: HandPracticeMode;
  toPlaybackTime: (scoreSec: number) => number;
  toScoreTime: (playbackSec: number) => number;
}

export interface LoopSpan {
  startBar: number;
  endBar: number;
  startSec: number;
  endSec: number;
  startIndex: number;
  endIndex: number;
}

export interface MetronomeBeat {
  scoreSec: number;
  barNumber: number;
  beatInBar: number;
  beatsPerBar: number;
  beatDurationSec: number;
  isDownbeat: boolean;
}

export const MIN_TEMPO_PCT = 50;
export const MAX_TEMPO_PCT = 150;
export const TEMPO_STEP_PCT = 5;

export function clampTempoPct(pct: number): number {
  if (!Number.isFinite(pct)) return 100;
  return Math.max(MIN_TEMPO_PCT, Math.min(MAX_TEMPO_PCT, Math.round(pct)));
}

/**
 * Extracts playable notes, sustain/soft pedals, and per-note hand assignments directly
 * from a score's `Midi`, ensuring direct Stand opens work without Studio state.
 */
export function extractPracticeTrack(midi: Midi): PracticeTrack {
  if (!Array.isArray(midi?.tracks)) {
    return {
      notes: [],
      pedals: [],
      handByNote: new Map(),
      duration: midi?.duration || 0,
      handsEstimated: false,
      hasLeftHand: false,
      hasRightHand: false,
    };
  }
  const melodicTracks = midi.tracks.filter((t) => t.notes.length > 0 && t.channel !== 9);
  const explicitStaves = staffByMidi.get(midi);
  const hasExplicitStaffMeta = Boolean(
    explicitStaves && Array.from(explicitStaves.values()).some((staff) => staff >= 2),
  );

  let workingMidi = midi;
  let usedHeuristicSplit = false;
  if (melodicTracks.length === 1 && !hasExplicitStaffMeta) {
    const cloned = midi.clone();
    if (splitSingleTrackPianoMidi(cloned)) {
      workingMidi = cloned;
      usedHeuristicSplit = true;
    }
  }

  const notes: SimpleNote[] = [];
  const pedals: Pedal[] = [];
  for (const track of workingMidi.tracks) {
    if (track.channel === 9) continue;
    for (const n of track.notes) {
      notes.push({
        p: n.midi,
        s: n.time,
        d: Math.max(0.02, n.duration),
        v: Math.max(1, Math.min(127, Math.round(n.velocity * 127))),
        scoreTime: n.time,
      });
    }
    for (const cc of track.controlChanges[64] ?? []) {
      pedals.push({ number: 64, time: cc.time, value: Math.round(cc.value * 127) });
    }
    for (const cc of track.controlChanges[67] ?? []) {
      pedals.push({ number: 67, time: cc.time, value: Math.round(cc.value * 127) });
    }
  }

  notes.sort((a, b) => a.s - b.s || a.p - b.p);
  pedals.sort((a, b) => a.time - b.time);

  const { hand, estimated } = handsFor(workingMidi, notes);
  let hasLeftHand = false;
  let hasRightHand = false;
  for (const h of hand.values()) {
    if (h === 'left') hasLeftHand = true;
    else hasRightHand = true;
  }

  const noteEnd = notes.reduce((end, n) => Math.max(end, n.s + n.d), 0);
  const duration = Math.max(noteEnd, midi.duration || 0);

  return {
    notes,
    pedals,
    handByNote: hand,
    duration,
    handsEstimated: estimated || usedHeuristicSplit,
    hasLeftHand,
    hasRightHand,
  };
}

/**
 * Filters notes by hand isolation mode and scales note/pedal timestamps cleanly
 * according to `tempoPct` (50%–150%) while keeping every MIDI pitch intact.
 */
export function buildPracticePlayback(
  track: PracticeTrack,
  tempoPct: number,
  handMode: HandPracticeMode,
): PracticePlayback {
  const clampedTempo = clampTempoPct(tempoPct);
  const tempoScale = 100 / clampedTempo;

  const filtered =
    handMode === 'both'
      ? track.notes
      : track.notes.filter((n) => {
          const h = track.handByNote.get(n);
          return handMode === 'rh' ? h === 'right' : h === 'left';
        });

  const scaledNotes: SimpleNote[] = filtered.map((n) => ({
    ...n,
    s: n.s * tempoScale,
    d: Math.max(0.02, n.d * tempoScale),
    scoreTime: n.scoreTime ?? n.s,
  }));

  const scaledPedals: Pedal[] = track.pedals.map((cc) => ({
    ...cc,
    time: cc.time * tempoScale,
  }));

  const sustainedNotes =
    scaledPedals.length > 0 ? withSustain(scaledNotes, scaledPedals, false) : scaledNotes;

  const duration = Math.max(
    track.duration * tempoScale,
    sustainedNotes.reduce((end, n) => Math.max(end, n.s + n.d), 0),
  );

  return {
    notes: sustainedNotes,
    pedals: scaledPedals,
    duration,
    tempoPct: clampedTempo,
    tempoScale,
    handMode,
    toPlaybackTime: (scoreSec: number) => Math.max(0, scoreSec * tempoScale),
    toScoreTime: (playbackSec: number) => Math.max(0, playbackSec / tempoScale),
  };
}

/**
 * Resolves printed measure numbers `[barA, barB]` into a contiguous timeline span,
 * handling repeats by preferring the tightest forward occurrence nearest to `pivotBar`.
 */
export function resolveLoopSpan(
  timeline: PracticeTimeline,
  barA: number,
  barB: number,
  pivotBar?: number,
): LoopSpan | null {
  if (!timeline.length) return null;
  const startBar = Math.min(barA, barB);
  const endBar = Math.max(barA, barB);

  let pivotIndex = 0;
  if (pivotBar !== undefined) {
    const idx = timeline.findIndex((entry) => entry.bar.number === pivotBar);
    if (idx >= 0) pivotIndex = idx;
  }

  let best: LoopSpan | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < timeline.length; i++) {
    if (timeline[i].bar.number !== startBar) continue;
    for (let j = i; j < timeline.length; j++) {
      if (timeline[j].bar.number !== endBar) continue;
      const spanLen = j - i;
      const dist = Math.abs(i - pivotIndex);
      const score = spanLen * 1000 + dist;
      if (score < bestScore) {
        bestScore = score;
        best = {
          startBar,
          endBar,
          startSec: timeline[i].scoreStart,
          endSec: Math.max(timeline[i].scoreStart + 0.05, timeline[j].scoreEnd),
          startIndex: i,
          endIndex: j,
        };
      }
      break;
    }
  }

  return best;
}

function timeSignatureAtTick(midi: Midi, tick: number): [number, number] {
  const sigs = midi.header.timeSignatures;
  let chosen: [number, number] = [4, 4];
  for (const sig of sigs) {
    if (sig.ticks <= tick + 1) {
      chosen = [sig.timeSignature[0] || 4, sig.timeSignature[1] || 4];
    } else {
      break;
    }
  }
  return chosen;
}

/**
 * Returns the number of metronome beats per bar and beat unit in quarter notes
 * for a written time signature (grouping compound 6/8, 9/8, 12/8 into dotted quarters).
 */
export function meterPulse(num: number, den: number): { beatsPerBar: number; beatQuarters: number } {
  const safeNum = Math.max(1, num || 4);
  const safeDen = Math.max(1, den || 4);
  if (safeDen === 8 && safeNum >= 6 && safeNum % 3 === 0) {
    return { beatsPerBar: safeNum / 3, beatQuarters: 1.5 };
  }
  return { beatsPerBar: safeNum, beatQuarters: 4 / safeDen };
}

/**
 * Builds a time-signature-aligned metronome beat grid across the entire score timeline,
 * tracking meter changes, repeats, and tempo markings.
 */
export function buildMetronomeGrid(midi: Midi, timeline: PracticeTimeline): MetronomeBeat[] {
  const beats: MetronomeBeat[] = [];
  if (!midi?.header || typeof midi.header.secondsToTicks !== 'function') return beats;
  const ppq = Math.max(1, midi.header.ppq || 480);

  const sourceBars =
    timeline.length > 0
      ? timeline.map((entry) => ({
          barNumber: entry.bar.number,
          scoreStart: entry.scoreStart,
          scoreEnd: entry.scoreEnd,
        }))
      : measureGrid(midi, [], midi.duration).map((m, idx) => ({
          barNumber: idx + 1,
          scoreStart: m.scoreStart,
          scoreEnd: m.scoreEnd,
        }));

  for (const bar of sourceBars) {
    const startTick = Math.max(0, midi.header.secondsToTicks(bar.scoreStart));
    const endTick = Math.max(startTick + 1, midi.header.secondsToTicks(bar.scoreEnd));
    const [num, den] = timeSignatureAtTick(midi, startTick);
    const { beatsPerBar, beatQuarters } = meterPulse(num, den);
    const beatTicks = Math.max(1, Math.round(ppq * beatQuarters));
    const spanTicks = endTick - startTick;
    const count = Math.max(1, Math.min(beatsPerBar, Math.ceil((spanTicks - beatTicks * 0.15) / beatTicks)));

    for (let b = 0; b < count; b++) {
      const tick = startTick + b * beatTicks;
      if (tick >= endTick - 1) break;
      const scoreSec = midi.header.ticksToSeconds(tick);
      const nextScoreSec = midi.header.ticksToSeconds(Math.min(endTick, tick + beatTicks));
      const beatDurationSec = Math.max(0.12, nextScoreSec - scoreSec);
      beats.push({
        scoreSec,
        barNumber: bar.barNumber,
        beatInBar: b + 1,
        beatsPerBar,
        beatDurationSec,
        isDownbeat: b === 0,
      });
    }
  }

  return beats;
}

/**
 * Returns the written meter and beat duration at a given score time (used for count-in
 * and standalone metronome clicks).
 */
export function meterAtScoreTime(
  midi: Midi,
  grid: MetronomeBeat[],
  scoreSec: number,
): { beatsPerBar: number; beatDurationSec: number } {
  for (let i = grid.length - 1; i >= 0; i--) {
    if (grid[i].scoreSec <= scoreSec + 0.02) {
      return {
        beatsPerBar: grid[i].beatsPerBar,
        beatDurationSec: grid[i].beatDurationSec,
      };
    }
  }
  if (grid.length > 0) {
    return {
      beatsPerBar: grid[0].beatsPerBar,
      beatDurationSec: grid[0].beatDurationSec,
    };
  }
  if (!midi?.header || typeof midi.header.secondsToTicks !== 'function') {
    return { beatsPerBar: 4, beatDurationSec: 0.6 };
  }
  const tick = Math.max(0, midi.header.secondsToTicks(Math.max(0, scoreSec)));
  const [num, den] = timeSignatureAtTick(midi, tick);
  const { beatsPerBar, beatQuarters } = meterPulse(num, den);
  const bpm = midi.header.tempos[0]?.bpm || 100;
  return {
    beatsPerBar,
    beatDurationSec: (60 / Math.max(20, bpm)) * beatQuarters,
  };
}

export interface CountInTick {
  beatInBar: number;
  beatsPerBar: number;
  barIndex: number;
  totalBars: number;
  remainingBeats: number;
}

/**
 * Low-latency WebAudio metronome with lookahead scheduling, accented downbeats,
 * standalone beat mode, count-in, and playback-clock phase locking.
 */
export class PracticeMetronome {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private countInFinishTimer: number | null = null;
  private uiTimers: number[] = [];
  private activeNodes: Array<{ osc: OscillatorNode; gain: GainNode }> = [];
  private tempoScale = 1;
  private lastScheduledBeatIdx = -1;
  private running = false;

  constructor(private readonly getAudioContext: () => AudioContext | null) {}

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      this.ctx = this.getAudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private scheduleClick(ctx: AudioContext, atTime: number, accented: boolean) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = accented ? 1180 : 820;
    osc.frequency.setValueAtTime(baseFreq, atTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, atTime + 0.032);

    const peak = accented ? 0.28 : 0.16;
    gain.gain.setValueAtTime(0.0001, atTime);
    gain.gain.linearRampToValueAtTime(peak, atTime + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(atTime);
    osc.stop(atTime + 0.05);

    const node = { osc, gain };
    this.activeNodes.push(node);
    osc.onended = () => {
      const idx = this.activeNodes.indexOf(node);
      if (idx >= 0) this.activeNodes.splice(idx, 1);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch { /* ignore */ }
    };
  }

  setTempoScale(scale: number) {
    this.tempoScale = Math.max(0.25, scale);
  }

  resetFollowCursor() {
    this.lastScheduledBeatIdx = -1;
  }

  /**
   * Plays `bars` bars of count-in clicks at the given meter & scaled beat duration,
   * invoking `onComplete` right on the next downbeat.
   */
  playCountIn(
    bars: 1 | 2,
    beatsPerBar: number,
    baseBeatDurationSec: number,
    tempoScale: number,
    onTick: (tick: CountInTick) => void,
    onComplete: () => void,
  ) {
    this.stop();
    this.running = true;
    this.tempoScale = Math.max(0.25, tempoScale);
    const beatDur = Math.max(0.15, Math.min(2.0, baseBeatDurationSec * this.tempoScale));
    const totalBeats = bars * beatsPerBar;
    const ctx = this.ensureContext();
    const startAudio = ctx ? ctx.currentTime + 0.03 : 0;

    for (let i = 0; i < totalBeats; i++) {
      const beatInBar = (i % beatsPerBar) + 1;
      const barIndex = Math.floor(i / beatsPerBar) + 1;
      const offsetSec = i * beatDur;
      if (ctx) {
        this.scheduleClick(ctx, startAudio + offsetSec, beatInBar === 1);
      }
      const tid = window.setTimeout(() => {
        if (!this.running) return;
        onTick({
          beatInBar,
          beatsPerBar,
          barIndex,
          totalBars: bars,
          remainingBeats: totalBeats - i,
        });
      }, Math.max(0, Math.round(offsetSec * 1000)));
      this.uiTimers.push(tid);
    }

    this.countInFinishTimer = window.setTimeout(() => {
      if (!this.running) return;
      this.running = false;
      this.countInFinishTimer = null;
      onComplete();
    }, Math.max(50, Math.round(totalBeats * beatDur * 1000)));
  }

  /**
   * Runs a free-standing metronome (when playback is paused) aligned to the current bar's meter.
   */
  startStandalone(
    beatsPerBar: number,
    baseBeatDurationSec: number,
    tempoScale: number,
    onBeat?: (beatInBar: number, isDownbeat: boolean) => void,
  ) {
    this.stop();
    this.running = true;
    this.tempoScale = Math.max(0.25, tempoScale);
    const ctx = this.ensureContext();
    if (!ctx) return;

    let nextBeatTime = ctx.currentTime + 0.03;
    let beatIdx = 0;
    const lookaheadSec = 0.11;

    const tick = () => {
      if (!this.running || !this.ctx) return;
      const beatDur = Math.max(0.15, Math.min(2.0, baseBeatDurationSec * this.tempoScale));
      while (nextBeatTime < this.ctx.currentTime + lookaheadSec) {
        const beatInBar = (beatIdx % beatsPerBar) + 1;
        const isDownbeat = beatInBar === 1;
        this.scheduleClick(this.ctx, nextBeatTime, isDownbeat);
        const delayMs = Math.max(0, Math.round((nextBeatTime - this.ctx.currentTime) * 1000));
        if (onBeat) {
          const tid = window.setTimeout(() => {
            if (this.running) onBeat(beatInBar, isDownbeat);
          }, delayMs);
          this.uiTimers.push(tid);
        }
        nextBeatTime += beatDur;
        beatIdx++;
      }
    };

    tick();
    this.timer = window.setInterval(tick, 25);
  }

  /**
   * Locks metronome clicks to the active playback clock across tempo changes and loop wraps.
   */
  startFollowingClock(
    grid: MetronomeBeat[],
    getPlaybackSec: () => number,
    getTempoScale: () => number,
    onBeat?: (beat: MetronomeBeat) => void,
  ) {
    this.stop();
    if (!grid.length) return;
    this.running = true;
    this.lastScheduledBeatIdx = -1;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const lookaheadSec = 0.11;

    const tick = () => {
      if (!this.running || !this.ctx) return;
      const scale = Math.max(0.25, getTempoScale());
      const playSec = getPlaybackSec();
      const scoreSec = playSec / scale;
      const horizonScoreSec = (playSec + lookaheadSec) / scale;

      // Detect backward jump (loop wrap or seek)
      if (
        this.lastScheduledBeatIdx >= 0 &&
        this.lastScheduledBeatIdx < grid.length &&
        grid[this.lastScheduledBeatIdx].scoreSec > scoreSec + 0.18
      ) {
        this.lastScheduledBeatIdx = -1;
      }

      if (this.lastScheduledBeatIdx < 0) {
        let lo = 0;
        let hi = grid.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (grid[mid].scoreSec < scoreSec - 0.03) lo = mid + 1;
          else hi = mid;
        }
        this.lastScheduledBeatIdx = lo - 1;
      }

      let nextIdx = this.lastScheduledBeatIdx + 1;
      while (nextIdx < grid.length && grid[nextIdx].scoreSec <= horizonScoreSec) {
        const beat = grid[nextIdx];
        const deltaPlaySec = (beat.scoreSec - scoreSec) * scale;
        if (deltaPlaySec >= -0.025) {
          const when = this.ctx.currentTime + Math.max(0.002, deltaPlaySec);
          this.scheduleClick(this.ctx, when, beat.isDownbeat);
          if (onBeat) {
            const delayMs = Math.max(0, Math.round(deltaPlaySec * 1000));
            const tid = window.setTimeout(() => {
              if (this.running) onBeat(beat);
            }, delayMs);
            this.uiTimers.push(tid);
          }
        }
        this.lastScheduledBeatIdx = nextIdx;
        nextIdx++;
      }
    };

    tick();
    this.timer = window.setInterval(tick, 25);
  }

  stop() {
    this.running = false;
    this.lastScheduledBeatIdx = -1;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.countInFinishTimer !== null) {
      window.clearTimeout(this.countInFinishTimer);
      this.countInFinishTimer = null;
    }
    for (const tid of this.uiTimers) window.clearTimeout(tid);
    this.uiTimers = [];

    if (this.ctx && this.activeNodes.length > 0) {
      const now = this.ctx.currentTime;
      for (const { osc, gain } of this.activeNodes) {
        try {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(gain.gain.value, now);
          gain.gain.linearRampToValueAtTime(0.0001, now + 0.01);
          osc.stop(now + 0.015);
        } catch { /* ignore */ }
      }
      this.activeNodes = [];
    }
  }
}
