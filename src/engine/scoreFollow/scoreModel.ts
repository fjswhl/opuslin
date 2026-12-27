/**
 * Compiles an Opuslin score (`@tonejs/midi` + `FollowScore` timeline + optional
 * ornaments, arpeggios, composer & OpuslinRubato performance notes) into an
 * alignment-ready `CompiledScore` event graph with:
 *   - Smart single-track hand separation (moving hand-center + 14-semitone span partition)
 *   - Simultaneous chord clustering (38 ms tolerance)
 *   - Right-hand / Left-hand note partitioning for single-hand practice
 *   - Expected 12-bin chroma templates (both, RH, LH)
 *   - Ornament (trill/turn/mordent/tremolo) pitch sets & rolled-arpeggio / hand-asynchrony spans
 *   - Lightweight musical & Rubato priors (melody/bass pitch salience, duration elasticity, phrase breaths)
 *   - Repeat / volta branch edges so pianists can take OR skip written repeats
 *   - Exact mapping back to `FollowScore` rows, measures, and cue columns
 */

import type { Midi } from '@tonejs/midi';
import type { followTimeline } from '../followScore';
import type {
  CompiledBarSpan,
  CompiledScore,
  ScoreEvent,
  ScoreFollowCompileOptions,
  ScoreFollowEra,
} from './types';

export type ScoreTimeline = ReturnType<typeof followTimeline>;

const MIN_MIDI = 21;
const MAX_MIDI = 108;
const CHORD_CLUSTER_SEC = 0.038;

interface RawNote {
  pitch: number;
  ticks: number;
  start: number;
  end: number;
  velocity: number;
  hand: 'rh' | 'lh';
  /** Index in the canonical `(ticks, pitch)` sorted score-note order used by ornaments & arpeggios. */
  scoreNoteIndex: number;
}

const BAROQUE_COMPOSERS = [
  'bach',
  'handel',
  'haendel',
  'scarlatti',
  'couperin',
  'rameau',
  'pachelbel',
  'vivaldi',
  'purcell',
  'telemann',
  'buxtehude',
  'frescobaldi',
  'byrd',
  'zipoli',
  'soler',
  '巴赫',
  '亨德尔',
  '斯卡拉蒂',
];
const CLASSICAL_COMPOSERS = [
  'mozart',
  'haydn',
  'beethoven',
  'clementi',
  'kuhlau',
  'dussek',
  'czerny',
  'diabelli',
  'hummel',
  'reicha',
  'boccherini',
  'carl philipp',
  'c.p.e.',
  'johann christian',
  '莫扎特',
  '海顿',
  '贝多芬',
  '车尔尼',
  '克莱门蒂',
];
const ROMANTIC_COMPOSERS = [
  'chopin',
  'schumann',
  'schubert',
  'liszt',
  'brahms',
  'mendelssohn',
  'tchaikovsky',
  'rachmaninoff',
  'rachmaninov',
  'grieg',
  'dvorak',
  'dvořák',
  'burgmuller',
  'burgmüller',
  'heller',
  'mussorgsky',
  'balakirev',
  'glinka',
  'borodin',
  'field',
  'albeniz',
  'albéniz',
  'granados',
  'saint-saens',
  'saint-saëns',
  'faure',
  'fauré',
  'franck',
  'elgar',
  'sibelius',
  'moszkowski',
  'paderewski',
  'rubinstein',
  'lyadov',
  'medtner',
  '肖邦',
  '舒曼',
  '舒伯特',
  '李斯特',
  '勃拉姆斯',
  '门德尔松',
  '柴可夫斯基',
  '拉赫玛尼诺夫',
  '格里格',
];
const IMPRESSIONIST_COMPOSERS = [
  'debussy',
  'ravel',
  'satie',
  'scriabin',
  'skryabin',
  'mompou',
  'respighi',
  'boulanger',
  'chabrier',
  "d'indy",
  'dukas',
  'messiaen',
  '德彪西',
  '拉威尔',
  '萨蒂',
  '斯克里亚宾',
];
const MODERN_COMPOSERS = [
  'joplin',
  'bartok',
  'bartók',
  'prokofiev',
  'shostakovich',
  'stravinsky',
  'gershwin',
  'kapustin',
  'khachaturian',
  'kabalevsky',
  'poulenc',
  'milhaud',
  'turina',
  'villa-lobos',
  'ginastera',
  'piazzolla',
  '普罗科菲耶夫',
  '肖斯塔科维奇',
  '巴托克',
  '格什温',
];

