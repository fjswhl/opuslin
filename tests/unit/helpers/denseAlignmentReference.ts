/**
 * Practice-Grade Real-Time Piano Score Alignment Engine (V1.1 — Practice-Resilient 3-Track HSMM).
 *
 * Unified O(E) causal inference engineered specifically for BOTH concert-speed playing AND
 * real-world home piano practice (slow unfamiliar reading, looping passages, single-hand drills,
 * wrong notes, hesitations, and written repeats):
 *   1. Calibrated Neural Bernoulli Observation Model (`obs.isNeural === true`, or Web MIDI)
 *      with DSP NMF fallback (`obs.isNeural !== true`).
 *   2. Viewport Gravity (`setLayout`):
 *      - Restricts retry & relocalization search to the currently visible Stand spread
 *        (`[first, second]`), immediate next-page entry, and written repeat targets (`:|`),
 *        eliminating off-page teleports while making in-page loop retries faster & cleaner.
 *   3. Explicit Null / Practice-Wait Rejection:
 *      - Wrong notes, hesitant chord tries, and off-score noodling softly hold & dim the
 *        current bar highlight rather than forcing probability mass onto a random bar.
 *   4. Parallel 3-Track Bayesian Hand Inference (`both` / `rh` / `lh`) + Multi-Bar Rest Bridges:
 *      - Tracks Both Hands, RH-only, and LH-only simultaneously from Note #1 with zero UI switches,
 *        switching within 2–4 notes and bridging multi-bar single-hand rests seamlessly.
 *   5. Unified Semi-Markov Duration Hazard with Choppy-Tempo Flexibility + Post-Pause Retry Prior:
 *      - Handles rolled chords and slow/rubato holds while letting unfamiliar choppy speedups
 *        and repeated-bar drills re-lock instantaneously.
 */

import { FOLLOW_HOP_SIZE, FOLLOW_SAMPLE_RATE } from '@/engine/scoreFollow/dspFrontend';
import {
  ShadowPhraseRetriever,
  type ShadowRetrievalMatch,
} from '@/engine/scoreFollow/shadowRetriever';
import type {
  AcousticObservation,
  CompiledBarSpan,
  CompiledScore,
  FollowEstimate,
  FollowJumpKind,
  HandPracticeMode,
  MidiNoteInput,
  StandLayoutSnapshot,
} from '@/engine/scoreFollow/types';

const MIN_MIDI = 21;
const NEG_INF = -1e30;
const FRAME_DT_DEFAULT = FOLLOW_HOP_SIZE / FOLLOW_SAMPLE_RATE;
/** Slight positive lead compensation (~22 ms) offsets causal window + buffer + display latency. */
const PIPELINE_LEAD_SEC = 0.022;
/** Neural 512-sample hop (23.22 ms) + 1-frame causal attack integration adds ~34 ms constant group delay. */
const NEURAL_LEAD_SEC = 0.056;
/** Max event gap bridged directly for single-hand rest spans (~6+ full bars of accompaniment). */
const MAX_HAND_REST_BRIDGE = 96;

function logAddExp(a: number, b: number): number {
  if (a <= NEG_INF * 0.5) return b;
  if (b <= NEG_INF * 0.5) return a;
  if (a > b) {
    const d = b - a;
    return d < -18 ? a : a + Math.log(1 + Math.exp(d));
  }
  const d = a - b;
  return d < -18 ? b : b + Math.log(1 + Math.exp(d));
}

/**
 * Unified Semi-Markov duration exit log-prior applied across outgoing transitions.
 *   - Brief fast notes (expected <= 0.15s) exit freely on the next attack.
 *   - Long chords / bar-ending cadences (expected >= 0.6s) resist premature exit during rolled attacks.
 *   - Arbitrarily long holds (fermatas, trills, 0.3x slow practice) incur zero penalty.
 *   - When `allowChoppyBreakout` is true (crisp high-confidence neural match on the next event
 *     during non-cadential passage), softens the early-exit floor so students speeding up out of a
 *     slow bar are not trapped by stale slow tempo estimates.
 */
function durationExitLogPrior(
  dwellSec: number,
  expectedSec: number,
  allowChoppyBreakout = false,
): number {
  const exp = Math.max(0.035, expectedSec);
  const ratio = dwellSec / exp;
  if (ratio >= 0.36) return ratio <= 2.4 ? 0.28 : 0.05;
  const deficit = 0.36 - ratio;
  const stiffness = Math.min(26.0, 2.0 + exp * 22.0);
  const cap = allowChoppyBreakout ? 2.4 : 10.0;
  return -Math.min(cap, deficit * stiffness);
}

interface HandTrackState {
  readonly mode: HandPracticeMode;
  logA: Float32Array;
  logS: Float32Array;
  nextLogA: Float32Array;
  nextLogS: Float32Array;
  emitACache: Float32Array;
  emitSCache: Float32Array;
  dwellSec: Float32Array;
  barProb: Float32Array;
  currentEvent: number;
  displayedTimeline: number;
  barCandTimeline: number;
  barCandStreakSec: number;
  barCandGoodEvents: number;
  barCandLastGoodEvent: number;
  lastAnchorEvent: number;
  lastAnchorTime: number;
  tempoRatio: number;
  tempoWindow: number[];
  confidence: number;
  mismatchScore: number;
  postPauseSec: number;
  relocCandMeasure: number;
  relocStreakSec: number;
  relocGoodEvents: number;
  relocLastGoodEvent: number;
  /** Latest frame's best attack emission inside local corridor (for Bayesian hand selection). */
  lastLocalAttackEmit: number;
  /** Latest frame's best attack emission anywhere in active viewport scope (for Null rejection). */
  lastViewportAttackEmit: number;
  /** Latest step's relocalization outcome. */
  lastRelocalized: boolean;
  lastJumpKind: FollowJumpKind;
}

interface StepContext {
  dt: number;
  dtScale: number;
  logDtScale: number;
  emitAScale: number;
  isNeural: boolean;
  hasAttackPeak: boolean;
  totalExtraOnset: number;
  totalExtraFrame: number;
}

export class DenseReferenceAlignmentEngine {
  private readonly score: CompiledScore;
  private readonly E: number;
  private handMode: HandPracticeMode = 'both';

  // Parallel hand tracks (`both` always present; `rh`/`lh` active when `score.hasTwoHands`)
  private trackBoth: HandTrackState;
  private trackRh: HandTrackState | null = null;
  private trackLh: HandTrackState | null = null;
  private activeHand: HandPracticeMode = 'both';
  private handLogPost: Record<HandPracticeMode, number> = { both: 0, rh: -1.6, lh: -1.6 };
  private rhSeenEma = 0.55;
  private lhSeenEma = 0.55;
  private dualHandAttacks = 0;

  // Precomputed single-hand skip links, next-active-bar horizons & practice-retry anchors
  private prevRhEvent: Int32Array;
  private prevLhEvent: Int32Array;
  private nextRhBar: Int32Array;
  private nextLhBar: Int32Array;
  private rhOnlySilentMask: Uint8Array;
  private lhOnlySilentMask: Uint8Array;
  private retryAnchorMask: Uint8Array;
  private barByTimeline: Map<number, CompiledBarSpan>;
  private maxTimelineIndex: number;

  // Viewport Gravity scope derived from live Stand layout
  private currentLayout: StandLayoutSnapshot | null = null;
  private hasViewport = false;
  private inViewportScope: Uint8Array;
  private inVisiblePage: Uint8Array;

  // Background Shadow Phrase Retriever (hands-free cross-page phrase relocalization)
  private shadowRetriever: ShadowPhraseRetriever;
  private fgLastGoodAdvanceTime = -10;
  private fgLastMissClusterTime = -10;
  private fgLastTrackedEvent = -1;
  private fgForwardAdvanceStreak = 0;
  private fgMissAttackStreak = 0;

  // Shared timing & pause state
  private lastTimeSec = -1;
  private silentSec = 0;
  private prevOnsetStrength = 0;
  private lastAttackTimeSec = -10;
  private started = false;
  private activeSec = 0;
  private lastObsIsNeural = false;
  private midiActivePitches = new Set<number>();

  constructor(score: CompiledScore, handMode: HandPracticeMode = 'both') {
    this.score = score;
    this.E = score.events.length;
    this.prevRhEvent = new Int32Array(this.E).fill(-1);
    this.prevLhEvent = new Int32Array(this.E).fill(-1);
    this.nextRhBar = new Int32Array(this.E).fill(-1);
    this.nextLhBar = new Int32Array(this.E).fill(-1);
    this.rhOnlySilentMask = new Uint8Array(this.E);
    this.lhOnlySilentMask = new Uint8Array(this.E);
    this.retryAnchorMask = new Uint8Array(this.E);
    this.inViewportScope = new Uint8Array(this.E).fill(1);
    this.inVisiblePage = new Uint8Array(this.E).fill(1);
    this.barByTimeline = new Map<number, CompiledBarSpan>();

    let maxTl = 0;
    for (const b of score.bars) {
      this.barByTimeline.set(b.timelineIndex, b);
      if (b.timelineIndex > maxTl) maxTl = b.timelineIndex;
    }
    this.maxTimelineIndex = maxTl;
    this.handMode = handMode;

    this.trackBoth = this.createTrack('both');
    if (score.hasTwoHands) {
      this.trackRh = this.createTrack('rh');
      this.trackLh = this.createTrack('lh');
    }

    this.buildHandLinks();
    this.buildRetryAnchors();
    this.shadowRetriever = new ShadowPhraseRetriever(
      this.score,
      this.prevRhEvent,
      this.prevLhEvent,
      this.rhOnlySilentMask,
      this.lhOnlySilentMask,
      this.retryAnchorMask,
      this.barByTimeline,
    );
    this.reset(0);
  }

  private createTrack(mode: HandPracticeMode): HandTrackState {
    return {
      mode,
      logA: new Float32Array(this.E),
      logS: new Float32Array(this.E),
      nextLogA: new Float32Array(this.E),
      nextLogS: new Float32Array(this.E),
      emitACache: new Float32Array(this.E),
      emitSCache: new Float32Array(this.E),
      dwellSec: new Float32Array(this.E),
      barProb: new Float32Array(this.maxTimelineIndex + 1),
      currentEvent: 0,
      displayedTimeline: 0,
      barCandTimeline: -1,
      barCandStreakSec: 0,
      barCandGoodEvents: 0,
      barCandLastGoodEvent: -1,
      lastAnchorEvent: 0,
      lastAnchorTime: 0,
      tempoRatio: 1.0,
      tempoWindow: [],
      confidence: 0,
      mismatchScore: 0,
      postPauseSec: 0,
      relocCandMeasure: -1,
      relocStreakSec: 0,
      relocGoodEvents: 0,
      relocLastGoodEvent: -1,
      lastLocalAttackEmit: -3,
      lastViewportAttackEmit: -3,
      lastRelocalized: false,
      lastJumpKind: 'none',
    };
  }

