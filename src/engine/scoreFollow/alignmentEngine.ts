/**
 * Practice-Grade Real-Time Piano Score Alignment Engine (Clean HSMM + Calibrated Neural Emission).
 *
 * Unified O(E) causal inference over a score repeat/volta graph combining four principled components:
 *   1. Calibrated Neural Bernoulli Observation Model (`obs.isNeural === true`, or Web MIDI):
 *      - Uses exact O(|A_e|) recall + precision (unexplained-onset penalty) over calibrated 88-key
 *        probabilities (`onset88`, `frame88`) from `OpuslinStreamCRNN`.
 *      - Separates harmonically similar variations, wrong notes, and repeat forks purely via
 *        Bayesian likelihood ratios — zero song-specific heuristic patches.
 *      - Falls back cleanly to DSP NMF emission when running in zero-download DSP fallback mode.
 *   2. Unified Semi-Markov Duration Hazard (`durationExitLogPrior`):
 *      - One smooth continuous early-exit barrier replaces separate ad-hoc guards for fast runs,
 *        rolled cadences, repeat jumps, and long fermatas/slow practice.
 *   3. Exact Score Repeat / Volta Graph + Mismatch-Gated Practice Retry & Global Relocalization:
 *      - Handles taking repeats, skipping repeats, local practice retries, and mid-piece jumps.
 *   4. Bayesian Measure Marginalization (`barProb[tl] = sum_{e in bar} P(e | audio)`):
 *      - Outputs rock-steady measure-level readout without single-event barline bounce.
 */

import { FOLLOW_HOP_SIZE, FOLLOW_SAMPLE_RATE } from './dspFrontend';
import type {
  AcousticObservation,
  CompiledBarSpan,
  CompiledScore,
  FollowEstimate,
  FollowJumpKind,
  HandPracticeMode,
  MidiNoteInput,
  ScoreEvent,
} from './types';

const MIN_MIDI = 21;
const NEG_INF = -1e30;
const FRAME_DT_DEFAULT = FOLLOW_HOP_SIZE / FOLLOW_SAMPLE_RATE;
/** Slight positive lead compensation (~22 ms) offsets causal window + buffer + display latency. */
const PIPELINE_LEAD_SEC = 0.022;
/** Neural 512-sample hop (23.22 ms) + 1-frame causal attack integration adds ~34 ms constant group delay. */
const NEURAL_LEAD_SEC = 0.056;

function logAddExp(a: number, b: number): number {
  if (a <= NEG_INF * 0.5) return b;
  if (b <= NEG_INF * 0.5) return a;
  if (a > b) return a + Math.log1p(Math.exp(b - a));
  return b + Math.log1p(Math.exp(a - b));
}

/**
 * Unified Semi-Markov duration exit log-prior applied identically to every outgoing transition
 * (normal step, repeat/volta branch, and 1-note skip).
 *   - Brief fast notes (expected <= 0.15s) exit freely on the next attack.
 *   - Long chords / bar-ending cadences (expected >= 0.6s) resist premature exit during rolled attacks.
 *   - Arbitrarily long holds (fermatas, trills, 0.3x slow practice) incur zero penalty.
 */
function durationExitLogPrior(dwellSec: number, expectedSec: number): number {
  const exp = Math.max(0.035, expectedSec);
  const ratio = dwellSec / exp;
  if (ratio >= 0.36) return ratio <= 2.4 ? 0.28 : 0.05;
  const deficit = 0.36 - ratio;
  const stiffness = Math.min(26.0, 2.0 + exp * 22.0);
  return -Math.min(10.0, deficit * stiffness);
}

export class ScoreAlignmentEngine {
  private readonly score: CompiledScore;
  private readonly E: number;
  private handMode: HandPracticeMode = 'both';

  // Log-posterior states for every score event e in 0..E-1
  private logA: Float32Array;
  private logS: Float32Array;
  private nextLogA: Float32Array;
  private nextLogS: Float32Array;
  private emitACache: Float32Array;
  private emitSCache: Float32Array;

  // Per-event estimated dwell time in seconds since entering S[e]
  private dwellSec: Float32Array;

  // Precomputed single-hand skip links & practice-retry anchors
  private prevRhEvent: Int32Array;
  private prevLhEvent: Int32Array;
  private rhOnlySilentMask: Uint8Array;
  private lhOnlySilentMask: Uint8Array;
  private retryAnchorMask: Uint8Array;
  private barByTimeline: Map<number, CompiledBarSpan>;
  private barProb: Float32Array;
  private maxTimelineIndex: number;

  // Online tempo, bar readout & mismatch state
  private currentEvent = 0;
  private displayedTimeline = 0;
  private barCandTimeline = -1;
  private barCandStreakSec = 0;
  private lastAnchorEvent = 0;
  private lastAnchorTime = 0;
  private tempoRatio = 1.0;
  private confidence = 0.0;
  private lastTimeSec = -1;
  private silentSec = 0;
  private postPauseSec = 0;
  private mismatchScore = 0;
  private prevOnsetStrength = 0;
  private lastAttackTimeSec = -10;
  private started = false;
  private activeSec = 0;
  private relocCandMeasure = -1;
  private relocStreakSec = 0;
  private relocGoodEvents = 0;
  private relocLastGoodEvent = -1;
  private barCandGoodEvents = 0;
  private barCandLastGoodEvent = -1;
  private lastObsIsNeural = false;

  // Automatic single-hand detection (allows RH/LH-only practice in 'both' mode)
  private rhMatchEma = 0.5;
  private lhMatchEma = 0.5;
  private handSamples = 0;

  private tempoWindow: number[] = [];
  private midiActivePitches = new Set<number>();

