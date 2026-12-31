import type { Midi } from '@tonejs/midi';
import { handsFor } from '../scoreStructure';
import type { SimpleNote } from '../arpeggio';
import type { Performance, TempoAnchor } from './types';

// Each value is a signed percentage relative to the original OpuslinRubato take.
export const naturalStyle = {
  speed: 0,
  freedom: 0,
  rubato: 0,
  touch: 0,
  melody: 0,
  lhSoftness: 0,
  legato: 0,
  pedal: 0,
  ornaments: 0,
};
export type Interpretation = typeof naturalStyle;
export interface VirtuosoSource {
  original: Performance;
  style: Interpretation;
}

// Older history entries predate the rate control.
function speedRatio(style?: Interpretation) {
  return 1 + (style?.speed ?? 0) / 100;
}

// Interpolate between complete beat clocks. Every interval stays positive,
// including when moving directly between two live slider settings.
export function timeChange(tempo?: TempoAnchor[], to = naturalStyle, from = naturalStyle) {
  const before = speedRatio(from),
    after = speedRatio(to);
  if (!tempo?.length || from.rubato === to.rubato) {
    return before === after ? undefined : (s: number) => (s * before) / after;
  }
  const at = (beat: TempoAnchor, amount: number) =>
    beat[0] + ((beat[amount < 0 ? 1 : 2] - beat[0]) * Math.abs(amount)) / 100;
  const adjust = interpolateOffsets(
    tempo.map((beat) => {
      const time = at(beat, from.rubato);
      return { time, offset: at(beat, to.rubato) - time };
    }),
  );
  return (s: number) => adjust(s * before) / after;
}

// Expand ornaments and rolls at the original rate first. Scaling principal
// notes alone would change the number of notes in a trill.
export function retimeNotes(notes: SimpleNote[], warp?: (s: number) => number) {
  if (!warp) return notes;
  return notes.map((n) => {
    const s = warp(n.s);
    return {
      ...n,
      s,
      d: warp(n.s + n.d) - s,
      keyDuration: n.keyDuration == null ? undefined : warp(n.s + n.keyDuration) - s,
    };
  });
}

const bound = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

// History saved before beat clocks used sparse score/performance correspondences.
// Alter local tempo deviations, keeping the endpoints, attack order, chord
// alignment and the pedal clock together. Ignore rolled/out-of-order onsets.
function legacyTempoMap(notes: SimpleNote[], amount: number) {
  const identity = (s: number) => s;
  if (!amount || notes.length < 2) return identity;
  const anchors: { score: number; time: number; offset: number }[] = [];
  for (const n of notes) {
    if (n.scoreTime == null) continue;
    const last = anchors.at(-1);
    if (last && (n.scoreTime - last.score < 0.45 || n.s - last.time < 0.12)) continue;
    anchors.push({ score: n.scoreTime, time: n.s, offset: 0 });
  }
  if (anchors.length < 3) return identity;
  const first = anchors[0],
    last = anchors.at(-1)!;
  const scale = (last.time - first.time) / (last.score - first.score);
  for (let i = 1; i < anchors.length - 1; i++) {
    const prev = anchors[i - 1],
      a = anchors[i],
      next = anchors[i + 1];
    const steady = first.time + (a.score - first.score) * scale;
    // Limit the change to a fraction of either interval so no segment reverses.
    const max = Math.min(0.24, 0.4 * (a.time - prev.time), 0.4 * (next.time - a.time));
    a.offset = amount * bound((a.time - steady) * 0.65, -max, max);
  }
  return interpolateOffsets(anchors);
}

function interpolateOffsets(anchors: { time: number; offset: number }[]) {
  const first = anchors[0],
    last = anchors[anchors.length - 1];
  return (s: number) => {
    if (s <= first.time || s >= last.time) return s;
    let lo = 0,
      hi = anchors.length - 1;
    while (lo + 1 < hi) {
      const m = (lo + hi) >>> 1;
      if (anchors[m].time <= s) lo = m;
      else hi = m;
    }
    const a = anchors[lo],
      b = anchors[hi];
    return s + a.offset + ((b.offset - a.offset) * (s - a.time)) / (b.time - a.time);
  };
}