  private allTracks(): HandTrackState[] {
    const out: HandTrackState[] = [this.trackBoth];
    if (this.trackRh) out.push(this.trackRh);
    if (this.trackLh) out.push(this.trackLh);
    return out;
  }

  private activeTrack(): HandTrackState {
    const mode = this.handMode === 'both' ? this.activeHand : this.handMode;
    if (mode === 'rh' && this.trackRh) return this.trackRh;
    if (mode === 'lh' && this.trackLh) return this.trackLh;
    return this.trackBoth;
  }

  private buildRetryAnchors(): void {
    const events = this.score.events;
    for (const bar of this.score.bars) {
      if (bar.firstEventIndex < 0 || bar.firstEventIndex >= this.E) continue;
      this.retryAnchorMask[bar.firstEventIndex] = 1;
      const spanEvents = bar.lastEventIndex - bar.firstEventIndex + 1;
      const barDur = bar.scoreEnd - bar.scoreStart;
      if (spanEvents >= 4 && barDur >= 0.4) {
        const halfTime = bar.scoreStart + barDur * 0.48;
        for (let e = bar.firstEventIndex + 1; e <= bar.lastEventIndex; e++) {
          if (events[e].scoreTime >= halfTime) {
            this.retryAnchorMask[e] = 2;
            break;
          }
        }
      }
    }
  }

  private buildHandLinks(): void {
    let lastRh = -1;
    let lastLh = -1;
    for (let e = 0; e < this.E; e++) {
      const ev = this.score.events[e];
      const hasRh = ev.rhOnsetPitches.length > 0;
      const hasLh = ev.lhOnsetPitches.length > 0;
      this.rhOnlySilentMask[e] = hasRh ? 0 : 1;
      this.lhOnlySilentMask[e] = hasLh ? 0 : 1;

      if (hasRh) {
        if (lastRh >= 0 && e - lastRh >= 2 && e - lastRh <= MAX_HAND_REST_BRIDGE) {
          this.prevRhEvent[e] = lastRh;
        }
        lastRh = e;
      }
      if (hasLh) {
        if (lastLh >= 0 && e - lastLh >= 2 && e - lastLh <= MAX_HAND_REST_BRIDGE) {
          this.prevLhEvent[e] = lastLh;
        }
        lastLh = e;
      }
    }

    // Reverse scan: for every event e, record the timelineIndex of the next active RH / LH event
    // so corridor pruning never trims across a multi-bar single-hand rest!
    let nextRhTl = this.maxTimelineIndex;
    let nextLhTl = this.maxTimelineIndex;
    for (let e = this.E - 1; e >= 0; e--) {
      this.nextRhBar[e] = nextRhTl;
      this.nextLhBar[e] = nextLhTl;
      const ev = this.score.events[e];
      if (ev.rhOnsetPitches.length > 0) nextRhTl = ev.timelineIndex;
      if (ev.lhOnsetPitches.length > 0) nextLhTl = ev.timelineIndex;
    }
  }

  /**
   * Inform the alignment engine of the currently visible Stand spread so retry & relocalization
   * obey Viewport Gravity (visible pages + immediate next-page entry + written repeat targets).
   */
  setLayout(layout: StandLayoutSnapshot | null): void {
    this.currentLayout = layout;
    if (!layout || layout.groupCount <= 0 || this.E === 0) {
      this.hasViewport = false;
      this.inViewportScope.fill(1);
      this.inVisiblePage.fill(1);
      this.shadowRetriever.reset();
      return;
    }

    const rowVisible = new Uint8Array(
      Math.max(1, (layout.groupLastRow[layout.groupCount - 1] ?? 0) + 2),
    );
    const markGroup = (g: number) => {
      if (g < 0 || g >= layout.groupCount) return;
      const r0 = layout.groupFirstRow[g] ?? 0;
      const r1 = layout.groupLastRow[g] ?? r0;
      for (let r = r0; r <= r1 && r < rowVisible.length; r++) rowVisible[r] = 1;
    };
    markGroup(layout.first);
    markGroup(layout.second);

    const allowedTl = new Uint8Array(this.maxTimelineIndex + 1);
    const visibleTl = new Uint8Array(this.maxTimelineIndex + 1);

    // 1. All bars physically on the currently displayed Stand spread (any repeat pass)
    for (const bar of this.score.bars) {
      if (bar.rowIndex >= 0 && bar.rowIndex < rowVisible.length && rowVisible[bar.rowIndex] === 1) {
        visibleTl[bar.timelineIndex] = 1;
        allowedTl[bar.timelineIndex] = 1;
      }
    }

    // 2. Immediate next-page entry (+2 bars after each visible run) + 1-bar backward boundary grace
    //    AND all written repeat-back / repeat-skip targets reachable from any visible bar!
    for (const bar of this.score.bars) {
      if (visibleTl[bar.timelineIndex] !== 1) continue;
      for (let d = 1; d <= 2; d++) {
        if (bar.timelineIndex + d <= this.maxTimelineIndex) allowedTl[bar.timelineIndex + d] = 1;
      }
      if (bar.timelineIndex - 1 >= 0) allowedTl[bar.timelineIndex - 1] = 1;
      if (bar.repeatBackToBarIndex !== undefined) {
        for (let d = 0; d <= 2; d++) {
          const t = bar.repeatBackToBarIndex + d;
          if (t >= 0 && t <= this.maxTimelineIndex) allowedTl[t] = 1;
        }
      }
      if (bar.repeatSkipToBarIndex !== undefined) {
        for (let d = 0; d <= 2; d++) {
          const t = bar.repeatSkipToBarIndex + d;
          if (t >= 0 && t <= this.maxTimelineIndex) allowedTl[t] = 1;
        }
      }
    }

    // 3. Also keep the next active single-hand bar reachable when a multi-bar rest crosses a page
    const nextGroup = Math.max(layout.first, layout.second) + 1;
    if (nextGroup < layout.groupCount) {
      const nr0 = layout.groupFirstRow[nextGroup] ?? 0;
      const nr1 = layout.groupLastRow[nextGroup] ?? nr0;
      for (const bar of this.score.bars) {
        if (bar.rowIndex >= nr0 && bar.rowIndex <= nr1) {
          allowedTl[bar.timelineIndex] = 1;
          break;
        }
      }
    }

    this.inViewportScope.fill(0);
    this.inVisiblePage.fill(0);
    for (let e = 0; e < this.E; e++) {
      const tl = this.score.events[e].timelineIndex;
      if (allowedTl[tl] === 1) this.inViewportScope[e] = 1;
      if (visibleTl[tl] === 1) this.inVisiblePage[e] = 1;
    }
    this.hasViewport = true;
  }

  setHandMode(mode: HandPracticeMode): void {
    this.handMode = mode;
    if (mode !== 'both') this.activeHand = mode;
  }

  private findFirstValidEventForHand(startEvent: number, mode: HandPracticeMode): number {
    if (this.E === 0 || mode === 'both') return Math.max(0, Math.min(this.E - 1, startEvent));
    const mask = mode === 'rh' ? this.rhOnlySilentMask : this.lhOnlySilentMask;
    const clamped = Math.max(0, Math.min(this.E - 1, startEvent));
    for (let e = clamped; e < Math.min(this.E, clamped + 48); e++) {
      if (mask[e] === 0) return e;
    }
    return clamped;
  }

  private resetTrackAt(track: HandTrackState, startEventIndex: number, keepTempo = false): void {
    const start = this.findFirstValidEventForHand(startEventIndex, track.mode);
    track.logA.fill(NEG_INF);
    track.logS.fill(NEG_INF);
    track.dwellSec.fill(0);

    if (this.E > 0) {
      track.logS[start] = 0;
      track.logA[start] = -0.25;
      if (start + 1 < this.E) track.logA[start + 1] = -2.8;
      this.normalizeTrack(track);
    }

    track.currentEvent = start;
    track.displayedTimeline = this.score.events[start]?.timelineIndex ?? 0;
    track.barCandTimeline = -1;
    track.barCandStreakSec = 0;
    track.barCandGoodEvents = 0;
    track.barCandLastGoodEvent = -1;
    track.lastAnchorEvent = start;
    track.lastAnchorTime = Math.max(0, this.lastTimeSec);
    if (!keepTempo) {
      track.tempoRatio = 1.0;
      track.tempoWindow = [];
    }
    track.confidence = keepTempo ? 0.45 : 0;
    track.mismatchScore = 0;
    track.postPauseSec = 0;
    track.relocCandMeasure = -1;
    track.relocStreakSec = 0;
    track.relocGoodEvents = 0;
    track.relocLastGoodEvent = -1;
    track.lastLocalAttackEmit = -3;
    track.lastViewportAttackEmit = -3;
    track.lastRelocalized = false;
    track.lastJumpKind = 'none';
  }

  reset(startEventIndex = 0): void {
    for (const tr of this.allTracks()) {
      this.resetTrackAt(tr, startEventIndex, false);
    }
    this.activeHand = this.handMode === 'both' ? 'both' : this.handMode;
    this.handLogPost = { both: 0, rh: -1.6, lh: -1.6 };
    this.rhSeenEma = 0.55;
    this.lhSeenEma = 0.55;
    this.dualHandAttacks = 0;
    this.lastTimeSec = -1;
    this.silentSec = 0;
    this.prevOnsetStrength = 0;
    this.lastAttackTimeSec = -10;
    this.started = false;
    this.activeSec = 0;
    this.lastObsIsNeural = false;
    this.midiActivePitches.clear();
    this.fgLastGoodAdvanceTime = -10;
    this.fgLastMissClusterTime = -10;
    this.fgLastTrackedEvent = startEventIndex;
    this.fgForwardAdvanceStreak = 0;
    this.fgMissAttackStreak = 0;
    this.shadowRetriever.reset();
  }

  reanchorToMeasure(measureNumber: number, preferredPass?: number): void {
    if (this.E === 0) return;
    let bar =
      preferredPass !== undefined
        ? this.score.bars.find((b) => b.measureNumber === measureNumber && b.pass === preferredPass)
        : undefined;
    bar ??= this.score.bars.find((b) => b.measureNumber === measureNumber);
    if (!bar) return;

    const target = bar.firstEventIndex;
    for (const tr of this.allTracks()) {
      this.resetTrackAt(tr, target, true);
      tr.displayedTimeline = bar.timelineIndex;
      tr.confidence = 0.5;
    }
    // Keep hand bias mild on manual reanchor so user can immediately switch hands cleanly
    this.handLogPost = { both: 0, rh: -1.2, lh: -1.2 };
    this.rhSeenEma = 0.55;
    this.lhSeenEma = 0.55;
    this.dualHandAttacks = 0;
    this.activeHand = this.handMode === 'both' ? 'both' : this.handMode;
    this.prevOnsetStrength = 0;
    this.lastAttackTimeSec = -10;
    this.started = false;
    this.activeSec = 0;
    this.fgLastGoodAdvanceTime = Math.max(0, this.lastTimeSec);
    this.fgLastMissClusterTime = -10;
    this.fgLastTrackedEvent = target;
    this.fgForwardAdvanceStreak = 0;
    this.fgMissAttackStreak = 0;
    this.shadowRetriever.reset();
  }

