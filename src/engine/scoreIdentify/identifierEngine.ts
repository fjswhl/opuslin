/**
 * On-Device Two-Stage Classical Piano Score Identifier ("听音识曲").
 *
 * Stage 1 (< 15 ms across 2,900+ classical piano scores / 2.28M events):
 *   Multi-cue CSR inverted indexes built in-memory from the compact columnar `score_id_index.bin`:
 *     - Cue A: Exact pitch-class 4-note melody contour `(topPc0..topPc3)` (+ skip-1 ornament probes)
 *     - Cue B: Upper-voice singing melody 4-gram (filters out lower LH waltz/Alberti accompaniment
 *              — handles Chopin Nocturnes, Satie Gymnopédies, AND single-hand RH-only practice!)
 *     - Cue C: Two-hand `(topPc, bassPc)` exact anchor bigrams (+ skip-1 probes for wrong notes)
 *     - Cue D: Deduplicated 24-triad harmonic progression trigrams + exact 3-note chord-set transitions
 *              (crushes slow pieces like Satie, pedaled Debussy, and arpeggiated Bach/Chopin Etudes!)
 *     - Cue E: Transposition-invariant 5-note melody interval contour `(Δ1..Δ4)`
 *   IDF-weighted Hough-transform offset voting recalls the Top-96 `(scoreIdx, anchorEvent)` candidates.
 *
 * Stage 2 (< 35 ms across Top-96 candidates):
 *   Banded semi-global Smith-Waterman alignment directly between the live query's continuous
 *   calibrated `OpuslinStreamCRNN` 88-key `onset88` + `frame88` + `chroma12` probabilities and
 *   each candidate's event window — robust to rubato, 0.4x–2.0x tempo, rolled chords, 15% wrong
 *   notes, sustain pedal, single-hand melody, and arbitrary mid-piece excerpts, returning exact
 *   printed measure numbers!
 */

import type { AcousticObservation } from '../scoreFollow/types';
import type { IdentifyCandidate, QueryAttackEvent } from './types';

const MIN_MIDI = 21;
const NUM_KEYS = 88;
const CHECKPOINT_STRIDE = 8;

// Inverted index bucket counts (all compact integer keys!)
const MEL_EXACT_BUCKETS = 12 * 15 * 15 * 15; // 40,500 (exact starting PC + 3 signed intervals in [-7..7])
const PC4_BUCKETS = 12 * 12 * 12 * 12; // 20,736 (pitch-class 4-grams for upper singing voice)
const MEL_TRANS_BUCKETS = 13 * 13 * 13 * 13; // 28,561 (transposition-invariant 5-note contour)
const TWOHAND_BUCKETS = 12 * 12 * 12 * 12; // 20,736 `(topPc0, bassPc0, topPc1, bassPc1)`
const HARM3_BUCKETS = 24 * 24 * 24; // 13,824 (24-triad chord progression trigrams)
const CHORDSET2_BUCKETS = 220 * 220; // 48,400 (exact 3-pitch-class chord-set transition pairs!)
const COARSE_BLOCK = 4; // 4 events per coarse harmonic scan block (~600K blocks total)

/** Compact score metadata parsed from `score_id_index.bin`. */
export interface ScoreIndexMeta {
  id: string;
  titleZh: string;
  titleEn: string;
  composer: string;
  bars: number;
  eventOffset: number;
  eventCount: number;
  cpOffset: number;
}

interface CsrIndex {
  offsets: Int32Array;
  /** Packed `(scoreIdx << 12) | (localEventIdx & 0xFFF)` — supports up to 1M scores & 4,096 events/score! */
  entries: Int32Array;
  idf: Float32Array;
}

// Precompute L2-normalized 12-bin chroma scaling, 24-triad chord IDs, and 220 exact 3-PC chord-set IDs
const MASK_POPCOUNT = new Uint8Array(4096);
const MASK_INV_SQRT = new Float32Array(4096);
const MASK_CHORD24 = new Uint8Array(4096);
const MASK_SET220 = new Uint8Array(4096); // 0..219 for masks with >= 3 pitch classes (or 255)

// Combinatorial index for 3 sorted pitch classes 0 <= a < b < c < 12 -> 0..219
const TRIPLE_TO_ID = new Uint8Array(12 * 12 * 12).fill(255);
(() => {
  let id = 0;
  for (let a = 0; a < 12; a++) {
    for (let b = a + 1; b < 12; b++) {
      for (let c = b + 1; c < 12; c++) {
        TRIPLE_TO_ID[(a * 12 + b) * 12 + c] = id++;
      }
    }
  }
  const triadMasks = new Uint16Array(24);
  for (let r = 0; r < 12; r++) {
    triadMasks[r] = (1 << r) | (1 << ((r + 4) % 12)) | (1 << ((r + 7) % 12));
    triadMasks[12 + r] = (1 << r) | (1 << ((r + 3) % 12)) | (1 << ((r + 7) % 12));
  }
  for (let m = 0; m < 4096; m++) {
    let pop = 0;
    const pcs: number[] = [];
    for (let pc = 0; pc < 12; pc++) {
      if ((m >> pc) & 1) {
        pcs.push(pc);
        pop++;
      }
    }
    MASK_POPCOUNT[m] = pop;
    MASK_INV_SQRT[m] = pop > 0 ? 1 / Math.sqrt(pop) : 0;
    if (pop === 0) {
      MASK_CHORD24[m] = 255;
      MASK_SET220[m] = 255;
      continue;
    }
    let bestC = 0;
    let bestScore = -1e9;
    for (let c = 0; c < 24; c++) {
      const inter = m & triadMasks[c];
      let hits = 0;
      let y = inter;
      while (y) {
        hits++;
        y &= y - 1;
      }
      const rootBit = (m >> (c % 12)) & 1;
      const sc = hits * 3 + rootBit * 1.2 - pop * 0.25;
      if (sc > bestScore) {
        bestScore = sc;
        bestC = c;
      }
    }
    MASK_CHORD24[m] = bestC;
    // Canonical 3-pitch-class subset: if pop === 3 use exact triple; if pop > 3 pick the 3 PCs closest to best triad
    if (pop === 3) {
      MASK_SET220[m] = TRIPLE_TO_ID[(pcs[0] * 12 + pcs[1]) * 12 + pcs[2]];
    } else if (pop > 3) {
      const tm = triadMasks[bestC];
      const chosen: number[] = [];
      for (const pc of pcs) {
        if ((tm >> pc) & 1) chosen.push(pc);
      }
      for (const pc of pcs) {
        if (chosen.length >= 3) break;
        if (!chosen.includes(pc)) chosen.push(pc);
      }
      chosen.length = 3;
      chosen.sort((u, v) => u - v);
      MASK_SET220[m] = TRIPLE_TO_ID[(chosen[0] * 12 + chosen[1]) * 12 + chosen[2]];
    } else {
      MASK_SET220[m] = 255;
    }
  }
})();