// Keep the same note order as the model. Reuse the score’s staff and
// track assignments so an isolated bass note isn't treated as the melody.
const scoreCache = new WeakMap<Midi, { d: number; v: number; voice: number; isLeft: boolean }[]>();
function scoreReference(midi: Midi) {
  const cached = scoreCache.get(midi);
  if (cached) return cached;
  const notes = midi.tracks
    .flatMap((track) => track.notes)
    .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi)
    .map((n) => ({ p: n.midi, s: n.time, d: n.duration, v: Math.round(n.velocity * 127) }));
  const { hand } = handsFor(midi, notes);
  const upper = new Map<number, number>();
  for (const n of notes)
    if (hand.get(n) === 'right') upper.set(n.s, Math.max(n.p, upper.get(n.s) ?? 0));
  const ref = notes.map((n) => {
    const isLeft = hand.get(n) === 'left';
    return {
      v: n.v,
      d: n.d,
      isLeft,
      voice: isLeft ? -0.8 : n.p === upper.get(n.s) ? 1 : -0.35,
    };
  });
  scoreCache.set(midi, ref);
  return ref;
}

// Rebuild from the untouched model output on every edit, never from an
// already sustained or ornamented rendition. Keep score indices stable.
export function interpret({ original, style }: VirtuosoSource, score: Midi): Performance {
  // Beat-clock rubato and overall speed are applied after ornament expansion.
  const legacyRubato = original.tempo ? 0 : style.rubato;
  const lhSoft = style.lhSoftness ?? 0;
  if (
    !legacyRubato &&
    !style.freedom &&
    !style.touch &&
    !style.melody &&
    !lhSoft &&
    !style.legato &&
    !style.pedal
  )
    return original;
  const written = scoreReference(score);
  const { notes, pedals } = original;
  if (notes.length !== written.length) return original;
  const warp = legacyTempoMap(notes, legacyRubato / 100);
  const freedom = style.freedom / 100;
  const shaped = notes.map((n, i) => {
    const w = written[i];
    // Selective left-hand softening leaves the right-hand singing melody untouched
    // so softening accompaniment never pushes treble peaks into harsher velocity layers.
    const lhFactor = w.isLeft ? -lhSoft / 170 : w.voice < 0 ? (-lhSoft * 0.3) / 170 : 0;
    const gain = Math.pow(2, style.touch / 155 + (w.voice * style.melody) / 210 + lhFactor);
    const velocity = n.v + freedom * 0.65 * (n.v - w.v);
    const s = warp(n.s);
    const timeRatio = bound(n.d / Math.max(0.01, w.d), 0.6, 1.5);
    const duration =
      (warp(n.s + n.d) - s) * Math.pow(timeRatio, freedom * 0.5) * Math.pow(2, style.legato / 145);
    return { ...n, s, d: Math.max(0.01, duration), v: bound(Math.round(velocity * gain), 1, 127) };
  });
  // Piano keys must release before the same key is struck again.
  if (style.legato || freedom) {
    const next = new Map<number, number>();
    for (const n of shaped.toSorted((a, b) => b.s - a.s)) {
      const repeat = next.get(n.p);
      if (repeat != null && repeat > n.s)
        n.d = Math.min(n.d, Math.max(0.005, repeat - n.s - 0.008));
      next.set(n.p, n.s);
    }
  }
  const depth = style.pedal / 100;
  const adjusted = pedals.map((cc) => {
    const time = warp(cc.time);
    if (cc.number !== 64 || cc.value === 0) return { ...cc, time };
    if (depth <= -0.95) return { ...cc, time, value: 0 };
    const value = depth < 0 ? cc.value * (1 + depth) : cc.value + (127 - cc.value) * depth;
    return { ...cc, time, value: Math.round(value) };
  });
  // Even a fully depressed written pedal can sound warmer. Narrow the gap
  // before the next stroke without erasing a single change of harmony.
  if (depth > 0) {
    let up: (typeof adjusted)[number] | undefined;
    for (const cc of adjusted) {
      if (cc.number !== 64) continue;
      if (up && cc.value) up.time += depth * Math.min(0.12, (cc.time - up.time) * 0.65);
      up = cc.value ? undefined : cc;
    }
    adjusted.sort((a, b) => a.time - b.time);
  }
  return { notes: shaped, pedals: adjusted };
}