  private normalizeTrack(track: HandTrackState): number {
    const { logA, logS } = track;
    let maxVal = NEG_INF;
    for (let e = 0; e < this.E; e++) {
      if (logA[e] > maxVal) maxVal = logA[e];
      if (logS[e] > maxVal) maxVal = logS[e];
    }
    if (maxVal <= NEG_INF * 0.5) {
      logS[track.currentEvent] = 0;
      return 0;
    }
    let sumExp = 0;
    for (let e = 0; e < this.E; e++) {
      if (logA[e] > maxVal - 40) sumExp += Math.exp(logA[e] - maxVal);
      if (logS[e] > maxVal - 40) sumExp += Math.exp(logS[e] - maxVal);
    }
    const logZ = maxVal + Math.log(Math.max(1e-30, sumExp));
    for (let e = 0; e < this.E; e++) {
      logA[e] = logA[e] > logZ - 45 ? logA[e] - logZ : NEG_INF;
      logS[e] = logS[e] > logZ - 45 ? logS[e] - logZ : NEG_INF;
    }
    return maxVal - logZ;
  }

  private updateTrackTempo(track: HandTrackState, newEvent: number, nowSec: number): void {
    const dEv = newEvent - track.lastAnchorEvent;
    const dtAudio = nowSec - track.lastAnchorTime;
    if (dEv >= 2 && dEv <= 36 && dtAudio >= 0.45 && dtAudio <= 6.0) {
      const dtScore =
        this.score.events[newEvent].scoreTime - this.score.events[track.lastAnchorEvent].scoreTime;
      if (dtScore > 0.2) {
        const inst = Math.max(0.28, Math.min(2.2, dtScore / dtAudio));
        track.tempoWindow.push(inst);
        if (track.tempoWindow.length > 7) track.tempoWindow.shift();
        const sorted = track.tempoWindow.toSorted((a, b) => a - b);
        const med = sorted[sorted.length >> 1];
        // Faster upward adaptation when student speeds up out of a slow bar
        const blend = med > track.tempoRatio * 1.15 ? 0.34 : 0.22;
        track.tempoRatio = track.tempoRatio * (1 - blend) + med * blend;
      }
      track.lastAnchorEvent = newEvent;
      track.lastAnchorTime = nowSec;
    } else if (dEv < 0 || dEv > 36 || dtAudio > 6.5) {
      track.lastAnchorEvent = newEvent;
      track.lastAnchorTime = nowSec;
    }
  }

  /** Precompute emissions directly into typed caches (zero per-event allocations). */
  private scoreTrackEmissions(
    track: HandTrackState,
    obs: AcousticObservation,
    ctx: StepContext,
  ): number {
    const events = this.score.events;
    const { emitACache, emitSCache, mode } = track;
    const hasTwoHands = this.score.hasTwoHands;
    const useRh = hasTwoHands && mode === 'rh';
    const useLh = hasTwoHands && mode === 'lh';
    const localLo = Math.max(0, track.currentEvent - 1);
    const localHi = Math.min(this.E - 1, track.currentEvent + 5);
    const handSilentMask =
      mode === 'rh' ? this.rhOnlySilentMask : mode === 'lh' ? this.lhOnlySilentMask : null;
    const { onset88, frame88, chroma12 } = obs;
    const { isNeural, hasAttackPeak, totalExtraOnset, totalExtraFrame } = ctx;
    const hasVp = this.hasViewport;
    const inVpScope = this.inViewportScope;

    let bestLocalEmit = -3.0;
    let bestLocalAttack = -3.0;
    let bestViewportAttack = -3.0;

    for (let e = 0; e < this.E; e++) {
      const ev = events[e];
      const onset = useRh ? ev.rhOnsetPitches : useLh ? ev.lhOnsetPitches : ev.onsetPitches;
      const active = useRh ? ev.rhActivePitches : useLh ? ev.lhActivePitches : ev.activePitches;
      const chroma = useRh ? ev.chromaRh : useLh ? ev.chromaLh : ev.chromaBoth;
      let emitA: number;
      let emitS: number;

      if (isNeural) {
        if (mode !== 'both' && onset.length === 0) {
          if (active.length === 0) {
            emitA = hasAttackPeak ? -2.9 : -2.2;
            emitS = Math.max(-2.6, -0.35 - 1.4 * Math.min(2.0, totalExtraOnset));
          } else {
            let frSum = 0;
            let exOn = 0;
            let exFr = 0;
            for (let i = 0; i < active.length; i++) {
              const k = active[i] - MIN_MIDI;
              const o = onset88[k];
              const f = frame88[k];
              frSum += f;
              if (o > 0.25) exOn += o - 0.25;
              if (f > 0.38) exFr += f - 0.38;
            }
            const frHit = frSum / active.length;
            const unOn = Math.min(2.2, Math.max(0, totalExtraOnset - exOn));
            const unFr = Math.min(2.2, Math.max(0, totalExtraFrame - exFr));
            emitA = hasAttackPeak ? -2.8 : -2.0;
            emitS = Math.max(-3.0, Math.min(2.8, 2.1 * frHit - 1.8 * unOn - 0.5 * unFr - 0.85));
          }
        } else {
          let chromaDot = 0;
          for (let i = 0; i < 12; i++) chromaDot += chroma[i] * chroma12[i];

          const nOn = onset.length;
          let onHitSum = 0;
          for (let i = 0; i < nOn; i++) {
            const k = onset[i] - MIN_MIDI;
            const ov = onset88[k];
            const fv = 0.35 * frame88[k];
            onHitSum += ov >= fv ? ov : fv;
          }
          const onHit = onHitSum / (nOn > 1 ? nOn : 1);

          const nAct = active.length;
          let frHitSum = 0;
          let explainedOn = 0;
          let explainedFr = 0;
          for (let i = 0; i < nAct; i++) {
            const k = active[i] - MIN_MIDI;
            const o = onset88[k];
            const f = frame88[k];
            frHitSum += f;
            if (o > 0.25) explainedOn += o - 0.25;
            if (f > 0.38) explainedFr += f - 0.38;
          }
          const frHit = frHitSum / (nAct > 1 ? nAct : 1);
          const unexplainedOn = Math.min(2.2, Math.max(0, totalExtraOnset - explainedOn));
          const unexplainedFr = Math.min(2.2, Math.max(0, totalExtraFrame - explainedFr));

          emitA = hasAttackPeak
            ? Math.max(
                -3.2,
                Math.min(
                  5.2,
                  4.4 * onHit + 1.2 * frHit + 0.45 * chromaDot - 1.55 * unexplainedOn - 1.45,
                ),
              )
            : Math.max(
                -3.0,
                Math.min(
                  3.0,
                  1.4 * onHit + 1.6 * frHit + 0.4 * chromaDot - 0.9 * unexplainedOn - 1.3,
                ),
              );
          emitS = Math.max(
            -3.0,
            Math.min(
              3.2,
              2.3 * frHit + 0.45 * chromaDot - 1.95 * unexplainedOn - 0.55 * unexplainedFr - 0.85,
            ),
          );
        }
      } else {
        if (mode !== 'both' && onset.length === 0) {
          emitA = hasAttackPeak ? -2.4 : -1.8;
          emitS = -0.6;
        } else {
          let chromaDot = 0;
          for (let i = 0; i < 12; i++) chromaDot += chroma[i] * chroma12[i];

          const nOn = onset.length;
          let onsetSum = 0;
          let onsetPresence = 0;
          let frameOnSum = 0;
          let frameOnPresence = 0;
          for (let i = 0; i < nOn; i++) {
            const k = onset[i] - MIN_MIDI;
            let oVal = onset88[k];
            let fVal = frame88[k];
            if (k < 24) {
              const o12 = 0.72 * onset88[k + 12];
              const f12 = 0.72 * frame88[k + 12];
              if (o12 > oVal) oVal = o12;
              if (f12 > fVal) fVal = f12;
            } else if (k < 36) {
              const o12 = 0.5 * onset88[k + 12];
              const f12 = 0.5 * frame88[k + 12];
              if (o12 > oVal) oVal = o12;
              if (f12 > fVal) fVal = f12;
            } else if (k >= 60) {
              const o12 = 0.52 * onset88[k - 12];
              const f12 = 0.52 * frame88[k - 12];
              if (o12 > oVal) oVal = o12;
              if (f12 > fVal) fVal = f12;
            }
            onsetSum += oVal;
            const op = oVal * 3.0;
            onsetPresence += op < 1.0 ? op : 1.0;
            frameOnSum += fVal;
            const fp = fVal * 3.0;
            frameOnPresence += fp < 1.0 ? fp : 1.0;
          }

          const nOnDen = nOn > 1 ? nOn : 1;
          const invNOn = 1 / nOnDen;
          const invSqrtOn = nOn > 1 ? 1 / Math.sqrt(nOn) : 1;
          const onsetScore = 0.62 * (onsetPresence * invNOn) + 0.38 * (onsetSum * invSqrtOn);
          const frameOnScore = 0.62 * (frameOnPresence * invNOn) + 0.38 * (frameOnSum * invSqrtOn);

          const nAct = active.length;
          let actFrameSum = 0;
          let actFramePresence = 0;
          let actOnsetSum = 0;
          for (let i = 0; i < nAct; i++) {
            const k = active[i] - MIN_MIDI;
            let fVal = frame88[k];
            if (k < 24) {
              const f12 = 0.7 * frame88[k + 12];
              if (f12 > fVal) fVal = f12;
            } else if (k < 36) {
              const f12 = 0.48 * frame88[k + 12];
              if (f12 > fVal) fVal = f12;
            } else if (k >= 60) {
              const f12 = 0.5 * frame88[k - 12];
              if (f12 > fVal) fVal = f12;
            }
            actFrameSum += fVal;
            const fp = fVal * 2.8;
            actFramePresence += fp < 1.0 ? fp : 1.0;
            actOnsetSum += onset88[k];
          }
          const nActDen = nAct > 1 ? nAct : 1;
          const invNAct = 1 / nActDen;
          const invSqrtAct = nAct > 1 ? 1 / Math.sqrt(nAct) : 1;
          const sustainScore =
            0.65 * (actFramePresence * invNAct) + 0.35 * (actFrameSum * invSqrtAct);
          const explainedOnset = Math.min(1.0, actOnsetSum * invSqrtAct * 1.15);
          const unexpectedOnset = hasAttackPeak && explainedOnset < 1.0 ? 1.0 - explainedOnset : 0;

          const attackEvidence = hasAttackPeak
            ? 2.95 * onsetScore + 1.35 * frameOnScore + 0.8 * chromaDot
            : 0.7 * onsetScore + 1.15 * frameOnScore + 0.75 * chromaDot;
          emitA = Math.max(-2.6, Math.min(4.5, attackEvidence - 1.25));
          emitS = Math.max(
            -2.4,
            Math.min(3.0, 1.65 * sustainScore + 1.1 * chromaDot - 1.6 * unexpectedOnset - 0.75),
          );
        }
      }

      emitACache[e] = emitA;
      emitSCache[e] = emitS;

      const isHandEvent = !handSilentMask || handSilentMask[e] === 0;
      if (e >= localLo && e <= localHi && isHandEvent) {
        const q = emitA >= emitS ? emitA : emitS;
        if (q > bestLocalEmit) bestLocalEmit = q;
        if (emitA > bestLocalAttack) bestLocalAttack = emitA;
      }
      if (isHandEvent && (!hasVp || inVpScope[e] === 1)) {
        if (emitA > bestViewportAttack) bestViewportAttack = emitA;
      }
    }

    // For single-hand mode: also inspect the SINGLE next active hand event (bridges any rest span)
    if (mode !== 'both' && handSilentMask && track.currentEvent + 1 < this.E) {
      const scanEnd = Math.min(this.E - 1, track.currentEvent + MAX_HAND_REST_BRIDGE);
      for (let e = localHi + 1; e <= scanEnd; e++) {
        if (handSilentMask[e] === 0) {
          const ea = emitACache[e];
          const es = emitSCache[e];
          const q = ea >= es ? ea : es;
          if (q > bestLocalEmit) bestLocalEmit = q;
          if (ea > bestLocalAttack) bestLocalAttack = ea;
          break;
        }
      }
    }

    track.lastLocalAttackEmit = bestLocalAttack;
    track.lastViewportAttackEmit = bestViewportAttack;
    return bestLocalEmit;
  }

