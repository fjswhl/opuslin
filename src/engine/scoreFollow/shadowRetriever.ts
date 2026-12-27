/**
 * Background Shadow Phrase Retriever (V2.0 — Inverted-Index Accelerated Dual-System Relocalization).
 *
 * Runs silently alongside the low-latency Foreground HSMM Anchor (`ScoreAlignmentEngine`):
 *   - Sleeps with zero CPU cost while the pianist is tracking cleanly inside the visible spread
 *     (so normal playing, in-page drill loops, and same-page recapitulations are never disturbed).
 *   - Wakes up when the foreground spread stops matching (e.g., pianist paused and restarted from
 *     Bar 1, jumped back 1–2 pages to rehearse an earlier phrase, or jumped to any section start
 *     hands-free — in both two-hand and single-hand practice!).
 *   - Uses a compact CSR 88-key & 12-pitch-class onset inverted index + sparse active-frontier
 *     Smith-Waterman local subsequence Viterbi DP so large 200-bar virtuoso sonatas (3,000+ events)
 *     only score and update active candidates + onset-matched anchor events while staying
 *     mathematically equivalent to dense local alignment!
 *   - Enforces THREE statistical safeguards before requesting a cross-page jump:
 *       1. Multi-note sequential phrase confirmation (4–7 distinct strong notes spanning >= 0.85–1.25s)
 *       2. Top-1 vs Top-2 uniqueness margin (by printed measure number, plus beating every bar on
 *          the currently visible spread — mathematically blocking recapitulation false-returns!)
 *       3. Tiered soft gravity (faster ~1.1–1.5s lock for Bar 1 / previous 1–2 pages / section
 *          starts; stricter ~1.6–2.2s lock for arbitrary distant pages).
 */

import type {
  AcousticObservation,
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
  /** Optional sparse candidate list returned by `collectAttackCandidates` (when accelerated). */
  candidateEvents?: Int32Array | null;
  candidateCount?: number;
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
  activeEvents: Int32Array;
  activeCount: number;
  nextActiveEvents: Int32Array;
  nextActiveCount: number;
  candStamp: Int32Array;
  candStampVal: number;
}

const MIN_MIDI = 21;
const NUM_KEYS = 88;
/** Minimum inter-onset gap (s) to count as a new acoustic strike cluster vs multi-frame peak tail. */
const STRIKE_CLUSTER_GAP_SEC = 0.055;
/** Post-commit cooldown (s) so a single cross-page jump never double-fires. */
const RETRIEVER_COOLDOWN_SEC = 2.0;
/** Threshold above which inverted-index sparse acceleration activates (keeps tiny scores ultra-simple). */
const SPARSE_INDEX_MIN_EVENTS = 256;

export class ShadowPhraseRetriever {
  private readonly score: CompiledScore;
  private readonly E: number;
  private readonly prevRhImmediate: Int32Array;
  private readonly prevLhImmediate: Int32Array;
  private readonly nextRhImmediate: Int32Array;
  private readonly nextLhImmediate: Int32Array;
  private readonly rhSilentMask: Uint8Array;
  private readonly lhSilentMask: Uint8Array;
  private readonly retryAnchorMask: Uint8Array;
  private readonly rhBarStartMask: Uint8Array;
  private readonly lhBarStartMask: Uint8Array;
  private readonly barByTimeline: Map<number, CompiledBarSpan>;

  // Compact CSR inverted index: 88 MIDI onset keys -> event indices (zero-alloc query)
  private readonly keyOff = new Int32Array(NUM_KEYS + 1);
  private readonly keyEvents: Int32Array;
  // Compact CSR inverted index: 12 pitch classes -> event indices (for DSP octave fallback)
  private readonly pcOff = new Int32Array(13);
  private readonly pcEvents: Int32Array;

  // Shared zero-allocation candidate gather scratch buffer
  private readonly gatherBuf: Int32Array;
  private readonly gatherStamp: Int32Array;
  private gatherStampVal = 0;

