/**
 * Background Shadow Phrase Retriever (V1.2 — Dual-System Practice Relocalization).
 *
 * Runs silently alongside the low-latency Foreground HSMM Anchor (`ScoreAlignmentEngine`):
 *   - Sleeps with zero CPU cost while the pianist is tracking cleanly inside the visible spread
 *     (so normal playing, in-page drill loops, and same-page recapitulations are never disturbed).
 *   - Wakes up when the foreground spread stops matching (e.g., pianist paused and restarted from
 *     Bar 1, jumped back 1–2 pages to rehearse an earlier phrase, or jumped to any section start
 *     hands-free — in both two-hand and single-hand practice!).
 *   - Performs zero-allocation Smith-Waterman local subsequence Viterbi alignment across the
 *     entire score using the already-computed neural/DSP attack emissions (`emitACache`),
 *     enforcing THREE statistical safeguards before requesting a cross-page jump:
 *       1. Multi-note sequential phrase confirmation (4–7 distinct strong notes spanning >= 0.85–1.25s)
 *       2. Top-1 vs Top-2 uniqueness margin (by printed measure number, plus beating every bar on
 *          the currently visible spread — mathematically blocking recapitulation false-returns!)
 *       3. Tiered soft gravity (faster ~1.1–1.5s lock for Bar 1 / previous 1–2 pages / section
 *          starts; stricter ~1.6–2.2s lock for arbitrary distant pages).
 */

import type {
  CompiledBarSpan,
  CompiledScore,
  HandPracticeMode,
  StandLayoutSnapshot,
} from './types';

export interface ShadowRetrievalMatch {
  eventIndex: number;
  timelineIndex: number;
  measureNumber: number;
  mode: HandPracticeMode;
  score: number;
  hits: number;
  estimatedTempo: number;
}

export interface ShadowStepInput {
  timeSec: number;
  isNeural: boolean;
  layout: StandLayoutSnapshot | null;
  inVisiblePage: Uint8Array;
  activeTimeline: number;
  activeMode: HandPracticeMode;
  handMode: HandPracticeMode;
  fgMismatchScore: number;
  fgConfidence: number;
  fgMissAttackStreak: number;
  emitBoth: Float32Array;
  emitRh: Float32Array | null;
  emitLh: Float32Array | null;
}

interface ShadowHandState {
  readonly mode: HandPracticeMode;
  score: Float32Array;
  hits: Int16Array;
  startEvent: Int32Array;
  startCluster: Int32Array;
  startTime: Float32Array;
  lastEnterTime: Float32Array;
  lastPeakEmit: Float32Array;
  nextScore: Float32Array;
  nextHits: Int16Array;
  nextStartEvent: Int32Array;
  nextStartCluster: Int32Array;
  nextStartTime: Float32Array;
  nextLastEnterTime: Float32Array;
  nextLastPeakEmit: Float32Array;
}

/** Minimum inter-onset gap (s) to count as a new acoustic strike cluster vs multi-frame peak tail. */
const STRIKE_CLUSTER_GAP_SEC = 0.055;
/** Post-commit cooldown (s) so a single cross-page jump never double-fires. */
const RETRIEVER_COOLDOWN_SEC = 2.0;

export class ShadowPhraseRetriever {
  private readonly score: CompiledScore;
  private readonly E: number;
  private readonly prevRhImmediate: Int32Array;
  private readonly prevLhImmediate: Int32Array;
  private readonly rhSilentMask: Uint8Array;
  private readonly lhSilentMask: Uint8Array;
  private readonly retryAnchorMask: Uint8Array;
  private readonly rhBarStartMask: Uint8Array;
  private readonly lhBarStartMask: Uint8Array;
  private readonly barByTimeline: Map<number, CompiledBarSpan>;

  private readonly stateBoth: ShadowHandState;
  private readonly stateRh: ShadowHandState | null = null;
  private readonly stateLh: ShadowHandState | null = null;

  private lastClusterTime = -10;
  private clusterCount = 0;
  private lastCommitTime = -10;
  private hasActiveMass = false;