function inferScoreEra(composer?: string): ScoreFollowEra | undefined {
  if (!composer) return undefined;
  const low = composer
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll('_', ' ');
  if (low.includes('carl philipp') || low.includes('c.p.e.') || low.includes('johann christian'))
    return 'classical';
  if (BAROQUE_COMPOSERS.some((k) => low.includes(k))) return 'baroque';
  if (CLASSICAL_COMPOSERS.some((k) => low.includes(k))) return 'classical';
  if (IMPRESSIONIST_COMPOSERS.some((k) => low.includes(k))) return 'impressionist';
  if (MODERN_COMPOSERS.some((k) => low.includes(k))) return 'modern';
  if (ROMANTIC_COMPOSERS.some((k) => low.includes(k))) return 'romantic';
  return undefined;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function classifyTrackHands(midi: Midi): Map<number, 'rh' | 'lh' | 'split'> {
  const result = new Map<number, 'rh' | 'lh' | 'split'>();
  const nonEmpty: Array<{ idx: number; name: string; medianPitch: number }> = [];

  midi.tracks.forEach((track, idx) => {
    if (!track.notes.length || track.channel === 9) return;
    const pitches = track.notes.map((n) => n.midi).sort((a, b) => a - b);
    const medianPitch = pitches[pitches.length >> 1];
    nonEmpty.push({ idx, name: (track.name || '').toLowerCase(), medianPitch });
  });

  if (nonEmpty.length === 1) {
    result.set(nonEmpty[0].idx, 'split');
    return result;
  }

  // First honor explicit staff/hand names used by LilyPond & OSMD exports
  let namedRh = 0;
  let namedLh = 0;
  for (const t of nonEmpty) {
    if (/(upper|treble|right|rh|soprano|alto)/.test(t.name)) {
      result.set(t.idx, 'rh');
      namedRh++;
    } else if (/(lower|bass|left|lh|tenor)/.test(t.name)) {
      result.set(t.idx, 'lh');
      namedLh++;
    }
  }
  if (namedRh > 0 && namedLh > 0) {
    for (const t of nonEmpty) {
      if (!result.has(t.idx)) result.set(t.idx, t.medianPitch >= 60 ? 'rh' : 'lh');
    }
    return result;
  }

  // Two-track piano standard: higher median pitch = RH, lower = LH
  if (nonEmpty.length === 2) {
    const [a, b] = nonEmpty;
    if (a.medianPitch >= b.medianPitch) {
      result.set(a.idx, 'rh');
      result.set(b.idx, 'lh');
    } else {
      result.set(a.idx, 'lh');
      result.set(b.idx, 'rh');
    }
    return result;
  }

  // Multi-voice fallback: partition by median pitch
  const avgMed = nonEmpty.reduce((s, t) => s + t.medianPitch, 0) / Math.max(1, nonEmpty.length);
  for (const t of nonEmpty) {
    result.set(t.idx, t.medianPitch >= Math.min(62, avgMed) ? 'rh' : 'lh');
  }
  return result;
}

/**
 * Non-mutating smart single-track hand classifier adapted from `midiHandSplit.ts`,
 * enhanced with active held-note physical hand-span constraints so mid-register LH
 * accompaniment chords (e.g. Chopin Nocturne waltz/bass-chord patterns while RH sustains
 * an upper melody) and voice-crossing melodies partition cleanly without mutating `Midi`.
 */
function classifySingleTrackNoteHands(
  notes: ReadonlyArray<{ midi: number; ticks: number; time: number; duration: number }>,
  ppq: number,
): Array<'rh' | 'lh'> {
  const n = notes.length;
  const hands: Array<'rh' | 'lh'> = new Array(n).fill('rh');
  if (n === 0) return hands;

  let minP = 127;
  let maxP = 0;
  for (let i = 0; i < n; i++) {
    const p = notes[i].midi;
    if (p < minP) minP = p;
    if (p > maxP) maxP = p;
  }

  // Narrow-range or single-register tracks: avoid artificial splitting
  if (n < 4 || maxP - minP < 14 || minP >= 60 || maxP <= 60) {
    for (let i = 0; i < n; i++) {
      hands[i] = notes[i].midi >= 60 ? 'rh' : 'lh';
    }
    return hands;
  }

  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) =>
      notes[a].ticks - notes[b].ticks ||
      notes[a].time - notes[b].time ||
      notes[a].midi - notes[b].midi,
  );
  const clusterGapTicks = Math.max(1, Math.round(Math.max(1, ppq) / 12));
  const groups: number[][] = [];
  for (const idx of order) {
    const last = groups[groups.length - 1];
    if (
      last &&
      (notes[idx].ticks - notes[last[0]].ticks <= clusterGapTicks ||
        notes[idx].time - notes[last[0]].time <= CHORD_CLUSTER_SEC)
    ) {
      last.push(idx);
    } else {
      groups.push([idx]);
    }
  }

  let lhCenter = Math.min(52, minP + 10);
  let rhCenter = Math.max(68, maxP - 10);
  // Track currently held notes per hand to enforce physical finger-span impossibility!
  const heldRh: Array<{ p: number; end: number }> = [];
  const heldLh: Array<{ p: number; end: number }> = [];

  for (const grp of groups) {
    grp.sort((a, b) => notes[a].midi - notes[b].midi);
    const grpStart = notes[grp[0]].time;

    // Prune notes released before this attack
    let wRh = 0;
    let rhHeldLo = 127;
    let rhHeldHi = 0;
    for (let i = 0; i < heldRh.length; i++) {
      if (heldRh[i].end > grpStart + 0.03) {
        heldRh[wRh++] = heldRh[i];
        if (heldRh[i].p < rhHeldLo) rhHeldLo = heldRh[i].p;
        if (heldRh[i].p > rhHeldHi) rhHeldHi = heldRh[i].p;
      }
    }
    heldRh.length = wRh;

    let wLh = 0;
    let lhHeldLo = 127;
    let lhHeldHi = 0;
    for (let i = 0; i < heldLh.length; i++) {
      if (heldLh[i].end > grpStart + 0.03) {
        heldLh[wLh++] = heldLh[i];
        if (heldLh[i].p < lhHeldLo) lhHeldLo = heldLh[i].p;
        if (heldLh[i].p > lhHeldHi) lhHeldHi = heldLh[i].p;
      }
    }
    heldLh.length = wLh;

    const m = grp.length;
    let bestK = 0;
    let bestCost = Infinity;

    for (let k = 0; k <= m; k++) {
      let cost = 0;
      if (k > 0) {
        const lhLo = notes[grp[0]].midi;
        const lhHi = notes[grp[k - 1]].midi;
        const lhSpan = lhHi - lhLo;
        if (lhSpan > 14) cost += (lhSpan - 14) * 18;
        else if (k >= 4 && lhSpan >= 11) cost += (lhSpan - 10) * 3.0;
        if (wLh > 0) {
          const effLhSpan = Math.max(lhHi, lhHeldHi) - Math.min(lhLo, lhHeldLo);
          if (effLhSpan > 14) cost += (effLhSpan - 14) * 3.0;
        }
        // Per-note center distance so splitting never pays a fake 2x cardinality penalty vs 1-hand!
        for (let i = 0; i < k; i++) {
          const p = notes[grp[i]].midi;
          cost += Math.abs(p - lhCenter) * 0.52 + Math.max(0, p - 70) * 3.4;
        }
      }
      if (k < m) {
        const rhLo = notes[grp[k]].midi;
        const rhHi = notes[grp[m - 1]].midi;
        const rhSpan = rhHi - rhLo;
        if (rhSpan > 14) cost += (rhSpan - 14) * 18;
        else if (m - k >= 4 && rhSpan >= 11) cost += (rhSpan - 10) * 3.0;
        if (wRh > 0) {
          const effRhSpan = Math.max(rhHi, rhHeldHi) - Math.min(rhLo, rhHeldLo);
          // While RH sustains a higher melody note, striking lower inner accompaniment tones
          // > 9 semitones below the held note physically belongs to the free Left Hand!
          if (effRhSpan > 9) cost += (effRhSpan - 9) * 7.5;
        }
        for (let i = k; i < m; i++) {
          const p = notes[grp[i]].midi;
          cost += Math.abs(p - rhCenter) * 0.52 + Math.max(0, 54 - p) * 3.6;
        }
      }
      // Prefer splitting across wide inter-hand gaps OR voice-duration boundaries (sustained melody
      // over shorter chord accompaniment); resist splitting a compact low/mid 2-3 note LH grip!
      if (k > 0 && k < m) {
        const nLo = notes[grp[k - 1]];
        const nHi = notes[grp[k]];
        const gap = nHi.midi - nLo.midi;
        const fullSpan = notes[grp[m - 1]].midi - notes[grp[0]].midi;
        const durRatio =
          Math.max(nLo.duration, nHi.duration) /
          Math.max(0.04, Math.min(nLo.duration, nHi.duration));
        const hasDurBoundary = durRatio >= 1.45;
        if (hasDurBoundary) {
          cost -= 5.0;
        } else if (gap <= 4) {
          cost += (5 - gap) * 1.1;
        }
        // Only reward wide inter-hand gaps when the whole chord actually spans > 10 semitones
        // or reaches well into the treble (prevents splitting 2-note LH 6ths like [55, 63]!)
        if (gap > 4 && (fullSpan > 10 || notes[grp[m - 1]].midi >= 68)) {
          cost -= Math.min(14, gap - 4) * 0.9;
        }
        // Favor keeping a 2-3 note lower accompaniment triad (span <= 10) intact in LH under a melody top note
        const lhSpanHere = nLo.midi - notes[grp[0]].midi;
        if (k >= 2 && lhSpanHere <= 10 && fullSpan > 10 && nLo.midi <= 68) {
          cost -= 4.2;
        }
      }
      if (m === 1) {
        const p = notes[grp[0]].midi;
        cost += k === 1 ? Math.max(0, p - 62) * 0.9 : Math.max(0, 58 - p) * 0.9;
      }
      if (
        k === 0 &&
        m >= 2 &&
        wRh > 0 &&
        notes[grp[m - 1]].midi <= 68 &&
        rhHeldHi - notes[grp[0]].midi >= 9
      ) {
        cost += 14.0;
      }
      if (cost < bestCost) {
        bestCost = cost;
        bestK = k;
      }
    }

    for (let i = 0; i < bestK; i++) {
      const idx = grp[i];
      hands[idx] = 'lh';
      heldLh.push({
        p: notes[idx].midi,
        end: notes[idx].time + Math.max(0.03, notes[idx].duration),
      });
    }
    for (let i = bestK; i < m; i++) {
      const idx = grp[i];
      hands[idx] = 'rh';
      heldRh.push({
        p: notes[idx].midi,
        end: notes[idx].time + Math.max(0.03, notes[idx].duration),
      });
    }

    if (bestK > 0) {
      const lhMean = 0.5 * (notes[grp[0]].midi + notes[grp[bestK - 1]].midi);
      // Keep LH center anchored in reasonable bass-tenor range (avoid over-pulling to sub-bass Eb2)
      const clampedLhMean = Math.max(46, Math.min(60, lhMean));
      lhCenter = lhCenter * 0.75 + clampedLhMean * 0.25;
    }
    if (bestK < m) {
      const rhMean = 0.5 * (notes[grp[bestK]].midi + notes[grp[m - 1]].midi);
      const clampedRhMean = Math.max(58, Math.min(78, rhMean));
      rhCenter = rhCenter * 0.75 + clampedRhMean * 0.25;
    }
  }

  return hands;
}