  private readonly stateBoth: ShadowHandState;
  private readonly stateRh: ShadowHandState | null = null;
  private readonly stateLh: ShadowHandState | null = null;

  private lastClusterTime = -10;
  private clusterCount = 0;
  private lastCommitTime = -10;
  private hasActiveMass = false;
  private lastStepEvaluatedCells = 0;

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

    // Precompute immediate previous & next active event for RH / LH (handles gap=1 and multi-bar rests)
    this.prevRhImmediate = new Int32Array(this.E).fill(-1);
    this.prevLhImmediate = new Int32Array(this.E).fill(-1);
    this.nextRhImmediate = new Int32Array(this.E).fill(-1);
    this.nextLhImmediate = new Int32Array(this.E).fill(-1);
    this.rhBarStartMask = new Uint8Array(this.E);
    this.lhBarStartMask = new Uint8Array(this.E);

    let lastRhBar = -1;
    let lastLhBar = -1;
    for (let e = 0; e < this.E; e++) {
      const tl = score.events[e].timelineIndex;
      if (rhSilentMask[e] === 0) {
        const p = e >= 1 && rhSilentMask[e - 1] === 0 ? e - 1 : prevRhEvent[e];
        this.prevRhImmediate[e] = p;
        if (p >= 0) this.nextRhImmediate[p] = e;
        if (tl !== lastRhBar) {
          this.rhBarStartMask[e] = 1;
          lastRhBar = tl;
        }
      }
      if (lhSilentMask[e] === 0) {
        const p = e >= 1 && lhSilentMask[e - 1] === 0 ? e - 1 : prevLhEvent[e];
        this.prevLhImmediate[e] = p;
        if (p >= 0) this.nextLhImmediate[p] = e;
        if (tl !== lastLhBar) {
          this.lhBarStartMask[e] = 1;
          lastLhBar = tl;
        }
      }
    }

    // Build CSR inverted indices over onset pitches (88 keys + 12 pitch classes)
    const keyCounts = new Int32Array(NUM_KEYS);
    const pcCounts = new Int32Array(12);
    let totalKeyRefs = 0;
    let totalPcRefs = 0;
    for (let e = 0; e < this.E; e++) {
      const ev = score.events[e];
      const onset = ev.onsetPitches;
      let pcMask = 0;
      for (let i = 0; i < onset.length; i++) {
        const k = onset[i] - MIN_MIDI;
        if (k >= 0 && k < NUM_KEYS) {
          keyCounts[k]++;
          totalKeyRefs++;
        }
        pcMask |= 1 << (onset[i] % 12);
      }
      const orn = ev.ornamentPitches;
      if (orn) {
        for (let i = 0; i < orn.length; i++) {
          const op: number = orn[i];
          if (!onset.includes(op)) {
            const k = op - MIN_MIDI;
            if (k >= 0 && k < NUM_KEYS) {
              keyCounts[k]++;
              totalKeyRefs++;
            }
            pcMask |= 1 << (op % 12);
          }
        }
      }
      for (let pc = 0; pc < 12; pc++) {
        if ((pcMask & (1 << pc)) !== 0) {
          pcCounts[pc]++;
          totalPcRefs++;
        }
      }
    }
    for (let k = 0; k < NUM_KEYS; k++) this.keyOff[k + 1] = this.keyOff[k] + keyCounts[k];
    for (let pc = 0; pc < 12; pc++) this.pcOff[pc + 1] = this.pcOff[pc] + pcCounts[pc];

