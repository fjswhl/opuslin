import type { RollBar, RollHand, RollLiveOverlay } from '../components/pianoRollScene';
import { pitchName } from './scoreStructure';
import type { MidiNoteInput } from './scoreFollow/types';

export type WaitHandFilter = 'both' | 'right' | 'left';

/** Notes within 35 ms are grouped into a single chord target in Wait Mode. */
export const CHORD_WINDOW_SEC = 0.035;

/** Small lead tolerance so capsules stop cleanly on the crimson felt strike line. */
const GATE_EPSILON_SEC = 0.005;

export interface WaitOnsetGroup {
  /** Onset time (seconds) of the earliest note in the group. */
  time: number;
  /** Onset time (seconds) of the latest note in the group (<= time + CHORD_WINDOW_SEC). */
  endTime: number;
  /** Unique MIDI pitches required to satisfy this onset group. */
  pitches: Set<number>;
  /** Hand assignment per pitch for visual target highlighting. */
  hands: Map<number, RollHand>;
}

export interface WaitMidiResult {
  /** Set when all required pitches of the waiting onset group have been struck. */
  resumedAt?: number;
  /** True when the live key overlay changed and the canvas should repaint. */
  dirty: boolean;
}

/**
 * Group sorted RollBar onsets within `windowSec` (default 35 ms) after filtering by hand.
 */
export function buildWaitGroups(
  bars: readonly RollBar[],
  handFilter: WaitHandFilter,
  windowSec: number = CHORD_WINDOW_SEC,
): WaitOnsetGroup[] {
  const groups: WaitOnsetGroup[] = [];
  let current: WaitOnsetGroup | null = null;

  for (let i = 0; i < bars.length; i++) {
    const bar = bars[i];
    if (!bar?.n) continue;
    if (handFilter !== 'both' && bar.hand !== handFilter) continue;

    const pitch = bar.n.p;
    const onset = bar.n.s;
    if (pitch < 21 || pitch > 108) continue;

    if (!current || onset - current.time > windowSec + 1e-6) {
      current = {
        time: onset,
        endTime: onset,
        pitches: new Set([pitch]),
        hands: new Map([[pitch, bar.hand]]),
      };
      groups.push(current);
    } else {
      current.endTime = Math.max(current.endTime, onset);
      current.pitches.add(pitch);
      if (!current.hands.has(pitch)) {
        current.hands.set(pitch, bar.hand);
      }
    }
  }

  return groups;
}

/**
 * Format a set of MIDI pitches as sorted human-readable note names (e.g. "G4" or "C4 · E4 · G4").
 */
export function formatWaitingPitches(pitches: Iterable<number>): string {
  return [...pitches]
    .sort((a, b) => a - b)
    .map((p) => pitchName(p))
    .join(' · ');
}

/**
 * Pure state machine coordinating Web MIDI note input with waterfall playback gating.
 */
export class WaterfallWaitController {
  private bars: readonly RollBar[] = [];
  private handFilter: WaitHandFilter = 'both';
  private groups: WaitOnsetGroup[] = [];
  private nextIndex = 0;
  private waiting = false;

  /** Currently held MIDI keys on the learner's keyboard (pitch -> velocity 1..127). */
  private readonly userPressed = new Map<number, number>();
  /** Target pitches already struck for the current waiting onset group. */
  private readonly matchedTargets = new Set<number>();
  /** Currently held keys that are NOT part of the active waiting target. */
  private readonly wrongPressed = new Set<number>();

  get isWaiting(): boolean {
    return this.waiting;
  }

  get currentHandFilter(): WaitHandFilter {
    return this.handFilter;
  }

  get groupCount(): number {
    return this.groups.length;
  }

  get waitingGroup(): WaitOnsetGroup | null {
    return this.waiting ? (this.groups[this.nextIndex] ?? null) : null;
  }

  get nextGroup(): WaitOnsetGroup | null {
    return this.groups[this.nextIndex] ?? null;
  }

