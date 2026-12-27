/**
 * Practice-Grade Real-Time Piano Score Alignment Engine (V2.0 — Practice-Resilient 3-Track HSMM
 * with Sustain-Pedal Decay Whitelist, Ornament/Rolled-Chord Tolerance, Rubato Musical Priors,
 * Global Semitone-Shift Auto-Calibration, and Inverted-Index Shadow Retrieval).
 *
 * Unified sparse active-set O(|active|) causal inference engineered for BOTH concert-speed playing
 * AND real-world home piano practice (slow unfamiliar reading, looping passages, single-hand drills,
 * wrong notes, hesitations, ornaments, rolled chords, heavy damper pedal, and written repeats).
 */

import { FOLLOW_HOP_SIZE, FOLLOW_SAMPLE_RATE } from './dspFrontend';
import { ShadowPhraseRetriever, type ShadowRetrievalMatch } from './shadowRetriever';
import type {
  AcousticObservation,
  CompiledBarSpan,
  CompiledScore,
  FollowEstimate,
  FollowJumpKind,
  HandPracticeMode,
  MidiNoteInput,
  StandLayoutSnapshot,
} from './types';

const MIN_MIDI = 21;
const NUM_KEYS = 88;
const NEG_INF = -1e30;
const FRAME_DT_DEFAULT = FOLLOW_HOP_SIZE / FOLLOW_SAMPLE_RATE;
/** Slight positive lead compensation (~22 ms) offsets causal window + buffer + display latency. */
const PIPELINE_LEAD_SEC = 0.022;
/** Neural 512-sample hop (23.22 ms) + 1-frame causal attack integration adds ~34 ms constant group delay. */
const NEURAL_LEAD_SEC = 0.056;
/** Max event gap bridged directly for single-hand rest spans (~6+ full bars of accompaniment). */
const MAX_HAND_REST_BRIDGE = 96;
/** Decay time constant (s) for rolled-chord / romantic hand-asynchrony onset envelope (~95 ms). */
const ROLL_ONSET_TAU_SEC = 0.095;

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
 * Unified Semi-Markov duration exit log-prior applied across outgoing transitions:
 *   - Brief fast notes exit freely on the next attack.
 *   - Long chords / bar-ending cadences / wide rolled chords resist premature exit during staggered attacks.
 *   - Rubato `durationElasticity` widens the calm hold band at cadences/fermatas (> 1.0) and
 *     softens early exit during compressed/rushed passages (< 1.0).
 *   - Ornament clusters (`isOrnament`) allow flexible dwell & exit regardless of trill oscillation count.
 */
function durationExitLogPrior(
  dwellSec: number,
  expectedSec: number,
  allowChoppyBreakout = false,
  elasticity = 1.0,
  isOrnament = false,
  isArpeggio = false,
): number {
  const exp = Math.max(0.035, expectedSec);
  if (isOrnament) {
    const ratio = dwellSec / exp;
    if (ratio >= 0.24) return 0.26;
    return -Math.min(2.2, (0.24 - ratio) * 9.0);
  }
  if (isArpeggio && !allowChoppyBreakout && dwellSec < Math.min(exp * 0.36, 0.075)) {
    const guard = Math.min(exp * 0.36, 0.075);
    return -Math.min(5.5, (guard - dwellSec) * 32.0);
  }
  const el = elasticity > 0 ? elasticity : 1.0;
  const earlyThresh = 0.36 * (el < 1.0 ? el : 1.0);
  const upperBand = 2.4 * (el > 1.0 ? el : 1.0);
  const ratio = dwellSec / exp;
  if (ratio >= earlyThresh) return ratio <= upperBand ? 0.28 : 0.05;
  const deficit = earlyThresh - ratio;
  const stiffness = Math.min(26.0, 2.0 + exp * 22.0);
  const cap = allowChoppyBreakout ? 2.4 : 10.0;
  return -Math.min(cap, deficit * stiffness);
}

interface PedalCsr {
  offset: Int32Array;
  keys: Uint8Array;
  weights: Float32Array;
}

interface HandTrackState {
  readonly mode: HandPracticeMode;
  logA: Float32Array;
  logS: Float32Array;
  nextLogA: Float32Array;
  nextLogS: Float32Array;
  emitACache: Float32Array;
  emitSCache: Float32Array;
  emitStamp: Int32Array;
  emitFrameStamp: number;
  dwellSec: Float32Array;
  barProb: Float32Array;
  activeEvents: Int32Array;
  activeCount: number;
  nextActiveEvents: Int32Array;
  nextActiveCount: number;
  candStamp: Int32Array;
  candStampVal: number;
  touchedBars: Int32Array;
  touchedBarCount: number;
  barTouchStamp: Int32Array;
  barTouchStampVal: number;
  lastStepEmissionEvals: number;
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

export class ScoreAlignmentEngine {
  private readonly score: CompiledScore;
  private readonly E: number;
  private handMode: HandPracticeMode = 'both';

  // Parallel hand tracks (`both` always present; `rh`/`lh` active when `score.hasTwoHands`)
  private trackBoth: HandTrackState;
  private trackRh: HandTrackState | null = null;
  private trackLh: HandTrackState | null = null;
  private readonly allTracksList: HandTrackState[];
  private readonly runTracksBuf: HandTrackState[];
  private activeHand: HandPracticeMode = 'both';
  private handLogPost: Record<HandPracticeMode, number> = { both: 0, rh: -1.6, lh: -1.6 };
  private rhSeenEma = 0.55;
  private lhSeenEma = 0.55;
  private dualHandAttacks = 0;

  // Precomputed single-hand skip links (gap>=2 bridges + immediate hand chains), hand durations,
  // repeat forward CSR, next-active-bar horizons, practice-retry anchors & sustain-pedal CSR whitelists
  private prevRhEvent: Int32Array;
  private prevLhEvent: Int32Array;
  private nextRhEvent: Int32Array;
  private nextLhEvent: Int32Array;
  private prevRhImmediate: Int32Array;
  private prevLhImmediate: Int32Array;
  private nextRhImmediate: Int32Array;
  private nextLhImmediate: Int32Array;
  private handDurRh: Float32Array;
  private handDurLh: Float32Array;
  private repeatToOffset: Int32Array;
  private repeatToTargets: Int32Array;
  private nextRhBar: Int32Array;
  private nextLhBar: Int32Array;
  private rhOnlySilentMask: Uint8Array;
  private lhOnlySilentMask: Uint8Array;
  private retryAnchorMask: Uint8Array;
  private pedalCsrBoth: PedalCsr;
  private pedalCsrRh: PedalCsr;
  private pedalCsrLh: PedalCsr;
  private barByTimeline: Map<number, CompiledBarSpan>;
  private barMeasureNumber: Int32Array;
  private maxTimelineIndex: number;

  // Viewport Gravity scope derived from live Stand layout
  private currentLayout: StandLayoutSnapshot | null = null;
  private hasViewport = false;
  private inViewportScope: Uint8Array;
  private inVisiblePage: Uint8Array;
  private viewportEvents: Int32Array;
  private viewportCount = 0;

  // Rolled-chord / romantic hand-asynchrony decaying onset envelope (zero-alloc)
  private readonly recentOnset88 = new Float32Array(NUM_KEYS);

  // Global semitone shift auto-calibration (`semiShift ∈ {-1, 0, +1}`) for -65c/+65c/A4=415Hz pianos
  private semiShift: -1 | 0 | 1 = 0;
  private shiftAccumNeg = -6.0;
  private shiftAccumZero = 0.0;
  private shiftAccumPos = -6.0;
  private shiftVotesNeg = 0;
  private shiftVotesZero = 0;
  private shiftVotesPos = 0;
  private lastShiftProbeTime = -10;
  private readonly shiftedOnset88 = new Float32Array(NUM_KEYS);
  private readonly shiftedFrame88 = new Float32Array(NUM_KEYS);
  private readonly shiftedChroma12 = new Float32Array(12);
  private readonly shiftedObsBuf: AcousticObservation = {
    timeSec: 0,
    onset88: new Float32Array(NUM_KEYS),
    frame88: new Float32Array(NUM_KEYS),
    chroma12: new Float32Array(12),
    onsetStrength: 0,
    rms: 0,
    pianoActivity: 0,
    tuningCents: 0,
    isSilent: false,
    isNeural: false,
  };

  // Preallocated zero-allocation frame scratch buffers
  private readonly stepCtx: StepContext = {
    dt: FRAME_DT_DEFAULT,
    dtScale: 1,
    logDtScale: 0,
    emitAScale: 1,
    isNeural: false,
    hasAttackPeak: false,
    totalExtraOnset: 0,
    totalExtraFrame: 0,
  };
  private readonly localRhPitchStamp = new Int32Array(128);
  private readonly localLhPitchStamp = new Int32Array(128);
  private handPitchStampVal = 0;
  private readonly tempoSortBuf = new Float64Array(7);
  private lastStepTotalEmissionEvals = 0;
  private lastStepMaxTrackEmissionEvals = 0;
  private lastStepTrackCount = 0;

  // Background Shadow Phrase Retriever (hands-free cross-page phrase relocalization)
  private shadowRetriever: ShadowPhraseRetriever;
  private fgLastGoodAdvanceTime = -10;
  private fgLastMissClusterTime = -10;
  private fgLastTrackedEvent = -1;
  private fgForwardAdvanceStreak = 0;
  private fgMissAttackStreak = 0;

  // Shared timing, startup gate & pause state
  private hasLockedFirstNote = false;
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
    this.nextRhEvent = new Int32Array(this.E).fill(-1);
    this.nextLhEvent = new Int32Array(this.E).fill(-1);
    this.prevRhImmediate = new Int32Array(this.E).fill(-1);
    this.prevLhImmediate = new Int32Array(this.E).fill(-1);
    this.nextRhImmediate = new Int32Array(this.E).fill(-1);
    this.nextLhImmediate = new Int32Array(this.E).fill(-1);
    this.handDurRh = new Float32Array(this.E);
    this.handDurLh = new Float32Array(this.E);
    this.repeatToOffset = new Int32Array(this.E + 1);
    this.repeatToTargets = new Int32Array(0);
    this.nextRhBar = new Int32Array(this.E).fill(-1);
    this.nextLhBar = new Int32Array(this.E).fill(-1);
    this.rhOnlySilentMask = new Uint8Array(this.E);
    this.lhOnlySilentMask = new Uint8Array(this.E);
    this.retryAnchorMask = new Uint8Array(this.E);
    this.inViewportScope = new Uint8Array(this.E).fill(1);
    this.inVisiblePage = new Uint8Array(this.E).fill(1);
    this.viewportEvents = new Int32Array(this.E);
    for (let e = 0; e < this.E; e++) this.viewportEvents[e] = e;
    this.viewportCount = this.E;
    this.barByTimeline = new Map<number, CompiledBarSpan>();