  constructor(
    score: CompiledScore,
    prevRhEvent: Int32Array,
    prevLhEvent: Int32Array,
    rhSilentMask: Uint8Array,
    lhSilentMask: Uint8Array,
    retryAnchorMask: Uint8Array,
    barByTimeline: Map<number, CompiledBarSpan>,
  ) {
    this.score = score;
    this.E = score.events.length;
    this.rhSilentMask = rhSilentMask;
    this.lhSilentMask = lhSilentMask;
    this.retryAnchorMask = retryAnchorMask;
    this.barByTimeline = barByTimeline;

    // Precompute immediate previous active event for RH / LH (handles both gap=1 and multi-bar rests)
    this.prevRhImmediate = new Int32Array(this.E).fill(-1);
    this.prevLhImmediate = new Int32Array(this.E).fill(-1);
    this.rhBarStartMask = new Uint8Array(this.E);
    this.lhBarStartMask = new Uint8Array(this.E);

    let lastRhBar = -1;
    let lastLhBar = -1;
    for (let e = 0; e < this.E; e++) {
      const tl = score.events[e].timelineIndex;
      if (rhSilentMask[e] === 0) {
        if (e >= 1 && rhSilentMask[e - 1] === 0) this.prevRhImmediate[e] = e - 1;
        else this.prevRhImmediate[e] = prevRhEvent[e];
        if (tl !== lastRhBar) {
          this.rhBarStartMask[e] = 1;
          lastRhBar = tl;
        }
      }
      if (lhSilentMask[e] === 0) {
        if (e >= 1 && lhSilentMask[e - 1] === 0) this.prevLhImmediate[e] = e - 1;
        else this.prevLhImmediate[e] = prevLhEvent[e];
        if (tl !== lastLhBar) {
          this.lhBarStartMask[e] = 1;
          lastLhBar = tl;
        }
      }
    }

    this.stateBoth = this.createState('both');
    if (score.hasTwoHands) {
      this.stateRh = this.createState('rh');
      this.stateLh = this.createState('lh');
    }
  }

  private createState(mode: HandPracticeMode): ShadowHandState {
    return {
      mode,
      score: new Float32Array(this.E),
      hits: new Int16Array(this.E),
      startEvent: new Int32Array(this.E).fill(-1),
      startCluster: new Int32Array(this.E),
      startTime: new Float32Array(this.E),
      lastEnterTime: new Float32Array(this.E).fill(-10),
      lastPeakEmit: new Float32Array(this.E).fill(-10),
      nextScore: new Float32Array(this.E),
      nextHits: new Int16Array(this.E),
      nextStartEvent: new Int32Array(this.E).fill(-1),
      nextStartCluster: new Int32Array(this.E),
      nextStartTime: new Float32Array(this.E),
      nextLastEnterTime: new Float32Array(this.E).fill(-10),
      nextLastPeakEmit: new Float32Array(this.E).fill(-10),
    };
  }

  reset(keepCooldown = false): void {
    if (!this.hasActiveMass) {
      if (!keepCooldown) this.lastCommitTime = -10;
      return;
    }
    for (const st of this.allStates()) {
      st.score.fill(0);
      st.hits.fill(0);
      st.startEvent.fill(-1);
      st.lastEnterTime.fill(-10);
      st.lastPeakEmit.fill(-10);
    }
    this.hasActiveMass = false;
    this.lastClusterTime = -10;
    this.clusterCount = 0;
    if (!keepCooldown) this.lastCommitTime = -10;
  }

  private allStates(): ShadowHandState[] {
    const out: ShadowHandState[] = [this.stateBoth];
    if (this.stateRh) out.push(this.stateRh);
    if (this.stateLh) out.push(this.stateLh);
    return out;
  }

  private groupForRow(layout: StandLayoutSnapshot, rowIndex: number): number {
    if (layout.groupCount <= 0) return 0;
    const g = Math.floor(rowIndex / Math.max(1, layout.systemsPerGroup));
    return Math.max(0, Math.min(layout.groupCount - 1, g));
  }