function buildChroma(pitches: number[]): Float32Array {
  const chroma = new Float32Array(12);
  for (const p of pitches) {
    // Include weak fifth overtone (+7 semitones) matching acoustic piano harmonic energy
    chroma[p % 12] += 1.0;
    chroma[(p + 7) % 12] += 0.22;
  }
  let norm = 0;
  for (let i = 0; i < 12; i++) norm += chroma[i] * chroma[i];
  if (norm > 1e-9) {
    const inv = 1 / Math.sqrt(norm);
    for (let i = 0; i < 12; i++) chroma[i] *= inv;
  }
  return chroma;
}

function uniqueSorted(arr: number[]): number[] {
  if (arr.length <= 1) return arr;
  arr.sort((a, b) => a - b);
  const out = [arr[0]];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] !== arr[i - 1]) out.push(arr[i]);
  }
  return out;
}

function findTimelineBar(timeline: ScoreTimeline, scoreTime: number): number {
  if (!timeline.length) return 0;
  let lo = 0;
  let hi = timeline.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >>> 1;
    if (timeline[mid].scoreStart <= scoreTime + 1e-4) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function findNearestCue(cues: ScoreTimeline[number]['cues'], scoreTime: number): number {
  if (!cues.length) return -1;
  let bestIdx = 0;
  let bestDiff = Math.abs(cues[0].start - scoreTime);
  for (let i = 1; i < cues.length; i++) {
    const diff = Math.abs(cues[i].start - scoreTime);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    } else if (cues[i].start > scoreTime + 0.05) {
      break;
    }
  }
  return bestIdx;
}

function normalizeWeights(weights: Float32Array): Float32Array {
  const n = weights.length;
  if (n === 0) return weights;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += weights[i];
  if (sum > 1e-6) {
    const scale = n / sum;
    for (let i = 0; i < n; i++) weights[i] *= scale;
  } else {
    weights.fill(1.0);
  }
  return weights;
}

