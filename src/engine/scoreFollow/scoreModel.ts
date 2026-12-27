/**
 * Compiles an Opuslin score (`@tonejs/midi` + `FollowScore` timeline) into an
 * alignment-ready `CompiledScore` event graph with:
 *   - Simultaneous chord clustering (35 ms tolerance)
 *   - Right-hand / Left-hand note partitioning for single-hand practice
 *   - Expected 12-bin chroma templates (both, RH, LH)
 *   - Repeat / volta branch edges so pianists can take OR skip written repeats
 *   - Exact mapping back to `FollowScore` rows, measures, and cue columns
 */

import type { Midi } from '@tonejs/midi';
import type { followTimeline } from '../followScore';
import type { CompiledBarSpan, CompiledScore, ScoreEvent } from './types';

export type ScoreTimeline = ReturnType<typeof followTimeline>;

const MIN_MIDI = 21;
const MAX_MIDI = 108;
const CHORD_CLUSTER_SEC = 0.038;

interface RawNote {
  pitch: number;
  start: number;
  end: number;
  velocity: number;
  hand: 'rh' | 'lh';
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

/**
 * Compile MIDI + optional `followTimeline` into a `CompiledScore`.
 * When `timeline` is omitted (e.g., offline MIDI-only benchmarks), synthetic bars
 * are synthesized from the MIDI time signature so the exact same code runs everywhere.
 */
export function compileScoreForFollow(midi: Midi, timeline?: ScoreTimeline): CompiledScore {
  const handMap = classifyTrackHands(midi);
  const rawNotes: RawNote[] = [];

  midi.tracks.forEach((track, idx) => {
    const role = handMap.get(idx);
    if (!role) return;
    for (const n of track.notes) {
      if (n.midi < MIN_MIDI || n.midi > MAX_MIDI) continue;
      const hand: 'rh' | 'lh' = role === 'split' ? (n.midi >= 60 ? 'rh' : 'lh') : role;
      rawNotes.push({
        pitch: n.midi,
        start: Math.max(0, n.time),
        end: Math.max(n.time + 0.03, n.time + n.duration),
        velocity: n.velocity,
        hand,
      });
    }
  });

  rawNotes.sort((a, b) => a.start - b.start || a.pitch - b.pitch);

  // Cluster notes whose onsets fall within CHORD_CLUSTER_SEC into discrete chord events
  const clusters: Array<{ start: number; notes: RawNote[] }> = [];
  for (const n of rawNotes) {
    const last = clusters.at(-1);
    if (last && n.start - last.start <= CHORD_CLUSTER_SEC) {
      last.notes.push(n);
    } else {
      clusters.push({ start: n.start, notes: [n] });
    }
  }

  // Maintain active sustained notes across events so each event knows both onsets and held notes
  const activePool: RawNote[] = [];
  const events: ScoreEvent[] = [];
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
    for (const n of c.notes) {
      onsetPitches.push(n.pitch);
      if (n.hand === 'rh') {
        rhOnsetPitches.push(n.pitch);
        rhTotal++;
      } else {
        lhOnsetPitches.push(n.pitch);
        lhTotal++;
      }
      activePool.push(n);
    }

    const activePitches: number[] = [];
    const rhActivePitches: number[] = [];
    const lhActivePitches: number[] = [];
    for (const n of activePool) {
      activePitches.push(n.pitch);
      if (n.hand === 'rh') rhActivePitches.push(n.pitch);
      else lhActivePitches.push(n.pitch);
    }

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
          // Also mark the later pass's repeat-back loop option if it doesn't already repeat elsewhere
          if (bars[laterPos].repeatBackToBarIndex === undefined) {
            // Note: do NOT set repeatBackToBarIndex on the final pass (default continuation is forward!),
            // only keep the HMM edge in `repeatFrom` so an extra practice repeat is caught immediately.
          }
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
        // Connect earlier passes of the pre-volta bar (`cur.measureNumber`) directly to Volta 2 (`next`),
        // so pianists who skip the 1st-ending repeat jump straight into the 2nd ending cleanly!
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
          // Just exited a repeated section into new material (e.g., K.545 m28 p1 -> m29 p1)!
          secStart = cur.timelineIndex;
        }
      }
      bars[i].sectionStartBarIndex = secStart;
    }
  }

  // Compute median inter-onset interval for tempo priors
  const iois = events
    .slice(0, -1)
    .map((e) => e.duration)
    .filter((d) => d >= 0.04 && d <= 4.0)
    .sort((a, b) => a - b);
  const medianIoi = iois.length ? iois[iois.length >> 1] : 0.25;

  return {
    events,
    bars,
    totalScoreDuration: Math.max(
      midi.duration,
      events.at(-1) ? events.at(-1)!.scoreTime + events.at(-1)!.duration : 0,
    ),
    hasTwoHands: rhTotal > 0 && lhTotal > 0,
    medianIoi,
  };
}