  private advanceHandDP(
    st: ShadowHandState,
    emitA: Float32Array,
    t: number,
    isNewCluster: boolean,
    isNeural: boolean,
  ): void {
    const E = this.E;
    const events = this.score.events;
    const mode = st.mode;
    const silentMask = mode === 'rh' ? this.rhSilentMask : mode === 'lh' ? this.lhSilentMask : null;
    const prevHand =
      mode === 'rh' ? this.prevRhImmediate : mode === 'lh' ? this.prevLhImmediate : null;
    const handBarStart =
      mode === 'rh' ? this.rhBarStartMask : mode === 'lh' ? this.lhBarStartMask : null;

    const nullBase = isNeural ? 1.05 : 0.6;
    const strongHitThresh = isNeural ? 1.5 : 0.88;
    const s = st.score;
    const h = st.hits;
    const se = st.startEvent;
    const scIdx = st.startCluster;
    const stT = st.startTime;
    const le = st.lastEnterTime;
    const lp = st.lastPeakEmit;

    const ns = st.nextScore;
    const nh = st.nextHits;
    const nse = st.nextStartEvent;
    const nscIdx = st.nextStartCluster;
    const nstT = st.nextStartTime;
    const nle = st.nextLastEnterTime;
    const nlp = st.nextLastPeakEmit;

    for (let e = 0; e < E; e++) {
      if (silentMask && silentMask[e] === 1) {
        ns[e] = 0;
        nh[e] = 0;
        nse[e] = -1;
        nscIdx[e] = 0;
        nle[e] = -10;
        nlp[e] = -10;
        continue;
      }

      const raw = emitA[e];
      const delta = Math.max(-2.2, Math.min(3.4, raw - nullBase));
      const isStrong = raw >= strongHitThresh;

      // Candidate 1: Stay on e (refine burst peak within 85 ms, or decay stale hypothesis on new strike)
      let bestScore = 0;
      let bestHits = 0;
      let bestStartEv = -1;
      let bestStartCluster = this.clusterCount;
      let bestStartTime = 0;
      let bestEnterTime = -10;
      let bestPeak = -10;

      const curS = s[e];
      if (curS > 0) {
        const age = t - le[e];
        if (age < 0.085) {
          // Same strike burst: upgrade score if this frame has a higher onset peak, never double-count hits
          const prevPeak = lp[e];
          if (raw > prevPeak) {
            const prevDelta = Math.max(-2.2, Math.min(3.4, prevPeak - nullBase));
            const upgraded = curS + (delta - prevDelta);
            if (upgraded > 0) {
              bestScore = upgraded;
              bestHits = h[e] + (prevPeak < strongHitThresh && isStrong ? 1 : 0);
              bestStartEv = se[e];
              bestStartCluster = scIdx[e];
              bestStartTime = stT[e];
              bestEnterTime = le[e];
              bestPeak = raw;
            }
          } else {
            bestScore = curS;
            bestHits = h[e];
            bestStartEv = se[e];
            bestStartCluster = scIdx[e];
            bestStartTime = stT[e];
            bestEnterTime = le[e];
            bestPeak = prevPeak;
          }
        } else if (age <= 4.5) {
          // Stale hypothesis: if a genuinely new strike arrived elsewhere, decay it steadily
          const decay = isNewCluster ? (isStrong ? 0.3 : 1.15) : 0;
          const decayed = curS - decay;
          if (decayed > 0) {
            bestScore = decayed;
            bestHits = h[e];
            bestStartEv = se[e];
            bestStartCluster = scIdx[e];
            bestStartTime = stT[e];
            bestEnterTime = le[e];
            bestPeak = lp[e];
          }
        }
      }

      // Candidate 2: Sequential forward transition p -> e (immediate step + soft 1-note skip)
      const p1 = prevHand ? prevHand[e] : e - 1;
      const p2 = p1 >= 0 ? (prevHand ? prevHand[p1] : p1 - 1) : -1;

      const tryPred = (p: number, skipPen: number) => {
        if (p < 0 || s[p] <= 0) return;
        if (skipPen < 0 && events[e].timelineIndex - events[p].timelineIndex > 2) return;
        const dtAudio = t - le[p];
        const dtScore = Math.max(0.03, events[e].scoreTime - events[p].scoreTime);
        const minDt = dtScore < 0.09 ? 0.02 : 0.048;
        const maxDt = Math.max(3.2, dtScore * 4.8);
        if (dtAudio < minDt || dtAudio > maxDt) return;

        const cand = s[p] + delta + skipPen;
        if (cand > bestScore) {
          bestScore = cand;
          bestHits = h[p] + (isStrong ? 1 : 0);
          bestStartEv = se[p];
          bestStartCluster = scIdx[p];
          bestStartTime = stT[p];
          bestEnterTime = t;
          bestPeak = raw;
        }
      };

      if (p1 >= 0) tryPred(p1, 0);
      if (p2 >= 0) tryPred(p2, -1.35);

      // Candidate 3: Fresh phrase entry (Smith-Waterman local alignment zero floor)
      if (delta > 0.25) {
        const baseAnchor = this.retryAnchorMask[e];
        const isBarAnchor = baseAnchor === 1 || (handBarStart !== null && handBarStart[e] === 1);
        const entryPen = isBarAnchor ? 0 : baseAnchor === 2 ? 0.55 : 1.25;
        const fresh = delta - entryPen;
        if (fresh > bestScore) {
          bestScore = fresh;
          bestHits = isStrong ? 1 : 0;
          bestStartEv = e;
          bestStartCluster = this.clusterCount;
          bestStartTime = t;
          bestEnterTime = t;
          bestPeak = raw;
        }
      }

      ns[e] = bestScore;
      nh[e] = bestHits;
      nse[e] = bestStartEv;
      nscIdx[e] = bestStartCluster;
      nstT[e] = bestStartTime;
      nle[e] = bestEnterTime;
      nlp[e] = bestPeak;
    }

    // Swap double buffers in-place
    st.score = ns;
    st.hits = nh;
    st.startEvent = nse;
    st.startCluster = nscIdx;
    st.startTime = nstT;
    st.lastEnterTime = nle;
    st.lastPeakEmit = nlp;
    st.nextScore = s;
    st.nextHits = h;
    st.nextStartEvent = se;
    st.nextStartCluster = scIdx;
    st.nextStartTime = stT;
    st.nextLastEnterTime = le;
    st.nextLastPeakEmit = lp;
  }