function addOrnamentPitches(ev: ScoreEvent, extra: number[]): void {
  const merged = ev.ornamentPitches ? [...ev.ornamentPitches] : [];
  for (const p of extra) {
    if (Number.isInteger(p) && p >= MIN_MIDI && p <= MAX_MIDI && !merged.includes(p)) {
      merged.push(p);
    }
  }
  if (merged.length > 0) {
    merged.sort((a, b) => a - b);
    ev.ornamentPitches = merged;
  }
}

/**
 * Compile MIDI + optional `followTimeline` + optional musical annotations & Rubato priors
 * into a `CompiledScore`. When `timeline` is omitted (e.g., offline MIDI-only benchmarks),
 * synthetic bars are synthesized from the MIDI time signature so the exact same code runs everywhere.
 */
export function compileScoreForFollow(
  midi: Midi,
  timeline?: ScoreTimeline,
  options?: ScoreFollowCompileOptions,
): CompiledScore {
  const handMap = classifyTrackHands(midi);
  const ppq = midi.header.ppq || 384;
  const era = inferScoreEra(options?.composer);

  // Build canonical (ticks, pitch) index map matching `ornaments.ts` & `arpeggio.ts`
  const allMidiNotes = midi.tracks
    .flatMap((t) => (t.channel === 9 ? [] : t.notes))
    .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
  const scoreIndexByNote = new Map<(typeof allMidiNotes)[number], number>();
  for (let i = 0; i < allMidiNotes.length; i++) {
    scoreIndexByNote.set(allMidiNotes[i], i);
  }

  const rawNotes: RawNote[] = [];
  midi.tracks.forEach((track, idx) => {
    const role = handMap.get(idx);
    if (!role) return;
    const splitHands = role === 'split' ? classifySingleTrackNoteHands(track.notes, ppq) : null;
    for (let i = 0; i < track.notes.length; i++) {
      const n = track.notes[i];
      if (n.midi < MIN_MIDI || n.midi > MAX_MIDI) continue;
      const hand: 'rh' | 'lh' = splitHands ? splitHands[i] : role === 'lh' ? 'lh' : 'rh';
      rawNotes.push({
        pitch: n.midi,
        ticks: n.ticks,
        start: Math.max(0, n.time),
        end: Math.max(n.time + 0.03, n.time + n.duration),
        velocity: n.velocity,
        hand,
        scoreNoteIndex: scoreIndexByNote.get(n) ?? -1,
      });
    }
  });

  rawNotes.sort((a, b) => a.start - b.start || a.pitch - b.pitch);

  // Cluster notes whose onsets fall within CHORD_CLUSTER_SEC into discrete chord events
  const clusters: Array<{ start: number; ticks: number; notes: RawNote[]; maxEnd: number }> = [];
  for (const n of rawNotes) {
    const last = clusters.at(-1);
    if (last && n.start - last.start <= CHORD_CLUSTER_SEC) {
      last.notes.push(n);
      if (n.end > last.maxEnd) last.maxEnd = n.end;
    } else {
      clusters.push({ start: n.start, ticks: n.ticks, notes: [n], maxEnd: n.end });
    }
  }

  // Maintain active sustained notes across events so each event knows both onsets and held notes
  const activePool: RawNote[] = [];
  const events: ScoreEvent[] = [];
  const eventByScoreNoteIndex = new Map<number, number>();
  const clusterMaxNoteEnd: number[] = [];
  const clusterPitchDurMaps: Array<Map<number, number>> = [];
  let rhTotal = 0;
  let lhTotal = 0;

  // Synthetic bar fallback when running pure-MIDI benchmarks without SVG layout
  const defaultBeatSec = midi.header.tempos[0]?.bpm ? 60 / midi.header.tempos[0].bpm : 0.5;
  const ts = midi.header.timeSignatures[0]?.timeSignature ?? [4, 4];
  const fallbackBarSec = defaultBeatSec * ts[0] * (4 / ts[1]);

  let prevTimelineIdx = -1;

  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i];
    const scoreTime = c.start;
    const nextTime =
      i + 1 < clusters.length ? clusters[i + 1].start : Math.max(scoreTime + 0.5, midi.duration);
    const duration = Math.max(0.03, nextTime - scoreTime);

    // Prune notes that finished before this event (leave tiny 25ms overlap margin)
    let write = 0;
    for (let k = 0; k < activePool.length; k++) {
      if (activePool[k].end > scoreTime + 0.025) {
        activePool[write++] = activePool[k];
      }
    }
    activePool.length = write;

    const onsetPitches: number[] = [];
    const rhOnsetPitches: number[] = [];
    const lhOnsetPitches: number[] = [];
    const pitchDur = new Map<number, number>();
    for (const n of c.notes) {
      onsetPitches.push(n.pitch);
      const d = n.end - n.start;
      const prevD = pitchDur.get(n.pitch) ?? 0;
      if (d > prevD) pitchDur.set(n.pitch, d);
      if (n.scoreNoteIndex >= 0 && !eventByScoreNoteIndex.has(n.scoreNoteIndex)) {
        eventByScoreNoteIndex.set(n.scoreNoteIndex, i);
      }
      if (n.hand === 'rh') {
        rhOnsetPitches.push(n.pitch);
        rhTotal++;
      } else {
        lhOnsetPitches.push(n.pitch);
        lhTotal++;
      }
      activePool.push(n);
    }

    let maxActiveEnd = c.maxEnd;
    const activePitches: number[] = [];
    const rhActivePitches: number[] = [];
    const lhActivePitches: number[] = [];
    for (const n of activePool) {
      activePitches.push(n.pitch);
      if (n.end > maxActiveEnd) maxActiveEnd = n.end;
      if (n.hand === 'rh') rhActivePitches.push(n.pitch);
      else lhActivePitches.push(n.pitch);
    }
    clusterMaxNoteEnd.push(maxActiveEnd);
    clusterPitchDurMaps.push(pitchDur);

    const uOnset = uniqueSorted(onsetPitches);
    const uRhOnset = uniqueSorted(rhOnsetPitches);
    const uLhOnset = uniqueSorted(lhOnsetPitches);
    const uActive = uniqueSorted(activePitches);
    const uRhActive = uniqueSorted(rhActivePitches);
    const uLhActive = uniqueSorted(lhActivePitches);

    let timelineIndex = 0;
    let measureNumber = 1;
    let rowIndex = 0;
    let cueIndex = -1;
    let pass = 0;

    if (timeline && timeline.length > 0) {
      timelineIndex = findTimelineBar(timeline, scoreTime);
      const entry = timeline[timelineIndex];
      measureNumber = entry.bar.number;
      rowIndex = entry.bar.row;
      pass = entry.pass;
      cueIndex = findNearestCue(entry.cues, scoreTime);
    } else {
      timelineIndex = Math.max(0, Math.floor((scoreTime + 1e-4) / Math.max(0.2, fallbackBarSec)));
      measureNumber = timelineIndex + 1;
      rowIndex = Math.floor(timelineIndex / 4);
    }

    const isBarStart = timelineIndex !== prevTimelineIdx;
    prevTimelineIdx = timelineIndex;

    events.push({
      index: i,
      scoreTime,
      duration,
      onsetPitches: uOnset,
      rhOnsetPitches: uRhOnset,
      lhOnsetPitches: uLhOnset,
      activePitches: uActive,
      rhActivePitches: uRhActive,
      lhActivePitches: uLhActive,
      chromaBoth: buildChroma(uActive),
      chromaRh: buildChroma(uRhActive),
      chromaLh: buildChroma(uLhActive),
      timelineIndex,
      measureNumber,
      rowIndex,
      cueIndex,
      pass,
      isBarStart,
      repeatFrom: [],
    });
  }

  // Compute median inter-onset interval for tempo & phrasing priors
  const iois = events
    .slice(0, -1)
    .map((e) => e.duration)
    .filter((d) => d >= 0.04 && d <= 4.0)
    .sort((a, b) => a - b);
  const medianIoi = iois.length ? iois[iois.length >> 1] : 0.25;

  // ── P0 #2: Explicit + Automatic Ornaments & Rolled Arpeggios / Hand-Asynchrony ──────────────
  if (options?.ornaments && options.ornaments.length > 0) {
    for (const mark of options.ornaments) {
      const hostIdx = eventByScoreNoteIndex.get(mark.index);
      if (hostIdx === undefined) continue;
      const hostEv = events[hostIdx];
      const pitches: number[] = [mark.pitch];
      if (mark.kind === 'mordent') {
        pitches.push(mark.lower);
        if (mark.tailTurn) pitches.push(mark.tailTurn.upper, mark.tailTurn.lower);
      } else if (mark.kind === 'trill' || mark.kind === 'prall') {
        pitches.push(mark.upper);
        if (
          mark.ending ||
          mark.tailTurn ||
          mark.start === 'below' ||
          mark.approach === mark.lower ||
          mark.departure === mark.lower
        ) {
          pitches.push(mark.lower);
        }
        if (mark.tailTurn) pitches.push(mark.tailTurn.upper, mark.tailTurn.lower);
      } else {
        // turn, reverseturn, prallmordent, upprall, downprall, tremolo
        pitches.push(mark.upper, mark.lower);
      }
      if (mark.approach !== undefined) pitches.push(mark.approach);
      if (mark.departure !== undefined) pitches.push(mark.departure);

      addOrnamentPitches(hostEv, pitches);
      // Propagate across simultaneous accompaniment events occurring while the ornament holds
      const endTime = hostEv.scoreTime + Math.max(0.05, mark.writtenDuration) - 0.02;
      for (let j = hostIdx + 1; j < events.length && events[j].scoreTime < endTime; j++) {
        addOrnamentPitches(events[j], pitches);
      }
    }
  }

  // Automatic MIDI trill / rapid-alternation detection (strictly rapid 32nd-note ornaments <= 85ms
  // and >= 4 alternating strikes so normal Classical 16th-note figures & Alberti bass are never mis-tagged)
  {
    const E = events.length;
    let i = 0;
    while (i + 3 < E) {
      const ev0 = events[i];
      if (ev0.duration > 0.085 || ev0.onsetPitches.length === 0) {
        i++;
        continue;
      }
      const pA = ev0.onsetPitches[ev0.onsetPitches.length - 1];
      const ev1 = events[i + 1];
      if (ev1.duration > 0.085 || ev1.onsetPitches.length === 0) {
        i++;
        continue;
      }
      const pB = ev1.onsetPitches[ev1.onsetPitches.length - 1];
      const diff = Math.abs(pB - pA);
      if (diff !== 1 && diff !== 2) {
        i++;
        continue;
      }
      let end = i + 1;
      while (
        end + 1 < E &&
        events[end].duration <= 0.085 &&
        events[end + 1].scoreTime - ev0.scoreTime <= 1.6
      ) {
        const nextEv = events[end + 1];
        if (nextEv.onsetPitches.length === 0) break;
        const pN = nextEv.onsetPitches[nextEv.onsetPitches.length - 1];
        const expected = (end + 1 - i) % 2 === 0 ? pA : pB;
        if (pN !== expected) break;
        end++;
      }
      const runLen = end - i + 1;
      if (runLen >= 4) {
        const pair = [pA, pB];
        for (let k = i; k <= end; k++) {
          addOrnamentPitches(events[k], pair);
        }
        i = end + 1;
      } else {
        i++;
      }
    }
  }

  // Explicit LilyPond / MusicXML arpeggio annotations
  if (options?.arpeggios && options.arpeggios.length > 0 && clusters.length > 0) {
    const tolTicks = Math.max(6, Math.round(ppq * 0.02));
    for (const arp of options.arpeggios) {
      if (!arp.den) continue;
      const targetTick = Math.round((ppq * 4.0 * arp.num) / arp.den);
      for (let i = 0; i < clusters.length; i++) {
        if (Math.abs(clusters[i].ticks - targetTick) <= tolTicks) {
          const ev = events[i];
          ev.isArpeggio = true;
          ev.rolledSpanSec = Math.max(
            ev.rolledSpanSec ?? 0,
            Math.min(0.32, 0.1 + 0.032 * Math.max(2, ev.onsetPitches.length)),
          );
          break;
        }
      }
    }
  }

  // Automatic wide-chord roll / romantic hand-asynchrony & rapid broken-chord arpeggio detection
  // (only tag non-rapid chords >= 0.24s so crisp Classical 16th-note runs stay un-smeared)
  const isExpressiveEra = era === 'romantic' || era === 'impressionist';
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const nOn = ev.onsetPitches.length;
    if (nOn >= 2 && ev.duration >= 0.24) {
      const span = ev.onsetPitches[nOn - 1] - ev.onsetPitches[0];
      const bothHandsStrike = ev.rhOnsetPitches.length > 0 && ev.lhOnsetPitches.length > 0;
      if (span >= 19 && nOn >= 4) {
        ev.isArpeggio = true;
        ev.rolledSpanSec = Math.max(ev.rolledSpanSec ?? 0, 0.18);
      } else if (
        nOn >= 4 ||
        (nOn >= 3 && span >= 14) ||
        (bothHandsStrike && (isExpressiveEra || span >= 17))
      ) {
        ev.rolledSpanSec = Math.max(
          ev.rolledSpanSec ?? 0,
          isExpressiveEra ? 0.14 : nOn >= 4 ? 0.13 : 0.105,
        );
      }
    }
  }

  // Detect already-rolled ascending/descending MIDI arpeggio sweeps (>= 3 rapid grace-like notes <= 55ms apart)
  {
    const E = events.length;
    let i = 0;
    while (i + 2 < E) {
      if (events[i].duration <= 0.055 && events[i].onsetPitches.length === 1) {
        let end = i;
        let dir = 0;
        const sweepPitches = [events[i].onsetPitches[0]];
        while (
          end + 1 < E &&
          events[end].duration <= 0.055 &&
          events[end + 1].onsetPitches.length <= 2 &&
          events[end + 1].scoreTime - events[i].scoreTime <= 0.24
        ) {
          const pNext = events[end + 1].onsetPitches[0];
          const pPrev = sweepPitches[sweepPitches.length - 1];
          const step = pNext - pPrev;
          if (Math.abs(step) < 2 || Math.abs(step) > 12) break;
          const stepDir = step > 0 ? 1 : -1;
          if (dir !== 0 && stepDir !== dir) break;
          dir = stepDir;
          sweepPitches.push(pNext);
          end++;
        }
        if (end - i >= 2) {
          const spanSec = Math.min(0.32, events[end].scoreTime - events[i].scoreTime + 0.08);
          for (let k = i; k <= end; k++) {
            events[k].isArpeggio = true;
            events[k].rolledSpanSec = Math.max(events[k].rolledSpanSec ?? 0, spanSec);
          }
          i = end + 1;
          continue;
        }
      }
      i++;
    }
  }

  // ── P2 #4: Lightweight Musical & OpuslinRubato Expressive Priors ───────────────────────────
  const E = events.length;
  // Index optional Rubato / performance notes by scoreTime for O(log N) matching
  type PerfEntry = { p: number; s: number; d: number; v: number; scoreTime: number };
  const perfSorted: PerfEntry[] = [];
  let perfMedVel = 76;
  if (options?.performanceNotes && options.performanceNotes.length > 0) {
    const vels: number[] = [];
    for (const pn of options.performanceNotes) {
      const st = pn.scoreTime ?? pn.s;
      const v = pn.v ?? 76;
      perfSorted.push({ p: pn.p, s: pn.s, d: pn.d, v, scoreTime: st });
      if (v > 0) vels.push(v);
    }
    perfSorted.sort((a, b) => a.scoreTime - b.scoreTime || a.p - b.p);
    if (vels.length > 0) {
      vels.sort((a, b) => a - b);
      perfMedVel = Math.max(24, vels[vels.length >> 1]);
    }
  }

  // Map each ScoreEvent to matched Rubato performance onset & per-pitch velocities (when available)
  const eventPerfStart = new Float64Array(E).fill(-1);
  const eventPerfMaxEnd = new Float64Array(E).fill(-1);
  const eventPerfVelByPitch: Array<Map<number, number> | null> = new Array(E).fill(null);

  if (perfSorted.length > 0) {
    let pCursor = 0;
    for (let i = 0; i < E; i++) {
      const ev = events[i];
      const t0 = ev.scoreTime;
      while (pCursor < perfSorted.length && perfSorted[pCursor].scoreTime < t0 - 0.045) {
        pCursor++;
      }
      let minS = Infinity;
      let maxEnd = -1;
      let velMap: Map<number, number> | null = null;
      for (let k = pCursor; k < perfSorted.length && perfSorted[k].scoreTime <= t0 + 0.045; k++) {
        const pn = perfSorted[k];
        if (ev.onsetPitches.includes(pn.p)) {
          if (pn.s < minS) minS = pn.s;
          if (pn.s + pn.d > maxEnd) maxEnd = pn.s + pn.d;
          if (!velMap) velMap = new Map<number, number>();
          const prevV = velMap.get(pn.p) ?? 0;
          if (pn.v > prevV) velMap.set(pn.p, pn.v);
        }
      }
      if (minS < Infinity) {
        eventPerfStart[i] = minS;
        eventPerfMaxEnd[i] = maxEnd;
        eventPerfVelByPitch[i] = velMap;
      }
    }
  }

  // Precompute local skyline (soprano melody contour) & bass floor in O(E) sliding windows
  const evTopPitch = new Int16Array(E);
  const evBotPitch = new Int16Array(E);
  for (let i = 0; i < E; i++) {
    const on = events[i].onsetPitches;
    evTopPitch[i] = on.length ? on[on.length - 1] : 60;
    evBotPitch[i] = on.length ? on[0] : 60;
  }

  const baseEraElasticity =
    era === 'impressionist'
      ? 1.28
      : era === 'romantic'
        ? 1.22
        : era === 'modern'
          ? 1.08
          : era === 'classical'
            ? 1.05
            : era === 'baroque'
              ? 1.0
              : 1.1;

  let lSky = 0;
  let rSky = 0;
  for (let i = 0; i < E; i++) {
    const ev = events[i];
    const t = ev.scoreTime;
    while (lSky < E && events[lSky].scoreTime < t - 0.65) lSky++;
    while (rSky < E && events[rSky].scoreTime <= t + 0.65) rSky++;

    let winTop = evTopPitch[i];
    let winBot = evBotPitch[i];
    for (let k = lSky; k < rSky; k++) {
      if (evTopPitch[k] > winTop) winTop = evTopPitch[k];
      if (evBotPitch[k] < winBot) winBot = evBotPitch[k];
    }

    const durMap = clusterPitchDurMaps[i];
    const velMap = eventPerfVelByPitch[i];

    const buildSalienceWeights = (pitches: number[]): Float32Array | undefined => {
      const m = pitches.length;
      if (m <= 1) return undefined;
      const w = new Float32Array(m);
      const topP = pitches[m - 1];
      const botP = pitches[0];
      for (let j = 0; j < m; j++) {
        const p = pitches[j];
        let sw = 1.0;
        if (p === topP) {
          // Melody soprano voice carries strongest tracking evidence
          sw = p >= winTop - 2 ? 1.32 : 1.2;
          const pd = durMap.get(p) ?? ev.duration;
          if (pd >= Math.max(0.45, medianIoi * 2.0)) sw += 0.08;
        } else if (p === botP && p <= 56) {
          // Structural harmonic bass anchor
          sw = ev.isBarStart || p <= winBot + 2 ? 1.24 : 1.14;
        } else {
          // Inner chord / accompaniment voices are softly voiced and easily masked
          sw = m >= 4 ? 0.72 : 0.8;
        }

        // Blend Rubato performance velocity salience when available
        if (velMap) {
          const v = velMap.get(p);
          if (v !== undefined) {
            const relVel = clamp(v / perfMedVel, 0.55, 1.55);
            sw = 0.45 * sw + 0.55 * relVel;
          }
        }
        w[j] = sw;
      }
      return normalizeWeights(w);
    };

    ev.pitchWeights = buildSalienceWeights(ev.onsetPitches);
    ev.rhPitchWeights = buildSalienceWeights(ev.rhOnsetPitches);
    ev.lhPitchWeights = buildSalienceWeights(ev.lhOnsetPitches);

    // Harmonic novelty vs previous event (chroma cosine distance)
    let harmNovelty = 0;
    if (i > 0) {
      let dot = 0;
      const cPrev = events[i - 1].chromaBoth;
      const cCur = ev.chromaBoth;
      for (let pc = 0; pc < 12; pc++) dot += cPrev[pc] * cCur[pc];
      harmNovelty = clamp(1.0 - dot, 0, 1);
    }

    // Rest gap / breath before the next event
    const nextEv = i + 1 < E ? events[i + 1] : null;
    const restGap = nextEv ? Math.max(0, nextEv.scoreTime - clusterMaxNoteEnd[i]) : 0.5;
    const isLongNote = ev.duration >= Math.max(0.6, medianIoi * 2.6);
    const nextIsBarStart = nextEv ? nextEv.isBarStart : true;
    const isCadenceEnd =
      (isLongNote && nextIsBarStart) ||
      (nextIsBarStart && harmNovelty >= 0.55 && ev.duration >= medianIoi * 1.8);

    // Duration elasticity & phrase breath
    let elasticity = baseEraElasticity;
    if (isLongNote) elasticity += 0.18;
    if (restGap >= 0.1) elasticity += 0.22;
    if (isCadenceEnd) elasticity += 0.18;
    if (ev.ornamentPitches && ev.ornamentPitches.length > 0) elasticity += 0.25;

    let breath = 0;
    if (restGap >= 0.1) breath = Math.max(breath, clamp(0.65 + restGap * 0.9, 0, 1));
    if (isCadenceEnd) breath = Math.max(breath, isLongNote ? 0.72 : 0.52);
    else if (isLongNote) breath = Math.max(breath, 0.45);
    if (ev.isBarStart && harmNovelty >= 0.6) breath = Math.max(breath, 0.35);

    // Derive empirical rubato tempo elasticity & breath pauses directly from Rubato performanceNotes
    if (
      nextEv &&
      eventPerfStart[i] >= 0 &&
      eventPerfStart[i + 1] > eventPerfStart[i] &&
      ev.duration >= 0.06
    ) {
      const perfIoi = eventPerfStart[i + 1] - eventPerfStart[i];
      const stretch = clamp(perfIoi / ev.duration, 0.55, 2.8);
      if (stretch > 1.15) {
        elasticity = Math.max(elasticity, clamp(stretch, 1.0, 2.5));
      } else if (stretch < 0.82) {
        elasticity = Math.min(elasticity, clamp(stretch + 0.12, 0.8, 1.0));
      }
      if (stretch >= 1.32 && (ev.duration >= 0.25 || nextIsBarStart)) {
        breath = Math.max(breath, clamp((stretch - 1.18) * 1.25, 0.4, 0.95));
      }
      if (eventPerfMaxEnd[i] > 0) {
        const perfBreathGap = eventPerfStart[i + 1] - eventPerfMaxEnd[i];
        if (perfBreathGap > restGap + 0.08) {
          breath = Math.max(breath, clamp(0.55 + perfBreathGap * 1.1, 0, 1));
        }
      }
    }

    ev.durationElasticity = Number(clamp(elasticity, 0.8, 2.5).toFixed(3));
    ev.phraseBreath = Number(clamp(breath, 0, 1).toFixed(3));
  }

  // Build bar spans
  const barMap = new Map<number, CompiledBarSpan>();
  for (const ev of events) {
    const existing = barMap.get(ev.timelineIndex);
    if (!existing) {
      const tlEntry = timeline?.[ev.timelineIndex];
      barMap.set(ev.timelineIndex, {
        timelineIndex: ev.timelineIndex,
        measureNumber: ev.measureNumber,
        rowIndex: ev.rowIndex,
        pass: ev.pass,
        scoreStart: tlEntry?.scoreStart ?? ev.scoreTime,
        scoreEnd: tlEntry?.scoreEnd ?? ev.scoreTime + ev.duration,
        firstEventIndex: ev.index,
        lastEventIndex: ev.index,
        sectionStartBarIndex: 0,
      });
    } else {
      existing.lastEventIndex = ev.index;
      if (!timeline) existing.scoreEnd = ev.scoreTime + ev.duration;
    }
  }
  const bars = [...barMap.values()].sort((a, b) => a.timelineIndex - b.timelineIndex);

  const linkBarEndToStart = (fromBar: CompiledBarSpan, toBar: CompiledBarSpan) => {
    const targetEv = events[toBar.firstEventIndex];
    if (!targetEv) return;
    // Link final event of `fromBar`; also include penultimate event ONLY when the final event
    // is a short tail/pickup near the end of the bar (never when the final event is a long cadence
    // chord occupying the second half of the bar, or beating beat 3 would prematurely skip the bar!).
    const lastEv = events[fromBar.lastEventIndex];
    const barDur = Math.max(0.1, fromBar.scoreEnd - fromBar.scoreStart);
    const shortTail =
      lastEv && lastEv.duration <= 0.45 && lastEv.scoreTime - fromBar.scoreStart >= barDur * 0.72;
    const startSrc = shortTail
      ? Math.max(fromBar.firstEventIndex, fromBar.lastEventIndex - 1)
      : fromBar.lastEventIndex;
    for (let s = startSrc; s <= fromBar.lastEventIndex; s++) {
      if (s !== targetEv.index && !targetEv.repeatFrom.includes(s)) {
        targetEv.repeatFrom.push(s);
      }
    }
  };

  // Wire full repeat / volta / practice-loop branch edges AND annotate section starts & repeat signs
  if (bars.length > 1) {
    const occsByMeasure = new Map<number, number[]>();
    bars.forEach((b, idx) => {
      let list = occsByMeasure.get(b.measureNumber);
      if (!list) {
        list = [];
        occsByMeasure.set(b.measureNumber, list);
      }
      list.push(idx);
    });

    // Track current musical/repeat section start so restarting a section is always a fast local jump
    let currentSectionStart = bars[0].timelineIndex;
    const repeatEndBarIdx = new Set<number>();

    for (let i = 0; i < bars.length; i++) {
      const cur = bars[i];
      cur.sectionStartBarIndex = currentSectionStart;
      if (i + 1 >= bars.length) break;
      const next = bars[i + 1];

      // Case 1: Written repeat-back jump (printed measure goes backward or stays on same measure, e.g. K.545 m28 -> m1)
      if (
        next.measureNumber <= cur.measureNumber &&
        !(next.measureNumber === cur.measureNumber && next.pass === cur.pass)
      ) {
        cur.repeatBackToBarIndex = next.timelineIndex;
        repeatEndBarIdx.add(i);
        currentSectionStart = next.timelineIndex;

        // 1a. Allow skipping the repeat on pass 1: jump from `cur` to the continuation *after* the later pass of `cur`
        const curOccs = occsByMeasure.get(cur.measureNumber) ?? [];
        const laterPos = curOccs.find((pos) => pos > i);
        if (laterPos !== undefined) {
          const afterLater = bars[laterPos + 1];
          if (afterLater) {
            cur.repeatSkipToBarIndex = afterLater.timelineIndex;
            linkBarEndToStart(cur, afterLater);
          }
          // 1b. Practice-loop extra repeat: after finishing the later pass too, allow looping back to `next` again!
          linkBarEndToStart(bars[laterPos], next);
        }

        // 1c. Also link Volta-1 end (`cur`) to the next printed measure (`cur.measureNumber + 1`, Volta 2) if present later
        const nextPrintedOccs = occsByMeasure.get(cur.measureNumber + 1) ?? [];
        const skipPos = nextPrintedOccs.find((pos) => pos > i + 1);
        if (skipPos !== undefined) {
          if (cur.repeatSkipToBarIndex === undefined) {
            cur.repeatSkipToBarIndex = bars[skipPos].timelineIndex;
          }
          linkBarEndToStart(cur, bars[skipPos]);
        }
      }

      // Case 2: Volta skip jump (printed measure jumps forward > +1, e.g., Satie m31 -> m40 or Für Elise m20 -> m22)
      if (next.measureNumber > cur.measureNumber + 1) {
        const curOccs = occsByMeasure.get(cur.measureNumber) ?? [];
        for (const earlierPos of curOccs) {
          if (earlierPos < i) {
            bars[earlierPos].repeatSkipToBarIndex = next.timelineIndex;
            linkBarEndToStart(bars[earlierPos], next);
          }
        }
      }
    }

    // Second pass: ensure the first bar after a repeat-end's final pass also opens a new section (e.g. K.545 Development m29)
    let secStart = bars[0].timelineIndex;
    for (let i = 0; i < bars.length; i++) {
      if (i > 0) {
        const prev = bars[i - 1];
        const cur = bars[i];
        if (cur.measureNumber <= prev.measureNumber || cur.measureNumber > prev.measureNumber + 1) {
          secStart = cur.timelineIndex;
        } else if (
          prev.pass > 0 &&
          cur.pass === prev.pass &&
          bars.some(
            (b, idx) =>
              repeatEndBarIdx.has(idx) && b.measureNumber === prev.measureNumber && idx < i - 1,
          )
        ) {
          secStart = cur.timelineIndex;
        }
      }
      bars[i].sectionStartBarIndex = secStart;
    }
  }

  return {
    events,
    bars,
    totalScoreDuration: Math.max(
      midi.duration,
      events.at(-1) ? events.at(-1)!.scoreTime + events.at(-1)!.duration : 0,
    ),
    hasTwoHands: rhTotal > 0 && lhTotal > 0,
    medianIoi,
    era,
  };
}