  /** Advance one hand track's HSMM posterior and measure-level readout. */
  private advanceTrack(
    track: HandTrackState,
    obs: AcousticObservation,
    ctx: StepContext,
    bestLocalEmit: number,
  ): void {
    const { dt, dtScale, logDtScale, emitAScale, isNeural, hasAttackPeak } = ctx;
    const events = this.score.events;
    const effMode = track.mode;

    if (hasAttackPeak && bestLocalEmit > 0.85) {
      track.postPauseSec = Math.max(0, track.postPauseSec - 0.55);
    }

    const logA = track.logA;
    const logS = track.logS;
    const nextA = track.nextLogA;
    const nextS = track.nextLogS;
    const emitACache = track.emitACache;
    const emitSCache = track.emitSCache;
    nextA.fill(NEG_INF);
    nextS.fill(NEG_INF);

    let globalMax = NEG_INF;
    for (let e = 0; e < this.E; e++) {
      if (logA[e] > globalMax) globalMax = logA[e];
      if (logS[e] > globalMax) globalMax = logS[e];
    }

    const curEv = events[track.currentEvent];
    const curTimeline = curEv?.timelineIndex ?? 0;
    const curBarSpan = this.barByTimeline.get(curTimeline);
    const curSectionStart = curBarSpan?.sectionStartBarIndex ?? 0;

    // Practice-responsive in-viewport retry cone:
    // After a pause >= 0.40s OR sustained mismatch, make retrying the current bar start or
    // recent 4–8 bars inside the visible spread competitive against blindly advancing on wrong notes.
    const postPauseMismatch = track.postPauseSec > 0 && bestLocalEmit < 0.72;
    const postPauseSoft = track.postPauseSec > 0 && bestLocalEmit < 1.35;
    const localRetryOpen = this.activeSec >= 0.5 && (postPauseSoft || track.mismatchScore >= 0.24);
    const localRetryPen = postPauseMismatch
      ? 2.6
      : postPauseSoft
        ? 3.4
        : Math.max(3.6, 7.6 - Math.max(0, track.mismatchScore - 0.24) * 9.5);
    const localRetryBase = localRetryOpen ? globalMax - localRetryPen : NEG_INF;

    // Tier 3 relocalization — strictly obeys Viewport Gravity when layout is known!
    const jumpGateThreshold = this.activeSec < 1.2 ? 0.65 : 0.45;
    const jumpGateOpen = track.mismatchScore >= jumpGateThreshold;
    const baseJumpPenalty = Math.max(8.5, 14.0 - Math.max(0, track.mismatchScore - 0.45) * 11.0);
    const globalJumpBarStart = jumpGateOpen ? globalMax - baseJumpPenalty : NEG_INF;
    const globalJumpOther = jumpGateOpen ? globalMax - (baseJumpPenalty + 4.0) : NEG_INF;

    // Corridor pruning: keep visible neighborhood, repeat targets, AND single-hand next-active bar
    const pruneDistant = !jumpGateOpen && !localRetryOpen && track.mismatchScore < 0.22;
    const dispBarForCorridor = this.barByTimeline.get(track.displayedTimeline);
    const dispRepeatBack = dispBarForCorridor?.repeatBackToBarIndex ?? -1;
    const dispRepeatSkip = dispBarForCorridor?.repeatSkipToBarIndex ?? -1;
    const beamDecay = 0.55 * dtScale;
    const viewportDecay = 2.6 * dtScale;

    let fwdCorridorHi = track.displayedTimeline + (effMode === 'both' ? 1 : 2);
    if (effMode === 'rh') {
      fwdCorridorHi = Math.max(
        fwdCorridorHi,
        (this.nextRhBar[track.currentEvent] ?? fwdCorridorHi) + 1,
      );
    } else if (effMode === 'lh') {
      fwdCorridorHi = Math.max(
        fwdCorridorHi,
        (this.nextLhBar[track.currentEvent] ?? fwdCorridorHi) + 1,
      );
    }

    const logAStay = (hasAttackPeak ? -1.15 : -2.2) * dtScale;
    const logAToS =
      (hasAttackPeak ? -0.95 : -0.16) + (hasAttackPeak ? logDtScale : logDtScale * 0.4);
    const logAToNextA = (hasAttackPeak ? -0.78 : -3.8) + logDtScale;
    const tempo = Math.max(0.28, Math.min(2.2, track.tempoRatio));

    const handSilentMask =
      effMode === 'rh' ? this.rhOnlySilentMask : effMode === 'lh' ? this.lhOnlySilentMask : null;
    const activeCutoff = globalMax - 32;
    const allowInject = (localRetryOpen || jumpGateOpen) && hasAttackPeak;
    const useHandLinks = this.score.hasTwoHands && effMode !== 'both';
    const prevHandArr = effMode === 'rh' ? this.prevRhEvent : this.prevLhEvent;

    for (let e = 0; e < this.E; e++) {
      const ev = events[e];
      const inVp = !this.hasViewport || this.inViewportScope[e] === 1;
      const curLa = logA[e];
      const curLs = logS[e];

      // Exact dead-state skip: if this event and all incoming transitions are below
      // globalMax - 32 (~1e-14 in linear space, zero in Float32) and no retry/jump
      // can inject mass here, nextA[e] and nextS[e] remain NEG_INF.
      if (
        curLa < activeCutoff &&
        curLs < activeCutoff &&
        (!allowInject || !inVp || (handSilentMask !== null && handSilentMask[e] === 1)) &&
        ev.repeatFrom.length === 0 &&
        (e < 1 || (logA[e - 1] < activeCutoff && logS[e - 1] < activeCutoff)) &&
        (e < 2 || (logA[e - 2] < activeCutoff && logS[e - 2] < activeCutoff)) &&
        (e < 3 || (logA[e - 3] < activeCutoff && logS[e - 3] < activeCutoff))
      ) {
        if (!useHandLinks) continue;
        const pH = prevHandArr[e];
        if (pH < 0) continue;
        if (logA[pH] < activeCutoff && logS[pH] < activeCutoff) {
          const ppH = prevHandArr[pH];
          if (ppH < 0 || (logA[ppH] < activeCutoff && logS[ppH] < activeCutoff)) continue;
        }
      }

      const emitA = emitACache[e];
      const emitS = emitSCache[e];

      const expectedSec = ev.duration / tempo;
      const curDwell = track.dwellSec[e];
      const timeRatio = curDwell / Math.max(0.04, expectedSec);

      // 1. SUSTAIN[e]
      const sStayBias = (hasAttackPeak ? (timeRatio > 0.5 ? -1.1 : -0.45) : -0.05) * dtScale;
      nextS[e] = logAddExp(logS[e] + sStayBias, logA[e] + logAToS) + emitS * dtScale;

      // 2. ATTACK[e]
      let candA = logA[e] + logAStay;

      // 2a. Normal forward step e-1 -> e (with choppy-tempo breakout for crisp neural hits)
      if (e >= 1) {
        const prev = events[e - 1];
        const prevExpected = prev.duration / tempo;
        const choppyBreakout = isNeural && hasAttackPeak && emitA >= 2.2 && prev.duration < 0.72;
        const durPrior = durationExitLogPrior(track.dwellSec[e - 1], prevExpected, choppyBreakout);
        const noAttackStep =
          obs.onsetStrength < 0.45 && (ev.isBarStart || prevExpected >= 0.9) ? -9.5 : -5.6;
        const sToNextA = (hasAttackPeak ? -0.62 : noAttackStep) + durPrior + logDtScale;
        const aToNextA = logAToNextA + durPrior;
        candA = logAddExp(candA, logS[e - 1] + sToNextA);
        candA = logAddExp(candA, logA[e - 1] + aToNextA);
      }

      // 2b. Soft missed-note skip (1..2 quick notes or silent-hand accompaniment events)
      let allSkippedSilent = true;
      for (let sk = 2; sk <= 3 && e >= sk; sk++) {
        if (!handSilentMask || handSilentMask[e - sk + 1] === 0) allSkippedSilent = false;
        const srcIdx = e - sk;
        if (logS[srcIdx] < candA - 18 && logA[srcIdx] < candA - 18) continue;
        const src = events[srcIdx];
        const skipSpan = (ev.scoreTime - src.scoreTime) / tempo;
        if (
          !allSkippedSilent &&
          (ev.timelineIndex > src.timelineIndex + 1 ||
            skipSpan > 0.85 ||
            events[e - 1].duration >= 0.7)
        ) {
          continue;
        }
        const durPrior = allSkippedSilent
          ? 0
          : durationExitLogPrior(track.dwellSec[srcIdx], skipSpan);
        const basePen = allSkippedSilent
          ? hasAttackPeak
            ? -0.45 - 0.15 * (sk - 2)
            : -3.8 - 0.3 * (sk - 2)
          : sk === 2
            ? hasAttackPeak
              ? -2.7
              : -8.5
            : hasAttackPeak
              ? -5.0
              : -11.0;
        const skipPen = basePen + durPrior + logDtScale;
        candA = logAddExp(candA, logS[srcIdx] + skipPen);
        candA = logAddExp(candA, logA[srcIdx] + skipPen - (skipSpan > 0.3 ? 3.0 : 0.45));
      }

      // 2c. Unlimited single-hand rest-bridging links (bridges 1..96 silent opposite-hand events!)
      if (this.score.hasTwoHands && effMode !== 'both') {
        const pHand = effMode === 'rh' ? this.prevRhEvent[e] : this.prevLhEvent[e];
        if (pHand >= 0) {
          const pen = (hasAttackPeak ? -0.68 : -4.8) + logDtScale;
          candA = logAddExp(candA, logS[pHand] + pen);
          candA = logAddExp(candA, logA[pHand] + pen - 0.35);
          // Also allow 1-note missed-note skip along the same hand chain!
          const ppHand = effMode === 'rh' ? this.prevRhEvent[pHand] : this.prevLhEvent[pHand];
          if (ppHand >= 0 && ev.timelineIndex - events[ppHand].timelineIndex <= 2) {
            const skipHandPen = (hasAttackPeak ? -2.6 : -8.2) + logDtScale;
            candA = logAddExp(candA, logS[ppHand] + skipHandPen);
          }
        }
      }

      // 2d. Score repeat / volta branch edges (always active for written repeat signs!)
      if (ev.repeatFrom.length > 0) {
        let isRepeatBack = false;
        let isRepeatSkip = false;
        for (const src of ev.repeatFrom) {
          const sb = this.barByTimeline.get(events[src]?.timelineIndex ?? -1);
          if (!sb) continue;
          if (sb.repeatBackToBarIndex === ev.timelineIndex) isRepeatBack = true;
          if (sb.repeatSkipToBarIndex === ev.timelineIndex) isRepeatSkip = true;
        }
        const baseRepPen = hasAttackPeak
          ? isRepeatBack
            ? -0.95
            : isRepeatSkip
              ? -2.1
              : -2.8
          : -6.8;
        for (let r = 0; r < ev.repeatFrom.length; r++) {
          const src = ev.repeatFrom[r];
          const srcEv = events[src];
          const srcExpected = srcEv ? srcEv.duration / tempo : 0.25;
          const durPrior = durationExitLogPrior(track.dwellSec[src], srcExpected);
          const repPen = baseRepPen + durPrior + logDtScale;
          candA = logAddExp(candA, logS[src] + repPen);
          candA = logAddExp(candA, logA[src] + repPen - (srcExpected > 0.24 ? 2.0 : 0));
        }
      }

      // 2e. Tier 2: In-viewport local practice-retry cone (current bar start + last 8 bars)
      if (
        localRetryOpen &&
        hasAttackPeak &&
        inVp &&
        e <= track.currentEvent - 1 &&
        (!handSilentMask || handSilentMask[e] === 0)
      ) {
        const anchorKind = this.retryAnchorMask[e];
        // Also allow first active event of the hand inside a bar to act as a bar-start retry anchor
        const isHandBarAnchor =
          anchorKind > 0 ||
          (effMode !== 'both' && e > 0 && events[e - 1].timelineIndex !== ev.timelineIndex);
        if (isHandBarAnchor) {
          const backBars = curTimeline - ev.timelineIndex;
          const inLocalWindow = backBars >= 0 && backBars <= 8;
          const isSectionStart =
            anchorKind === 1 && ev.timelineIndex === curSectionStart && backBars > 8;
          if (inLocalWindow || isSectionStart) {
            const nearBoost = backBars <= 4 ? 0 : 1.1;
            const kindOff = (anchorKind === 2 ? 1.5 : 0) + (isSectionStart ? 0.9 : nearBoost);
            candA = logAddExp(candA, localRetryBase - kindOff + logDtScale);
          }
        }
      }

      // 2f. Tier 3: Viewport-scoped relocalization (strictly respects Viewport Gravity when layout is set!)
      if (jumpGateOpen && hasAttackPeak && inVp && (!handSilentMask || handSilentMask[e] === 0)) {
        const barDist = Math.abs(ev.timelineIndex - curTimeline);
        const nearBonus = ev.isBarStart && barDist <= 12 && barDist >= 1 ? 2.2 : 0;
        const jumpVal =
          (ev.isBarStart ? globalJumpBarStart : globalJumpOther) + nearBonus + logDtScale;
        candA = logAddExp(candA, jumpVal);
      }

      nextA[e] = candA + emitA * (hasAttackPeak ? emitAScale : dtScale);

      // Apply Viewport Gravity suppression outside the visible spread + legal repeat scope
      if (this.hasViewport && !inVp) {
        nextA[e] -= viewportDecay;
        nextS[e] -= viewportDecay;
      } else if (pruneDistant) {
        const tl = ev.timelineIndex;
        const inCorridor =
          (tl >= track.displayedTimeline - 1 && tl <= fwdCorridorHi) ||
          tl === dispRepeatBack ||
          tl === dispRepeatSkip;
        if (!inCorridor) {
          nextA[e] -= beamDecay;
          nextS[e] -= beamDecay;
        }
      }
    }

    // Update sustained mismatch detector
    if (hasAttackPeak) {
      if (bestLocalEmit < 0.3)
        track.mismatchScore = Math.min(1.0, track.mismatchScore + 0.17 * dtScale);
      else if (bestLocalEmit < 0.48)
        track.mismatchScore = Math.min(1.0, track.mismatchScore + 0.14 * dtScale);
      else if (bestLocalEmit > 0.95)
        track.mismatchScore = Math.max(0.0, track.mismatchScore - 0.14 * dtScale);
      else track.mismatchScore = Math.max(0.0, track.mismatchScore - 0.03 * dtScale);
    } else {
      if (bestLocalEmit < -0.15)
        track.mismatchScore = Math.min(1.0, track.mismatchScore + 0.015 * dtScale);
      else if (bestLocalEmit > 0.45)
        track.mismatchScore = Math.max(0.0, track.mismatchScore - 0.03 * dtScale);
    }

    // Swap buffers and normalize
    track.logA = nextA;
    track.logS = nextS;
    track.nextLogA = logA;
    track.nextLogS = logS;
    this.normalizeTrack(track);

    // Extract MAP event & update hop-invariant dwell timers
    let bestEvent = track.currentEvent;
    let bestLogProb = NEG_INF;
    for (let e = 0; e < this.E; e++) {
      const pEv = logAddExp(track.logA[e], track.logS[e]);
      if (pEv > bestLogProb) {
        bestLogProb = pEv;
        bestEvent = e;
      }
      if (track.logA[e] > track.logS[e] + 0.5) track.dwellSec[e] = 0;
      else if (pEv > -6) track.dwellSec[e] = Math.min(10.0, track.dwellSec[e] + dt);
      else track.dwellSec[e] = 0;
    }

    // Exact Bayesian measure marginalization (`barProb[tl]`)
    track.barProb.fill(0);
    let localMass = 0;
    const bestMeasure = events[bestEvent]?.measureNumber ?? -1;
    let sameMeasureMass = 0;
    let curMass = 0;
    const lo = Math.max(0, bestEvent - 3);
    const hi = Math.min(this.E - 1, bestEvent + 3);
    const curLo = Math.max(0, track.currentEvent - 3);
    const curHi = Math.min(this.E - 1, track.currentEvent + 3);
    for (let e = 0; e < this.E; e++) {
      const m =
        (track.logA[e] > -20 ? Math.exp(track.logA[e]) : 0) +
        (track.logS[e] > -20 ? Math.exp(track.logS[e]) : 0);
      if (m <= 0) continue;
      track.barProb[events[e].timelineIndex] += m;
      if (e >= lo && e <= hi) localMass += m;
      if (e >= curLo && e <= curHi) curMass += m;
      if (Math.abs(events[e].measureNumber - bestMeasure) <= 1) sameMeasureMass += m;
    }

    let bestBarTl = track.displayedTimeline;
    let bestBarProb = -1;
    for (let tl = 0; tl <= this.maxTimelineIndex; tl++) {
      if (track.barProb[tl] > bestBarProb) {
        bestBarProb = track.barProb[tl];
        bestBarTl = tl;
      }
    }
    const curBarProb = track.barProb[track.displayedTimeline] ?? 0;

    const bestBarSpan = this.barByTimeline.get(bestBarTl);
    const bestBarPrinted = bestBarSpan?.measureNumber ?? -1;
    let bestBarTwinProb = bestBarProb;
    if (bestBarPrinted >= 0) {
      let twinSum = 0;
      for (const b of this.score.bars) {
        if (Math.abs(b.measureNumber - bestBarPrinted) <= 1)
          twinSum += track.barProb[b.timelineIndex] ?? 0;
      }
      bestBarTwinProb = Math.max(bestBarProb, twinSum);
    }

    const instConf = Math.max(
      0,
      Math.min(1, Math.max(localMass, sameMeasureMass, bestBarTwinProb)),
    );
    const confAlpha = Math.min(0.65, 0.35 * dtScale);
    track.confidence = track.confidence * (1 - confAlpha) + instConf * confAlpha;

    const prevEvent = track.currentEvent;
    const prevEv = events[prevEvent];
    const bestEv = events[bestEvent];
    const jumpDist = Math.abs(bestEvent - prevEvent);
    let relocalized = false;
    let jumpKind: FollowJumpKind = 'none';

    const dispBar = this.barByTimeline.get(track.displayedTimeline);
    const isRepeatBackFromDisp = Boolean(
      dispBar && bestBarSpan && dispBar.repeatBackToBarIndex === bestBarTl,
    );
    const isRepeatSkipFromDisp = Boolean(
      dispBar && bestBarSpan && dispBar.repeatSkipToBarIndex === bestBarTl,
    );
    const isRepeatFromDisp = isRepeatBackFromDisp || isRepeatSkipFromDisp;
    const prevBar = prevEv ? this.barByTimeline.get(prevEv.timelineIndex) : undefined;
    const bestBar = bestEv ? this.barByTimeline.get(bestEv.timelineIndex) : undefined;
    const isWrittenRepeatEdge =
      isRepeatFromDisp ||
      Boolean(
        prevBar &&
          bestBar &&
          (prevBar.repeatBackToBarIndex === bestBar.timelineIndex ||
            prevBar.repeatSkipToBarIndex === bestBar.timelineIndex ||
            bestEv.repeatFrom.some((src) => Math.abs(src - prevEvent) <= 4)),
      );
    const backBarDist = prevEv && bestEv ? prevEv.timelineIndex - bestEv.timelineIndex : -999;
    const isLocalPracticeRetry = Boolean(
      bestEvent < prevEvent &&
        ((backBarDist >= 0 && backBarDist <= 10) ||
          (prevBar && bestEv && bestEv.timelineIndex === prevBar.sectionStartBarIndex)),
    );
    const isHandRestBridgeStep = Boolean(
      effMode !== 'both' &&
        bestEvent > prevEvent &&
        ((effMode === 'rh' && this.prevRhEvent[bestEvent] === prevEvent) ||
          (effMode === 'lh' && this.prevLhEvent[bestEvent] === prevEvent)),
    );

    // 1. Update fine-grained internal event tracker (`currentEvent`)
    if (jumpDist <= 10 || isHandRestBridgeStep) {
      track.currentEvent = bestEvent;
      track.relocCandMeasure = -1;
      track.relocStreakSec = 0;
      track.relocGoodEvents = 0;
      track.relocLastGoodEvent = -1;
    } else if (
      isWrittenRepeatEdge
        ? localMass >= 0.45 || (sameMeasureMass >= 0.55 && curMass < 0.25)
        : isLocalPracticeRetry
          ? localMass >= 0.48 || (sameMeasureMass >= 0.56 && curMass < 0.22)
          : localMass >= 0.56 || (sameMeasureMass >= 0.65 && curMass < 0.12)
    ) {
      const requiredStreak = isWrittenRepeatEdge ? 0.08 : isLocalPracticeRetry ? 0.12 : 0.24;
      const isDistantGlobalJump =
        !isWrittenRepeatEdge &&
        !isLocalPracticeRetry &&
        Math.abs((bestEv?.timelineIndex ?? 0) - (prevEv?.timelineIndex ?? 0)) >= 4;
      const strongAttackThreshold = isNeural ? 1.5 : 0.85;
      const isStrongNewAttack =
        hasAttackPeak &&
        emitACache[bestEvent] >= strongAttackThreshold &&
        bestEvent > track.relocLastGoodEvent;
      if (track.relocCandMeasure >= 0 && Math.abs(bestMeasure - track.relocCandMeasure) <= 2) {
        track.relocStreakSec += dt;
        if (isStrongNewAttack) {
          track.relocGoodEvents++;
          track.relocLastGoodEvent = bestEvent;
        }
      } else {
        track.relocCandMeasure = bestMeasure;
        track.relocStreakSec = dt;
        track.relocGoodEvents =
          hasAttackPeak && emitACache[bestEvent] >= strongAttackThreshold ? 1 : 0;
        track.relocLastGoodEvent = track.relocGoodEvents > 0 ? bestEvent : -1;
      }
      const globalProgressOk = !isDistantGlobalJump || track.relocGoodEvents >= 2;
      if (track.relocStreakSec >= requiredStreak && globalProgressOk) {
        track.currentEvent = bestEvent;
        track.mismatchScore = 0;
        track.postPauseSec = 0;
        track.relocCandMeasure = -1;
        track.relocStreakSec = 0;
        track.relocGoodEvents = 0;
        track.relocLastGoodEvent = -1;
        relocalized = true;
      }
    } else {
      track.relocCandMeasure = -1;
      track.relocStreakSec = 0;
      track.relocGoodEvents = 0;
      track.relocLastGoodEvent = -1;
    }

    // 2. Measure-level Schmitt-trigger readout (`displayedTimeline`)
    const dBar = bestBarTl - track.displayedTimeline;
    if (dBar === 0) {
      track.barCandTimeline = -1;
      track.barCandStreakSec = 0;
      track.barCandGoodEvents = 0;
      track.barCandLastGoodEvent = -1;
    } else if (
      isRepeatFromDisp &&
      bestBarProb >= (isRepeatSkipFromDisp ? 0.66 : 0.54) &&
      bestBarProb > curBarProb + (isRepeatSkipFromDisp ? 0.22 : 0.12)
    ) {
      const repHold = isRepeatSkipFromDisp ? 0.18 : 0.045;
      if (track.barCandTimeline === bestBarTl) track.barCandStreakSec += dt;
      else {
        track.barCandTimeline = bestBarTl;
        track.barCandStreakSec = dt;
      }
      if (track.barCandStreakSec >= repHold) {
        track.displayedTimeline = bestBarTl;
        track.barCandTimeline = -1;
        track.barCandStreakSec = 0;
        jumpKind = 'repeat';
        if (bestBarSpan && events[track.currentEvent]?.timelineIndex !== bestBarTl) {
          track.currentEvent = bestBarSpan.firstEventIndex;
        }
      }
    } else if (dBar === 1) {
      if (bestBarProb >= 0.56 && bestBarProb > curBarProb + 0.14) {
        if (track.barCandTimeline === bestBarTl) track.barCandStreakSec += dt;
        else {
          track.barCandTimeline = bestBarTl;
          track.barCandStreakSec = dt;
        }
        if (track.barCandStreakSec >= 0.035) {
          track.displayedTimeline = bestBarTl;
          track.barCandTimeline = -1;
          track.barCandStreakSec = 0;
        }
      } else {
        track.barCandTimeline = -1;
        track.barCandStreakSec = 0;
      }
    } else {
      const isLocalBack =
        dBar < 0 &&
        (dBar >= -10 || (dispBar !== undefined && bestBarTl === dispBar.sectionStartBarIndex));
      const midBar = dBar === 2 ? this.barByTimeline.get(track.displayedTimeline + 1) : undefined;
      const isSingleHandRestAdvance =
        effMode !== 'both' && dBar > 1 && dBar <= 6 && bestBarTl <= fwdCorridorHi;
      const isShortSkipFwd =
        isSingleHandRestAdvance ||
        (dBar === 2 &&
          obs.onsetStrength >= 0.45 &&
          (!midBar || midBar.scoreEnd - midBar.scoreStart < 1.2));
      const recentAttack =
        obs.timeSec - this.lastAttackTimeSec <= 0.65 || obs.onsetStrength >= 0.45;
      const massOk =
        dBar > 0 && !recentAttack
          ? false
          : isShortSkipFwd
            ? bestBarProb >= 0.58 && curBarProb < 0.22
            : isLocalBack
              ? curBarProb < 0.18 && (bestBarProb >= 0.54 || bestBarTwinProb >= 0.64)
              : curBarProb < 0.12 && (bestBarProb >= 0.6 || bestBarTwinProb >= 0.68);
      const holdNeed = isShortSkipFwd
        ? 0.06
        : isLocalBack
          ? dBar === -1 && track.postPauseSec <= 0
            ? 0.24
            : 0.14
          : 0.26;

      if (massOk) {
        const candSpan = this.barByTimeline.get(track.barCandTimeline);
        const sameRegion =
          track.barCandTimeline >= 0 &&
          (Math.abs(bestBarTl - track.barCandTimeline) <= 2 ||
            (candSpan &&
              bestBarSpan &&
              Math.abs(bestBarSpan.measureNumber - candSpan.measureNumber) <= 1));
        const isDistantBarJump =
          !isShortSkipFwd && !isLocalBack && !isRepeatFromDisp && Math.abs(dBar) >= 4;
        const barStrongThresh = isNeural ? 1.5 : 0.85;
        const barStrongAttack = hasAttackPeak && emitACache[bestEvent] >= barStrongThresh;
        if (sameRegion) {
          track.barCandStreakSec += dt;
          if (barStrongAttack && bestEvent > track.barCandLastGoodEvent) {
            track.barCandGoodEvents++;
            track.barCandLastGoodEvent = bestEvent;
          }
        } else {
          track.barCandTimeline = bestBarTl;
          track.barCandStreakSec = dt;
          track.barCandGoodEvents = barStrongAttack ? 1 : 0;
          track.barCandLastGoodEvent = barStrongAttack ? bestEvent : -1;
        }

        const barGlobalProgressOk = !isDistantBarJump || track.barCandGoodEvents >= 2;
        if (track.barCandStreakSec >= holdNeed && barGlobalProgressOk) {
          let chosenTl = bestBarTl;
          if (
            !isRepeatFromDisp &&
            bestBarProb < 0.56 &&
            bestBarTwinProb >= 0.66 &&
            dispBar &&
            bestBarSpan
          ) {
            const twin = this.score.bars.find(
              (b) => b.measureNumber === bestBarSpan.measureNumber && b.pass === dispBar.pass,
            );
            if (twin && (track.barProb[twin.timelineIndex] ?? 0) >= bestBarProb * 0.55) {
              chosenTl = twin.timelineIndex;
            }
          }
          track.displayedTimeline = chosenTl;
          track.barCandTimeline = -1;
          track.barCandStreakSec = 0;
          track.barCandGoodEvents = 0;
          track.barCandLastGoodEvent = -1;
          track.mismatchScore = 0;
          track.postPauseSec = 0;
          relocalized = !isShortSkipFwd;
          jumpKind = isRepeatFromDisp
            ? 'repeat'
            : isLocalBack
              ? 'local_retry'
              : isShortSkipFwd
                ? 'none'
                : 'global';

          const committedBar = this.barByTimeline.get(chosenTl);
          if (committedBar && events[track.currentEvent]?.timelineIndex !== chosenTl) {
            let bestInBar = committedBar.firstEventIndex;
            let bestP = NEG_INF;
            for (let e = committedBar.firstEventIndex; e <= committedBar.lastEventIndex; e++) {
              const p = logAddExp(track.logA[e], track.logS[e]);
              if (p > bestP) {
                bestP = p;
                bestInBar = e;
              }
            }
            track.currentEvent = bestInBar;
          }
        }
      } else {
        track.barCandTimeline = -1;
        track.barCandStreakSec = 0;
        track.barCandGoodEvents = 0;
        track.barCandLastGoodEvent = -1;
      }
    }

    if (track.currentEvent !== prevEvent) {
      this.updateTrackTempo(track, track.currentEvent, obs.timeSec);
    }

    track.lastRelocalized = relocalized;
    track.lastJumpKind = jumpKind;
  }