  getWaitingLabel(): string {
    const group = this.waitingGroup;
    if (!group) return '';
    const remaining: number[] = [];
    for (const p of group.pitches) {
      if (!this.matchedTargets.has(p)) remaining.push(p);
    }
    return formatWaitingPitches(remaining.length > 0 ? remaining : group.pitches);
  }

  setBars(bars: readonly RollBar[], currentTimeSec: number): void {
    this.bars = bars;
    this.rebuild(currentTimeSec);
  }

  setHandFilter(filter: WaitHandFilter, currentTimeSec: number): void {
    if (this.handFilter === filter) return;
    this.handFilter = filter;
    this.rebuild(currentTimeSec);
  }

  private rebuild(currentTimeSec: number): void {
    this.groups = buildWaitGroups(this.bars, this.handFilter);
    this.seek(currentTimeSec);
  }

  /**
   * Reset pending chord target to the first onset group at or after `timeSec`.
   */
  seek(timeSec: number): void {
    this.waiting = false;
    this.matchedTargets.clear();
    this.wrongPressed.clear();

    let lo = 0;
    let hi = this.groups.length;
    const threshold = timeSec - GATE_EPSILON_SEC;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.groups[mid].time < threshold) lo = mid + 1;
      else hi = mid;
    }
    this.nextIndex = lo;
  }

  /**
   * Clear live key state and waiting target (e.g. when Wait Mode is disabled).
   */
  reset(): void {
    this.waiting = false;
    this.userPressed.clear();
    this.matchedTargets.clear();
    this.wrongPressed.clear();
  }

  /**
   * Called during active playback to check whether `now` has reached an unsatisfied onset.
   * Returns the target WaitOnsetGroup when playback should pause; null otherwise.
   */
  evaluatePlayback(nowSec: number): WaitOnsetGroup | null {
    if (this.waiting) return this.waitingGroup;
    const group = this.groups[this.nextIndex];
    if (!group) return null;
    if (nowSec + GATE_EPSILON_SEC < group.time) return null;

    this.waiting = true;
    this.matchedTargets.clear();
    this.wrongPressed.clear();

    // Mark any currently held wrong keys so visual feedback stays accurate.
    for (const pitch of this.userPressed.keys()) {
      if (!group.pitches.has(pitch)) {
        this.wrongPressed.add(pitch);
      }
    }

    return group;
  }

  /**
   * Process a zero-latency Web MIDI noteOn or noteOff event.
   */
  handleMidiNote(input: MidiNoteInput): WaitMidiResult {
    const { pitch, velocity, isNoteOn } = input;
    if (pitch < 21 || pitch > 108) return { dirty: false };

    if (!isNoteOn || velocity <= 0) {
      const hadPressed = this.userPressed.delete(pitch);
      const hadWrong = this.wrongPressed.delete(pitch);
      return { dirty: hadPressed || hadWrong };
    }

    this.userPressed.set(pitch, Math.max(1, Math.min(127, velocity)));

    if (!this.waiting) {
      return { dirty: true };
    }

    const group = this.groups[this.nextIndex];
    if (!group) {
      this.waiting = false;
      return { dirty: true };
    }

    if (group.pitches.has(pitch)) {
      this.matchedTargets.add(pitch);
      this.wrongPressed.delete(pitch);

      if (this.matchedTargets.size >= group.pitches.size) {
        const resumedAt = group.time;
        this.nextIndex++;
        this.waiting = false;
        this.matchedTargets.clear();
        this.wrongPressed.clear();
        return { resumedAt, dirty: true };
      }
      return { dirty: true };
    }

    // Wrong key pressed while waiting: highlight as wrong without advancing playback.
    this.wrongPressed.add(pitch);
    return { dirty: true };
  }

  /**
   * Build the live overlay descriptor passed to `drawRoll`.
   */
  getLiveOverlay(pulseMs: number): RollLiveOverlay {
    const group = this.waitingGroup;
    return {
      userPressed: this.userPressed,
      waitingTargets: group?.hands,
      matchedTargets: group ? this.matchedTargets : undefined,
      wrongPressed: this.wrongPressed.size > 0 ? this.wrongPressed : undefined,
      handFilter: this.handFilter,
      pulseMs,
    };
  }
}