    this.keyEvents = new Int32Array(totalKeyRefs);
    this.pcEvents = new Int32Array(totalPcRefs);
    const keyCursor = new Int32Array(NUM_KEYS);
    const pcCursor = new Int32Array(12);
    for (let e = 0; e < this.E; e++) {
      const ev = score.events[e];
      const onset = ev.onsetPitches;
      let pcMask = 0;
      for (let i = 0; i < onset.length; i++) {
        const k = onset[i] - MIN_MIDI;
        if (k >= 0 && k < NUM_KEYS) {
          this.keyEvents[this.keyOff[k] + keyCursor[k]++] = e;
        }
        pcMask |= 1 << (onset[i] % 12);
      }
      const orn = ev.ornamentPitches;
      if (orn) {
        for (let i = 0; i < orn.length; i++) {
          const op: number = orn[i];
          if (!onset.includes(op)) {
            const k = op - MIN_MIDI;
            if (k >= 0 && k < NUM_KEYS) {
              this.keyEvents[this.keyOff[k] + keyCursor[k]++] = e;
            }
            pcMask |= 1 << (op % 12);
          }
        }
      }
      for (let pc = 0; pc < 12; pc++) {
        if ((pcMask & (1 << pc)) !== 0) {
          this.pcEvents[this.pcOff[pc] + pcCursor[pc]++] = e;
        }
      }
    }