    this.shiftedObsBuf.onset88 = this.shiftedOnset88;
    this.shiftedObsBuf.frame88 = this.shiftedFrame88;
    this.shiftedObsBuf.chroma12 = this.shiftedChroma12;

    let maxTl = 0;
    for (const b of score.bars) {
      this.barByTimeline.set(b.timelineIndex, b);
      if (b.timelineIndex > maxTl) maxTl = b.timelineIndex;
    }
    this.maxTimelineIndex = maxTl;
    this.barMeasureNumber = new Int32Array(this.maxTimelineIndex + 1).fill(-999);
    for (const b of score.bars) {
      this.barMeasureNumber[b.timelineIndex] = b.measureNumber;
    }
    this.handMode = handMode;

    this.trackBoth = this.createTrack('both');
    this.allTracksList = [this.trackBoth];
    if (score.hasTwoHands) {
      this.trackRh = this.createTrack('rh');
      this.trackLh = this.createTrack('lh');
      this.allTracksList.push(this.trackRh, this.trackLh);
    }
    this.runTracksBuf = [this.trackBoth];

    this.buildHandLinks();
    this.buildRepeatAdjacency();
    this.buildRetryAnchors();
    this.pedalCsrBoth = this.buildPedalWhitelist('both');
    this.pedalCsrRh = this.buildPedalWhitelist('rh');
    this.pedalCsrLh = this.buildPedalWhitelist('lh');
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
    const barCount = this.maxTimelineIndex + 1;
    return {
      mode,
      logA: new Float32Array(this.E).fill(NEG_INF),
      logS: new Float32Array(this.E).fill(NEG_INF),
      nextLogA: new Float32Array(this.E).fill(NEG_INF),
      nextLogS: new Float32Array(this.E).fill(NEG_INF),
      emitACache: new Float32Array(this.E),
      emitSCache: new Float32Array(this.E),
      emitStamp: new Int32Array(this.E),
      emitFrameStamp: 0,
      dwellSec: new Float32Array(this.E),
      barProb: new Float32Array(barCount),
      activeEvents: new Int32Array(this.E),
      activeCount: 0,
      nextActiveEvents: new Int32Array(this.E),
      nextActiveCount: 0,
      candStamp: new Int32Array(this.E),
      candStampVal: 0,
      touchedBars: new Int32Array(barCount),
      touchedBarCount: 0,
      barTouchStamp: new Int32Array(barCount),
      barTouchStampVal: 0,
      lastStepEmissionEvals: 0,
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

  /** Diagnostic counters for the most recent `stepAudio` call (used by regression tests). */
  getLastStepEmissionStats(): {
    totalEmissionEvals: number;
    maxTrackEmissionEvals: number;
    trackCount: number;
  } {
    return {
      totalEmissionEvals: this.lastStepTotalEmissionEvals,
      maxTrackEmissionEvals: this.lastStepMaxTrackEmissionEvals,
      trackCount: this.lastStepTrackCount,
    };
  }

  /** Diagnostic accessor for current locked integer semitone shift (`-1`, `0`, or `+1`). */
  getSemiShift(): -1 | 0 | 1 {
    return this.semiShift;
  }

  /** Diagnostic accessor for the latest shadow retriever evaluated cell count. */
  getLastShadowEvaluatedCells(): number {
    return this.shadowRetriever.getLastStepEvaluatedCells();
  }

  private allTracks(): HandTrackState[] {
    return this.allTracksList;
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
    const events = this.score.events;
    let lastRh = -1;
    let lastLh = -1;
    for (let e = 0; e < this.E; e++) {
      const ev = events[e];
      const hasRh = ev.rhOnsetPitches.length > 0;
      const hasLh = ev.lhOnsetPitches.length > 0;
      this.rhOnlySilentMask[e] = hasRh ? 0 : 1;
      this.lhOnlySilentMask[e] = hasLh ? 0 : 1;
      this.handDurRh[e] = ev.duration;
      this.handDurLh[e] = ev.duration;

      if (hasRh) {
        if (lastRh >= 0) {
          this.prevRhImmediate[e] = lastRh;
          this.nextRhImmediate[lastRh] = e;
          this.handDurRh[lastRh] = Math.max(
            events[lastRh].duration,
            Math.min(6.0, ev.scoreTime - events[lastRh].scoreTime),
          );
          if (e - lastRh >= 2 && e - lastRh <= MAX_HAND_REST_BRIDGE) {
            this.prevRhEvent[e] = lastRh;
            this.nextRhEvent[lastRh] = e;
          }
        }
        lastRh = e;
      }
      if (hasLh) {
        if (lastLh >= 0) {
          this.prevLhImmediate[e] = lastLh;
          this.nextLhImmediate[lastLh] = e;
          this.handDurLh[lastLh] = Math.max(
            events[lastLh].duration,
            Math.min(6.0, ev.scoreTime - events[lastLh].scoreTime),
          );
          if (e - lastLh >= 2 && e - lastLh <= MAX_HAND_REST_BRIDGE) {
            this.prevLhEvent[e] = lastLh;
            this.nextLhEvent[lastLh] = e;
          }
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
      const ev = events[e];
      if (ev.rhOnsetPitches.length > 0) nextRhTl = ev.timelineIndex;
      if (ev.lhOnsetPitches.length > 0) nextLhTl = ev.timelineIndex;
    }
  }

  /**
   * Precompute per-event Sustain-Pedal Decay Whitelist (compact CSR):
   * Tracks pitches sounded in recently passed score events (within `pedalWindowSec` prior to `e`,
   * weighted by exponential recency decay) so lingering damper-pedal resonance in Romantic &
   * Impressionist passages (Debussy, Chopin, Satie) is excluded from `unexplainedFr` sustain
   * penalties while keeping fresh onset (`unexplainedOn`) penalties razor-sharp!
   */
  private buildPedalWhitelist(mode: HandPracticeMode): PedalCsr {
    const E = this.E;
    const offset = new Int32Array(E + 1);
    if (E === 0 || (mode !== 'both' && !this.score.hasTwoHands)) {
      return { offset, keys: new Uint8Array(0), weights: new Float32Array(0) };
    }
    const era = this.score.era;
    // Scale pedal decay window primarily by musical texture (`medianIoi`) modulated by era,
    // so slow reverberant pieces (Satie, Nocturnes) forgive 2s resonance while dry fast
    // toccatas (Ravel Alborada, Bach) keep sustain discrimination razor-sharp!
    const ioiMult =
      era === 'baroque'
        ? 0.9
        : era === 'classical'
          ? 1.25
          : era === 'impressionist' || era === 'romantic'
            ? 2.05
            : 1.85;
    const minWin = era === 'baroque' ? 0.45 : 0.65;
    const pedalWindowSec = Math.min(2.25, Math.max(minWin, this.score.medianIoi * ioiMult));
    const pedalTau = pedalWindowSec * 0.72;
    const events = this.score.events;

    const allKeys: number[] = [];
    const allWeights: number[] = [];
    const activeMark = new Uint8Array(NUM_KEYS);
    const recentW = new Float32Array(NUM_KEYS);
    const touched: number[] = [];

    for (let e = 0; e < E; e++) {
      const ev = events[e];
      const curAct =
        mode === 'rh' ? ev.rhActivePitches : mode === 'lh' ? ev.lhActivePitches : ev.activePitches;
      for (let i = 0; i < curAct.length; i++) {
        const k = curAct[i] - MIN_MIDI;
        if (k >= 0 && k < NUM_KEYS) activeMark[k] = 1;
      }

      const tNow = ev.scoreTime;
      touched.length = 0;
      for (let p = e - 1; p >= 0 && p >= e - 10; p--) {
        const prev = events[p];
        const lag = tNow - prev.scoreTime;
        if (lag < 0 || lag > pedalWindowSec) break;
        const decay = Math.min(0.9, Math.max(0.18, Math.exp(-lag / pedalTau)));
        const prevAct =
          mode === 'rh'
            ? prev.rhActivePitches
            : mode === 'lh'
              ? prev.lhActivePitches
              : prev.activePitches;
        for (let i = 0; i < prevAct.length; i++) {
          const k = prevAct[i] - MIN_MIDI;
          if (k < 0 || k >= NUM_KEYS || activeMark[k] === 1) continue;
          if (recentW[k] === 0) touched.push(k);
          if (decay > recentW[k]) recentW[k] = decay;
        }
      }

      for (let i = 0; i < touched.length; i++) {
        const k = touched[i];
        allKeys.push(k);
        allWeights.push(recentW[k]);
        recentW[k] = 0;
      }
      for (let i = 0; i < curAct.length; i++) {
        const k = curAct[i] - MIN_MIDI;
        if (k >= 0 && k < NUM_KEYS) activeMark[k] = 0;
      }
      offset[e + 1] = allKeys.length;
    }

    return {
      offset,
      keys: new Uint8Array(allKeys),
      weights: new Float32Array(allWeights),
    };
  }

  private buildRepeatAdjacency(): void {
    const counts = new Int32Array(this.E);
    let totalEdges = 0;
    for (let e = 0; e < this.E; e++) {
      const rf = this.score.events[e].repeatFrom;
      for (let r = 0; r < rf.length; r++) {
        const src = rf[r];
        if (src >= 0 && src < this.E) {
          counts[src]++;
          totalEdges++;
        }
      }
    }
    this.repeatToOffset[0] = 0;
    for (let s = 0; s < this.E; s++) {
      this.repeatToOffset[s + 1] = this.repeatToOffset[s] + counts[s];
    }
    this.repeatToTargets = new Int32Array(totalEdges);
    const cursor = new Int32Array(this.E);
    for (let e = 0; e < this.E; e++) {
      const rf = this.score.events[e].repeatFrom;
      for (let r = 0; r < rf.length; r++) {
        const src = rf[r];
        if (src >= 0 && src < this.E) {
          this.repeatToTargets[this.repeatToOffset[src] + cursor[src]++] = e;
        }
      }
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
      for (let e = 0; e < this.E; e++) this.viewportEvents[e] = e;
      this.viewportCount = this.E;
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
    let vpCount = 0;
    for (let e = 0; e < this.E; e++) {
      const tl = this.score.events[e].timelineIndex;
      if (allowedTl[tl] === 1) {
        this.inViewportScope[e] = 1;
        this.viewportEvents[vpCount++] = e;
      }
      if (visibleTl[tl] === 1) this.inVisiblePage[e] = 1;
    }
    this.viewportCount = vpCount;
    this.hasViewport = true;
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
    track.nextLogA.fill(NEG_INF);
    track.nextLogS.fill(NEG_INF);
    track.dwellSec.fill(0);
    track.barProb.fill(0);
    track.activeCount = 0;
    track.nextActiveCount = 0;
    track.candStamp.fill(0);
    track.candStampVal = 0;
    track.emitStamp.fill(0);
    track.emitFrameStamp = 0;
    track.touchedBarCount = 0;
    track.barTouchStamp.fill(0);
    track.barTouchStampVal = 0;
    track.lastStepEmissionEvals = 0;

    if (this.E > 0) {
      track.logS[start] = 0;
      track.logA[start] = -0.25;
      track.activeEvents[0] = start;
      track.activeCount = 1;
      if (start + 1 < this.E) {
        track.logA[start + 1] = -2.8;
        track.activeEvents[1] = start + 1;
        track.activeCount = 2;
      }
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
    this.recentOnset88.fill(0);
    this.semiShift = 0;
    this.shiftAccumNeg = -6.0;
    this.shiftAccumZero = 0.0;
    this.shiftAccumPos = -6.0;
    this.shiftVotesNeg = 0;
    this.shiftVotesZero = 0;
    this.shiftVotesPos = 0;
    this.lastShiftProbeTime = -10;
    this.hasLockedFirstNote = false;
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
    this.handLogPost = { both: 0, rh: -1.2, lh: -1.2 };
    this.rhSeenEma = 0.55;
    this.lhSeenEma = 0.55;
    this.dualHandAttacks = 0;
    this.activeHand = this.handMode === 'both' ? 'both' : this.handMode;
    this.recentOnset88.fill(0);
    this.hasLockedFirstNote = false;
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
    const { logA, logS, activeEvents } = track;
    const count = track.activeCount;
    let maxVal = NEG_INF;
    for (let i = 0; i < count; i++) {
      const e = activeEvents[i];
      if (logA[e] > maxVal) maxVal = logA[e];
      if (logS[e] > maxVal) maxVal = logS[e];
    }
    if (maxVal <= NEG_INF * 0.5) {
      for (let i = 0; i < count; i++) {
        const e = activeEvents[i];
        logA[e] = NEG_INF;
        logS[e] = NEG_INF;
        track.dwellSec[e] = 0;
      }
      logS[track.currentEvent] = 0;
      activeEvents[0] = track.currentEvent;
      track.activeCount = 1;
      return 0;
    }
    let sumExp = 0;
    const sumCutoff = maxVal - 40;
    for (let i = 0; i < count; i++) {
      const e = activeEvents[i];
      if (logA[e] > sumCutoff) sumExp += Math.exp(logA[e] - maxVal);
      if (logS[e] > sumCutoff) sumExp += Math.exp(logS[e] - maxVal);
    }
    const logZ = maxVal + Math.log(Math.max(1e-30, sumExp));
    const pruneCutoff = logZ - 45;
    let writeIdx = 0;
    for (let i = 0; i < count; i++) {
      const e = activeEvents[i];
      const a = logA[e] > pruneCutoff ? logA[e] - logZ : NEG_INF;
      const s = logS[e] > pruneCutoff ? logS[e] - logZ : NEG_INF;
      logA[e] = a;
      logS[e] = s;
      if (a > NEG_INF * 0.5 || s > NEG_INF * 0.5) {
        activeEvents[writeIdx++] = e;
      } else {
        track.dwellSec[e] = 0;
      }
    }
    track.activeCount = writeIdx;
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
        const len = track.tempoWindow.length;
        const buf = this.tempoSortBuf;
        for (let i = 0; i < len; i++) {
          const val = track.tempoWindow[i];
          let j = i - 1;
          while (j >= 0 && buf[j] > val) {
            buf[j + 1] = buf[j];
            j--;
          }
          buf[j + 1] = val;
        }
        const med = buf[len >> 1];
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

  /**
   * Build a zero-allocation shifted view of `obs` when global `semiShift ∈ {-1, +1}` is active
   * (e.g., A4=415Hz Baroque piano `-100c` -> `semiShift = -1`, or extreme `-65c`/`+65c` detuning).
   */
  private applySemiShift(obs: AcousticObservation): AcousticObservation {
    const sh = this.semiShift;
    if (sh === 0) return obs;
    const dstOn = this.shiftedOnset88;
    const dstFr = this.shiftedFrame88;
    const dstCh = this.shiftedChroma12;
    const srcOn = obs.onset88;
    const srcFr = obs.frame88;
    const srcCh = obs.chroma12;
    dstOn.fill(0);
    dstFr.fill(0);
    for (let k = 0; k < NUM_KEYS; k++) {
      const sk = k + sh;
      if (sk >= 0 && sk < NUM_KEYS) {
        dstOn[k] = srcOn[sk];
        dstFr[k] = srcFr[sk];
      }
    }
    for (let c = 0; c < 12; c++) {
      dstCh[c] = srcCh[(c + sh + 12) % 12];
    }
    const out = this.shiftedObsBuf;
    out.timeSec = obs.timeSec;
    out.onsetStrength = obs.onsetStrength;
    out.rms = obs.rms;
    out.pianoActivity = obs.pianoActivity;
    out.tuningCents = obs.tuningCents;
    out.isSilent = obs.isSilent;
    out.isNeural = obs.isNeural;
    return out;
  }

  /** Fast local attack score probe at candidate semitone shift `sh ∈ {-1, 0, +1}`. */
  private evalLocalShiftAttack(
    obs: AcousticObservation,
    startEv: number,
    sh: -1 | 0 | 1,
    isNeural: boolean,
    distressed: boolean,
  ): number {
    const lo = Math.max(0, startEv - 1);
    const span = distressed ? (isNeural ? 14 : 8) : this.hasLockedFirstNote ? 4 : isNeural ? 8 : 5;
    const hi = Math.min(this.E - 1, startEv + span);
    const events = this.score.events;
    const onset88 = obs.onset88;
    const frame88 = obs.frame88;
    const chroma12 = obs.chroma12;
    let best = -3.0;
    for (let e = lo; e <= hi; e++) {
      const ev = events[e];
      const on = ev.onsetPitches;
      const nOn = on.length;
      if (nOn === 0) continue;
      if (isNeural) {
        let hitSum = 0;
        for (let i = 0; i < nOn; i++) {
          const k = on[i] - MIN_MIDI + sh;
          if (k < 0 || k >= NUM_KEYS) continue;
          const ov = onset88[k];
          const fv = 0.35 * frame88[k];
          hitSum += ov >= fv ? ov : fv;
        }
        const hit = hitSum / nOn;
        const sc = 4.4 * hit - 1.1;
        if (sc > best) best = sc;
      } else {
        // DSP L2-normalized onset88/frame88 scaling + octave harmonic support + rotated chroma
        let presSum = 0;
        let frPresSum = 0;
        for (let i = 0; i < nOn; i++) {
          const k = on[i] - MIN_MIDI + sh;
          if (k < 0 || k >= NUM_KEYS) continue;
          let ov = onset88[k];
          let fv = frame88[k];
          if (k < 24 && k + 12 < NUM_KEYS) {
            if (0.72 * onset88[k + 12] > ov) ov = 0.72 * onset88[k + 12];
            if (0.72 * frame88[k + 12] > fv) fv = 0.72 * frame88[k + 12];
          } else if (k >= 60 && k - 12 >= 0) {
            if (0.52 * onset88[k - 12] > ov) ov = 0.52 * onset88[k - 12];
            if (0.52 * frame88[k - 12] > fv) fv = 0.52 * frame88[k - 12];
          }
          const op = ov * 3.0;
          const fp = fv * 3.0;
          presSum += op < 1.0 ? op : 1.0;
          frPresSum += fp < 1.0 ? fp : 1.0;
        }
        let chromaDot = 0;
        const ch = ev.chromaBoth;
        for (let c = 0; c < 12; c++) {
          chromaDot += ch[c] * chroma12[(c + sh + 12) % 12];
        }
        const sc = 2.6 * (presSum / nOn) + 1.1 * (frPresSum / nOn) + 0.75 * chromaDot - 1.25;
        if (sc > best) best = sc;
      }
    }
    return best;
  }

  /**
   * Probe `semiShift ∈ {-1, 0, +1}` conservatively during startup or sustained distress so
   * extreme detuning (`-65c`, `+65c`, `-100c` A4=415Hz Baroque) locks cleanly on both neural & DSP.
   */
  private probeSemiShift(obs: AcousticObservation, isNeural: boolean): boolean {
    const minProbeGap = isNeural ? 0.065 : 0.032;
    if (obs.timeSec - this.lastShiftProbeTime < minProbeGap) return false;
    const cur = this.activeTrack();
    const shouldProbe =
      this.semiShift === 0
        ? !this.hasLockedFirstNote ||
          (this.activeSec < 7.0 && this.fgForwardAdvanceStreak < 4) ||
          cur.mismatchScore >= 0.3
        : cur.mismatchScore >= 0.35;
    if (!shouldProbe) return false;
    this.lastShiftProbeTime = obs.timeSec;

    const anchorEv = cur.currentEvent;
    const distressed = cur.mismatchScore >= 0.3;
    const sNeg = this.evalLocalShiftAttack(obs, anchorEv, -1, isNeural, distressed);
    const sZero = this.evalLocalShiftAttack(obs, anchorEv, 0, isNeural, distressed);
    const sPos = this.evalLocalShiftAttack(obs, anchorEv, 1, isNeural, distressed);

    const strongMin = isNeural ? 0.95 : 1.15;
    const marginMin = isNeural ? 1.15 : 0.55;
    const oppMarginMin = isNeural ? 0.45 : 0.4;

    this.shiftAccumNeg = this.shiftAccumNeg * 0.88 + sNeg;
    this.shiftAccumZero = this.shiftAccumZero * 0.88 + sZero;
    this.shiftAccumPos = this.shiftAccumPos * 0.88 + sPos;

    if (sNeg >= strongMin && sNeg >= sZero + marginMin && sNeg >= sPos + oppMarginMin) {
      this.shiftVotesNeg++;
      this.shiftVotesZero = Math.max(0, this.shiftVotesZero - 1);
      this.shiftVotesPos = Math.max(0, this.shiftVotesPos - 1);
    } else if (sPos >= strongMin && sPos >= sZero + marginMin && sPos >= sNeg + oppMarginMin) {
      this.shiftVotesPos++;
      this.shiftVotesZero = Math.max(0, this.shiftVotesZero - 1);
      this.shiftVotesNeg = Math.max(0, this.shiftVotesNeg - 1);
    } else if (sZero >= strongMin && sZero >= sNeg + 0.5 && sZero >= sPos + 0.5) {
      this.shiftVotesZero++;
      this.shiftVotesNeg = Math.max(0, this.shiftVotesNeg - 1);
      this.shiftVotesPos = Math.max(0, this.shiftVotesPos - 1);
    }

    let nextShift: -1 | 0 | 1 = this.semiShift;
    const minVotes = isNeural ? 3 : 5;
    const accumMargin = isNeural ? 4.0 : 2.8;
    if (
      this.semiShift !== -1 &&
      this.shiftVotesNeg >= minVotes &&
      this.shiftAccumNeg > this.shiftAccumZero + accumMargin &&
      this.shiftAccumNeg > this.shiftAccumPos + accumMargin
    ) {
      nextShift = -1;
    } else if (
      this.semiShift !== 1 &&
      this.shiftVotesPos >= minVotes &&
      this.shiftAccumPos > this.shiftAccumZero + accumMargin &&
      this.shiftAccumPos > this.shiftAccumNeg + accumMargin
    ) {
      nextShift = 1;
    } else if (
      this.semiShift !== 0 &&
      this.shiftVotesZero >= 5 &&
      this.shiftAccumZero >
        (this.semiShift === -1 ? this.shiftAccumNeg : this.shiftAccumPos) + accumMargin
    ) {
      nextShift = 0;
    }

    if (nextShift !== this.semiShift) {
      this.semiShift = nextShift;
      const keepBar = this.barByTimeline.get(cur.displayedTimeline);
      const restartEv = keepBar ? keepBar.firstEventIndex : cur.currentEvent;
      for (const tr of this.allTracks()) {
        this.resetTrackAt(tr, restartEv, true);
        if (keepBar) tr.displayedTimeline = keepBar.timelineIndex;
        // Spread startup prior across first few bars so if pianist already progressed 1–2 bars
        // while probing semitone shift, we lock immediately onto their live bar!
        const spreadHi = Math.min(this.E - 1, restartEv + 18);
        for (let se = restartEv + 2; se <= spreadHi; se++) {
          tr.logA[se] = -3.4;
          tr.activeEvents[tr.activeCount++] = se;
        }
        this.normalizeTrack(tr);
        tr.postPauseSec = 1.6;
      }
      this.recentOnset88.fill(0);
      this.shadowRetriever.reset();
      this.fgForwardAdvanceStreak = 0;
      this.fgMissAttackStreak = 0;
      return true;
    }
    return false;
  }

  /** Lazily compute and cache both `emitACache[e]` and `emitSCache[e]` for the current frame. */
  private ensureEmission(
    track: HandTrackState,
    e: number,
    obs: AcousticObservation,
    ctx: StepContext,
  ): void {
    this.computeEmission(track, e, obs, ctx, true);
  }

  /** Lazily compute and cache ONLY `emitACache[e]` (skipping `emitSCache`) for viewport checks & shadow retrieval. */
  private ensureAttackEmission(
    track: HandTrackState,
    e: number,
    obs: AcousticObservation,
    ctx: StepContext,
  ): number {
    return this.computeEmission(track, e, obs, ctx, false);
  }

  /**
   * Unified lazy emission scorer for both full (`includeSustain = true`) and attack-only
   * (`includeSustain = false`) evaluations, preserving the `+2` per-frame `emitFrameStamp` protocol.
   */
  private computeEmission(
    track: HandTrackState,
    e: number,
    obs: AcousticObservation,
    ctx: StepContext,
    includeSustain: boolean,
  ): number {
    const stamp = track.emitFrameStamp;
    if (includeSustain) {
      if (track.emitStamp[e] === stamp) return track.emitACache[e];
    } else {
      if (track.emitStamp[e] >= stamp - 1) return track.emitACache[e];
    }

    const ev = this.score.events[e];
    const mode = track.mode;
    const hasTwoHands = this.score.hasTwoHands;
    const useRh = hasTwoHands && mode === 'rh';
    const useLh = hasTwoHands && mode === 'lh';
    const onset = useRh ? ev.rhOnsetPitches : useLh ? ev.lhOnsetPitches : ev.onsetPitches;
    const active = useRh ? ev.rhActivePitches : useLh ? ev.lhActivePitches : ev.activePitches;
    const chroma = useRh ? ev.chromaRh : useLh ? ev.chromaLh : ev.chromaBoth;
    const onsetWeights = useRh ? ev.rhPitchWeights : useLh ? ev.lhPitchWeights : ev.pitchWeights;
    const ornPitches = ev.ornamentPitches;
    const { onset88, frame88, chroma12 } = obs;
    const { isNeural, hasAttackPeak, totalExtraOnset } = ctx;

    let emitA: number;
    let emitS = 0;

    if (isNeural) {
      if (mode !== 'both' && onset.length === 0) {
        if (active.length === 0) {
          emitA = hasAttackPeak ? -2.9 : -2.2;
          if (includeSustain) {
            emitS = Math.max(-2.6, -0.35 - 1.4 * Math.min(2.0, totalExtraOnset));
          }
        } else {
          emitA = hasAttackPeak ? -2.8 : -2.0;
          if (includeSustain) {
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
            const pedalCsr = useRh ? this.pedalCsrRh : useLh ? this.pedalCsrLh : this.pedalCsrBoth;
            const pStart = pedalCsr.offset[e];
            const pEnd = pedalCsr.offset[e + 1];
            for (let p = pStart; p < pEnd; p++) {
              const f = frame88[pedalCsr.keys[p]];
              if (f > 0.38) exFr += (f - 0.38) * pedalCsr.weights[p];
            }
            const frHit = frSum / active.length;
            const unOn = Math.min(2.2, Math.max(0, totalExtraOnset - exOn));
            const unFr = Math.min(2.8, Math.max(0, ctx.totalExtraFrame - exFr));
            emitS = Math.max(-3.0, Math.min(2.8, 2.1 * frHit - 1.8 * unOn - 0.5 * unFr - 0.85));
          }
        }
      } else {
        let chromaDot = 0;
        for (let i = 0; i < 12; i++) chromaDot += chroma[i] * chroma12[i];

        const nOn = onset.length;
        const hasWeights = onsetWeights !== undefined && onsetWeights.length === nOn;
        const rollSpan = ev.rolledSpanSec ?? 0;
        let rollGain = 0;
        if (hasAttackPeak && nOn >= 2 && (ev.isArpeggio || rollSpan >= 0.1)) {
          // Only blend decaying `recentOnset88` when at least one pitch of THIS chord has a fresh
          // attack right now — captures 50-160ms rolled/staggered attacks without premature jumps!
          let hasFreshChordOnset = false;
          for (let i = 0; i < nOn; i++) {
            if (onset88[onset[i] - MIN_MIDI] >= 0.28) {
              hasFreshChordOnset = true;
              break;
            }
          }
          if (hasFreshChordOnset) {
            rollGain = ev.isArpeggio ? 0.88 : 0.72;
          }
        }
        const recentOn = this.recentOnset88;

        let bestOrnOn = 0;
        if (ornPitches && ornPitches.length > 0) {
          for (let i = 0; i < ornPitches.length; i++) {
            const k = ornPitches[i] - MIN_MIDI;
            if (k < 0 || k >= NUM_KEYS) continue;
            const ov = onset88[k];
            const fv = 0.45 * frame88[k];
            const v = ov >= fv ? ov : fv;
            if (v > bestOrnOn) bestOrnOn = v;
          }
        }

        let onHitSum = 0;
        let onWeightSum = 0;
        for (let i = 0; i < nOn; i++) {
          const k = onset[i] - MIN_MIDI;
          let ov = onset88[k];
          if (rollGain > 0) {
            const rv = rollGain * recentOn[k];
            if (rv > ov) ov = rv;
          }
          const fv = 0.35 * frame88[k];
          let hit = ov >= fv ? ov : fv;
          if (bestOrnOn > 0 && ornPitches!.includes(onset[i])) {
            const ornLift = 0.85 * bestOrnOn;
            if (ornLift > hit) hit = ornLift;
          }
          if (hasWeights) {
            const w = onsetWeights![i];
            onHitSum += hit * w;
            onWeightSum += w;
          } else {
            onHitSum += hit;
          }
        }
        const onHit = hasWeights
          ? onHitSum / (onWeightSum > 1e-6 ? onWeightSum : 1)
          : onHitSum / (nOn > 1 ? nOn : 1);

        const nAct = active.length;
        const weightActiveVoices = nAct >= 3 && ev.pitchWeights !== undefined;
        let frHitSum = 0;
        let frWeightSum = 0;
        let explainedOn = 0;
        let explainedFr = 0;
        const actTop = nAct > 0 ? active[nAct - 1] : -1;
        const actBot = nAct > 0 ? active[0] : -1;
        for (let i = 0; i < nAct; i++) {
          const p = active[i];
          const k = p - MIN_MIDI;
          const o = onset88[k];
          const f = frame88[k];
          if (weightActiveVoices) {
            const w = p === actTop ? 1.28 : p === actBot && p <= 56 ? 1.22 : 0.78;
            frHitSum += f * w;
            frWeightSum += w;
          } else {
            frHitSum += f;
          }
          if (o > 0.25) explainedOn += o - 0.25;
          if (includeSustain && f > 0.38) explainedFr += f - 0.38;
        }

        // Ornament auxiliary pitches (trill/turn/mordent/tremolo) are exempt from wrong-note penalties
        if (ornPitches && ornPitches.length > 0) {
          for (let i = 0; i < ornPitches.length; i++) {
            const op = ornPitches[i];
            if (active.includes(op)) continue;
            const k = op - MIN_MIDI;
            if (k < 0 || k >= NUM_KEYS) continue;
            const o = onset88[k];
            const f = frame88[k];
            if (o > 0.25) explainedOn += o - 0.25;
            if (includeSustain && f > 0.38) explainedFr += f - 0.38;
          }
        }

        const frHit = weightActiveVoices
          ? frHitSum / (frWeightSum > 1e-6 ? frWeightSum : 1)
          : frHitSum / (nAct > 1 ? nAct : 1);
        const unexplainedOn = Math.min(2.2, Math.max(0, totalExtraOnset - explainedOn));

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

        if (includeSustain) {
          // Sustain-Pedal Decay Whitelist: forgive lingering resonance from recently passed events
          // in `unexplainedFr` ONLY (never `unexplainedOn`, so wrong attacks stay penalized!).
          const pedalCsr = useRh ? this.pedalCsrRh : useLh ? this.pedalCsrLh : this.pedalCsrBoth;
          const pStart = pedalCsr.offset[e];
          const pEnd = pedalCsr.offset[e + 1];
          for (let p = pStart; p < pEnd; p++) {
            const f = frame88[pedalCsr.keys[p]];
            if (f > 0.38) explainedFr += (f - 0.38) * pedalCsr.weights[p];
          }
          const frCap = this.score.medianIoi >= 0.6 ? 3.5 : 2.2;
          const unexplainedFr = Math.min(frCap, Math.max(0, ctx.totalExtraFrame - explainedFr));
          emitS = Math.max(
            -3.0,
            Math.min(
              3.2,
              2.3 * frHit + 0.45 * chromaDot - 1.95 * unexplainedOn - 0.55 * unexplainedFr - 0.85,
            ),
          );
        }
      }
    } else {
      if (mode !== 'both' && onset.length === 0) {
        emitA = hasAttackPeak ? -2.4 : -1.8;
        if (includeSustain) {
          emitS = -0.6;
        }
      } else {
        let chromaDot = 0;
        for (let i = 0; i < 12; i++) chromaDot += chroma[i] * chroma12[i];

        const nOn = onset.length;
        let onsetSum = 0;
        let onsetPresence = 0;
        let frameOnSum = 0;
        let frameOnPresence = 0;
        const rollGainDsp = ev.isArpeggio || (ev.rolledSpanSec ?? 0) >= 0.1 ? 0.72 : 0;
        const recentOn = this.recentOnset88;

        for (let i = 0; i < nOn; i++) {
          const k = onset[i] - MIN_MIDI;
          let oVal = onset88[k];
          if (rollGainDsp > 0) {
            const rv = rollGainDsp * recentOn[k];
            if (rv > oVal) oVal = rv;
          }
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

        const attackEvidence = hasAttackPeak
          ? 2.95 * onsetScore + 1.35 * frameOnScore + 0.8 * chromaDot
          : 0.7 * onsetScore + 1.15 * frameOnScore + 0.75 * chromaDot;
        emitA = Math.max(-2.6, Math.min(4.5, attackEvidence - 1.25));

        if (includeSustain) {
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
          if (ornPitches && ornPitches.length > 0) {
            for (let i = 0; i < ornPitches.length; i++) {
              const op = ornPitches[i];
              if (!active.includes(op)) {
                const k = op - MIN_MIDI;
                if (k >= 0 && k < NUM_KEYS) actOnsetSum += onset88[k];
              }
            }
          }
          const nActDen = nAct > 1 ? nAct : 1;
          const invNAct = 1 / nActDen;
          const invSqrtAct = nAct > 1 ? 1 / Math.sqrt(nAct) : 1;
          const sustainScore =
            0.65 * (actFramePresence * invNAct) + 0.35 * (actFrameSum * invSqrtAct);
          const explainedOnset = Math.min(1.0, actOnsetSum * invSqrtAct * 1.15);
          const unexpectedOnset = hasAttackPeak && explainedOnset < 1.0 ? 1.0 - explainedOnset : 0;

          emitS = Math.max(
            -2.4,
            Math.min(3.0, 1.65 * sustainScore + 1.1 * chromaDot - 1.6 * unexpectedOnset - 0.75),
          );
        }
      }
    }

    track.emitACache[e] = emitA;
    if (includeSustain) {
      track.emitSCache[e] = emitS;
      track.emitStamp[e] = stamp;
    } else {
      track.emitStamp[e] = stamp - 1;
    }
    track.lastStepEmissionEvals++;
    return emitA;
  }

  /** Score only the local corridor (plus single next active hand event in single-hand mode). */
  private scoreTrackLocalEmissions(
    track: HandTrackState,
    obs: AcousticObservation,
    ctx: StepContext,
  ): number {
    const mode = track.mode;
    const localLo = Math.max(0, track.currentEvent - 1);
    const localHi = Math.min(this.E - 1, track.currentEvent + 5);
    const handSilentMask =
      mode === 'rh' ? this.rhOnlySilentMask : mode === 'lh' ? this.lhOnlySilentMask : null;
    const hasVp = this.hasViewport;
    const inVpScope = this.inViewportScope;

    let bestLocalEmit = -3.0;
    let bestLocalAttack = -3.0;
    let bestViewportAttack = -3.0;

    for (let e = localLo; e <= localHi; e++) {
      if (handSilentMask && handSilentMask[e] !== 0) continue;
      this.ensureEmission(track, e, obs, ctx);
      const emitA = track.emitACache[e];
      const emitS = track.emitSCache[e];
      const q = emitA >= emitS ? emitA : emitS;
      if (q > bestLocalEmit) bestLocalEmit = q;
      if (emitA > bestLocalAttack) bestLocalAttack = emitA;
      if (!hasVp || inVpScope[e] === 1) {
        if (emitA > bestViewportAttack) bestViewportAttack = emitA;
      }
    }

    // For single-hand mode: also inspect the SINGLE next active hand event (bridges any rest span)
    if (mode !== 'both' && handSilentMask && track.currentEvent + 1 < this.E) {
      const scanEnd = Math.min(this.E - 1, track.currentEvent + MAX_HAND_REST_BRIDGE);
      for (let e = localHi + 1; e <= scanEnd; e++) {
        if (handSilentMask[e] === 0) {
          this.ensureEmission(track, e, obs, ctx);
          const ea = track.emitACache[e];
          const es = track.emitSCache[e];
          const q = ea >= es ? ea : es;
          if (q > bestLocalEmit) bestLocalEmit = q;
          if (ea > bestLocalAttack) bestLocalAttack = ea;
          if (!hasVp || inVpScope[e] === 1) {
            if (ea > bestViewportAttack) bestViewportAttack = ea;
          }
          break;
        }
      }
    }

    track.lastLocalAttackEmit = bestLocalAttack;
    track.lastViewportAttackEmit = bestViewportAttack;
    return bestLocalEmit;
  }

  /**
   * Populate missing `emitACache` entries (attack-only, skipping `emitSCache`) for shadow retrieval.
   * When `candidates` is supplied by the inverted index, ONLY those events are evaluated!
   */
  private populateTrackAttackEmissions(
    track: HandTrackState,
    obs: AcousticObservation,
    ctx: StepContext,
    candidates?: Int32Array | null,
    candCount = 0,
  ): void {
    const attackStamp = track.emitFrameStamp - 1;
    const emitStamp = track.emitStamp;
    if (candidates) {
      for (let i = 0; i < candCount; i++) {
        const e = candidates[i];
        if (emitStamp[e] < attackStamp) {
          this.ensureAttackEmission(track, e, obs, ctx);
        }
      }
      return;
    }
    for (let e = 0; e < this.E; e++) {
      if (emitStamp[e] < attackStamp) {
        this.ensureAttackEmission(track, e, obs, ctx);
      }
    }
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
    const prevActive = track.activeEvents;
    const prevActiveCount = track.activeCount;

    let globalMax = NEG_INF;
    for (let i = 0; i < prevActiveCount; i++) {
      const e = prevActive[i];
      if (logA[e] > globalMax) globalMax = logA[e];
      if (logS[e] > globalMax) globalMax = logS[e];
    }

    const curEv = events[track.currentEvent];
    const curTimeline = curEv?.timelineIndex ?? 0;
    const curBarSpan = this.barByTimeline.get(curTimeline);
    const curSectionStart = curBarSpan?.sectionStartBarIndex ?? 0;

    // Practice-responsive in-viewport retry cone:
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

    // Corridor pruning: keep visible neighborhood, currentEvent neighborhood (prevents
    // beam-decaying a freshly relocalized bar while displayedTimeline catches up!), repeat
    // targets, AND single-hand next-active bar!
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
    const nextHandImm = effMode === 'rh' ? this.nextRhImmediate : this.nextLhImmediate;
    const prevHandImm = effMode === 'rh' ? this.prevRhImmediate : this.prevLhImmediate;
    const handDurArr = effMode === 'rh' ? this.handDurRh : effMode === 'lh' ? this.handDurLh : null;

    // Build exact deduplicated reachable candidate frontier into `track.nextActiveEvents`
    const candEvents = track.nextActiveEvents;
    const candStamp = track.candStamp;
    track.candStampVal++;
    if (track.candStampVal >= 0x7ffffff0) {
      candStamp.fill(0);
      track.candStampVal = 1;
    }
    const cStamp = track.candStampVal;
    let candCount = 0;
    const E = this.E;
    const repOff = this.repeatToOffset;
    const repTgt = this.repeatToTargets;

    const addCand = (idx: number) => {
      if (idx >= 0 && idx < E && candStamp[idx] !== cStamp) {
        candStamp[idx] = cStamp;
        candEvents[candCount++] = idx;
      }
    };

    for (let i = 0; i < prevActiveCount; i++) {
      const s = prevActive[i];
      const rStart = repOff[s];
      const rEnd = repOff[s + 1];
      for (let r = rStart; r < rEnd; r++) {
        addCand(repTgt[r]);
      }
      if (logA[s] >= activeCutoff || logS[s] >= activeCutoff) {
        addCand(s);
        addCand(s + 1);
        addCand(s + 2);
        addCand(s + 3);
        // Allow skipping extra trill oscillations when exiting an ornament cluster
        if (events[s].ornamentPitches && events[s].ornamentPitches!.length > 0) {
          addCand(s + 4);
          addCand(s + 5);
        }
        if (useHandLinks) {
          const n1 = nextHandImm[s];
          if (n1 >= 0 && n1 - s <= MAX_HAND_REST_BRIDGE) {
            addCand(n1);
            const n2 = nextHandImm[n1];
            if (n2 >= 0 && n2 - n1 <= MAX_HAND_REST_BRIDGE) {
              addCand(n2);
            }
          }
        }
      }
    }

    if (allowInject) {
      const vpEvents = this.viewportEvents;
      const vpCount = this.viewportCount;
      for (let i = 0; i < vpCount; i++) {
        const e = vpEvents[i];
        if (handSilentMask !== null && handSilentMask[e] === 1) continue;
        addCand(e);
      }
    }

    for (let ci = 0; ci < candCount; ci++) {
      const e = candEvents[ci];
      const ev = events[e];
      const inVp = !this.hasViewport || this.inViewportScope[e] === 1;
      const inVis = !this.hasViewport || this.inVisiblePage[e] === 1;

      this.ensureEmission(track, e, obs, ctx);
      const emitA = emitACache[e];
      const emitS = emitSCache[e];

      const rawDur = handDurArr ? handDurArr[e] : ev.duration;
      const expectedSec = rawDur / tempo;
      const curDwell = track.dwellSec[e];
      const timeRatio = curDwell / Math.max(0.04, expectedSec);
      const evHasOrn = ev.ornamentPitches !== undefined && ev.ornamentPitches.length > 0;

      // 1. SUSTAIN[e]
      let ornAttackInside = false;
      if (hasAttackPeak && evHasOrn) {
        const op = ev.ornamentPitches!;
        for (let oi = 0; oi < op.length; oi++) {
          const k = op[oi] - MIN_MIDI;
          if (k >= 0 && k < NUM_KEYS && obs.onset88[k] >= 0.3) {
            ornAttackInside = true;
            break;
          }
        }
      }
      const sStayBias =
        (hasAttackPeak ? (ornAttackInside ? -0.22 : timeRatio > 0.5 ? -1.1 : -0.45) : -0.05) *
        dtScale;
      nextS[e] = logAddExp(logS[e] + sStayBias, logA[e] + logAToS) + emitS * dtScale;

      // 2. ATTACK[e]
      let candA = logA[e] + logAStay;

      // 2a. Normal forward step e-1 -> e (with choppy-tempo breakout, Rubato elasticity & ornament/roll awareness)
      if (e >= 1) {
        const prev = events[e - 1];
        const prevDur = handDurArr ? handDurArr[e - 1] : prev.duration;
        const prevExpected = prevDur / tempo;
        const prevHasOrn = prev.ornamentPitches !== undefined && prev.ornamentPitches.length > 0;
        const choppyBreakout = isNeural && hasAttackPeak && emitA >= 2.2 && prev.duration < 0.72;
        const durPrior = durationExitLogPrior(
          track.dwellSec[e - 1],
          prevExpected,
          choppyBreakout,
          prev.durationElasticity ?? 1.0,
          prevHasOrn,
          Boolean(prev.isArpeggio),
        );
        // Guard against creeping forward on non-attack room noise/speech when target `emitA < 0`
        const noAttackStep =
          isNeural && !hasAttackPeak && emitA < 0.0
            ? -12.0
            : obs.onsetStrength < 0.45 && (ev.isBarStart || prevExpected >= 0.9)
              ? -9.5
              : -5.6;
        const sToNextA = (hasAttackPeak ? -0.62 : noAttackStep) + durPrior + logDtScale;
        const aToNextA = logAToNextA + durPrior;
        candA = logAddExp(candA, logS[e - 1] + sToNextA);
        candA = logAddExp(candA, logA[e - 1] + aToNextA);
      }

      // 2b. Soft missed-note skip (1..2 quick notes, silent-hand events, or extra ornament trill oscillations)
      let allSkippedSilent = true;
      let allSkippedOrnament = true;
      const maxSk = e >= 4 && events[e - 1].ornamentPitches ? 5 : 3;
      for (let sk = 2; sk <= maxSk && e >= sk; sk++) {
        const midEv = events[e - sk + 1];
        if (!handSilentMask || handSilentMask[e - sk + 1] === 0) allSkippedSilent = false;
        if (!midEv.ornamentPitches || midEv.ornamentPitches.length === 0)
          allSkippedOrnament = false;
        if (sk > 3 && !allSkippedOrnament) break;

        const srcIdx = e - sk;
        if (logS[srcIdx] < candA - 18 && logA[srcIdx] < candA - 18) continue;
        const src = events[srcIdx];
        const skipSpan = (ev.scoreTime - src.scoreTime) / tempo;
        if (allSkippedOrnament && (ev.timelineIndex > src.timelineIndex + 1 || skipSpan > 0.55)) {
          allSkippedOrnament = false;
        }
        if (
          !allSkippedSilent &&
          !allSkippedOrnament &&
          (ev.timelineIndex > src.timelineIndex + 1 ||
            skipSpan > 0.85 ||
            events[e - 1].duration >= 0.7)
        ) {
          continue;
        }
        const durPrior =
          allSkippedSilent || allSkippedOrnament
            ? 0
            : durationExitLogPrior(
                track.dwellSec[srcIdx],
                skipSpan,
                false,
                src.durationElasticity ?? 1.0,
              );
        const basePen = allSkippedSilent
          ? hasAttackPeak
            ? -0.45 - 0.15 * (sk - 2)
            : -3.8 - 0.3 * (sk - 2)
          : allSkippedOrnament
            ? hasAttackPeak
              ? -1.4 - 0.25 * (sk - 2)
              : -6.2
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

      // 2c. Unlimited single-hand rest-bridging links + immediate-chain 1-note skip (handles gap=1 + rests!)
      if (this.score.hasTwoHands && effMode !== 'both') {
        const pHand = effMode === 'rh' ? this.prevRhEvent[e] : this.prevLhEvent[e];
        if (pHand >= 0) {
          const pen = (hasAttackPeak ? -0.68 : -4.8) + logDtScale;
          candA = logAddExp(candA, logS[pHand] + pen);
          candA = logAddExp(candA, logA[pHand] + pen - 0.35);
        }
        // Always allow 1-note missed-note skip along the immediate hand chain (even across gap=1!)
        const pImm = prevHandImm[e];
        const ppHand = pImm >= 0 ? prevHandImm[pImm] : -1;
        if (
          ppHand >= 0 &&
          ppHand !== e - 2 &&
          e - ppHand <= MAX_HAND_REST_BRIDGE &&
          ev.timelineIndex - events[ppHand].timelineIndex <= 2
        ) {
          const skipHandPen = (hasAttackPeak ? -2.4 : -8.2) + logDtScale;
          candA = logAddExp(candA, logS[ppHand] + skipHandPen);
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
          const durPrior = durationExitLogPrior(
            track.dwellSec[src],
            srcExpected,
            false,
            srcEv?.durationElasticity ?? 1.0,
          );
          const repPen = baseRepPen + durPrior + logDtScale;
          candA = logAddExp(candA, logS[src] + repPen);
          candA = logAddExp(candA, logA[src] + repPen - (srcExpected > 0.24 ? 2.0 : 0));
        }
      }

      // 2e. Tier 2: In-viewport local practice-retry cone (strictly visible spread or immediate 1-bar left edge!)
      if (
        localRetryOpen &&
        hasAttackPeak &&
        inVp &&
        (inVis || curTimeline - ev.timelineIndex <= 1) &&
        e <= track.currentEvent - 1 &&
        (!handSilentMask || handSilentMask[e] === 0)
      ) {
        const anchorKind = this.retryAnchorMask[e];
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

      // 2f. Tier 3: Viewport-scoped relocalization (strictly visible spread or <= 2 bars away!)
      if (
        jumpGateOpen &&
        hasAttackPeak &&
        inVp &&
        (inVis || Math.abs(ev.timelineIndex - curTimeline) <= 2) &&
        (!handSilentMask || handSilentMask[e] === 0)
      ) {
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
          (tl >= curTimeline - 1 && tl <= curTimeline + 1) ||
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

    // Swap buffers & active-event lists, clear stale entries over previous active set only, and normalize
    track.logA = nextA;
    track.logS = nextS;
    track.nextLogA = logA;
    track.nextLogS = logS;
    track.activeEvents = candEvents;
    track.activeCount = candCount;
    track.nextActiveEvents = prevActive;
    track.nextActiveCount = 0;
    for (let i = 0; i < prevActiveCount; i++) {
      const e = prevActive[i];
      logA[e] = NEG_INF;
      logS[e] = NEG_INF;
      if (candStamp[e] !== cStamp) {
        track.dwellSec[e] = 0;
      }
    }
    this.normalizeTrack(track);

    // Extract MAP event & update hop-invariant dwell timers over active states only
    const activeEvs = track.activeEvents;
    const activeCnt = track.activeCount;
    let bestEvent = track.currentEvent;
    let bestLogProb = NEG_INF;
    for (let i = 0; i < activeCnt; i++) {
      const e = activeEvs[i];
      const la = track.logA[e];
      const ls = track.logS[e];
      const pEv = logAddExp(la, ls);
      if (pEv > bestLogProb || (pEv === bestLogProb && e < bestEvent)) {
        bestLogProb = pEv;
        bestEvent = e;
      }
      if (la > ls + 0.5) track.dwellSec[e] = 0;
      else if (pEv > -6) track.dwellSec[e] = Math.min(10.0, track.dwellSec[e] + dt);
      else track.dwellSec[e] = 0;
    }

    // Exact Bayesian measure marginalization (`barProb[tl]`) — clear & scan touched bars only
    const touchedBars = track.touchedBars;
    for (let i = 0; i < track.touchedBarCount; i++) {
      track.barProb[touchedBars[i]] = 0;
    }
    track.touchedBarCount = 0;
    track.barTouchStampVal++;
    if (track.barTouchStampVal >= 0x7ffffff0) {
      track.barTouchStamp.fill(0);
      track.barTouchStampVal = 1;
    }
    const barStamp = track.barTouchStampVal;
    const barTouchStamp = track.barTouchStamp;

    let localMass = 0;
    const bestMeasure = events[bestEvent]?.measureNumber ?? -1;
    let sameMeasureMass = 0;
    let curMass = 0;
    const lo = Math.max(0, bestEvent - 3);
    const hi = Math.min(this.E - 1, bestEvent + 3);
    const curLo = Math.max(0, track.currentEvent - 3);
    const curHi = Math.min(this.E - 1, track.currentEvent + 3);
    for (let i = 0; i < activeCnt; i++) {
      const e = activeEvs[i];
      const la = track.logA[e];
      const ls = track.logS[e];
      const m = (la > -20 ? Math.exp(la) : 0) + (ls > -20 ? Math.exp(ls) : 0);
      if (m <= 0) continue;
      const tl = events[e].timelineIndex;
      if (barTouchStamp[tl] !== barStamp) {
        barTouchStamp[tl] = barStamp;
        touchedBars[track.touchedBarCount++] = tl;
      }
      track.barProb[tl] += m;
      if (e >= lo && e <= hi) localMass += m;
      if (e >= curLo && e <= curHi) curMass += m;
      if (Math.abs(events[e].measureNumber - bestMeasure) <= 1) sameMeasureMass += m;
    }

    const touchedCnt = track.touchedBarCount;
    let bestBarTl = touchedCnt > 0 ? track.displayedTimeline : 0;
    let bestBarProb = touchedCnt > 0 ? -1 : 0;
    for (let i = 0; i < touchedCnt; i++) {
      const tl = touchedBars[i];
      const p = track.barProb[tl];
      if (p > bestBarProb || (p === bestBarProb && tl < bestBarTl)) {
        bestBarProb = p;
        bestBarTl = tl;
      }
    }
    const curBarProb = track.barProb[track.displayedTimeline] ?? 0;

    const bestBarSpan = this.barByTimeline.get(bestBarTl);
    const bestBarPrinted = bestBarSpan?.measureNumber ?? -1;
    let bestBarTwinProb = bestBarProb;
    if (bestBarPrinted >= 0) {
      let twinSum = 0;
      for (let i = 0; i < touchedCnt; i++) {
        const tl = touchedBars[i];
        if (Math.abs(this.barMeasureNumber[tl] - bestBarPrinted) <= 1) {
          twinSum += track.barProb[tl];
        }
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
    let hasNearRepeatFrom = false;
    if (bestEv) {
      const rf = bestEv.repeatFrom;
      for (let r = 0; r < rf.length; r++) {
        if (Math.abs(rf[r] - prevEvent) <= 4) {
          hasNearRepeatFrom = true;
          break;
        }
      }
    }
    const isWrittenRepeatEdge =
      isRepeatFromDisp ||
      Boolean(
        prevBar &&
          bestBar &&
          (prevBar.repeatBackToBarIndex === bestBar.timelineIndex ||
            prevBar.repeatSkipToBarIndex === bestBar.timelineIndex ||
            hasNearRepeatFrom),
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
        ((effMode === 'rh' &&
          (this.prevRhEvent[bestEvent] === prevEvent ||
            this.prevRhImmediate[bestEvent] === prevEvent)) ||
          (effMode === 'lh' &&
            (this.prevLhEvent[bestEvent] === prevEvent ||
              this.prevLhImmediate[bestEvent] === prevEvent))),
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
        track.relocCandMeasure = -1;
        track.relocStreakSec = 0;
        track.relocGoodEvents = 0;
        track.relocLastGoodEvent = -1;
        relocalized = true;
        // When a post-pause local practice retry confirms cleanly with overwhelming measure probability,
        // sync `displayedTimeline` immediately so Drill-Loop re-locks in ~0.4s without double-waiting,
        // while requiring `postPauseSec > 0` so continuous playing (e.g. cadential trills) never snaps back!
        if (
          isLocalPracticeRetry &&
          track.postPauseSec > 0 &&
          bestEv &&
          bestBarTl === bestEv.timelineIndex &&
          bestBarProb >= 0.72 &&
          curBarProb < 0.15
        ) {
          track.displayedTimeline = bestBarTl;
          track.barCandTimeline = -1;
          track.barCandStreakSec = 0;
          track.barCandGoodEvents = 0;
          track.barCandLastGoodEvent = -1;
          track.postPauseSec = 0;
          jumpKind = 'local_retry';
        } else if (track.displayedTimeline === bestBarTl) {
          track.postPauseSec = 0;
        }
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

  private measureHandPresence(
    obs: AcousticObservation,
    winnerEvent: number,
    hand: 'rh' | 'lh',
    exclusiveOnly: boolean,
    isNeural: boolean,
    gain: number,
    stamp: number,
  ): number {
    const oppStamp = hand === 'rh' ? this.localLhPitchStamp : this.localRhPitchStamp;
    let best = 0;
    let sawAny = false;
    const s0 = Math.max(0, winnerEvent - 2);
    const s1 = Math.min(this.E - 1, winnerEvent + 5);
    const events = this.score.events;
    for (let e = s0; e <= s1; e++) {
      const ps = hand === 'rh' ? events[e].rhOnsetPitches : events[e].lhOnsetPitches;
      if (ps.length === 0) continue;
      let sum = 0;
      let cnt = 0;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        if (exclusiveOnly && oppStamp[p] === stamp) continue;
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
  }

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
    this.handPitchStampVal++;
    if (this.handPitchStampVal >= 0x7ffffff0) {
      this.localRhPitchStamp.fill(0);
      this.localLhPitchStamp.fill(0);
      this.handPitchStampVal = 1;
    }
    const stamp = this.handPitchStampVal;
    const rhStamp = this.localRhPitchStamp;
    const lhStamp = this.localLhPitchStamp;
    let hasLocalRh = false;
    let hasLocalLh = false;
    const events = this.score.events;
    for (let e = lo; e <= hi; e++) {
      const rhP = events[e].rhOnsetPitches;
      for (let i = 0; i < rhP.length; i++) {
        rhStamp[rhP[i]] = stamp;
        hasLocalRh = true;
      }
      const lhP = events[e].lhOnsetPitches;
      for (let i = 0; i < lhP.length; i++) {
        lhStamp[lhP[i]] = stamp;
        hasLocalLh = true;
      }
    }

    if (hasLocalRh && hasLocalLh) {
      const gain = isNeural ? 1.35 : 2.8;
      const rhSeen = this.measureHandPresence(
        obs,
        winner.currentEvent,
        'rh',
        this.activeHand === 'lh',
        isNeural,
        gain,
        stamp,
      );
      const lhSeen = this.measureHandPresence(
        obs,
        winner.currentEvent,
        'lh',
        this.activeHand === 'rh',
        isNeural,
        gain,
        stamp,
      );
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

    const active = this.activeTrack();
    if (active.confidence >= 0.65 && !active.lastRelocalized && active.mismatchScore < 0.2) {
      const anchorBar = this.barByTimeline.get(active.displayedTimeline);
      if (anchorBar) {
        const activePost = this.handLogPost[active.mode];
        for (let i = 0; i < this.allTracksList.length; i++) {
          const tr = this.allTracksList[i];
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

    if (this.hasViewport) {
      const loTl = Math.max(0, match.timelineIndex - 2);
      const hiTl = Math.min(this.maxTimelineIndex, match.timelineIndex + 6);
      for (let e = 0; e < this.E; e++) {
        const tl = this.score.events[e].timelineIndex;
        if (tl >= loTl && tl <= hiTl) {
          if (this.inViewportScope[e] === 0) {
            this.inViewportScope[e] = 1;
            this.viewportEvents[this.viewportCount++] = e;
          }
          this.inVisiblePage[e] = 1;
        }
      }
    }
    this.hasLockedFirstNote = true;
    this.fgLastGoodAdvanceTime = nowSec;
    this.fgLastMissClusterTime = -10;
    this.fgLastTrackedEvent = match.eventIndex;
    this.fgForwardAdvanceStreak = 4;
    this.fgMissAttackStreak = 0;
  }

  private tryShadowRetrieve(
    obs: AcousticObservation,
    ctx: StepContext,
    fgStrongLocal: boolean,
  ): FollowEstimate | null {
    if (!ctx.hasAttackPeak || !this.hasViewport || !this.currentLayout || fgStrongLocal)
      return null;

    const cands = this.shadowRetriever.collectAttackCandidates(obs, ctx.isNeural, this.handMode);
    const candArr = cands ? cands.events : null;
    const candCnt = cands ? cands.count : 0;

    if (this.handMode === 'both') {
      this.populateTrackAttackEmissions(this.trackBoth, obs, ctx, candArr, candCnt);
      if (this.trackRh) this.populateTrackAttackEmissions(this.trackRh, obs, ctx, candArr, candCnt);
      if (this.trackLh) this.populateTrackAttackEmissions(this.trackLh, obs, ctx, candArr, candCnt);
    } else if (this.handMode === 'rh' && this.trackRh) {
      this.populateTrackAttackEmissions(this.trackRh, obs, ctx, candArr, candCnt);
    } else if (this.handMode === 'lh' && this.trackLh) {
      this.populateTrackAttackEmissions(this.trackLh, obs, ctx, candArr, candCnt);
    } else {
      this.populateTrackAttackEmissions(this.trackBoth, obs, ctx, candArr, candCnt);
    }

    const cur = this.activeTrack();
    const match = this.shadowRetriever.stepAttack({
      timeSec: obs.timeSec,
      isNeural: ctx.isNeural,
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
      candidateEvents: candArr,
      candidateCount: candCnt,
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
  }

  private recordStepEmissionStats(runTracks: HandTrackState[], runCount: number): void {
    let total = 0;
    let maxPerTrack = 0;
    for (let i = 0; i < runCount; i++) {
      const c = runTracks[i].lastStepEmissionEvals;
      total += c;
      if (c > maxPerTrack) maxPerTrack = c;
    }
    this.lastStepTotalEmissionEvals = total;
    this.lastStepMaxTrackEmissionEvals = maxPerTrack;
    this.lastStepTrackCount = runCount;
  }

  /** Process one real-time acoustic frame (23.22 ms neural hop or 11.61 ms DSP hop). */
  stepAudio(rawObs: AcousticObservation): FollowEstimate {
    if (this.E === 0) {
      this.lastStepTotalEmissionEvals = 0;
      this.lastStepMaxTrackEmissionEvals = 0;
      this.lastStepTrackCount = 0;
      return this.emptyEstimate(rawObs.timeSec, rawObs.rms, rawObs.tuningCents);
    }

    const dt =
      this.lastTimeSec >= 0
        ? Math.max(0.005, Math.min(0.15, rawObs.timeSec - this.lastTimeSec))
        : FRAME_DT_DEFAULT;
    this.lastTimeSec = rawObs.timeSec;

    if (rawObs.isSilent) {
      const prevSilent = this.silentSec;
      this.silentSec += dt;
      if (this.silentSec >= 0.35) this.recentOnset88.fill(0);
      const pauseThresh = Math.max(0.32, Math.min(0.75, this.score.medianIoi * 1.65));
      for (let i = 0; i < this.allTracksList.length; i++) {
        const tr = this.allTracksList[i];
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
      this.lastStepTotalEmissionEvals = 0;
      this.lastStepMaxTrackEmissionEvals = 0;
      this.lastStepTrackCount = 0;
      return this.buildEstimate(
        this.activeTrack(),
        rawObs.timeSec,
        rawObs.rms,
        rawObs.tuningCents,
        false,
        false,
        'none',
      );
    }

    this.silentSec = 0;
    this.activeSec += dt;
    if (!this.started) {
      this.started = true;
      for (let i = 0; i < this.allTracksList.length; i++) {
        this.allTracksList[i].lastAnchorTime = rawObs.timeSec;
      }
    }

    const dtScale = Math.max(0.35, Math.min(1.5, dt / 0.02322));
    const logDtScale = Math.log(dtScale);
    const emitAScale = Math.sqrt(dtScale);
    const isNeural = Boolean(rawObs.isNeural);
    this.lastObsIsNeural = isNeural;

    const attackThresh = isNeural ? 0.85 : 1.05;
    const hasAttackPeak =
      rawObs.onsetStrength > attackThresh && rawObs.onsetStrength >= this.prevOnsetStrength * 0.58;
    this.prevOnsetStrength = rawObs.onsetStrength;
    if (hasAttackPeak) this.lastAttackTimeSec = rawObs.timeSec;

    // Probe global integer semitone shift (`-1`, `0`, `+1`) on attack peaks during startup/distress
    if (hasAttackPeak) {
      this.probeSemiShift(rawObs, isNeural);
    }
    const obs = this.applySemiShift(rawObs);

    // Update decaying rolled-chord / hand-asynchrony onset envelope
    const rollDecay = Math.exp(-dt / ROLL_ONSET_TAU_SEC);
    const rOn = this.recentOnset88;
    const curOn = obs.onset88;
    for (let k = 0; k < NUM_KEYS; k++) {
      const v = curOn[k];
      const dec = rOn[k] * rollDecay;
      rOn[k] = v >= dec ? v : dec;
    }

    let totalExtraOnset = 0;
    let totalExtraFrame = 0;
    if (isNeural) {
      for (let k = 0; k < NUM_KEYS; k++) {
        if (obs.onset88[k] > 0.25) totalExtraOnset += obs.onset88[k] - 0.25;
        if (obs.frame88[k] > 0.38) totalExtraFrame += obs.frame88[k] - 0.38;
      }
    }

    const ctx = this.stepCtx;
    ctx.dt = dt;
    ctx.dtScale = dtScale;
    ctx.logDtScale = logDtScale;
    ctx.emitAScale = emitAScale;
    ctx.isNeural = isNeural;
    ctx.hasAttackPeak = hasAttackPeak;
    ctx.totalExtraOnset = totalExtraOnset;
    ctx.totalExtraFrame = totalExtraFrame;

    let runTracks: HandTrackState[];
    let runCount: number;
    if (this.score.hasTwoHands && this.handMode === 'both' && this.trackRh && this.trackLh) {
      runTracks = this.allTracksList;
      runCount = 3;
    } else {
      this.runTracksBuf[0] = this.activeTrack();
      runTracks = this.runTracksBuf;
      runCount = 1;
    }

    let bestLocal0 = -3.0;
    let bestLocal1 = -3.0;
    let bestLocal2 = -3.0;
    let bestOverallVpAttack = -3.0;
    for (let i = 0; i < runCount; i++) {
      const tr = runTracks[i];
      tr.lastStepEmissionEvals = 0;
      tr.emitFrameStamp += 2;
      if (tr.emitFrameStamp >= 0x7ffffff0) {
        tr.emitStamp.fill(0);
        tr.emitFrameStamp = 2;
      }
      if (tr.postPauseSec > 0) tr.postPauseSec = Math.max(0, tr.postPauseSec - dt);
      const localEmit = this.scoreTrackLocalEmissions(tr, obs, ctx);
      if (i === 0) bestLocal0 = localEmit;
      else if (i === 1) bestLocal1 = localEmit;
      else bestLocal2 = localEmit;
      if (tr.lastViewportAttackEmit > bestOverallVpAttack) {
        bestOverallVpAttack = tr.lastViewportAttackEmit;
      }
    }

    if (isNeural && hasAttackPeak && bestOverallVpAttack < 0.25) {
      const vpEvents = this.viewportEvents;
      const vpCount = this.viewportCount;
      for (let i = 0; i < runCount && bestOverallVpAttack < 0.25; i++) {
        const tr = runTracks[i];
        const handSilentMask =
          tr.mode === 'rh'
            ? this.rhOnlySilentMask
            : tr.mode === 'lh'
              ? this.lhOnlySilentMask
              : null;
        for (let vi = 0; vi < vpCount; vi++) {
          const e = vpEvents[vi];
          if (handSilentMask !== null && handSilentMask[e] !== 0) continue;
          const ea = this.ensureAttackEmission(tr, e, obs, ctx);
          if (ea > tr.lastViewportAttackEmit) tr.lastViewportAttackEmit = ea;
          if (ea > bestOverallVpAttack) {
            bestOverallVpAttack = ea;
            if (bestOverallVpAttack >= 0.25) break;
          }
        }
      }
    }

    // Startup First-Note Distractor Gate:
    // Require genuine local match near `startEvent` (never unlock on an accidental click matching
    // a random bar 30 measures away!). Shadow Phrase Retriever still runs on off-page starts!
    const bestLocalAny = Math.max(bestLocal0, bestLocal1, bestLocal2);
    if (!this.hasLockedFirstNote) {
      const firstNoteMatched = isNeural ? bestLocalAny >= 0.45 : bestLocalAny >= 0.22;
      if (!firstNoteMatched) {
        if (hasAttackPeak) {
          if (obs.timeSec - this.fgLastMissClusterTime >= 0.055) {
            this.fgMissAttackStreak++;
            this.fgLastMissClusterTime = obs.timeSec;
          }
          for (let i = 0; i < runCount; i++) {
            runTracks[i].mismatchScore = Math.min(1.0, runTracks[i].mismatchScore + 0.14 * dtScale);
          }
          const shadowEst = this.tryShadowRetrieve(obs, ctx, false);
          this.recordStepEmissionStats(runTracks, runCount);
          if (shadowEst) return shadowEst;
        } else {
          this.recordStepEmissionStats(runTracks, runCount);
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
      this.hasLockedFirstNote = true;
    }

    const activeBefore = this.activeTrack();
    const prevActiveEvent = activeBefore.currentEvent;
    const fgCruising =
      this.fgForwardAdvanceStreak >= 4 &&
      this.fgMissAttackStreak === 0 &&
      activeBefore.mismatchScore < 0.12;

    // Explicit Null / Practice-Wait State:
    if (isNeural && hasAttackPeak && bestOverallVpAttack < 0.25) {
      this.fgForwardAdvanceStreak = 0;
      if (obs.timeSec - this.fgLastMissClusterTime >= 0.055) {
        this.fgMissAttackStreak++;
        this.fgLastMissClusterTime = obs.timeSec;
      }
      for (let i = 0; i < runCount; i++) {
        const tr = runTracks[i];
        tr.mismatchScore = Math.min(1.0, tr.mismatchScore + 0.14 * dtScale);
        tr.confidence = Math.max(0.24, tr.confidence * 0.94);
        tr.lastRelocalized = false;
        tr.lastJumpKind = 'none';
      }
      const shadowEst = this.tryShadowRetrieve(obs, ctx, false);
      this.recordStepEmissionStats(runTracks, runCount);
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

    for (let i = 0; i < runCount; i++) {
      const localEmit = i === 0 ? bestLocal0 : i === 1 ? bestLocal1 : bestLocal2;
      this.advanceTrack(runTracks[i], obs, ctx, localEmit);
    }

    if (hasAttackPeak && runCount === 3) {
      this.updateParallelHandSelection(obs, dtScale, isNeural);
    }

    const winner = this.activeTrack();
    if (hasAttackPeak) {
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
      this.fgLastGoodAdvanceTime = obs.timeSec;
      this.fgLastTrackedEvent = winner.currentEvent;
      this.fgForwardAdvanceStreak = 4;
      this.fgMissAttackStreak = 0;
      this.shadowRetriever.reset(true);
    } else if (winner.lastJumpKind === 'local_retry') {
      this.fgMissAttackStreak = 0;
      this.fgLastTrackedEvent = winner.currentEvent;
    } else if (hasAttackPeak && !fgCruising) {
      const shadowEst = this.tryShadowRetrieve(obs, ctx, false);
      if (shadowEst) {
        this.recordStepEmissionStats(runTracks, runCount);
        return shadowEst;
      }
    }

    this.recordStepEmissionStats(runTracks, runCount);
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

    const onset88 = new Float32Array(NUM_KEYS);
    const frame88 = new Float32Array(NUM_KEYS);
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
    const evDur =
      track.mode === 'rh'
        ? this.handDurRh[track.currentEvent]
        : track.mode === 'lh'
          ? this.handDurLh[track.currentEvent]
          : ev.duration;
    const spansSingleHandRest = track.mode !== 'both' && evDur > ev.duration + 0.15;
    const dwellCap = spansSingleHandRest ? evDur * 0.96 : evDur * 0.95;
    const dwell = Math.min(
      dwellCap,
      (track.dwellSec[track.currentEvent] + leadSec) * track.tempoRatio,
    );
    let scoreTime = ev.scoreTime + dwell;
    if (dispBar) {
      if (ev.timelineIndex < dispBar.timelineIndex) scoreTime = dispBar.scoreStart;
      else if (ev.timelineIndex > dispBar.timelineIndex)
        scoreTime = Math.min(scoreTime, dispBar.scoreEnd);
      else if (!spansSingleHandRest) scoreTime = Math.min(scoreTime, dispBar.scoreEnd);
    }

    const barLen = dispBar
      ? Math.max(0.05, dispBar.scoreEnd - dispBar.scoreStart)
      : Math.max(0.05, ev.duration);
    const barProgress = dispBar
      ? Math.max(0, Math.min(1, (scoreTime - dispBar.scoreStart) / barLen))
      : Math.max(0, Math.min(1, dwell / barLen));

    return {
      timeSec,
      eventIndex: track.currentEvent,
      scoreTime,
      timelineIndex: dispBar?.timelineIndex ?? ev.timelineIndex,
      measureNumber: dispBar?.measureNumber ?? ev.measureNumber,
      rowIndex: dispBar?.rowIndex ?? ev.rowIndex,
      cueIndex: ev.cueIndex,
      barProgress,
      pass: dispBar?.pass ?? ev.pass,
      tempoRatio: track.tempoRatio,
      confidence: track.confidence,
      tuningCents: tuningCents + this.semiShift * 100,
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
      barProgress: 0,
      pass: 0,
      tempoRatio: 1.0,
      confidence: 0,
      tuningCents: tuningCents + this.semiShift * 100,
      level: Math.min(1, rms * 5.0),
      listeningActive: false,
      relocalized: false,
    };
  }
}