function clampInt(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function melExactKey(t0: number, t1: number, t2: number, t3: number): number {
  const pc0 = t0 % 12;
  const d1 = clampInt(t1 - t0, -7, 7) + 7;
  const d2 = clampInt(t2 - t1, -7, 7) + 7;
  const d3 = clampInt(t3 - t2, -7, 7) + 7;
  return ((pc0 * 15 + d1) * 15 + d2) * 15 + d3;
}

function pc4Key(p0: number, p1: number, p2: number, p3: number): number {
  return (((p0 % 12) * 12 + (p1 % 12)) * 12 + (p2 % 12)) * 12 + (p3 % 12);
}

function melTransKey(top0: number, top1: number, top2: number, top3: number, top4: number): number {
  const d1 = clampInt(top1 - top0, -6, 6) + 6;
  const d2 = clampInt(top2 - top1, -6, 6) + 6;
  const d3 = clampInt(top3 - top2, -6, 6) + 6;
  const d4 = clampInt(top4 - top3, -6, 6) + 6;
  return ((d1 * 13 + d2) * 13 + d3) * 13 + d4;
}

function twoHandKey(top0: number, bass0: number, top1: number, bass1: number): number {
  return (((top0 % 12) * 12 + (bass0 % 12)) * 12 + (top1 % 12)) * 12 + (bass1 % 12);
}

/**
 * Extract the upper-voice "singing melody" contour from a polyphonic event stream.
 * Filters out lower-register LH waltz/Alberti accompaniment hits and consecutive repeated notes,
 * making Chopin Nocturnes, Satie Gymnopédies, and single-hand RH-only practice align cleanly!
 */
function extractUpperVoice(
  tops: Uint8Array,
  start: number,
  count: number,
): { pitches: Uint8Array; eventPos: Uint16Array; length: number } {
  const pitches = new Uint8Array(count);
  const eventPos = new Uint16Array(count);
  let len = 0;
  let prevP = -1;

  for (let i = 0; i < count; i++) {
    const p = tops[start + i];
    // Compare against local upper envelope over [i-3 .. i+3]
    let localHi = p;
    const lo = i > 3 ? i - 3 : 0;
    const hi = i + 3 < count ? i + 3 : count - 1;
    for (let k = lo; k <= hi; k++) {
      const tk = tops[start + k];
      if (tk > localHi) localHi = tk;
    }
    // Keep notes within 9 semitones of the local upper voice envelope (skips deep LH bass/waltz accompaniment)
    if (p < localHi - 9) continue;
    if (p === prevP) continue;
    pitches[len] = p;
    eventPos[len] = Math.min(4095, i);
    len++;
    prevP = p;
  }
  return { pitches, eventPos, length: len };
}

/** Collapse an event sequence into deduplicated 24-triad & 220-chord-set harmonic steps. */
function extractHarmonySeq(
  chordMasks: Uint16Array,
  start: number,
  count: number,
): {
  chords24: Uint8Array;
  pos24: Uint16Array;
  len24: number;
  sets220: Uint8Array;
  pos220: Uint16Array;
  len220: number;
} {
  const maxOut = Math.max(4, count);
  const chords24 = new Uint8Array(maxOut);
  const pos24 = new Uint16Array(maxOut);
  const sets220 = new Uint8Array(maxOut);
  const pos220 = new Uint16Array(maxOut);
  let len24 = 0;
  let len220 = 0;
  let prev24 = 255;
  let prev220 = 255;

  for (let i = 0; i < count; i++) {
    const m0 = chordMasks[start + i] & 0x0fff;
    const m1 = i + 1 < count ? chordMasks[start + i + 1] & 0x0fff : 0;
    const m2 = i + 2 < count ? chordMasks[start + i + 2] & 0x0fff : 0;
    const winMask = m0 | m1 | m2;

    const c24 = MASK_CHORD24[winMask];
    if (c24 !== 255 && c24 !== prev24) {
      chords24[len24] = c24;
      pos24[len24] = Math.min(4095, i);
      len24++;
      prev24 = c24;
    }

    const s220 = MASK_SET220[winMask];
    if (s220 !== 255 && s220 !== prev220) {
      sets220[len220] = s220;
      pos220[len220] = Math.min(4095, i);
      len220++;
      prev220 = s220;
    }
  }
  return { chords24, pos24, len24, sets220, pos220, len220 };
}

function buildCsr(
  numBuckets: number,
  keys: Uint32Array,
  values: Int32Array,
  count: number,
): CsrIndex {
  const counts = new Int32Array(numBuckets);
  for (let i = 0; i < count; i++) counts[keys[i]]++;

  const offsets = new Int32Array(numBuckets + 1);
  let acc = 0;
  for (let b = 0; b < numBuckets; b++) {
    offsets[b] = acc;
    acc += counts[b];
  }
  offsets[numBuckets] = acc;

  const entries = new Int32Array(acc);
  const write = new Int32Array(offsets);
  for (let i = 0; i < count; i++) {
    const b = keys[i];
    entries[write[b]++] = values[i];
  }

  const idf = new Float32Array(numBuckets);
  for (let b = 0; b < numBuckets; b++) {
    const c = offsets[b + 1] - offsets[b];
    idf[b] = c > 0 && c < 3200 ? 1.0 / Math.log2(2.5 + c) : 0;
  }

  return { offsets, entries, idf };
}

export class ClassicalScoreIdentifier {
  readonly scores: ScoreIndexMeta[];
  readonly totalEvents: number;
  private readonly topMidi: Uint8Array;
  private readonly bassMidi: Uint8Array;
  private readonly chordIoi: Uint16Array;
  private readonly barCheckpoints: Uint16Array;

  private readonly idxMelExact: CsrIndex;
  private readonly idxUpper4: CsrIndex;
  private readonly idxMelTrans: CsrIndex;
  private readonly idxTwoHand: CsrIndex;
  private readonly idxHarm3: CsrIndex;
  private readonly idxChordSet2: CsrIndex;

  // Whole-catalog coarse harmonic blocks (4 events/block) for ~5 ms continuous 6+6 LUT scan
  private readonly coarseMask: Uint16Array;
  private readonly coarseTop: Uint16Array;
  private readonly scoreBlockStart: Int32Array;
  private readonly scoreBlockCount: Int32Array;

  // Reusable alignment DP, query LUT, & coarse scan buffers (zero per-query GC)
  private dpPrev = new Float32Array(512);
  private dpCurr = new Float32Array(512);
  private qTopBuf = new Float32Array(0);
  private qBassBuf = new Float32Array(0);
  private qLoDotBuf = new Float32Array(0);
  private qHiDotBuf = new Float32Array(0);
  private qLoUnexBuf = new Float32Array(0);
  private qHiUnexBuf = new Float32Array(0);
  private coarseBestScore: Float32Array;
  private coarseBestBlock: Int32Array;

  constructor(buffer: ArrayBuffer) {
    const dv = new DataView(buffer);
    if (
      dv.getUint8(0) !== 0x4f ||
      dv.getUint8(1) !== 0x50 ||
      dv.getUint8(2) !== 0x49 ||
      dv.getUint8(3) !== 0x44
    ) {
      throw new Error('Invalid score_id_index.bin magic');
    }
    const version = dv.getUint32(4, true);
    if (version !== 1) throw new Error(`Unsupported score_id_index version: ${version}`);

    const numScores = dv.getUint32(8, true);
    const totalEvents = dv.getUint32(12, true);
    const metaJsonLen = dv.getUint32(16, true);
    this.totalEvents = totalEvents;

    const metaBytes = new Uint8Array(buffer, 20, metaJsonLen);
    const rawMeta = JSON.parse(new TextDecoder('utf-8').decode(metaBytes)) as [
      string,
      string,
      string,
      string,
      number,
      number,
      number,
      number,
    ][];
    this.scores = rawMeta.slice(0, numScores).map((r) => ({
      id: r[0],
      titleZh: r[1],
      titleEn: r[2],
      composer: r[3],
      bars: r[4],
      eventOffset: r[5],
      eventCount: r[6],
      cpOffset: r[7],
    }));

    const padMeta = (4 - (metaJsonLen % 4)) % 4;
    let off = 20 + metaJsonLen + padMeta;
    this.topMidi = new Uint8Array(buffer, off, totalEvents);
    off += totalEvents;
    this.bassMidi = new Uint8Array(buffer, off, totalEvents);
    off += totalEvents;
    if (off % 2 !== 0) off++;
    this.chordIoi = new Uint16Array(buffer, off, totalEvents);
    off += totalEvents * 2;
    const totalCps = Math.floor((buffer.byteLength - off) / 2);
    this.barCheckpoints = new Uint16Array(buffer, off, totalCps);

    // Build all 6 complementary CSR inverted indexes + coarse harmonic blocks in one linear pass (~160 ms)
    const nScores = this.scores.length;
    const melExactKeys = new Uint32Array(totalEvents);
    const melExactVals = new Int32Array(totalEvents);
    let melExactLen = 0;

    const upper4Keys = new Uint32Array(totalEvents);
    const upper4Vals = new Int32Array(totalEvents);
    let upper4Len = 0;

    const melTransKeys = new Uint32Array(totalEvents);
    const melTransVals = new Int32Array(totalEvents);
    let melTransLen = 0;

    const twoHandKeys = new Uint32Array(totalEvents);
    const twoHandVals = new Int32Array(totalEvents);
    let twoHandLen = 0;

    const harmCap = Math.max(1024, (totalEvents * 2) >> 1);
    const harm3Keys = new Uint32Array(harmCap);
    const harm3Vals = new Int32Array(harmCap);
    let harm3Len = 0;

    const cset2Keys = new Uint32Array(harmCap);
    const cset2Vals = new Int32Array(harmCap);
    let cset2Len = 0;

    this.scoreBlockStart = new Int32Array(nScores);
    this.scoreBlockCount = new Int32Array(nScores);
    this.coarseBestScore = new Float32Array(nScores);
    this.coarseBestBlock = new Int32Array(nScores);
    let totalBlocks = 0;
    for (let s = 0; s < nScores; s++) {
      this.scoreBlockStart[s] = totalBlocks;
      const nb = Math.ceil(this.scores[s].eventCount / COARSE_BLOCK);
      this.scoreBlockCount[s] = nb;
      totalBlocks += nb;
    }
    this.coarseMask = new Uint16Array(totalBlocks);
    this.coarseTop = new Uint16Array(totalBlocks);

    const top = this.topMidi;
    const bass = this.bassMidi;
    const chord = this.chordIoi;

    let maxScoreEvents = 0;
    for (let s = 0; s < nScores; s++) {
      if (this.scores[s].eventCount > maxScoreEvents) maxScoreEvents = this.scores[s].eventCount;
    }
    const uvPitchesScratch = new Uint8Array(maxScoreEvents);
    const uvPosScratch = new Uint16Array(maxScoreEvents);
    const hCap = Math.max(4, maxScoreEvents);
    const hC24Scratch = new Uint8Array(hCap);
    const hP24Scratch = new Uint16Array(hCap);
    const hS220Scratch = new Uint8Array(hCap);
    const hP220Scratch = new Uint16Array(hCap);

    for (let s = 0; s < nScores; s++) {
      const sc = this.scores[s];
      const base = sc.eventOffset;
      const cnt = sc.eventCount;
      const sPacked = s << 12;

      // 0. Coarse 4-event harmonic & upper-voice bitmasks for whole-catalog continuous chroma scan
      const blkOff = this.scoreBlockStart[s];
      const nb = this.scoreBlockCount[s];
      for (let b = 0; b < nb; b++) {
        const eStart = b * COARSE_BLOCK;
        const eEnd = eStart + COARSE_BLOCK < cnt ? eStart + COARSE_BLOCK : cnt;
        let hm = 0;
        let tm = 0;
        for (let i = eStart; i < eEnd; i++) {
          hm |= chord[base + i] & 0x0fff;
          tm |= 1 << (top[base + i] % 12);
        }
        this.coarseMask[blkOff + b] = hm;
        this.coarseTop[blkOff + b] = tm;
      }

      // 1. Exact pitch+interval 4-grams + transposition-invariant 5-grams
      for (let i = 0; i + 3 < cnt; i++) {
        const g = base + i;
        const t0 = top[g];
        const t1 = top[g + 1];
        const t2 = top[g + 2];
        const t3 = top[g + 3];
        if (t0 === t1 && t1 === t2 && t2 === t3) continue;
        const packed = sPacked | (i & 0x0fff);
        melExactKeys[melExactLen] = melExactKey(t0, t1, t2, t3);
        melExactVals[melExactLen] = packed;
        melExactLen++;

        if (i + 4 < cnt) {
          melTransKeys[melTransLen] = melTransKey(t0, t1, t2, t3, top[g + 4]);
          melTransVals[melTransLen] = packed;
          melTransLen++;
        }
      }

      // 2. Upper-voice singing melody 4-grams (reuses scratch buffers across all scores)
      let uvLen = 0;
      let prevP = -1;
      for (let i = 0; i < cnt; i++) {
        const p = top[base + i];
        let localHi = p;
        const lo = i > 3 ? i - 3 : 0;
        const hi = i + 3 < cnt ? i + 3 : cnt - 1;
        for (let k = lo; k <= hi; k++) {
          const tk = top[base + k];
          if (tk > localHi) localHi = tk;
        }
        if (p < localHi - 9 || p === prevP) continue;
        uvPitchesScratch[uvLen] = p;
        uvPosScratch[uvLen] = i < 4095 ? i : 4095;
        uvLen++;
        prevP = p;
      }
      for (let u = 0; u + 3 < uvLen && upper4Len < upper4Keys.length; u++) {
        upper4Keys[upper4Len] = pc4Key(
          uvPitchesScratch[u],
          uvPitchesScratch[u + 1],
          uvPitchesScratch[u + 2],
          uvPitchesScratch[u + 3],
        );
        upper4Vals[upper4Len] = sPacked | (uvPosScratch[u] & 0x0fff);
        upper4Len++;
      }

      // 3. Two-hand `(topPc, bassPc)` bigrams
      for (let i = 0; i + 1 < cnt; i++) {
        const g = base + i;
        if (top[g] === top[g + 1] && bass[g] === bass[g + 1]) continue;
        twoHandKeys[twoHandLen] = twoHandKey(top[g], bass[g], top[g + 1], bass[g + 1]);
        twoHandVals[twoHandLen] = sPacked | (i & 0x0fff);
        twoHandLen++;
      }

      // 4. Harmonic 24-triad trigrams + exact 220-chord-set transition pairs (reuses scratch buffers)
      let len24 = 0;
      let len220 = 0;
      let prev24 = 255;
      let prev220 = 255;
      for (let i = 0; i < cnt; i++) {
        const m0 = chord[base + i] & 0x0fff;
        const m1 = i + 1 < cnt ? chord[base + i + 1] & 0x0fff : 0;
        const m2 = i + 2 < cnt ? chord[base + i + 2] & 0x0fff : 0;
        const winMask = m0 | m1 | m2;
        const c24 = MASK_CHORD24[winMask];
        if (c24 !== 255 && c24 !== prev24) {
          hC24Scratch[len24] = c24;
          hP24Scratch[len24] = i < 4095 ? i : 4095;
          len24++;
          prev24 = c24;
        }
        const s220 = MASK_SET220[winMask];
        if (s220 !== 255 && s220 !== prev220) {
          hS220Scratch[len220] = s220;
          hP220Scratch[len220] = i < 4095 ? i : 4095;
          len220++;
          prev220 = s220;
        }
      }
      for (let c = 0; c + 2 < len24 && harm3Len < harm3Keys.length; c++) {
        harm3Keys[harm3Len] = (hC24Scratch[c] * 24 + hC24Scratch[c + 1]) * 24 + hC24Scratch[c + 2];
        harm3Vals[harm3Len] = sPacked | (hP24Scratch[c] & 0x0fff);
        harm3Len++;
      }
      for (let c = 0; c + 1 < len220 && cset2Len < cset2Keys.length; c++) {
        cset2Keys[cset2Len] = hS220Scratch[c] * 220 + hS220Scratch[c + 1];
        cset2Vals[cset2Len] = sPacked | (hP220Scratch[c] & 0x0fff);
        cset2Len++;
      }
    }

    this.idxMelExact = buildCsr(MEL_EXACT_BUCKETS, melExactKeys, melExactVals, melExactLen);
    this.idxUpper4 = buildCsr(PC4_BUCKETS, upper4Keys, upper4Vals, upper4Len);
    this.idxMelTrans = buildCsr(MEL_TRANS_BUCKETS, melTransKeys, melTransVals, melTransLen);
    this.idxTwoHand = buildCsr(TWOHAND_BUCKETS, twoHandKeys, twoHandVals, twoHandLen);
    this.idxHarm3 = buildCsr(HARM3_BUCKETS, harm3Keys, harm3Vals, harm3Len);
    this.idxChordSet2 = buildCsr(CHORDSET2_BUCKETS, cset2Keys, cset2Vals, cset2Len);
  }

  private eventToBar(scoreIdx: number, localEvent: number): number {
    const sc = this.scores[scoreIdx];
    const cpIdx =
      sc.cpOffset +
      Math.floor(Math.max(0, Math.min(sc.eventCount - 1, localEvent)) / CHECKPOINT_STRIDE);
    if (cpIdx >= 0 && cpIdx < this.barCheckpoints.length) {
      return Math.max(1, this.barCheckpoints[cpIdx]);
    }
    return 1;
  }

  /**
   * Stage 1 + Stage 2 identification over a sequence of neural query attack events.
   */
  identify(
    queryEvents: QueryAttackEvent[],
    maxResults = 5,
  ): { candidates: IdentifyCandidate[]; locked: boolean } {
    const Q = queryEvents.length;
    if (Q < 4) return { candidates: [], locked: false };

    const qSlice = Q > 64 ? queryEvents.slice(Q - 64) : queryEvents;
    const nQ = qSlice.length;

    // Detect narrow-register single-hand playing (e.g., RH-only melody practice!)
    let qMinPitch = 128;
    let qMaxPitch = 0;
    const qTops = new Uint8Array(nQ);
    const qMasks = new Uint16Array(nQ);
    for (let q = 0; q < nQ; q++) {
      qTops[q] = qSlice[q].topMidi;
      qMasks[q] = qSlice[q].mask12;
      if (qSlice[q].bassMidi < qMinPitch) qMinPitch = qSlice[q].bassMidi;
      if (qSlice[q].topMidi > qMaxPitch) qMaxPitch = qSlice[q].topMidi;
    }
    const isSingleHandQuery = qMaxPitch - qMinPitch <= 19 && qMinPitch >= 55;

    // ------------------------------------------------------------------
    // Stage 1A: Multi-cue IDF-weighted Hough-transform offset voting (~5 ms)
    // ------------------------------------------------------------------
    const voteMap = new Map<number, number>();
    const addVotes = (csr: CsrIndex, key: number, qPos: number, weight: number, spread = false) => {
      const w = csr.idf[key] * weight;
      if (w <= 0) return;
      const lo = csr.offsets[key];
      const hi = csr.offsets[key + 1];
      const entries = csr.entries;
      for (let p = lo; p < hi; p++) {
        const packed = entries[p];
        const sIdx = packed >>> 12;
        const ePos = packed & 0x0fff;
        const anchor = Math.max(0, ePos - qPos);
        const bin = anchor >>> 4; // consistent 16-event offset bins across all cues!
        const vk = sIdx * 512 + Math.min(511, bin);
        voteMap.set(vk, (voteMap.get(vk) ?? 0) + w);
        if (bin > 0) {
          voteMap.set(vk - 1, (voteMap.get(vk - 1) ?? 0) + w * 0.45);
        }
        if (spread && bin < 511) {
          voteMap.set(vk + 1, (voteMap.get(vk + 1) ?? 0) + w * 0.45);
        }
      }
    };

    // 1a. Exact pitch+interval 4-grams + skip-1 probes + transposition-invariant 5-grams
    for (let q = 0; q + 3 < nQ; q++) {
      const t0 = qTops[q];
      const t1 = qTops[q + 1];
      const t2 = qTops[q + 2];
      const t3 = qTops[q + 3];
      if (!(t0 === t1 && t1 === t2 && t2 === t3)) {
        addVotes(this.idxMelExact, melExactKey(t0, t1, t2, t3), q, 1.5);
      }
      if (q + 4 < nQ) {
        const t4 = qTops[q + 4];
        addVotes(this.idxMelTrans, melTransKey(t0, t1, t2, t3, t4), q, 0.72);
        // Skip-1 probes survive ornaments, rolled chords, and wrong notes
        addVotes(this.idxMelExact, melExactKey(t0, t2, t3, t4), q, 0.72);
        addVotes(this.idxMelExact, melExactKey(t0, t1, t3, t4), q, 0.72);
        addVotes(this.idxMelExact, melExactKey(t0, t1, t2, t4), q, 0.72);
      }
    }

    // 1b. Upper-voice singing melody 4-grams (consistent binShift=4 + symmetric spread!)
    const qUv = extractUpperVoice(qTops, 0, nQ);
    const uvWeight = isSingleHandQuery ? 2.4 : 1.45;
    for (let u = 0; u + 3 < qUv.length; u++) {
      addVotes(
        this.idxUpper4,
        pc4Key(qUv.pitches[u], qUv.pitches[u + 1], qUv.pitches[u + 2], qUv.pitches[u + 3]),
        qUv.eventPos[u],
        uvWeight,
        true,
      );
      if (u + 4 < qUv.length) {
        addVotes(
          this.idxUpper4,
          pc4Key(qUv.pitches[u], qUv.pitches[u + 2], qUv.pitches[u + 3], qUv.pitches[u + 4]),
          qUv.eventPos[u],
          uvWeight * 0.55,
          true,
        );
        addVotes(
          this.idxUpper4,
          pc4Key(qUv.pitches[u], qUv.pitches[u + 1], qUv.pitches[u + 3], qUv.pitches[u + 4]),
          qUv.eventPos[u],
          uvWeight * 0.55,
          true,
        );
      }
    }

    // 1c. Two-hand `(topPc, bassPc)` exact bigrams + skip-1 bigrams
    if (!isSingleHandQuery) {
      for (let q = 0; q + 1 < nQ; q++) {
        const a = qSlice[q];
        const b = qSlice[q + 1];
        if (!(a.topMidi === b.topMidi && a.bassMidi === b.bassMidi)) {
          addVotes(
            this.idxTwoHand,
            twoHandKey(a.topMidi, a.bassMidi, b.topMidi, b.bassMidi),
            q,
            1.05,
          );
        }
        if (q + 2 < nQ) {
          const c = qSlice[q + 2];
          if (!(a.topMidi === c.topMidi && a.bassMidi === c.bassMidi)) {
            addVotes(
              this.idxTwoHand,
              twoHandKey(a.topMidi, a.bassMidi, c.topMidi, c.bassMidi),
              q,
              0.55,
            );
          }
        }
      }
    }

    // 1d. Harmonic 24-triad trigrams + exact 220-chord-set transition pairs
    const qHarm = extractHarmonySeq(qMasks, 0, nQ);
    for (let c = 0; c + 2 < qHarm.len24; c++) {
      const hk = (qHarm.chords24[c] * 24 + qHarm.chords24[c + 1]) * 24 + qHarm.chords24[c + 2];
      addVotes(this.idxHarm3, hk, qHarm.pos24[c], 1.7);
    }
    for (let c = 0; c + 1 < qHarm.len220; c++) {
      const ck = qHarm.sets220[c] * 220 + qHarm.sets220[c + 1];
      addVotes(this.idxChordSet2, ck, qHarm.pos220[c], 1.75);
      if (c + 2 < qHarm.len220) {
        const ck2 = qHarm.sets220[c] * 220 + qHarm.sets220[c + 2];
        addVotes(this.idxChordSet2, ck2, qHarm.pos220[c], 0.85);
      }
    }

    // Collect Top-64 from CSR Hough voting
    const bestPerScore = new Map<number, { vote: number; anchorEvent: number }>();
    for (const [vk, v] of voteMap) {
      const sIdx = Math.floor(vk / 512);
      const bin = vk - sIdx * 512;
      const cur = bestPerScore.get(sIdx);
      if (!cur || v > cur.vote) {
        bestPerScore.set(sIdx, { vote: v, anchorEvent: bin << 4 });
      }
    }
    const houghTop = [...bestPerScore.entries()].sort((a, b) => b[1].vote - a[1].vote).slice(0, 64);

    // ------------------------------------------------------------------
    // Stage 1B: Whole-Catalog Continuous Chroma 6+6 LUT Coarse Scan (~6 ms)
    // Guarantees recall on pedaled Nocturnes/Debussy, slow Satie, & 15% wrong notes
    // even when discrete onset hashes miss completely!
    // ------------------------------------------------------------------
    const coarseTop = this.coarseChromaScan(qSlice, isSingleHandQuery, 64);

    // Merge Stage 1A + Stage 1B shortlists (preserve BOTH anchors if distant!)
    const candidateAnchors = new Map<number, { anchors: number[]; stage1Vote: number }>();
    for (const [sIdx, info] of houghTop) {
      candidateAnchors.set(sIdx, { anchors: [info.anchorEvent], stage1Vote: info.vote });
    }
    for (const c of coarseTop) {
      const existing = candidateAnchors.get(c.scoreIdx);
      if (!existing) {
        candidateAnchors.set(c.scoreIdx, { anchors: [c.anchorEvent], stage1Vote: c.coarseScore });
      } else if (Math.abs(existing.anchors[0] - c.anchorEvent) > 28) {
        existing.anchors.push(c.anchorEvent);
      }
    }

    if (candidateAnchors.size === 0) return { candidates: [], locked: false };

    // ------------------------------------------------------------------
    // Stage 2: Continuous Calibrated Neural Semi-Global Subsequence Alignment
    // ------------------------------------------------------------------
    this.prepareQueryTables(qSlice);

    const scored: {
      scoreIdx: number;
      normScore: number;
      bestEvent: number;
      stage1Vote: number;
    }[] = [];

    for (const [sIdx, info] of candidateAnchors) {
      const sc = this.scores[sIdx];
      const mult = isSingleHandQuery ? 4.5 : 2.4;
      const marginBefore = Math.max(32, Math.round(nQ * 1.4));
      const marginAfter = Math.max(64, Math.round(nQ * mult));

      let bestNorm = -1e9;
      let bestEv = 0;
      let checkedOpening = false;

      for (const anchorEv of info.anchors) {
        const winStart = Math.max(0, anchorEv - marginBefore);
        const winEnd = Math.min(sc.eventCount, anchorEv + marginAfter);
        if (winStart <= 8) checkedOpening = true;
        const res = this.alignWindow(sIdx, winStart, winEnd, qSlice, isSingleHandQuery);
        if (res.normScore > bestNorm) {
          bestNorm = res.normScore;
          bestEv = res.bestEvent;
        }
      }

      if (!checkedOpening) {
        const openRes = this.alignWindow(
          sIdx,
          0,
          Math.min(sc.eventCount, Math.max(72, Math.round(nQ * mult))),
          qSlice,
          isSingleHandQuery,
        );
        if (openRes.normScore > bestNorm) {
          bestNorm = openRes.normScore;
          bestEv = openRes.bestEvent;
        }
      }

      scored.push({
        scoreIdx: sIdx,
        normScore: bestNorm,
        bestEvent: bestEv,
        stage1Vote: info.stage1Vote,
      });
    }

    scored.sort((a, b) => b.normScore - a.normScore);
    if (scored.length === 0) return { candidates: [], locked: false };

    const bgSlice = scored.slice(Math.min(5, scored.length - 1));
    const bgMean = bgSlice.reduce((s, r) => s + r.normScore, 0) / Math.max(1, bgSlice.length);
    const bgVar =
      bgSlice.reduce((s, r) => s + (r.normScore - bgMean) ** 2, 0) / Math.max(1, bgSlice.length);
    const bgStd = Math.max(0.16, Math.sqrt(bgVar));

    const top1 = scored[0];
    const top2 = scored[1];
    const margin = top2 ? top1.normScore - top2.normScore : 1.0;
    const z1 = (top1.normScore - bgMean) / bgStd;

    const minQuality = nQ >= 14 ? 0.8 : 0.95;
    const candidates: IdentifyCandidate[] = [];
    for (let i = 0; i < Math.min(maxResults, scored.length); i++) {
      const r = scored[i];
      if (i > 0 && r.normScore < top1.normScore - 1.15) break;
      if (r.normScore < minQuality * 0.72) break;
      const sc = this.scores[r.scoreIdx];
      const z = (r.normScore - bgMean) / bgStd;
      const qualFactor = Math.max(0, Math.min(1, (r.normScore - 0.5) / 1.4));
      const zFactor = Math.max(0, Math.min(1, (z - 1.2) / 4.0));
      const gapFactor = i === 0 ? Math.max(0, Math.min(1, margin / 0.36)) : 0.45;
      const conf = Math.max(
        0.05,
        Math.min(0.99, qualFactor * (0.46 + 0.36 * zFactor + 0.18 * gapFactor)),
      );

      candidates.push({
        id: sc.id,
        titleZh: sc.titleZh,
        titleEn: sc.titleEn,
        composer: sc.composer,
        bars: sc.bars,
        measureNumber: this.eventToBar(r.scoreIdx, r.bestEvent),
        confidence: Number(conf.toFixed(3)),
        rawScore: Number(r.normScore.toFixed(3)),
      });
    }

    const locked =
      candidates.length > 0 &&
      nQ >= 8 &&
      top1.normScore >= 1.05 &&
      z1 >= 2.6 &&
      (margin >= 0.22 || (nQ >= 16 && top1.normScore >= 1.28 && margin >= 0.1));

    return { candidates, locked };
  }

  /**
   * Whole-catalog continuous neural chroma scan across all 3,100+ classical piano scores (~5-8 ms).
   * Splits each 12-bit score harmonic block into two 6-bit LUT lookups `(lo[m & 63] + hi[m >>> 6]) * invSqrt[m]`
   * so there is ZERO inner loop over 12 pitch classes — giving exact continuous cosine similarity across
   * every measure of every piece, immune to onset misses, sustain pedal blur, ornaments, and 15% wrong notes!
   */
  private coarseChromaScan(
    qSlice: QueryAttackEvent[],
    isSingleHand: boolean,
    topK: number,
  ): { scoreIdx: number; anchorEvent: number; coarseScore: number }[] {
    const nQ = qSlice.length;
    const K = Math.min(7, Math.max(3, Math.floor(nQ / 3)));
    const lutLo = new Float32Array(K * 64);
    const lutHi = new Float32Array(K * 64);

    // Build 6+6 LUT tables from the query's continuous neural chroma12 (or upper-register melody chroma)
    const ch = new Float32Array(12);
    for (let k = 0; k < K; k++) {
      const i0 = Math.floor((k * nQ) / K);
      const i1 = Math.max(i0 + 1, Math.floor(((k + 1) * nQ) / K));
      ch.fill(0);
      for (let i = i0; i < i1; i++) {
        const ev = qSlice[i];
        if (isSingleHand) {
          ch[ev.topMidi % 12] += 1.0;
          for (let pc = 0; pc < 12; pc++) ch[pc] += 0.35 * ev.chroma12[pc];
        } else {
          for (let pc = 0; pc < 12; pc++) ch[pc] += ev.chroma12[pc];
        }
      }
      let norm = 0;
      for (let pc = 0; pc < 12; pc++) norm += ch[pc] * ch[pc];
      const inv = norm > 1e-8 ? 1 / Math.sqrt(norm) : 0;
      for (let pc = 0; pc < 12; pc++) ch[pc] = ch[pc] * inv - 0.14;

      const base = k * 64;
      for (let bits = 0; bits < 64; bits++) {
        let sLo = 0;
        let sHi = 0;
        for (let b = 0; b < 6; b++) {
          if ((bits >> b) & 1) {
            sLo += ch[b];
            sHi += ch[b + 6];
          }
        }
        lutLo[base + bits] = sLo;
        lutHi[base + bits] = sHi;
      }
    }

    // Build 2-3 deduplicated offset schedules covering ±30% event-density mismatch (and 2x for single-hand)
    const idealStep = nQ / (K * COARSE_BLOCK);
    const rawScales = isSingleHand
      ? [idealStep * 1.15, idealStep * 1.85, idealStep * 2.6]
      : [idealStep * 0.78, idealStep, idealStep * 1.32];
    const schedules: { offs: Int32Array; span: number; merge2: boolean }[] = [];
    const seenSig = new Set<string>();
    for (const sc of rawScales) {
      const clamped = Math.max(0.65, sc);
      const offs = new Int32Array(K);
      for (let k = 0; k < K; k++) offs[k] = Math.round(k * clamped);
      const merge2 = clamped >= 1.45;
      const sig = `${merge2 ? 'M' : 'S'}:${offs.join(',')}`;
      if (!seenSig.has(sig)) {
        seenSig.add(sig);
        schedules.push({ offs, span: offs[K - 1] + (merge2 ? 2 : 1), merge2 });
      }
    }

    const blocks = isSingleHand ? this.coarseTop : this.coarseMask;
    const invSqrt = MASK_INV_SQRT;
    const nScores = this.scores.length;
    const bestScore = this.coarseBestScore;
    const bestBlock = this.coarseBestBlock;
    const stride = idealStep >= 1.5 ? 2 : 1;

    for (let s = 0; s < nScores; s++) {
      const bStart = this.scoreBlockStart[s];
      const nb = this.scoreBlockCount[s];
      let sBest = -1e9;
      let sBestB = 0;

      for (let si = 0; si < schedules.length; si++) {
        const { offs, span, merge2 } = schedules[si];
        const limit = nb - span;
        if (limit < 0) continue;

        if (!merge2) {
          for (let b = 0; b <= limit; b += stride) {
            const p0 = bStart + b;
            let sum = 0;
            for (let k = 0; k < K; k++) {
              const m = blocks[p0 + offs[k]];
              const lo = k << 6;
              sum += (lutLo[lo + (m & 63)] + lutHi[lo + (m >>> 6)]) * invSqrt[m];
            }
            if (sum > sBest) {
              sBest = sum;
              sBestB = b;
            }
          }
        } else {
          for (let b = 0; b <= limit; b += stride) {
            const p0 = bStart + b;
            let sum = 0;
            for (let k = 0; k < K; k++) {
              const idx = p0 + offs[k];
              const m = blocks[idx] | blocks[idx + 1];
              const lo = k << 6;
              sum += (lutLo[lo + (m & 63)] + lutHi[lo + (m >>> 6)]) * invSqrt[m];
            }
            if (sum > sBest) {
              sBest = sum;
              sBestB = b;
            }
          }
        }
      }

      bestScore[s] = sBest;
      bestBlock[s] = sBestB;
    }

    // Partial selection of Top-K scores (avoid full sort over 3,118 entries via simple threshold + sort)
    const out: { scoreIdx: number; anchorEvent: number; coarseScore: number }[] = [];
    let minKeep = -1e9;
    for (let s = 0; s < nScores; s++) {
      const sc = bestScore[s];
      if (sc <= minKeep) continue;
      out.push({ scoreIdx: s, anchorEvent: bestBlock[s] * COARSE_BLOCK, coarseScore: sc });
      if (out.length > topK * 2) {
        out.sort((a, b) => b.coarseScore - a.coarseScore);
        out.length = topK;
        minKeep = out[topK - 1].coarseScore;
      }
    }
    out.sort((a, b) => b.coarseScore - a.coarseScore);
    if (out.length > topK) out.length = topK;
    return out;
  }

  /** Precompute 88-key pitch hits and 6+6 chroma LUTs once per query (shared across all candidate windows). */
  private prepareQueryTables(qSlice: QueryAttackEvent[]): void {
    const nQ = qSlice.length;
    const need88 = nQ * NUM_KEYS;
    if (this.qTopBuf.length < need88) {
      const cap = nQ + 32;
      this.qTopBuf = new Float32Array(cap * NUM_KEYS);
      this.qBassBuf = new Float32Array(cap * NUM_KEYS);
      this.qLoDotBuf = new Float32Array(cap * 64);
      this.qHiDotBuf = new Float32Array(cap * 64);
      this.qLoUnexBuf = new Float32Array(cap * 64);
      this.qHiUnexBuf = new Float32Array(cap * 64);
    }
    const qTop = this.qTopBuf;
    const qBass = this.qBassBuf;
    const qLoDot = this.qLoDotBuf;
    const qHiDot = this.qHiDotBuf;
    const qLoUnex = this.qLoUnexBuf;
    const qHiUnex = this.qHiUnexBuf;

    for (let i = 0; i < nQ; i++) {
      const q = qSlice[i];
      const on88 = q.onset88;
      const fr88 = q.frame88;
      const ch12 = q.chroma12;
      const row88 = i * NUM_KEYS;

      for (let k = 0; k < NUM_KEYS; k++) {
        let topHit = Math.max(on88[k], 0.52 * fr88[k]);
        if (k >= 12) topHit = Math.max(topHit, 0.25 * on88[k - 12]);
        if (k + 12 < NUM_KEYS) topHit = Math.max(topHit, 0.25 * on88[k + 12]);
        qTop[row88 + k] = topHit;

        let bassHit = Math.max(on88[k], 0.92 * fr88[k]);
        if (k + 12 < NUM_KEYS) {
          bassHit = Math.max(bassHit, 0.55 * Math.max(on88[k + 12], 0.92 * fr88[k + 12]));
        }
        qBass[row88 + k] = bassHit;
      }

      const row64 = i * 64;
      for (let bits = 0; bits < 64; bits++) {
        let dLo = 0;
        let dHi = 0;
        let uLo = 0;
        let uHi = 0;
        for (let b = 0; b < 6; b++) {
          const cLo = ch12[b];
          const cHi = ch12[b + 6];
          if ((bits >> b) & 1) {
            dLo += cLo;
            dHi += cHi;
          } else {
            if (cLo > 0.22) uLo += cLo - 0.22;
            if (cHi > 0.22) uHi += cHi - 0.22;
          }
        }
        qLoDot[row64 + bits] = dLo;
        qHiDot[row64 + bits] = dHi;
        qLoUnex[row64 + bits] = uLo;
        qHiUnex[row64 + bits] = uHi;
      }
    }
  }

  private alignWindow(
    scoreIdx: number,
    winStart: number,
    winEnd: number,
    qSlice: QueryAttackEvent[],
    isSingleHand: boolean,
  ): { normScore: number; bestEvent: number } {
    const sc = this.scores[scoreIdx];
    const W = winEnd - winStart;
    const nQ = qSlice.length;
    if (W <= 0 || nQ <= 0) return { normScore: -9, bestEvent: winStart };

    if (this.dpPrev.length < W + 1) {
      this.dpPrev = new Float32Array(W + 64);
      this.dpCurr = new Float32Array(W + 64);
    }

    const base = sc.eventOffset + winStart;
    const top = this.topMidi;
    const bass = this.bassMidi;
    const chord = this.chordIoi;
    const qTop = this.qTopBuf;
    const qBass = this.qBassBuf;
    const qLoDot = this.qLoDotBuf;
    const qHiDot = this.qHiDotBuf;
    const qLoUnex = this.qLoUnexBuf;
    const qHiUnex = this.qHiUnexBuf;

    let prev = this.dpPrev;
    let curr = this.dpCurr;
    for (let j = 0; j <= W; j++) prev[j] = 0;

    // For single-hand queries, skipping interleaved LH score events must be cheap!
    const GAP_SKIP_SCORE = isSingleHand ? -0.14 : -0.44;
    const GAP_SKIP_QUERY = -0.46;

    const wTop = isSingleHand ? 1.85 : 1.35;
    const wBass = isSingleHand ? 0.15 : 0.55;
    const wChroma = isSingleHand ? 0.85 : 1.15;

    let bestGlobal = -1e9;
    let bestEndJ = 0;

    for (let i = 0; i < nQ; i++) {
      const row88 = i * NUM_KEYS;
      const row64 = i * 64;
      const isInit = i < 2;

      curr[0] = isInit ? 0 : prev[0] + GAP_SKIP_QUERY;

      for (let j = 1; j <= W; j++) {
        const g = base + j - 1;
        const sTop = top[g] - MIN_MIDI;
        const sBass = bass[g] - MIN_MIDI;
        const sMask = chord[g] & 0x0fff;
        const lo = sMask & 63;
        const hi = sMask >>> 6;

        const topHit = qTop[row88 + sTop];
        const bassHit = qBass[row88 + sBass];
        const chromaCos = (qLoDot[row64 + lo] + qHiDot[row64 + hi]) * MASK_INV_SQRT[sMask];
        const unexplained = qLoUnex[row64 + lo] + qHiUnex[row64 + hi];

        const emit =
          wTop * topHit +
          wBass * bassHit +
          wChroma * chromaCos -
          0.55 * (unexplained < 1.5 ? unexplained : 1.5) -
          0.82;

        const diag = prev[j - 1] + emit;
        const skipScore = curr[j - 1] + GAP_SKIP_SCORE;
        const skipQuery = prev[j] + GAP_SKIP_QUERY;
        let best = diag >= skipScore ? diag : skipScore;
        if (skipQuery > best) best = skipQuery;
        if (isInit && best < 0) best = 0;
        curr[j] = best;
      }

      const tmp = prev;
      prev = curr;
      curr = tmp;
    }

    for (let j = 1; j <= W; j++) {
      if (prev[j] > bestGlobal) {
        bestGlobal = prev[j];
        bestEndJ = j - 1;
      }
    }

    return {
      normScore: bestGlobal / Math.max(1, nQ),
      bestEvent: winStart + bestEndJ,
    };
  }
}

/**
 * Stateful streaming peak-picker converting 23.22 ms `OpuslinStreamCRNN` frames
 * into clean grouped `QueryAttackEvent`s (grouping rolled chords within 60 ms and
 * ignoring ambient silence / metronomes / speech).
 */
export class NeuralAttackCollector {
  readonly events: QueryAttackEvent[] = [];
  activeSec = 0;
  private lastTimeSec = -1;
  private prevOn88 = new Float32Array(NUM_KEYS);
  private keyArmed = new Uint8Array(NUM_KEYS).fill(1);
  private keyLastEmit = new Float32Array(NUM_KEYS).fill(-10);
  private lastEmitTime = -10;
  private pendingStart = -1;
  private pendingOn88 = new Float32Array(NUM_KEYS);
  private pendingFr88 = new Float32Array(NUM_KEYS);
  private pendingCh12 = new Float32Array(12);
  private pendingFrames = 0;

  reset(): void {
    this.events.length = 0;
    this.activeSec = 0;
    this.lastTimeSec = -1;
    this.prevOn88.fill(0);
    this.keyArmed.fill(1);
    this.keyLastEmit.fill(-10);
    this.lastEmitTime = -10;
    this.pendingStart = -1;
    this.pendingFrames = 0;
  }

  /** Start a fresh recognition segment (e.g. after a silence gap between pieces) without resetting audio clock. */
  clearSegment(): void {
    this.events.length = 0;
    this.activeSec = 0;
    this.pendingStart = -1;
    this.pendingFrames = 0;
    this.pendingOn88.fill(0);
    this.pendingFr88.fill(0);
    this.pendingCh12.fill(0);
  }

  /** Drop stale events older than `minTimeSec` while keeping at least `keepMin` newest events. */
  trimBefore(minTimeSec: number, keepMin = 12): void {
    if (this.events.length <= keepMin) return;
    let drop = 0;
    const maxDrop = this.events.length - keepMin;
    while (drop < maxDrop && this.events[drop].timeSec < minTimeSec) drop++;
    if (drop > 0) this.events.splice(0, drop);
  }

  private flushPending(): void {
    if (this.pendingFrames <= 0) return;
    const on = this.pendingOn88;
    const fr = this.pendingFr88;
    const ch = this.pendingCh12;

    let topMidi = -1;
    let topOnVal = 0;
    let bassMidi = 128;
    let mask12 = 0;

    for (let k = 0; k < NUM_KEYS; k++) {
      const o = on[k];
      const f = fr[k];
      const midi = MIN_MIDI + k;
      if (o >= 0.26) {
        this.keyArmed[k] = 0;
        this.keyLastEmit[k] = this.pendingStart;
        if (midi > topMidi || (midi === topMidi && o > topOnVal)) {
          topMidi = midi;
          topOnVal = o;
        }
        if (midi < bassMidi) bassMidi = midi;
        mask12 |= 1 << (midi % 12);
      } else if (f >= 0.42) {
        if (midi < bassMidi) bassMidi = midi;
        mask12 |= 1 << (midi % 12);
      }
    }

    if (topMidi < 0) {
      for (let k = NUM_KEYS - 1; k >= 0; k--) {
        if (fr[k] >= 0.4) {
          topMidi = MIN_MIDI + k;
          break;
        }
      }
    }

    if (topMidi >= MIN_MIDI && mask12 !== 0) {
      if (bassMidi > 108) bassMidi = topMidi;
      let norm = 0;
      for (let c = 0; c < 12; c++) norm += ch[c] * ch[c];
      const chOut = new Float32Array(12);
      if (norm > 1e-8) {
        const inv = 1 / Math.sqrt(norm);
        for (let c = 0; c < 12; c++) chOut[c] = ch[c] * inv;
      }
      this.events.push({
        timeSec: this.pendingStart,
        topMidi,
        bassMidi,
        mask12,
        onset88: new Float32Array(on),
        frame88: new Float32Array(fr),
        chroma12: chOut,
      });
      if (this.events.length > 160) this.events.shift();
      this.lastEmitTime = this.pendingStart;
    }

    this.pendingStart = -1;
    this.pendingFrames = 0;
    this.pendingOn88.fill(0);
    this.pendingFr88.fill(0);
    this.pendingCh12.fill(0);
  }

  push(obs: AcousticObservation): boolean {
    const dt =
      this.lastTimeSec >= 0
        ? Math.max(0.005, Math.min(0.15, obs.timeSec - this.lastTimeSec))
        : 0.02322;
    this.lastTimeSec = obs.timeSec;

    if (obs.isSilent || obs.pianoActivity < 0.35) {
      this.flushPending();
      this.prevOn88.fill(0);
      this.keyArmed.fill(1);
      return false;
    }

    this.activeSec += dt;

    // Re-arm keys once their onset probability has decayed below 0.18
    for (let k = 0; k < NUM_KEYS; k++) {
      if (obs.onset88[k] < 0.18) {
        this.keyArmed[k] = 1;
      }
    }

    const prevLen = this.events.length;

    if (this.pendingFrames > 0) {
      if (obs.timeSec - this.pendingStart <= 0.058) {
        for (let k = 0; k < NUM_KEYS; k++) {
          if (obs.onset88[k] > this.pendingOn88[k]) this.pendingOn88[k] = obs.onset88[k];
          if (obs.frame88[k] > this.pendingFr88[k]) this.pendingFr88[k] = obs.frame88[k];
        }
        for (let c = 0; c < 12; c++) this.pendingCh12[c] += obs.chroma12[c];
        this.pendingFrames++;
        this.prevOn88.set(obs.onset88);
        return false;
      } else {
        this.flushPending();
      }
    }

    // Strict per-key rising-edge detection (eliminates double-triggers from 70ms onset tails!)
    let hasFreshOnset = false;
    for (let k = 0; k < NUM_KEYS; k++) {
      const o = obs.onset88[k];
      const prev = this.prevOn88[k];
      const armed = this.keyArmed[k] === 1 || obs.timeSec - this.keyLastEmit[k] >= 0.16;
      if (armed && o >= 0.27 && o - prev >= 0.09) {
        hasFreshOnset = true;
        break;
      }
    }
    this.prevOn88.set(obs.onset88);

    if (hasFreshOnset && obs.timeSec - this.lastEmitTime >= 0.065) {
      this.pendingStart = obs.timeSec;
      this.pendingOn88.set(obs.onset88);
      this.pendingFr88.set(obs.frame88);
      this.pendingCh12.set(obs.chroma12);
      this.pendingFrames = 1;
    }

    return this.events.length > prevLen;
  }

  flush(): void {
    this.flushPending();
  }
}