    this.gatherBuf = new Int32Array(this.E);
    this.gatherStamp = new Int32Array(this.E);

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
      activeEvents: new Int32Array(this.E),
      activeCount: 0,
      nextActiveEvents: new Int32Array(this.E),
      nextActiveCount: 0,
      candStamp: new Int32Array(this.E),
      candStampVal: 0,
    };
  }

  getLastStepEvaluatedCells(): number {
    return this.lastStepEvaluatedCells;
  }

  reset(keepCooldown = false): void {
    if (!this.hasActiveMass) {
      if (!keepCooldown) this.lastCommitTime = -10;
      return;
    }
    for (const st of this.allStates()) {
      for (let i = 0; i < st.activeCount; i++) {
        const e = st.activeEvents[i];
        st.score[e] = 0;
        st.hits[e] = 0;
        st.startEvent[e] = -1;
        st.lastEnterTime[e] = -10;
        st.lastPeakEmit[e] = -10;
      }
      st.activeCount = 0;
      st.nextActiveCount = 0;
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

  /**
   * Collect the exact deduplicated set of score events that can either advance an existing
   * active shadow phrase hypothesis OR open a fresh phrase entry on `obs`.
   *
   * Returns `null` for small scores (`E < SPARSE_INDEX_MIN_EVENTS`) or dense fallback, signaling
   * callers to scan `0..E-1`; otherwise returns `{ events, count }` with strictly `count <= E`
   * (typically 5–15% of `E` on 2,000–4,000 event sonatas!).
   */
  collectAttackCandidates(
    obs: AcousticObservation,
    isNeural: boolean,
    handMode: HandPracticeMode,
  ): { events: Int32Array; count: number } | null {
    if (this.E < SPARSE_INDEX_MIN_EVENTS) return null;

    this.gatherStampVal++;
    if (this.gatherStampVal >= 0x7ffffff0) {
      this.gatherStamp.fill(0);
      this.gatherStampVal = 1;
    }
    const stamp = this.gatherStampVal;
    const gStamp = this.gatherStamp;
    const out = this.gatherBuf;
    let count = 0;
    const E = this.E;

    const addEv = (e: number) => {
      if (e >= 0 && e < E && gStamp[e] !== stamp) {
        gStamp[e] = stamp;
        out[count++] = e;
      }
    };

    // 1. Existing active DP frontier + immediate 1..2 step successors for all active hand states
    const states: ShadowHandState[] = [];
    if (handMode === 'both') {
      states.push(this.stateBoth);
      if (this.stateRh) states.push(this.stateRh);
      if (this.stateLh) states.push(this.stateLh);
    } else if (handMode === 'rh' && this.stateRh) {
      states.push(this.stateRh);
    } else if (handMode === 'lh' && this.stateLh) {
      states.push(this.stateLh);
    } else {
      states.push(this.stateBoth);
    }

    for (let si = 0; si < states.length; si++) {
      const st = states[si];
      const nextHand =
        st.mode === 'rh' ? this.nextRhImmediate : st.mode === 'lh' ? this.nextLhImmediate : null;
      const act = st.activeEvents;
      const actCnt = st.activeCount;
      for (let i = 0; i < actCnt; i++) {
        const e = act[i];
        addEv(e);
        if (nextHand) {
          const n1 = nextHand[e];
          if (n1 >= 0) {
            addEv(n1);
            const n2 = nextHand[n1];
            if (n2 >= 0) addEv(n2);
          }
        } else {
          if (e + 1 < E) addEv(e + 1);
          if (e + 2 < E) addEv(e + 2);
        }
      }
    }

    // 2. Inverted-index anchor lookup from active acoustic onset keys
    if (isNeural) {
      const onset88 = obs.onset88;
      const frame88 = obs.frame88;
      for (let k = 0; k < NUM_KEYS; k++) {
        // Any key with onset >= 0.14 (or strong frame >= 0.45) can contribute positive `delta`
        if (onset88[k] >= 0.14 || frame88[k] >= 0.45) {
          const s0 = this.keyOff[k];
          const s1 = this.keyOff[k + 1];
          for (let j = s0; j < s1; j++) addEv(this.keyEvents[j]);
        }
      }
    } else {
      // DSP mode has octave harmonic borrowing (+12/-12), so query top active pitch classes
      const onset88 = obs.onset88;
      const frame88 = obs.frame88;
      const chroma12 = obs.chroma12;
      for (let pc = 0; pc < 12; pc++) {
        if (chroma12[pc] >= 0.28) {
          const s0 = this.pcOff[pc];
          const s1 = this.pcOff[pc + 1];
          for (let j = s0; j < s1; j++) addEv(this.pcEvents[j]);
        }
      }
      for (let k = 0; k < NUM_KEYS; k++) {
        if (onset88[k] >= 0.16 || frame88[k] >= 0.32) {
          const s0 = this.keyOff[k];
          const s1 = this.keyOff[k + 1];
          for (let j = s0; j < s1; j++) addEv(this.keyEvents[j]);
        }
      }
    }

    // If over 65% of the score is triggered (e.g. giant dense cluster), dense scan is simpler
    if (count > (E * 13) >> 4) return null;
    return { events: out, count };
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
    candidateEvents?: Int32Array | null,
    candidateCount = 0,
  ): number {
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

    const prevAct = st.activeEvents;
    const prevActCnt = st.activeCount;
    const nextAct = st.nextActiveEvents;
    let nextActCnt = 0;

    const useSparse = candidateEvents !== null && candidateEvents !== undefined;
    const iterLen = useSparse ? candidateCount : E;

    if (useSparse) {
      st.candStampVal++;
      if (st.candStampVal >= 0x7ffffff0) {
        st.candStamp.fill(0);
        st.candStampVal = 1;
      }
    }
    const cStamp = st.candStampVal;
    const candStamp = st.candStamp;

    for (let idx = 0; idx < iterLen; idx++) {
      const e = useSparse ? candidateEvents![idx] : idx;
      if (useSparse) candStamp[e] = cStamp;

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

      if (bestScore > 0) {
        nextAct[nextActCnt++] = e;
      }
    }

    // Clear stale entries in old buffer `s` (over previous active set only -> O(|active|)!)
    for (let i = 0; i < prevActCnt; i++) {
      const e = prevAct[i];
      s[e] = 0;
      h[e] = 0;
      se[e] = -1;
      le[e] = -10;
      lp[e] = -10;
      if (useSparse && candStamp[e] !== cStamp) {
        ns[e] = 0;
        nh[e] = 0;
        nse[e] = -1;
        nle[e] = -10;
        nlp[e] = -10;
      }
    }

    // Swap double buffers & active-event lists in-place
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
    st.activeEvents = nextAct;
    st.activeCount = nextActCnt;
    st.nextActiveEvents = prevAct;
    st.nextActiveCount = 0;

    return iterLen;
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
      candidateEvents,
      candidateCount = 0,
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

    let cells = 0;
    for (const item of runStates) {
      cells += this.advanceHandDP(
        item.st,
        item.emit,
        t,
        isNewCluster,
        isNeural,
        candidateEvents,
        candidateCount,
      );
    }
    this.lastStepEvaluatedCells = cells;
    this.hasActiveMass = true;

    // Tempo-invariant foreground distress gate: NEVER hijack a calmly-tracking foreground
    // (including slow rubato chords in Clair de Lune or freshly-locked in-page retries)!
    const fgDistressed = fgMismatchScore >= 0.3 || fgConfidence < 0.55 || fgMissAttackStreak >= 4;
    if (!fgDistressed) return null;

    const events = this.score.events;
    const minVisGroup = Math.min(layout.first, layout.second);

    // 1. Find best visible-page score across active hands AND best `both` score anywhere
    //    (scans ONLY active non-zero frontier events -> O(|active|)!)
    let bestVisibleScore = 0;
    let bestBothAnywhere = 0;
    const bothSc = this.stateBoth.score;
    const bothLe = this.stateBoth.lastEnterTime;
    const bothAct = this.stateBoth.activeEvents;
    const bothActCnt = this.stateBoth.activeCount;
    for (let i = 0; i < bothActCnt; i++) {
      const e = bothAct[i];
      if (t - bothLe[e] <= 0.45 && bothSc[e] > bestBothAnywhere) bestBothAnywhere = bothSc[e];
    }
    for (const { st } of runStates) {
      const sc = st.score;
      const le = st.lastEnterTime;
      const act = st.activeEvents;
      const actCnt = st.activeCount;
      for (let i = 0; i < actCnt; i++) {
        const e = act[i];
        if (inVisiblePage[e] === 1 && t - le[e] <= 0.65 && sc[e] > bestVisibleScore) {
          bestVisibleScore = sc[e];
        }
      }
    }

    // 2. Find the top off-page phrase candidate across hands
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
      const act = st.activeEvents;
      const actCnt = st.activeCount;
      const modeBonus = st.mode === 'both' ? 1.2 : 0;

      for (let i = 0; i < actCnt; i++) {
        const e = act[i];
        if (inVisiblePage[e] === 1) continue;
        const val = sc[e];
        if (val <= 5.0 || hi[e] < 4 || se[e] < 0) continue;
        // Must be actively matched on a recent strike (not a decaying ghost)
        if (t - le[e] > 0.4) continue;
        // Never let an auto single-hand track steal a two-hand passage where `both` is matching!
        if (isAutoSingle && val < bestBothAnywhere + 2.4) continue;
        const weighted = val + modeBonus;
        if (weighted > bestWeightedScore || (weighted === bestWeightedScore && e < bestE)) {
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

    // 3. Top-1 vs Top-2 uniqueness check (separated by > 4 PRINTED measures)
    let secondBestOtherMeasureScore = 0;
    let secondBestOtherE = -1;
    const bestMeasure = bestEv.measureNumber;
    const sc = bestState.score;
    const le = bestState.lastEnterTime;
    const bestAct = bestState.activeEvents;
    const bestActCnt = bestState.activeCount;
    for (let i = 0; i < bestActCnt; i++) {
      const e = bestAct[i];
      const val = sc[e];
      if (val < secondBestOtherMeasureScore) continue;
      if (t - le[e] > 0.65) continue;
      if (Math.abs(events[e].measureNumber - bestMeasure) <= 4) continue;
      if (
        val > secondBestOtherMeasureScore ||
        (val === secondBestOtherMeasureScore && e < secondBestOtherE)
      ) {
        secondBestOtherMeasureScore = val;
        secondBestOtherE = e;
      }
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

    // 5. Disambiguate repeat pass (`pass = 0` vs `pass = 1`) for the chosen printed measure
    const chosenEv = events[chosenE];
    const chosenStartEv = events[bestState.startEvent[chosenE]] ?? startEv;
    let finalE = chosenE;
    let bestPassRank = Infinity;
    for (let i = 0; i < bestActCnt; i++) {
      const e = bestAct[i];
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