  /**
   * Update parallel Bayesian hand-mode posterior (`both` / `rh` / `lh`) using BOTH
   * calibrated track likelihoods AND exclusive opposite-hand acoustic presence measured around
   * the active winning track's current score neighborhood (so a wandering losing track in another
   * section or shared RH/LH pitches can never falsely trigger a hand switch).
   */
  private updateParallelHandSelection(
    obs: AcousticObservation,
    dtScale: number,
    isNeural: boolean,
  ): void {
    if (!this.score.hasTwoHands || this.handMode !== 'both' || !this.trackRh || !this.trackLh)
      return;

    const winner = this.activeTrack();
    const lo = Math.max(0, winner.currentEvent - 2);
    const hi = Math.min(this.E - 1, winner.currentEvent + 6);
    const localRhPitches = new Set<number>();
    const localLhPitches = new Set<number>();
    for (let e = lo; e <= hi; e++) {
      for (const p of this.score.events[e].rhOnsetPitches) localRhPitches.add(p);
      for (const p of this.score.events[e].lhOnsetPitches) localLhPitches.add(p);
    }

    // Only discriminate hands when BOTH hands actually have distinct written notes nearby
    if (localRhPitches.size > 0 && localLhPitches.size > 0) {
      const gain = isNeural ? 1.35 : 2.8;
      // Measure acoustic presence around the winning track's neighborhood; when `exclusiveOnly`
      // is true, ignore pitches also written in the opposite hand so overlapping clefs/octaves
      // (e.g., K.545 Bars 5-10 & 19-21 treble-clef LH) never fake the silent hand!
      const measureHandPresence = (hand: 'rh' | 'lh', exclusiveOnly: boolean): number => {
        const oppSet = hand === 'rh' ? localLhPitches : localRhPitches;
        let best = 0;
        let sawAny = false;
        const s0 = Math.max(0, winner.currentEvent - 2);
        const s1 = Math.min(this.E - 1, winner.currentEvent + 5);
        for (let e = s0; e <= s1; e++) {
          const ps =
            hand === 'rh'
              ? this.score.events[e].rhOnsetPitches
              : this.score.events[e].lhOnsetPitches;
          if (!ps.length) continue;
          let sum = 0;
          let cnt = 0;
          for (const p of ps) {
            if (exclusiveOnly && oppSet.has(p)) continue;
            const k = p - MIN_MIDI;
            let v = Math.max(obs.onset88[k], 0.65 * obs.frame88[k]);
            if (!isNeural && hand === 'lh' && k < 36 && k + 12 < 88)
              v = Math.max(v, 0.5 * obs.onset88[k + 12]);
            if (!isNeural && hand === 'rh' && k >= 60 && k - 12 >= 0)
              v = Math.max(v, 0.5 * obs.onset88[k - 12]);
            sum += Math.min(1, v * gain);
            cnt++;
          }
          if (cnt > 0) {
            sawAny = true;
            const avg = sum / cnt;
            if (avg > best) best = avg;
          }
        }
        return sawAny ? best : -1;
      };

      const rhSeen = measureHandPresence('rh', this.activeHand === 'lh');
      const lhSeen = measureHandPresence('lh', this.activeHand === 'rh');
      this.dualHandAttacks++;
      const pAlpha = (this.dualHandAttacks <= 10 ? 0.24 : 0.14) * Math.min(1.3, dtScale);
      if (rhSeen >= 0) this.rhSeenEma = this.rhSeenEma * (1 - pAlpha) + rhSeen * pAlpha;
      if (lhSeen >= 0) this.lhSeenEma = this.lhSeenEma * (1 - pAlpha) + lhSeen * pAlpha;

      const sBoth = Math.max(-2.5, Math.min(4.8, this.trackBoth.lastLocalAttackEmit));
      const sRh = Math.max(-2.5, Math.min(4.8, this.trackRh.lastLocalAttackEmit));
      const sLh = Math.max(-2.5, Math.min(4.8, this.trackLh.lastLocalAttackEmit));

      const decay = Math.pow(0.84, Math.min(1.5, dtScale));
      this.handLogPost.both = this.handLogPost.both * decay + (sBoth + 0.28) * 0.45;
      this.handLogPost.rh = this.handLogPost.rh * decay + sRh * 0.45;
      this.handLogPost.lh = this.handLogPost.lh * decay + sLh * 0.45;

      const maxPost = Math.max(this.handLogPost.both, this.handLogPost.rh, this.handLogPost.lh);
      this.handLogPost.both = Math.max(-7.5, this.handLogPost.both - maxPost);
      this.handLogPost.rh = Math.max(-7.5, this.handLogPost.rh - maxPost);
      this.handLogPost.lh = Math.max(-7.5, this.handLogPost.lh - maxPost);

      const trueRhOnly =
        this.dualHandAttacks >= 4 &&
        this.rhSeenEma > 0.4 &&
        this.lhSeenEma < 0.16 &&
        this.lhSeenEma < this.rhSeenEma * 0.3 &&
        this.handLogPost.rh > this.handLogPost.both + 0.5;
      const trueLhOnly =
        this.dualHandAttacks >= 4 &&
        this.lhSeenEma > 0.4 &&
        this.rhSeenEma < 0.16 &&
        this.rhSeenEma < this.lhSeenEma * 0.3 &&
        this.handLogPost.lh > this.handLogPost.both + 0.5;
      // Returning from single-hand to two-hand requires clear acoustic presence of BOTH hands
      // (exclusive pitches) OR a decisive posterior win for `both` backed by opposite-hand notes.
      const strongBothPresent = this.rhSeenEma > 0.38 && this.lhSeenEma > 0.38;
      const oppSeenForActive = this.activeHand === 'rh' ? this.lhSeenEma : this.rhSeenEma;
      const bothWinsBack =
        this.activeHand !== 'both' &&
        oppSeenForActive > 0.24 &&
        this.handLogPost.both > this.handLogPost[this.activeHand] + 1.0;

      if (trueRhOnly) {
        this.activeHand = 'rh';
      } else if (trueLhOnly) {
        this.activeHand = 'lh';
      } else if (strongBothPresent || bothWinsBack) {
        this.activeHand = 'both';
      }
    }

    // Gently re-anchor a genuinely struggling/lost companion track to a stably-locked winner,
    // NEVER clobbering a companion track that is confident or beating the active posterior!
    const active = this.activeTrack();
    if (active.confidence >= 0.65 && !active.lastRelocalized && active.mismatchScore < 0.2) {
      const anchorBar = this.barByTimeline.get(active.displayedTimeline);
      if (anchorBar) {
        const activePost = this.handLogPost[active.mode];
        for (const tr of [this.trackBoth, this.trackRh, this.trackLh]) {
          if (tr === active) continue;
          const barGap = Math.abs(tr.displayedTimeline - active.displayedTimeline);
          const trLosingPost = this.handLogPost[tr.mode] < activePost - 1.0;
          const trStruggling = tr.confidence < 0.65 || tr.mismatchScore > 0.3;
          if (barGap >= 4 && (trLosingPost || trStruggling)) {
            this.resetTrackAt(tr, anchorBar.firstEventIndex, true);
            tr.displayedTimeline = active.displayedTimeline;
          }
        }
      }
    }
  }