  /**
   * Feed one acoustic attack peak when the foreground tracker may be off-page.
   * Returns a verified `ShadowRetrievalMatch` ONLY when all multi-note sequential,
   * uniqueness-margin, and soft-gravity checks pass; otherwise returns `null`.
   */
  stepAttack(input: ShadowStepInput): ShadowRetrievalMatch | null {
    const {
      timeSec: t,
      isNeural,
      layout,
      inVisiblePage,
      activeTimeline,
      handMode,
      fgMismatchScore,
      fgConfidence,
      fgMissAttackStreak,
      emitBoth,
      emitRh,
      emitLh,
    } = input;

    if (this.E === 0 || !layout || layout.groupCount <= 1) return null;
    if (t - this.lastCommitTime < RETRIEVER_COOLDOWN_SEC) return null;

    const isNewCluster = t - this.lastClusterTime >= STRIKE_CLUSTER_GAP_SEC;
    if (isNewCluster) {
      this.lastClusterTime = t;
      this.clusterCount++;
    }

    const runStates: { st: ShadowHandState; emit: Float32Array }[] = [];
    if (handMode === 'both') {
      runStates.push({ st: this.stateBoth, emit: emitBoth });
      if (this.stateRh && emitRh) runStates.push({ st: this.stateRh, emit: emitRh });
      if (this.stateLh && emitLh) runStates.push({ st: this.stateLh, emit: emitLh });
    } else if (handMode === 'rh' && this.stateRh && emitRh) {
      runStates.push({ st: this.stateRh, emit: emitRh });
    } else if (handMode === 'lh' && this.stateLh && emitLh) {
      runStates.push({ st: this.stateLh, emit: emitLh });
    } else {
      runStates.push({ st: this.stateBoth, emit: emitBoth });
    }

    for (const item of runStates) {
      this.advanceHandDP(item.st, item.emit, t, isNewCluster, isNeural);
    }
    this.hasActiveMass = true;

    // Tempo-invariant foreground distress gate: NEVER hijack a calmly-tracking foreground
    // (including slow rubato chords in Clair de Lune or freshly-locked in-page retries)!
    const fgDistressed = fgMismatchScore >= 0.3 || fgConfidence < 0.55 || fgMissAttackStreak >= 4;
    if (!fgDistressed) return null;

    const events = this.score.events;
    const minVisGroup = Math.min(layout.first, layout.second);

    // 1. Find best visible-page score across active hands AND best `both` score anywhere
    //    (prevents single-hand shadow tracks from hijacking two-handed passages like Clair de Lune!)
    let bestVisibleScore = 0;
    let bestBothAnywhere = 0;
    const bothSc = this.stateBoth.score;
    const bothLe = this.stateBoth.lastEnterTime;
    for (let e = 0; e < this.E; e++) {
      if (t - bothLe[e] <= 0.45 && bothSc[e] > bestBothAnywhere) bestBothAnywhere = bothSc[e];
    }
    for (const { st } of runStates) {
      const sc = st.score;
      const le = st.lastEnterTime;
      for (let e = 0; e < this.E; e++) {
        if (inVisiblePage[e] === 1 && t - le[e] <= 0.65 && sc[e] > bestVisibleScore) {
          bestVisibleScore = sc[e];
        }
      }
    }

    // 2. Find the top off-page phrase candidate across hands (single-hand candidates require
    //    genuine foreground loss AND clear superiority over `both` everywhere!)
    let bestState: ShadowHandState | null = null;
    let bestE = -1;
    let bestRawScore = 0;
    let bestWeightedScore = 0;
    const singleHandAllowed =
      handMode !== 'both' || fgMismatchScore >= 0.35 || fgMissAttackStreak >= 5;

    for (const { st } of runStates) {
      const isAutoSingle = handMode === 'both' && st.mode !== 'both';
      if (isAutoSingle && !singleHandAllowed) continue;
      const sc = st.score;
      const hi = st.hits;
      const se = st.startEvent;
      const le = st.lastEnterTime;
      const modeBonus = st.mode === 'both' ? 1.2 : 0;

      for (let e = 0; e < this.E; e++) {
        if (inVisiblePage[e] === 1) continue;
        const val = sc[e];
        if (val <= 5.0 || hi[e] < 4 || se[e] < 0) continue;
        // Must be actively matched on a recent strike (not a decaying ghost)
        if (t - le[e] > 0.4) continue;
        // Never let an auto single-hand track steal a two-hand passage where `both` is matching!
        if (isAutoSingle && val < bestBothAnywhere + 2.4) continue;
        const weighted = val + modeBonus;
        if (weighted > bestWeightedScore) {
          bestWeightedScore = weighted;
          bestRawScore = val;
          bestState = st;
          bestE = e;
        }
      }
    }

    if (!bestState || bestE < 0) return null;

    const bestEv = events[bestE];
    const startEv = events[bestState.startEvent[bestE]];
    if (!bestEv || !startEv) return null;

    // Never interfere with a normal 1-bar page boundary crossing handled by Foreground
    if (Math.abs(bestEv.timelineIndex - activeTimeline) <= 1) return null;

    const bestHits = bestState.hits[bestE];
    const strikesPlayed = Math.max(1, this.clusterCount - bestState.startCluster[bestE] + 1);
    const phrasePrecision = bestHits / strikesPlayed;
    // Reject cherry-picked random in-key noodling where most played strikes didn't match the phrase!
    if (phrasePrecision < 0.62) return null;

    const phraseAudioDur = t - bestState.startTime[bestE];
    const phraseScoreDur = bestEv.scoreTime - startEv.scoreTime;
    const barsSpanned = Math.max(0, bestEv.timelineIndex - startEv.timelineIndex);

    // Tempo & duration plausibility check
    if (phraseAudioDur < 0.7 || phraseScoreDur < 0.3) return null;
    const impliedTempo = phraseScoreDur / Math.max(0.25, phraseAudioDur);
    if (impliedTempo < 0.22 || impliedTempo > 2.45) return null;

    // 3. Top-1 vs Top-2 uniqueness check (separated by > 4 PRINTED measures so unfolded repeat
    //    passes of the same printed bars do not cancel each other out!)
    let secondBestOtherMeasureScore = 0;
    let secondBestOtherE = -1;
    const bestMeasure = bestEv.measureNumber;
    const sc = bestState.score;
    const le = bestState.lastEnterTime;
    for (let e = 0; e < this.E; e++) {
      const val = sc[e];
      if (val <= secondBestOtherMeasureScore) continue;
      if (t - le[e] > 0.65) continue;
      if (Math.abs(events[e].measureNumber - bestMeasure) <= 4) continue;
      secondBestOtherMeasureScore = val;
      secondBestOtherE = e;
    }

    // 4. Classify candidate tier (Soft Gravity: Bar 1 / prev 1–2 spreads / section start vs distant arbitrary page)
    const targetGroup = this.groupForRow(layout, bestEv.rowIndex);
    const startBarSpan = this.barByTimeline.get(startEv.timelineIndex);
    const isPieceOpening = startEv.measureNumber <= 2;
    const isBack1To2Spreads = targetGroup < minVisGroup && targetGroup >= minVisGroup - 4;
    const isSectionStart =
      startBarSpan !== undefined &&
      startBarSpan.timelineIndex === startBarSpan.sectionStartBarIndex;
    const isNearPracticeTarget = isPieceOpening || isBack1To2Spreads || isSectionStart;

    const minScore = isNeural
      ? isNearPracticeTarget
        ? 8.2
        : 11.2
      : isNearPracticeTarget
        ? 6.8
        : 9.4;
    const minDur = isNearPracticeTarget ? 0.85 : 1.25;
    const isAutoSingleWinner = handMode === 'both' && bestState.mode !== 'both';
    const minHitsFast = (isNearPracticeTarget ? 5 : 6) + (isAutoSingleWinner ? 1 : 0);
    const minHitsSlow = (isNearPracticeTarget ? 4 : 5) + (isAutoSingleWinner ? 1 : 0);
    const hitsOk =
      bestHits >= minHitsFast ||
      (bestHits >= minHitsSlow &&
        barsSpanned >= 1 &&
        phraseAudioDur >= (isNearPracticeTarget ? 1.1 : 1.55));
    const minVisGap = isNeural
      ? isNearPracticeTarget
        ? 3.2
        : 4.5
      : isNearPracticeTarget
        ? 2.4
        : 3.4;
    const minTop2Margin = isNeural
      ? isNearPracticeTarget
        ? 3.0
        : 4.2
      : isNearPracticeTarget
        ? 2.2
        : 3.2;

    if (!hitsOk || bestRawScore < minScore || phraseAudioDur < minDur) return null;
    if (bestRawScore - bestVisibleScore < minVisGap) return null;

    let chosenE = bestE;
    const top2Margin = bestRawScore - secondBestOtherMeasureScore;
    if (top2Margin < minTop2Margin) {
      // Truly note-for-note identical long A-section return (e.g., Satie Bar 1–16 vs Bar 40–55):
      // after >= 8 hits and >= 3.0s with an identical runner-up, break tie in favor of Bar 1 or
      // the nearest earlier occurrence rather than stalling indefinitely!
      const isLongIdenticalTie =
        bestHits >= 8 &&
        phraseAudioDur >= 3.0 &&
        secondBestOtherE >= 0 &&
        bestRawScore >= minScore + 5.0;
      if (!isLongIdenticalTie) return null;

      const candA = events[bestE];
      const candB = events[secondBestOtherE];
      const rankOf = (ev: typeof candA): number => {
        const g = this.groupForRow(layout, ev.rowIndex);
        if (ev.measureNumber <= 6) return 3;
        if (g < minVisGroup && g >= minVisGroup - 4) return 2;
        if (g < minVisGroup) return 1;
        return 0;
      };
      if (rankOf(candB) > rankOf(candA) && inVisiblePage[secondBestOtherE] === 0) {
        chosenE = secondBestOtherE;
      }
    }

    // 5. Disambiguate repeat pass (`pass = 0` vs `pass = 1`) for the chosen printed measure:
    //    - Restarting from Bar 1..2 -> always pick `pass = 0`
    //    - Jumping back from Development into Exposition -> prefer the pass closest to `activeTimeline`
    const chosenEv = events[chosenE];
    const chosenStartEv = events[bestState.startEvent[chosenE]] ?? startEv;
    let finalE = chosenE;
    let bestPassRank = Infinity;
    for (let e = 0; e < this.E; e++) {
      if (events[e].measureNumber !== chosenEv.measureNumber) continue;
      if (sc[e] < sc[chosenE] - 0.6) continue;
      const dist =
        chosenStartEv.measureNumber <= 2
          ? events[e].pass * 10000 + events[e].timelineIndex
          : Math.abs(events[e].timelineIndex - activeTimeline);
      if (dist < bestPassRank) {
        bestPassRank = dist;
        finalE = e;
      }
    }

    const finalEv = events[finalE];
    this.lastCommitTime = t;
    this.reset(true);

    return {
      eventIndex: finalE,
      timelineIndex: finalEv.timelineIndex,
      measureNumber: finalEv.measureNumber,
      mode: bestState.mode,
      score: bestRawScore,
      hits: bestHits,
      estimatedTempo: Math.max(0.35, Math.min(1.9, impliedTempo)),
    };
  }
}