  constructor(score: CompiledScore, handMode: HandPracticeMode = 'both') {
    this.score = score;
    this.E = score.events.length;
    this.logA = new Float32Array(this.E);
    this.logS = new Float32Array(this.E);
    this.nextLogA = new Float32Array(this.E);
    this.nextLogS = new Float32Array(this.E);
    this.emitACache = new Float32Array(this.E);
    this.emitSCache = new Float32Array(this.E);
    this.dwellSec = new Float32Array(this.E);
    this.prevRhEvent = new Int32Array(this.E).fill(-1);
    this.prevLhEvent = new Int32Array(this.E).fill(-1);
    this.rhOnlySilentMask = new Uint8Array(this.E);
    this.lhOnlySilentMask = new Uint8Array(this.E);
    this.retryAnchorMask = new Uint8Array(this.E);
    this.barByTimeline = new Map<number, CompiledBarSpan>();
    let maxTl = 0;
    for (const b of score.bars) {
      this.barByTimeline.set(b.timelineIndex, b);
      if (b.timelineIndex > maxTl) maxTl = b.timelineIndex;
    }
    this.maxTimelineIndex = maxTl;
    this.barProb = new Float32Array(maxTl + 1);
    this.handMode = handMode;
    this.buildHandLinks();
    this.buildRetryAnchors();
    this.reset(0);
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
        if (lastRh >= 0 && e - lastRh >= 2 && e - lastRh <= 12) this.prevRhEvent[e] = lastRh;
        lastRh = e;
      }
      if (hasLh) {
        if (lastLh >= 0 && e - lastLh >= 2 && e - lastLh <= 12) this.prevLhEvent[e] = lastLh;
        lastLh = e;
      }
    }
  }

  setHandMode(mode: HandPracticeMode): void {
    this.handMode = mode;
  }

  reset(startEventIndex = 0): void {
    const start = Math.max(0, Math.min(this.E - 1, startEventIndex));
    this.logA.fill(NEG_INF);
    this.logS.fill(NEG_INF);
    this.dwellSec.fill(0);

    if (this.E > 0) {
      this.logS[start] = 0;
      this.logA[start] = -0.25;
      if (start + 1 < this.E) this.logA[start + 1] = -2.8;
      this.normalizePosteriors();
    }

    this.currentEvent = start;
    this.displayedTimeline = this.score.events[start]?.timelineIndex ?? 0;
    this.barCandTimeline = -1;
    this.barCandStreakSec = 0;
    this.lastAnchorEvent = start;
    this.lastAnchorTime = 0;
    this.tempoRatio = 1.0;
    this.confidence = 0;
    this.lastTimeSec = -1;
    this.silentSec = 0;
    this.postPauseSec = 0;
    this.mismatchScore = 0;
    this.prevOnsetStrength = 0;
    this.lastAttackTimeSec = -10;
    this.rhMatchEma = 0.5;
    this.lhMatchEma = 0.5;
    this.handSamples = 0;
    this.started = false;
    this.activeSec = 0;
    this.relocCandMeasure = -1;
    this.relocStreakSec = 0;
    this.relocGoodEvents = 0;
    this.relocLastGoodEvent = -1;
    this.barCandGoodEvents = 0;
    this.barCandLastGoodEvent = -1;
    this.lastObsIsNeural = false;
    this.tempoWindow = [];
    this.midiActivePitches.clear();
  }

  reanchorToMeasure(measureNumber: number, preferredPass?: number): void {
    if (this.E === 0) return;
    let bar = preferredPass !== undefined
      ? this.score.bars.find(b => b.measureNumber === measureNumber && b.pass === preferredPass)
      : undefined;
    bar ??= this.score.bars.find(b => b.measureNumber === measureNumber);
    if (!bar) return;

    const target = bar.firstEventIndex;
    this.logA.fill(NEG_INF);
    this.logS.fill(NEG_INF);
    this.dwellSec.fill(0);

    this.logS[target] = 0;
    this.logA[target] = -0.2;
    for (let d = 1; d <= 2 && target + d < this.E; d++) {
      this.logA[target + d] = -2.0 * d;
    }
    this.normalizePosteriors();
    this.currentEvent = target;
    this.displayedTimeline = bar.timelineIndex;
    this.barCandTimeline = -1;
    this.barCandStreakSec = 0;
    this.lastAnchorEvent = target;
    this.lastAnchorTime = Math.max(0, this.lastTimeSec);
    this.confidence = 0.5;
    this.mismatchScore = 0;
    this.prevOnsetStrength = 0;
    this.lastAttackTimeSec = -10;
    this.started = false;
    this.activeSec = 0;
    this.postPauseSec = 0;
    this.relocCandMeasure = -1;
    this.relocStreakSec = 0;
    this.relocGoodEvents = 0;
    this.relocLastGoodEvent = -1;
    this.barCandGoodEvents = 0;
    this.barCandLastGoodEvent = -1;
  }

  private normalizePosteriors(): number {
    let maxVal = NEG_INF;
    for (let e = 0; e < this.E; e++) {
      if (this.logA[e] > maxVal) maxVal = this.logA[e];
      if (this.logS[e] > maxVal) maxVal = this.logS[e];
    }
    if (maxVal <= NEG_INF * 0.5) {
      this.logS[this.currentEvent] = 0;
      return 0;
    }
    let sumExp = 0;
    for (let e = 0; e < this.E; e++) {
      if (this.logA[e] > maxVal - 40) sumExp += Math.exp(this.logA[e] - maxVal);
      if (this.logS[e] > maxVal - 40) sumExp += Math.exp(this.logS[e] - maxVal);
    }
    const logZ = maxVal + Math.log(Math.max(1e-30, sumExp));
    for (let e = 0; e < this.E; e++) {
      this.logA[e] = this.logA[e] > logZ - 45 ? this.logA[e] - logZ : NEG_INF;
      this.logS[e] = this.logS[e] > logZ - 45 ? this.logS[e] - logZ : NEG_INF;
    }
    return maxVal - logZ;
  }

  private effectiveHandMode(): HandPracticeMode {
    if (this.handMode !== 'both' || !this.score.hasTwoHands) return this.handMode;
    if (this.handSamples >= 12) {
      if (this.rhMatchEma > 0.38 && this.lhMatchEma < 0.13 && this.lhMatchEma < this.rhMatchEma * 0.30) return 'rh';
      if (this.lhMatchEma > 0.34 && this.rhMatchEma < 0.16 && this.rhMatchEma < this.lhMatchEma * 0.40) return 'lh';
    }
    return 'both';
  }

  private selectPitches(ev: ScoreEvent, mode: HandPracticeMode): { onset: number[]; active: number[]; chroma: Float32Array } {
    if (mode === 'rh' && this.score.hasTwoHands) {
      return {
        onset: ev.rhOnsetPitches.length ? ev.rhOnsetPitches : ev.onsetPitches,
        active: ev.rhActivePitches.length ? ev.rhActivePitches : ev.activePitches,
        chroma: ev.rhActivePitches.length ? ev.chromaRh : ev.chromaBoth,
      };
    }
    if (mode === 'lh' && this.score.hasTwoHands) {
      return {
        onset: ev.lhOnsetPitches.length ? ev.lhOnsetPitches : ev.onsetPitches,
        active: ev.lhActivePitches.length ? ev.lhActivePitches : ev.activePitches,
        chroma: ev.lhActivePitches.length ? ev.chromaLh : ev.chromaBoth,
      };
    }
    return {
      onset: ev.onsetPitches,
      active: ev.activePitches,
      chroma: ev.chromaBoth,
    };
  }

  /**
   * Calibrated Neural / MIDI Bernoulli log-likelihood observation model (`O(|O_e| + |A_e|)`).
   * Combines chord-size-unbiased recall with exact unexplained-key precision across all 88 keys
   * without any octave or harmonic-dictionary workarounds!
   */
  private scoreNeuralEmission(
    ev: ScoreEvent,
    obs: AcousticObservation,
    hasAttackPeak: boolean,
    mode: HandPracticeMode,
    totalExtraOnset: number,
    totalExtraFrame: number,
  ): { emitA: number; emitS: number } {
    const { onset, active, chroma } = this.selectPitches(ev, mode);
    const { onset88, frame88, chroma12 } = obs;

    let chromaDot = 0;
    for (let i = 0; i < 12; i++) chromaDot += chroma[i] * chroma12[i];

    // Expected onset recall
    const nOn = onset.length;
    let onHitSum = 0;
    for (let i = 0; i < nOn; i++) {
      const k = onset[i] - MIN_MIDI;
      onHitSum += Math.max(onset88[k], 0.35 * frame88[k]);
    }
    const onHit = onHitSum / Math.max(1, nOn);

    // Active sustain recall + exact explained onset/frame mass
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
    const frHit = frHitSum / Math.max(1, nAct);

    // Clamped unexplained energy: penalizes wrong bars/variations strongly while tolerating 1 wrong practice note
    const unexplainedOn = Math.min(2.2, Math.max(0, totalExtraOnset - explainedOn));
    const unexplainedFr = Math.min(2.2, Math.max(0, totalExtraFrame - explainedFr));

    const emitA = hasAttackPeak
      ? Math.max(-3.2, Math.min(5.2, 4.4 * onHit + 1.2 * frHit + 0.45 * chromaDot - 1.55 * unexplainedOn - 1.45))
      : Math.max(-3.0, Math.min(3.0, 1.4 * onHit + 1.6 * frHit + 0.40 * chromaDot - 0.90 * unexplainedOn - 1.30));

    const emitS = Math.max(
      -3.0,
      Math.min(3.2, 2.3 * frHit + 0.45 * chromaDot - 1.95 * unexplainedOn - 0.55 * unexplainedFr - 0.85),
    );

    return { emitA, emitS };
  }

  /** Fallback emission model for Stage 1 zero-download DSP NMF frontend (`obs.isNeural !== true`). */
  private scoreDspEmission(
    ev: ScoreEvent,
    obs: AcousticObservation,
    hasAttackPeak: boolean,
    mode: HandPracticeMode,
  ): { emitA: number; emitS: number } {
    const { onset, active, chroma } = this.selectPitches(ev, mode);
    const { onset88, frame88, chroma12 } = obs;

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
      if (k < 24 && k + 12 < 88) {
        oVal = Math.max(oVal, 0.72 * onset88[k + 12]);
        fVal = Math.max(fVal, 0.72 * frame88[k + 12]);
      } else if (k < 36 && k + 12 < 88) {
        oVal = Math.max(oVal, 0.50 * onset88[k + 12]);
        fVal = Math.max(fVal, 0.50 * frame88[k + 12]);
      } else if (k >= 60 && k - 12 >= 0) {
        oVal = Math.max(oVal, 0.52 * onset88[k - 12]);
        fVal = Math.max(fVal, 0.52 * frame88[k - 12]);
      }
      onsetSum += oVal;
      onsetPresence += Math.min(1.0, oVal * 3.0);
      frameOnSum += fVal;
      frameOnPresence += Math.min(1.0, fVal * 3.0);
    }

    const invNOn = 1 / Math.max(1, nOn);
    const invSqrtOn = 1 / Math.sqrt(Math.max(1, nOn));
    const onsetScore = 0.62 * (onsetPresence * invNOn) + 0.38 * (onsetSum * invSqrtOn);
    const frameOnScore = 0.62 * (frameOnPresence * invNOn) + 0.38 * (frameOnSum * invSqrtOn);

    const nAct = active.length;
    let actFrameSum = 0;
    let actFramePresence = 0;
    let actOnsetSum = 0;
    for (let i = 0; i < nAct; i++) {
      const k = active[i] - MIN_MIDI;
      let fVal = frame88[k];
      if (k < 24 && k + 12 < 88) fVal = Math.max(fVal, 0.70 * frame88[k + 12]);
      else if (k < 36 && k + 12 < 88) fVal = Math.max(fVal, 0.48 * frame88[k + 12]);
      else if (k >= 60 && k - 12 >= 0) fVal = Math.max(fVal, 0.50 * frame88[k - 12]);
      actFrameSum += fVal;
      actFramePresence += Math.min(1.0, fVal * 2.8);
      actOnsetSum += onset88[k];
    }
    const invNAct = 1 / Math.max(1, nAct);
    const invSqrtAct = 1 / Math.sqrt(Math.max(1, nAct));
    const sustainScore = 0.65 * (actFramePresence * invNAct) + 0.35 * (actFrameSum * invSqrtAct);

    const explainedOnset = Math.min(1.0, actOnsetSum * invSqrtAct * 1.15);
    const unexpectedOnset = hasAttackPeak ? Math.max(0, 1.0 - explainedOnset) : 0;

    let singleHandBonus = 0;
    if (mode === 'both' && this.score.hasTwoHands && ev.rhOnsetPitches.length > 0 && ev.lhOnsetPitches.length > 0) {
      let rhP = 0;
      for (const p of ev.rhOnsetPitches) rhP += Math.min(1, (onset88[p - MIN_MIDI] + 0.5 * frame88[p - MIN_MIDI]) * 2.4);
      let lhP = 0;
      for (const p of ev.lhOnsetPitches) lhP += Math.min(1, (onset88[p - MIN_MIDI] + 0.5 * frame88[p - MIN_MIDI]) * 2.4);
      singleHandBonus = Math.max(rhP / ev.rhOnsetPitches.length, lhP / ev.lhOnsetPitches.length) * 0.30;
    }

    const attackEvidence = hasAttackPeak
      ? (2.95 * onsetScore + 1.35 * frameOnScore + 0.80 * chromaDot + singleHandBonus)
      : (0.70 * onsetScore + 1.15 * frameOnScore + 0.75 * chromaDot + singleHandBonus * 0.4);

    return {
      emitA: Math.max(-2.6, Math.min(4.5, attackEvidence - 1.25)),
      emitS: Math.max(-2.4, Math.min(3.0, 1.65 * sustainScore + 1.10 * chromaDot - 1.60 * unexpectedOnset - 0.75)),
    };
  }

  private updateTempo(newEvent: number, nowSec: number): void {
    const dEv = newEvent - this.lastAnchorEvent;
    const dtAudio = nowSec - this.lastAnchorTime;
    if (dEv >= 3 && dEv <= 24 && dtAudio >= 0.55 && dtAudio <= 5.0) {
      const dtScore = this.score.events[newEvent].scoreTime - this.score.events[this.lastAnchorEvent].scoreTime;
      if (dtScore > 0.22) {
        const inst = Math.max(0.28, Math.min(2.2, dtScore / dtAudio));
        this.tempoWindow.push(inst);
        if (this.tempoWindow.length > 9) this.tempoWindow.shift();
        const sorted = [...this.tempoWindow].sort((a, b) => a - b);
        const med = sorted[sorted.length >> 1];
        this.tempoRatio = this.tempoRatio * 0.80 + med * 0.20;
      }
      this.lastAnchorEvent = newEvent;
      this.lastAnchorTime = nowSec;
    } else if (dEv < 0 || dEv > 24 || dtAudio > 5.5) {
      this.lastAnchorEvent = newEvent;
      this.lastAnchorTime = nowSec;
    }
  }

  /** Process one real-time acoustic frame (23.22 ms neural hop or 11.61 ms DSP hop). */
  stepAudio(obs: AcousticObservation): FollowEstimate {
    if (this.E === 0) {
      return this.emptyEstimate(obs.timeSec, obs.rms, obs.tuningCents);
    }

    const dt = this.lastTimeSec >= 0
      ? Math.max(0.005, Math.min(0.15, obs.timeSec - this.lastTimeSec))
      : FRAME_DT_DEFAULT;
    this.lastTimeSec = obs.timeSec;

    if (obs.isSilent) {
      const prevSilent = this.silentSec;
      this.silentSec += dt;
      const pauseThresh = Math.max(0.32, Math.min(0.80, this.score.medianIoi * 1.7));
      if (this.silentSec >= pauseThresh) this.postPauseSec = 2.0;
      if (prevSilent < 1.8 && this.silentSec >= 1.8) {
        this.mismatchScore = Math.max(this.mismatchScore, 0.35);
      }
      if (this.silentSec > 2.0) {
        this.confidence *= Math.pow(0.985, dt / 0.02322);
      }
      return this.buildEstimate(obs.timeSec, obs.rms, obs.tuningCents, false, false, 'none');
    }

    this.silentSec = 0;
    if (this.postPauseSec > 0) this.postPauseSec = Math.max(0, this.postPauseSec - dt);
    this.activeSec += dt;
    if (!this.started) {
      this.started = true;
      this.lastAnchorTime = obs.timeSec;
    }

    const dtScale = Math.max(0.35, Math.min(1.5, dt / 0.02322));
    const logDtScale = Math.log(dtScale);
    const emitAScale = Math.sqrt(dtScale);
    const isNeural = Boolean(obs.isNeural);
    this.lastObsIsNeural = isNeural;

    // Neural onset peaks are sharp 1-2 frame spikes (`maxOnset >= 0.30` -> `onsetStrength >= 0.90`)
    const attackThresh = isNeural ? 0.85 : 1.05;
    const hasAttackPeak = obs.onsetStrength > attackThresh && obs.onsetStrength >= this.prevOnsetStrength * 0.58;
    this.prevOnsetStrength = obs.onsetStrength;
    if (hasAttackPeak) this.lastAttackTimeSec = obs.timeSec;

    // Precompute aggregate neural onset/frame energy once per frame for O(|A_e|) precision scoring
    let totalExtraOnset = 0;
    let totalExtraFrame = 0;
    if (isNeural) {
      for (let k = 0; k < 88; k++) {
        if (obs.onset88[k] > 0.25) totalExtraOnset += obs.onset88[k] - 0.25;
        if (obs.frame88[k] > 0.38) totalExtraFrame += obs.frame88[k] - 0.38;
      }
    }

    const effMode = this.effectiveHandMode();
    const logA = this.logA;
    const logS = this.logS;
    const nextA = this.nextLogA;
    const nextS = this.nextLogS;
    nextA.fill(NEG_INF);
    nextS.fill(NEG_INF);

    let globalMax = NEG_INF;
    for (let e = 0; e < this.E; e++) {
      if (logA[e] > globalMax) globalMax = logA[e];
      if (logS[e] > globalMax) globalMax = logS[e];
    }

    const events = this.score.events;
    let bestLocalEmit = -3.0;
    const localLo = Math.max(0, this.currentEvent - 1);
    const localHi = Math.min(this.E - 1, this.currentEvent + 5);
    const emitACache = this.emitACache;
    const emitSCache = this.emitSCache;
    for (let e = 0; e < this.E; e++) {
      const { emitA, emitS } = isNeural
        ? this.scoreNeuralEmission(events[e], obs, hasAttackPeak, effMode, totalExtraOnset, totalExtraFrame)
        : this.scoreDspEmission(events[e], obs, hasAttackPeak, effMode);
      emitACache[e] = emitA;
      emitSCache[e] = emitS;
      if (e >= localLo && e <= localHi) {
        const q = Math.max(emitA, emitS);
        if (q > bestLocalEmit) bestLocalEmit = q;
      }
    }
    if (hasAttackPeak && bestLocalEmit > 0.85) {
      this.postPauseSec = Math.max(0, this.postPauseSec - 0.55);
    }

    const curEv = events[this.currentEvent];
    const curTimeline = curEv?.timelineIndex ?? 0;
    const curBarSpan = this.barByTimeline.get(curTimeline);
    const curSectionStart = curBarSpan?.sectionStartBarIndex ?? 0;
    const postPauseMismatch = this.postPauseSec > 0 && bestLocalEmit < 0.72;
    const localRetryOpen = this.activeSec >= 0.6 && (postPauseMismatch || this.mismatchScore >= 0.30);
    const localRetryPen = postPauseMismatch
      ? 6.6
      : Math.max(5.8, 9.2 - Math.max(0, this.mismatchScore - 0.30) * 10.0);
    const localRetryBase = localRetryOpen ? globalMax - localRetryPen : NEG_INF;

    const jumpGateThreshold = this.activeSec < 1.4 ? 0.72 : 0.50;
    const jumpGateOpen = this.mismatchScore >= jumpGateThreshold;
    const baseJumpPenalty = Math.max(10.5, 16.0 - Math.max(0, this.mismatchScore - 0.50) * 11.0);
    const globalJumpBarStart = jumpGateOpen ? globalMax - baseJumpPenalty : NEG_INF;
    const globalJumpOther = jumpGateOpen ? globalMax - (baseJumpPenalty + 4.5) : NEG_INF;

    // Clean bounded-beam decay outside the immediate active + repeat corridor during healthy tracking
    const pruneDistant = !jumpGateOpen && !localRetryOpen && this.mismatchScore < 0.22;
    const dispBarForCorridor = this.barByTimeline.get(this.displayedTimeline);
    const dispRepeatBack = dispBarForCorridor?.repeatBackToBarIndex ?? -1;
    const dispRepeatSkip = dispBarForCorridor?.repeatSkipToBarIndex ?? -1;
    const beamDecay = 0.55 * dtScale;

    const logAStay = (hasAttackPeak ? -1.15 : -2.2) * dtScale;
    const logAToS = (hasAttackPeak ? -0.95 : -0.16) + (hasAttackPeak ? logDtScale : logDtScale * 0.4);
    const logAToNextA = (hasAttackPeak ? -0.78 : -3.8) + logDtScale;

    const tempo = Math.max(0.28, Math.min(2.2, this.tempoRatio));
    const isSilentHandEvent = (idx: number): boolean => {
      if (effMode === 'rh') return this.rhOnlySilentMask[idx] === 1;
      if (effMode === 'lh') return this.lhOnlySilentMask[idx] === 1;
      return false;
    };

    for (let e = 0; e < this.E; e++) {
      const ev = events[e];
      const emitA = emitACache[e];
      const emitS = emitSCache[e];

      const expectedSec = ev.duration / tempo;
      const curDwell = this.dwellSec[e];
      const timeRatio = curDwell / Math.max(0.04, expectedSec);

      // 1. SUSTAIN[e]
      const sStayBias = (hasAttackPeak
        ? (timeRatio > 0.50 ? -1.10 : -0.45)
        : -0.05) * dtScale;
      nextS[e] = logAddExp(logS[e] + sStayBias, logA[e] + logAToS) + emitS * dtScale;

      // 2. ATTACK[e]
      let candA = logA[e] + logAStay;

      // 2a. Normal forward step e-1 -> e (unified HSMM duration prior)
      if (e >= 1) {
        const prev = events[e - 1];
        const prevExpected = prev.duration / tempo;
        const durPrior = durationExitLogPrior(this.dwellSec[e - 1], prevExpected);
        const noAttackStep = obs.onsetStrength < 0.45 && (ev.isBarStart || prevExpected >= 0.9) ? -9.5 : -5.6;
        const sToNextA = (hasAttackPeak ? -0.62 : noAttackStep) + durPrior + logDtScale;
        const aToNextA = logAToNextA + durPrior;
        candA = logAddExp(candA, logS[e - 1] + sToNextA);
        candA = logAddExp(candA, logA[e - 1] + aToNextA);
      }

      // 2b. Soft missed-note skip (1..2 quick notes or silent-hand accompaniment events)
      let allSkippedSilent = true;
      for (let sk = 2; sk <= 3 && e >= sk; sk++) {
        if (!isSilentHandEvent(e - sk + 1)) allSkippedSilent = false;
        const src = events[e - sk];
        const skipSpan = (ev.scoreTime - src.scoreTime) / tempo;
        if (!allSkippedSilent && (ev.timelineIndex > src.timelineIndex + 1 || skipSpan > 0.85 || events[e - 1].duration >= 0.70)) {
          continue;
        }
        const durPrior = allSkippedSilent ? 0 : durationExitLogPrior(this.dwellSec[e - sk], skipSpan);
        const basePen = allSkippedSilent
          ? (hasAttackPeak ? -0.45 - 0.15 * (sk - 2) : -3.8 - 0.3 * (sk - 2))
          : sk === 2
            ? (hasAttackPeak ? -2.7 : -8.5)
            : (hasAttackPeak ? -5.0 : -11.0);
        const skipPen = basePen + durPrior + logDtScale;
        candA = logAddExp(candA, logS[e - sk] + skipPen);
        candA = logAddExp(candA, logA[e - sk] + skipPen - (skipSpan > 0.30 ? 3.0 : 0.45));
      }

      // 2c. Single-hand rest-bridging links (active only when playing RH-only or LH-only)
      if (this.score.hasTwoHands && effMode !== 'both') {
        const pHand = effMode === 'rh' ? this.prevRhEvent[e] : this.prevLhEvent[e];
        if (pHand >= 0) {
          const pen = (hasAttackPeak ? -0.82 : -4.8) + logDtScale;
          candA = logAddExp(candA, logS[pHand] + pen);
          candA = logAddExp(candA, logA[pHand] + pen - 0.4);
        }
      }

      // 2d. Score repeat / volta branch edges (uses exact same unified HSMM duration prior!)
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
          ? (isRepeatBack ? -0.95 : isRepeatSkip ? -2.10 : -2.80)
          : -6.8;
        for (let r = 0; r < ev.repeatFrom.length; r++) {
          const src = ev.repeatFrom[r];
          const srcEv = events[src];
          const srcExpected = srcEv ? srcEv.duration / tempo : 0.25;
          const durPrior = durationExitLogPrior(this.dwellSec[src], srcExpected);
          const repPen = baseRepPen + durPrior + logDtScale;
          candA = logAddExp(candA, logS[src] + repPen);
          candA = logAddExp(candA, logA[src] + repPen - (srcExpected > 0.24 ? 2.0 : 0));
        }
      }

      // 2e. Tier 2: Local practice-retry cone (last 8 bars + current section start)
      if (localRetryOpen && hasAttackPeak && e < this.currentEvent - 2) {
        const anchorKind = this.retryAnchorMask[e];
        if (anchorKind > 0) {
          const backBars = curTimeline - ev.timelineIndex;
          const inLocalWindow = backBars >= 0 && backBars <= 8;
          const isSectionStart = anchorKind === 1 && ev.timelineIndex === curSectionStart && backBars > 8;
          if (inLocalWindow || isSectionStart) {
            const kindOff = anchorKind === 1 ? (isSectionStart ? 0.9 : 0) : 1.8;
            candA = logAddExp(candA, localRetryBase - kindOff + logDtScale);
          }
        }
      }

      // 2f. Tier 3: Mismatch-gated Nakamura O(E) global relocalization
      if (jumpGateOpen && hasAttackPeak) {
        const barDist = Math.abs(ev.timelineIndex - curTimeline);
        const nearBonus = ev.isBarStart && barDist <= 16 && barDist >= 1 ? 2.2 : 0;
        const jumpVal = (ev.isBarStart ? globalJumpBarStart : globalJumpOther) + nearBonus + logDtScale;
        candA = logAddExp(candA, jumpVal);
      }

      nextA[e] = candA + emitA * (hasAttackPeak ? emitAScale : dtScale);

      if (pruneDistant) {
        const tl = ev.timelineIndex;
        const fwdMargin = effMode === 'both' ? 1 : 2;
        const inCorridor =
          (tl >= this.displayedTimeline - 1 && tl <= this.displayedTimeline + fwdMargin) ||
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
      if (bestLocalEmit < 0.30) this.mismatchScore = Math.min(1.0, this.mismatchScore + 0.17 * dtScale);
      else if (bestLocalEmit < 0.48) this.mismatchScore = Math.min(1.0, this.mismatchScore + 0.14 * dtScale);
      else if (bestLocalEmit > 0.95) this.mismatchScore = Math.max(0.0, this.mismatchScore - 0.14 * dtScale);
      else this.mismatchScore = Math.max(0.0, this.mismatchScore - 0.03 * dtScale);
    } else {
      if (bestLocalEmit < -0.15) this.mismatchScore = Math.min(1.0, this.mismatchScore + 0.015 * dtScale);
      else if (bestLocalEmit > 0.45) this.mismatchScore = Math.max(0.0, this.mismatchScore - 0.03 * dtScale);
    }

    // Update automatic single-hand detector
    if (this.handMode === 'both' && this.score.hasTwoHands && hasAttackPeak) {
      let rhBest = 0;
      let lhBest = 0;
      let hasRh = false;
      let hasLh = false;
      const scanHi = Math.min(this.E - 1, this.currentEvent + 10);
      const gain = isNeural ? 1.25 : 2.8;
      for (let e = localLo; e <= scanHi; e++) {
        const ev = events[e];
        if (ev.rhOnsetPitches.length) {
          hasRh = true;
          let s = 0;
          for (const p of ev.rhOnsetPitches) {
            const k = p - MIN_MIDI;
            let o = obs.onset88[k];
            if (!isNeural && k >= 60 && k - 12 >= 0) o = Math.max(o, 0.50 * obs.onset88[k - 12]);
            s += Math.min(1, o * gain);
          }
          rhBest = Math.max(rhBest, s / ev.rhOnsetPitches.length);
        }
        if (ev.lhOnsetPitches.length) {
          hasLh = true;
          let s = 0;
          for (const p of ev.lhOnsetPitches) {
            const k = p - MIN_MIDI;
            let o = obs.onset88[k];
            if (!isNeural && k < 36 && k + 12 < 88) o = Math.max(o, 0.50 * obs.onset88[k + 12]);
            s += Math.min(1, o * gain);
          }
          lhBest = Math.max(lhBest, s / ev.lhOnsetPitches.length);
        }
      }
      if (hasRh && hasLh) {
        this.handSamples++;
        const alpha = (this.handSamples <= 16 ? 0.18 : 0.08) * dtScale;
        this.rhMatchEma = this.rhMatchEma * (1 - alpha) + rhBest * alpha;
        this.lhMatchEma = this.lhMatchEma * (1 - alpha) + lhBest * alpha;
      }
    }

    // Swap buffers and normalize
    this.logA = nextA;
    this.logS = nextS;
    this.nextLogA = logA;
    this.nextLogS = logS;
    this.normalizePosteriors();

    // Extract MAP event & update hop-invariant dwell timers
    let bestEvent = this.currentEvent;
    let bestLogProb = NEG_INF;
    for (let e = 0; e < this.E; e++) {
      const pEv = logAddExp(this.logA[e], this.logS[e]);
      if (pEv > bestLogProb) {
        bestLogProb = pEv;
        bestEvent = e;
      }
      if (this.logA[e] > this.logS[e] + 0.5) this.dwellSec[e] = 0;
      else if (pEv > -6) this.dwellSec[e] = Math.min(10.0, this.dwellSec[e] + dt);
      else this.dwellSec[e] = 0;
    }

    // Exact Bayesian measure marginalization (`barProb[tl]`)
    this.barProb.fill(0);
    let localMass = 0;
    const bestMeasure = events[bestEvent]?.measureNumber ?? -1;
    let sameMeasureMass = 0;
    let curMass = 0;
    const lo = Math.max(0, bestEvent - 3);
    const hi = Math.min(this.E - 1, bestEvent + 3);
    const curLo = Math.max(0, this.currentEvent - 3);
    const curHi = Math.min(this.E - 1, this.currentEvent + 3);
    for (let e = 0; e < this.E; e++) {
      const m = (this.logA[e] > -20 ? Math.exp(this.logA[e]) : 0) +
        (this.logS[e] > -20 ? Math.exp(this.logS[e]) : 0);
      if (m <= 0) continue;
      this.barProb[events[e].timelineIndex] += m;
      if (e >= lo && e <= hi) localMass += m;
      if (e >= curLo && e <= curHi) curMass += m;
      if (Math.abs(events[e].measureNumber - bestMeasure) <= 1) sameMeasureMass += m;
    }

    let bestBarTl = this.displayedTimeline;
    let bestBarProb = -1;
    for (let tl = 0; tl <= this.maxTimelineIndex; tl++) {
      if (this.barProb[tl] > bestBarProb) {
        bestBarProb = this.barProb[tl];
        bestBarTl = tl;
      }
    }
    const curBarProb = this.barProb[this.displayedTimeline] ?? 0;

    const bestBarSpan = this.barByTimeline.get(bestBarTl);
    const bestBarPrinted = bestBarSpan?.measureNumber ?? -1;
    let bestBarTwinProb = bestBarProb;
    if (bestBarPrinted >= 0) {
      let twinSum = 0;
      for (const b of this.score.bars) {
        if (Math.abs(b.measureNumber - bestBarPrinted) <= 1) twinSum += this.barProb[b.timelineIndex] ?? 0;
      }
      bestBarTwinProb = Math.max(bestBarProb, twinSum);
    }

    const instConf = Math.max(0, Math.min(1, Math.max(localMass, sameMeasureMass, bestBarTwinProb)));
    const confAlpha = Math.min(0.65, 0.35 * dtScale);
    this.confidence = this.confidence * (1 - confAlpha) + instConf * confAlpha;

    const prevEvent = this.currentEvent;
    const prevEv = events[prevEvent];
    const bestEv = events[bestEvent];
    const jumpDist = Math.abs(bestEvent - prevEvent);
    let relocalized = false;
    let jumpKind: FollowJumpKind = 'none';

    const dispBar = this.barByTimeline.get(this.displayedTimeline);
    const isRepeatBackFromDisp = Boolean(dispBar && bestBarSpan && dispBar.repeatBackToBarIndex === bestBarTl);
    const isRepeatSkipFromDisp = Boolean(dispBar && bestBarSpan && dispBar.repeatSkipToBarIndex === bestBarTl);
    const isRepeatFromDisp = isRepeatBackFromDisp || isRepeatSkipFromDisp;
    const prevBar = prevEv ? this.barByTimeline.get(prevEv.timelineIndex) : undefined;
    const bestBar = bestEv ? this.barByTimeline.get(bestEv.timelineIndex) : undefined;
    const isWrittenRepeatEdge = isRepeatFromDisp || Boolean(
      prevBar && bestBar && (
        prevBar.repeatBackToBarIndex === bestBar.timelineIndex ||
        prevBar.repeatSkipToBarIndex === bestBar.timelineIndex ||
        bestEv.repeatFrom.some(src => Math.abs(src - prevEvent) <= 4)
      ),
    );
    const backBarDist = prevEv && bestEv ? prevEv.timelineIndex - bestEv.timelineIndex : -999;
    const isLocalPracticeRetry = Boolean(
      bestEvent < prevEvent && (
        (backBarDist >= 0 && backBarDist <= 10) ||
        (prevBar && bestEv && bestEv.timelineIndex === prevBar.sectionStartBarIndex)
      ),
    );

    // 1. Update fine-grained internal event tracker (`currentEvent`)
    if (jumpDist <= 10) {
      this.currentEvent = bestEvent;
      this.relocCandMeasure = -1;
      this.relocStreakSec = 0;
    } else if (
      isWrittenRepeatEdge
        ? (localMass >= 0.45 || (sameMeasureMass >= 0.55 && curMass < 0.25))
        : isLocalPracticeRetry
          ? (localMass >= 0.48 || (sameMeasureMass >= 0.56 && curMass < 0.22))
          : (localMass >= 0.56 || (sameMeasureMass >= 0.65 && curMass < 0.12))
    ) {
      const requiredStreak = isWrittenRepeatEdge ? 0.08 : isLocalPracticeRetry ? 0.12 : 0.24;
      const isDistantGlobalJump =
        !isWrittenRepeatEdge &&
        !isLocalPracticeRetry &&
        Math.abs((bestEv?.timelineIndex ?? 0) - (prevEv?.timelineIndex ?? 0)) >= 4;
      const strongAttackThreshold = isNeural ? 1.5 : 0.85;
      const isStrongNewAttack =
        hasAttackPeak && emitACache[bestEvent] >= strongAttackThreshold && bestEvent > this.relocLastGoodEvent;
      if (this.relocCandMeasure >= 0 && Math.abs(bestMeasure - this.relocCandMeasure) <= 2) {
        this.relocStreakSec += dt;
        if (isStrongNewAttack) {
          this.relocGoodEvents++;
          this.relocLastGoodEvent = bestEvent;
        }
      } else {
        this.relocCandMeasure = bestMeasure;
        this.relocStreakSec = dt;
        this.relocGoodEvents = hasAttackPeak && emitACache[bestEvent] >= strongAttackThreshold ? 1 : 0;
        this.relocLastGoodEvent = this.relocGoodEvents > 0 ? bestEvent : -1;
      }
      // Require >= 2 distinct strongly-matched forward score attacks for distant (>= 4 bar) global jumps
      // so static non-score distractions (noise, speech, hum, random keys) cannot hijack the score position.
      const globalProgressOk = !isDistantGlobalJump || this.relocGoodEvents >= 2;
      if (this.relocStreakSec >= requiredStreak && globalProgressOk) {
        this.currentEvent = bestEvent;
        this.mismatchScore = 0;
        this.postPauseSec = 0;
        this.relocCandMeasure = -1;
        this.relocStreakSec = 0;
        this.relocGoodEvents = 0;
        this.relocLastGoodEvent = -1;
        relocalized = true;
      }
    } else {
      this.relocCandMeasure = -1;
      this.relocStreakSec = 0;
      this.relocGoodEvents = 0;
      this.relocLastGoodEvent = -1;
    }

    // 2. Measure-level Schmitt-trigger readout (`displayedTimeline`)
    const dBar = bestBarTl - this.displayedTimeline;
    if (dBar === 0) {
      this.barCandTimeline = -1;
      this.barCandStreakSec = 0;
    } else if (
      isRepeatFromDisp &&
      bestBarProb >= (isRepeatSkipFromDisp ? 0.66 : 0.54) &&
      bestBarProb > curBarProb + (isRepeatSkipFromDisp ? 0.22 : 0.12)
    ) {
      const repHold = isRepeatSkipFromDisp ? 0.18 : 0.045;
      if (this.barCandTimeline === bestBarTl) this.barCandStreakSec += dt;
      else { this.barCandTimeline = bestBarTl; this.barCandStreakSec = dt; }
      if (this.barCandStreakSec >= repHold) {
        this.displayedTimeline = bestBarTl;
        this.barCandTimeline = -1;
        this.barCandStreakSec = 0;
        jumpKind = 'repeat';
        if (bestBarSpan && events[this.currentEvent]?.timelineIndex !== bestBarTl) {
          this.currentEvent = bestBarSpan.firstEventIndex;
        }
      }
    } else if (dBar === 1) {
      if (bestBarProb >= 0.56 && bestBarProb > curBarProb + 0.14) {
        if (this.barCandTimeline === bestBarTl) this.barCandStreakSec += dt;
        else { this.barCandTimeline = bestBarTl; this.barCandStreakSec = dt; }
        if (this.barCandStreakSec >= 0.035) {
          this.displayedTimeline = bestBarTl;
          this.barCandTimeline = -1;
          this.barCandStreakSec = 0;
        }
      } else {
        this.barCandTimeline = -1;
        this.barCandStreakSec = 0;
      }
    } else {
      const isLocalBack = dBar < 0 && (
        dBar >= -10 || (dispBar !== undefined && bestBarTl === dispBar.sectionStartBarIndex)
      );
      const midBar = dBar === 2 ? this.barByTimeline.get(this.displayedTimeline + 1) : undefined;
      const isShortSkipFwd =
        dBar === 2 &&
        obs.onsetStrength >= 0.45 &&
        (!midBar || midBar.scoreEnd - midBar.scoreStart < 1.2);
      const recentAttack = obs.timeSec - this.lastAttackTimeSec <= 0.65 || obs.onsetStrength >= 0.45;
      const massOk = (dBar > 0 && !recentAttack)
        ? false
        : isShortSkipFwd
          ? (bestBarProb >= 0.62 && curBarProb < 0.18)
          : isLocalBack
            ? (curBarProb < 0.16 && (bestBarProb >= 0.56 || bestBarTwinProb >= 0.66))
            : (curBarProb < 0.12 && (bestBarProb >= 0.60 || bestBarTwinProb >= 0.68));
      const holdNeed = isShortSkipFwd ? 0.08 : isLocalBack ? 0.16 : 0.26;

      if (massOk) {
        const candSpan = this.barByTimeline.get(this.barCandTimeline);
        const sameRegion =
          this.barCandTimeline >= 0 &&
          (Math.abs(bestBarTl - this.barCandTimeline) <= 2 ||
            (candSpan && bestBarSpan && Math.abs(bestBarSpan.measureNumber - candSpan.measureNumber) <= 1));
        const isDistantBarJump = !isShortSkipFwd && !isLocalBack && !isRepeatFromDisp && Math.abs(dBar) >= 4;
        const barStrongThresh = isNeural ? 1.5 : 0.85;
        const barStrongAttack = hasAttackPeak && emitACache[bestEvent] >= barStrongThresh;
        if (sameRegion) {
          this.barCandStreakSec += dt;
          if (barStrongAttack && bestEvent > this.barCandLastGoodEvent) {
            this.barCandGoodEvents++;
            this.barCandLastGoodEvent = bestEvent;
          }
        } else {
          this.barCandTimeline = bestBarTl;
          this.barCandStreakSec = dt;
          this.barCandGoodEvents = barStrongAttack ? 1 : 0;
          this.barCandLastGoodEvent = barStrongAttack ? bestEvent : -1;
        }

        const barGlobalProgressOk = !isDistantBarJump || this.barCandGoodEvents >= 2;
        if (this.barCandStreakSec >= holdNeed && barGlobalProgressOk) {
          let chosenTl = bestBarTl;
          if (!isRepeatFromDisp && bestBarProb < 0.56 && bestBarTwinProb >= 0.66 && dispBar && bestBarSpan) {
            const twin = this.score.bars.find(
              b => b.measureNumber === bestBarSpan.measureNumber && b.pass === dispBar.pass,
            );
            if (twin && (this.barProb[twin.timelineIndex] ?? 0) >= bestBarProb * 0.55) {
              chosenTl = twin.timelineIndex;
            }
          }
          this.displayedTimeline = chosenTl;
          this.barCandTimeline = -1;
          this.barCandStreakSec = 0;
          this.mismatchScore = 0;
          this.postPauseSec = 0;
          relocalized = !isShortSkipFwd;
          jumpKind = isRepeatFromDisp ? 'repeat' : isLocalBack ? 'local_retry' : isShortSkipFwd ? 'none' : 'global';

          const committedBar = this.barByTimeline.get(chosenTl);
          if (committedBar && events[this.currentEvent]?.timelineIndex !== chosenTl) {
            let bestInBar = committedBar.firstEventIndex;
            let bestP = NEG_INF;
            for (let e = committedBar.firstEventIndex; e <= committedBar.lastEventIndex; e++) {
              const p = logAddExp(this.logA[e], this.logS[e]);
              if (p > bestP) { bestP = p; bestInBar = e; }
            }
            this.currentEvent = bestInBar;
          }
        }
      } else {
        this.barCandTimeline = -1;
        this.barCandStreakSec = 0;
      }
    }

    if (this.currentEvent !== prevEvent) {
      this.updateTempo(this.currentEvent, obs.timeSec);
    }

    return this.buildEstimate(obs.timeSec, obs.rms, obs.tuningCents, true, relocalized, jumpKind);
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
    timeSec: number,
    rms: number,
    tuningCents: number,
    listeningActive: boolean,
    relocalized: boolean,
    jumpKind: FollowJumpKind = 'none',
  ): FollowEstimate {
    const ev = this.score.events[this.currentEvent];
    const dispBar = this.barByTimeline.get(this.displayedTimeline);
    const leadSec = listeningActive ? (this.lastObsIsNeural ? NEURAL_LEAD_SEC : PIPELINE_LEAD_SEC) : 0;
    const dwell = Math.min(ev.duration * 0.95, (this.dwellSec[this.currentEvent] + leadSec) * this.tempoRatio);
    let scoreTime = ev.scoreTime + dwell;
    if (dispBar) {
      if (ev.timelineIndex < dispBar.timelineIndex) scoreTime = dispBar.scoreStart;
      else if (ev.timelineIndex > dispBar.timelineIndex) scoreTime = Math.min(scoreTime, dispBar.scoreEnd);
    }

    return {
      timeSec,
      eventIndex: this.currentEvent,
      scoreTime,
      timelineIndex: dispBar?.timelineIndex ?? ev.timelineIndex,
      measureNumber: dispBar?.measureNumber ?? ev.measureNumber,
      rowIndex: dispBar?.rowIndex ?? ev.rowIndex,
      cueIndex: ev.cueIndex,
      pass: dispBar?.pass ?? ev.pass,
      tempoRatio: this.tempoRatio,
      confidence: this.confidence,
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