  /**
   * Commit a verified cross-page phrase match from the background `ShadowPhraseRetriever`:
   * resets all foreground tracks cleanly onto the matched event, sets hand mode & phrase tempo,
   * and temporarily grants viewport scope around the destination until Stand pushes the new layout.
   */
  private commitShadowRetrieval(match: ShadowRetrievalMatch, nowSec: number): void {
    if (this.handMode === 'both') {
      this.activeHand = match.mode;
      if (match.mode === 'rh') {
        this.handLogPost = { both: -1.6, rh: 0, lh: -4.5 };
        this.rhSeenEma = 0.85;
        this.lhSeenEma = 0.05;
        this.dualHandAttacks = 6;
      } else if (match.mode === 'lh') {
        this.handLogPost = { both: -1.6, rh: -4.5, lh: 0 };
        this.rhSeenEma = 0.05;
        this.lhSeenEma = 0.85;
        this.dualHandAttacks = 6;
      } else {
        this.handLogPost = { both: 0, rh: -1.6, lh: -1.6 };
        this.rhSeenEma = 0.65;
        this.lhSeenEma = 0.65;
        this.dualHandAttacks = 4;
      }
    }

    for (const tr of this.allTracks()) {
      this.resetTrackAt(tr, match.eventIndex, false);
      tr.displayedTimeline = match.timelineIndex;
      tr.confidence = 0.88;
      tr.tempoRatio = match.estimatedTempo;
      tr.tempoWindow = [match.estimatedTempo];
      tr.lastAnchorEvent = match.eventIndex;
      tr.lastAnchorTime = nowSec;
      tr.lastRelocalized = true;
      tr.lastJumpKind = 'phrase_reloc';
    }

    // Grant immediate viewport grace around the destination bar so the 1-2 frames before
    // Stand.tsx replies with the updated `setLayout` never apply viewportDecay to the new page!
    if (this.hasViewport) {
      const loTl = Math.max(0, match.timelineIndex - 2);
      const hiTl = Math.min(this.maxTimelineIndex, match.timelineIndex + 6);
      for (let e = 0; e < this.E; e++) {
        const tl = this.score.events[e].timelineIndex;
        if (tl >= loTl && tl <= hiTl) {
          this.inViewportScope[e] = 1;
          this.inVisiblePage[e] = 1;
        }
      }
    }
    this.fgLastGoodAdvanceTime = nowSec;
    this.fgLastMissClusterTime = -10;
    this.fgLastTrackedEvent = match.eventIndex;
    this.fgForwardAdvanceStreak = 4;
    this.fgMissAttackStreak = 0;
  }

  /** Process one real-time acoustic frame (23.22 ms neural hop or 11.61 ms DSP hop). */
  stepAudio(obs: AcousticObservation): FollowEstimate {
    if (this.E === 0) {
      return this.emptyEstimate(obs.timeSec, obs.rms, obs.tuningCents);
    }

    const dt =
      this.lastTimeSec >= 0
        ? Math.max(0.005, Math.min(0.15, obs.timeSec - this.lastTimeSec))
        : FRAME_DT_DEFAULT;
    this.lastTimeSec = obs.timeSec;

    if (obs.isSilent) {
      const prevSilent = this.silentSec;
      this.silentSec += dt;
      const pauseThresh = Math.max(0.32, Math.min(0.75, this.score.medianIoi * 1.65));
      for (const tr of this.allTracks()) {
        if (this.silentSec >= pauseThresh) tr.postPauseSec = 2.4;
        if (prevSilent < 1.8 && this.silentSec >= 1.8) {
          tr.mismatchScore = Math.max(tr.mismatchScore, 0.35);
        }
        if (this.silentSec > 2.0) {
          tr.confidence *= Math.pow(0.985, dt / 0.02322);
        }
      }
      if (this.silentSec >= 3.5) {
        this.shadowRetriever.reset(true);
      }
      return this.buildEstimate(
        this.activeTrack(),
        obs.timeSec,
        obs.rms,
        obs.tuningCents,
        false,
        false,
        'none',
      );
    }

    this.silentSec = 0;
    this.activeSec += dt;
    if (!this.started) {
      this.started = true;
      for (const tr of this.allTracks()) tr.lastAnchorTime = obs.timeSec;
    }

    const dtScale = Math.max(0.35, Math.min(1.5, dt / 0.02322));
    const logDtScale = Math.log(dtScale);
    const emitAScale = Math.sqrt(dtScale);
    const isNeural = Boolean(obs.isNeural);
    this.lastObsIsNeural = isNeural;

    const attackThresh = isNeural ? 0.85 : 1.05;
    const hasAttackPeak =
      obs.onsetStrength > attackThresh && obs.onsetStrength >= this.prevOnsetStrength * 0.58;
    this.prevOnsetStrength = obs.onsetStrength;
    if (hasAttackPeak) this.lastAttackTimeSec = obs.timeSec;

    let totalExtraOnset = 0;
    let totalExtraFrame = 0;
    if (isNeural) {
      for (let k = 0; k < 88; k++) {
        if (obs.onset88[k] > 0.25) totalExtraOnset += obs.onset88[k] - 0.25;
        if (obs.frame88[k] > 0.38) totalExtraFrame += obs.frame88[k] - 0.38;
      }
    }

    const ctx: StepContext = {
      dt,
      dtScale,
      logDtScale,
      emitAScale,
      isNeural,
      hasAttackPeak,
      totalExtraOnset,
      totalExtraFrame,
    };

    const runTracks: HandTrackState[] =
      this.score.hasTwoHands && this.handMode === 'both' && this.trackRh && this.trackLh
        ? [this.trackBoth, this.trackRh, this.trackLh]
        : [this.activeTrack()];

    // Score emissions across active tracks first so Null-state rejection AND Shadow Phrase Retriever
    // share the exact same precomputed attack emissions with zero duplicate acoustic scoring!
    let bestLocal0 = -3.0;
    let bestLocal1 = -3.0;
    let bestLocal2 = -3.0;
    let bestOverallVpAttack = -3.0;
    for (let i = 0; i < runTracks.length; i++) {
      const tr = runTracks[i];
      if (tr.postPauseSec > 0) tr.postPauseSec = Math.max(0, tr.postPauseSec - dt);
      const localEmit = this.scoreTrackEmissions(tr, obs, ctx);
      if (i === 0) bestLocal0 = localEmit;
      else if (i === 1) bestLocal1 = localEmit;
      else bestLocal2 = localEmit;
      if (tr.lastViewportAttackEmit > bestOverallVpAttack) {
        bestOverallVpAttack = tr.lastViewportAttackEmit;
      }
    }

    // Helper: run Background Shadow Phrase Retriever whenever foreground is NOT smoothly locked
    // on an in-page attack (wakes up on Null-wait, post-pause mismatch, or sustained drift).
    const tryShadowRetrieve = (fgStrongLocal: boolean): FollowEstimate | null => {
      if (!hasAttackPeak || !this.hasViewport || !this.currentLayout || fgStrongLocal) return null;
      const cur = this.activeTrack();
      const match = this.shadowRetriever.stepAttack({
        timeSec: obs.timeSec,
        isNeural,
        layout: this.currentLayout,
        inVisiblePage: this.inVisiblePage,
        activeTimeline: cur.displayedTimeline,
        activeMode: cur.mode,
        handMode: this.handMode,
        fgMismatchScore: cur.mismatchScore,
        fgConfidence: cur.confidence,
        fgMissAttackStreak: this.fgMissAttackStreak,
        emitBoth: this.trackBoth.emitACache,
        emitRh: this.trackRh ? this.trackRh.emitACache : null,
        emitLh: this.trackLh ? this.trackLh.emitACache : null,
      });
      if (!match) return null;
      this.commitShadowRetrieval(match, obs.timeSec);
      return this.buildEstimate(
        this.activeTrack(),
        obs.timeSec,
        obs.rms,
        obs.tuningCents,
        true,
        true,
        'phrase_reloc',
      );
    };

    const activeBefore = this.activeTrack();
    const prevActiveEvent = activeBefore.currentEvent;
    const fgCruising =
      this.fgForwardAdvanceStreak >= 4 &&
      this.fgMissAttackStreak === 0 &&
      activeBefore.mismatchScore < 0.12;

    // Explicit Null / Practice-Wait State:
    // On an attack frame where NO score event in the visible viewport matches ANY hand mode
    // (wrong note, hesitant chord fumble, off-score noodling, OR playing an off-page phrase!),
    // hold foreground calmly — while letting the Background Shadow Retriever listen silently!
    if (isNeural && hasAttackPeak && bestOverallVpAttack < 0.25) {
      this.fgForwardAdvanceStreak = 0;
      if (obs.timeSec - this.fgLastMissClusterTime >= 0.055) {
        this.fgMissAttackStreak++;
        this.fgLastMissClusterTime = obs.timeSec;
      }
      for (const tr of runTracks) {
        tr.mismatchScore = Math.min(1.0, tr.mismatchScore + 0.14 * dtScale);
        tr.confidence = Math.max(0.24, tr.confidence * 0.94);
        tr.lastRelocalized = false;
        tr.lastJumpKind = 'none';
      }
      const shadowEst = tryShadowRetrieve(false);
      if (shadowEst) return shadowEst;
      return this.buildEstimate(
        this.activeTrack(),
        obs.timeSec,
        obs.rms,
        obs.tuningCents,
        true,
        false,
        'none',
      );
    }

    for (let i = 0; i < runTracks.length; i++) {
      const localEmit = i === 0 ? bestLocal0 : i === 1 ? bestLocal1 : bestLocal2;
      this.advanceTrack(runTracks[i], obs, ctx, localEmit);
    }

    if (hasAttackPeak && runTracks.length === 3) {
      this.updateParallelHandSelection(obs, dtScale, isNeural);
    }

    const winner = this.activeTrack();
    if (hasAttackPeak) {
      // Tempo-invariant foreground health: count distinct forward advances vs distinct local misses
      // (separated by >= 55 ms so multi-frame strike bursts never double-count!).
      const strongLocalThresh = isNeural ? 1.45 : 0.85;
      const weakLocalThresh = isNeural ? 1.0 : 0.6;
      const advancedForward =
        winner.currentEvent > prevActiveEvent &&
        winner.currentEvent > this.fgLastTrackedEvent &&
        winner.lastLocalAttackEmit >= strongLocalThresh &&
        winner.mismatchScore < 0.14;
      if (advancedForward) {
        if (obs.timeSec - this.fgLastGoodAdvanceTime >= 0.055) {
          this.fgForwardAdvanceStreak++;
        }
        this.fgMissAttackStreak = 0;
        this.fgLastGoodAdvanceTime = obs.timeSec;
        this.fgLastTrackedEvent = winner.currentEvent;
        if (this.fgForwardAdvanceStreak >= 4) {
          this.shadowRetriever.reset(true);
        }
      } else if (winner.lastLocalAttackEmit >= strongLocalThresh && winner.mismatchScore < 0.14) {
        // Strong match on the current sustained/repeated note (e.g. held chord / trill) -> not a miss!
        this.fgMissAttackStreak = Math.max(0, this.fgMissAttackStreak - 1);
      } else if (winner.lastLocalAttackEmit < weakLocalThresh || winner.mismatchScore >= 0.22) {
        this.fgForwardAdvanceStreak = 0;
        if (obs.timeSec - this.fgLastMissClusterTime >= 0.055) {
          this.fgMissAttackStreak++;
          this.fgLastMissClusterTime = obs.timeSec;
        }
      }
    }

    if (winner.lastJumpKind === 'repeat') {
      // Written repeat sign (`:|`) cleanly executed by foreground -> sleep shadow retriever
      this.fgLastGoodAdvanceTime = obs.timeSec;
      this.fgLastTrackedEvent = winner.currentEvent;
      this.fgForwardAdvanceStreak = 4;
      this.fgMissAttackStreak = 0;
      this.shadowRetriever.reset(true);
    } else if (winner.lastJumpKind === 'local_retry') {
      // In-page local retry: clear miss counter (so genuine in-page loops stay locked on page),
      // while letting Shadow keep accumulating silently in case the user actually jumped off-page!
      this.fgMissAttackStreak = 0;
      this.fgLastTrackedEvent = winner.currentEvent;
    } else if (hasAttackPeak && !fgCruising) {
      const shadowEst = tryShadowRetrieve(false);
      if (shadowEst) return shadowEst;
    }

    return this.buildEstimate(
      winner,
      obs.timeSec,
      obs.rms,
      obs.tuningCents,
      true,
      winner.lastRelocalized,
      winner.lastJumpKind,
    );
  }

  /** Direct zero-latency Web MIDI event input (uses exact calibrated Bernoulli model!). */
  stepMidi(input: MidiNoteInput): FollowEstimate | null {
    if (input.pitch < MIN_MIDI || input.pitch > 108) return null;
    if (input.isNoteOn && input.velocity > 0) {
      this.midiActivePitches.add(input.pitch);
    } else {
      this.midiActivePitches.delete(input.pitch);
      return null;
    }

    const onset88 = new Float32Array(88);
    const frame88 = new Float32Array(88);
    const chroma12 = new Float32Array(12);

    onset88[input.pitch - MIN_MIDI] = 1.0;
    for (const p of this.midiActivePitches) {
      frame88[p - MIN_MIDI] = 1.0;
      chroma12[p % 12] += 1.0;
    }
    let cNorm = 0;
    for (let i = 0; i < 12; i++) cNorm += chroma12[i] * chroma12[i];
    if (cNorm > 0) {
      const inv = 1 / Math.sqrt(cNorm);
      for (let i = 0; i < 12; i++) chroma12[i] *= inv;
    }

    return this.stepAudio({
      timeSec: input.timeSec,
      onset88,
      frame88,
      chroma12,
      onsetStrength: 3.5,
      rms: Math.min(1, input.velocity / 127),
      pianoActivity: 1.0,
      tuningCents: 0,
      isSilent: false,
      isNeural: true,
    });
  }

  private buildEstimate(
    track: HandTrackState,
    timeSec: number,
    rms: number,
    tuningCents: number,
    listeningActive: boolean,
    relocalized: boolean,
    jumpKind: FollowJumpKind = 'none',
  ): FollowEstimate {
    const ev = this.score.events[track.currentEvent];
    const dispBar = this.barByTimeline.get(track.displayedTimeline);
    const leadSec = listeningActive
      ? this.lastObsIsNeural
        ? NEURAL_LEAD_SEC
        : PIPELINE_LEAD_SEC
      : 0;
    const dwell = Math.min(
      ev.duration * 0.95,
      (track.dwellSec[track.currentEvent] + leadSec) * track.tempoRatio,
    );
    let scoreTime = ev.scoreTime + dwell;
    if (dispBar) {
      if (ev.timelineIndex < dispBar.timelineIndex) scoreTime = dispBar.scoreStart;
      else if (ev.timelineIndex > dispBar.timelineIndex)
        scoreTime = Math.min(scoreTime, dispBar.scoreEnd);
    }

    return {
      timeSec,
      eventIndex: track.currentEvent,
      scoreTime,
      timelineIndex: dispBar?.timelineIndex ?? ev.timelineIndex,
      measureNumber: dispBar?.measureNumber ?? ev.measureNumber,
      rowIndex: dispBar?.rowIndex ?? ev.rowIndex,
      cueIndex: ev.cueIndex,
      pass: dispBar?.pass ?? ev.pass,
      tempoRatio: track.tempoRatio,
      confidence: track.confidence,
      tuningCents,
      level: Math.min(1, rms * 5.0),
      listeningActive,
      relocalized,
      jumpKind,
    };
  }

  private emptyEstimate(timeSec: number, rms: number, tuningCents: number): FollowEstimate {
    return {
      timeSec,
      eventIndex: 0,
      scoreTime: 0,
      timelineIndex: 0,
      measureNumber: 1,
      rowIndex: 0,
      cueIndex: -1,
      pass: 0,
      tempoRatio: 1.0,
      confidence: 0,
      tuningCents,
      level: Math.min(1, rms * 5.0),
      listeningActive: false,
      relocalized: false,
    };
  }
}
