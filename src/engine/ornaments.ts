import type { Midi } from '@tonejs/midi';
import type { Note } from '@tonejs/midi/dist/Note';
import type { SimpleNote } from './arpeggio';
import type { PerformanceMarks } from './performance/types';

export type OrnamentJointContext =
  | readonly [phraseTension: number, posInPhrase: number, isCadence: number, logTempoLocal: number]
  | readonly [
      phraseTension: number,
      posInPhrase: number,
      isCadence: number,
      logTempoLocal: number,
      pVel: number,
      pTempo: number,
      pTension: number,
      pSep: number,
      pAsync: number,
      pBreath: number,
      barClimaxPrior: number,
      themeOccIdx: number,
      voiceCantabile: number,
      voiceOverlap: number,
      sameStreamNextIoi: number,
      barOrnDensity: number,
    ];

export type NeuralOrnamentRealizer = (
  host: SimpleNote,
  mark: ScoreOrnament,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  styleId: number,
  flourish: number,
  jointCtx?: OrnamentJointContext,
  microGestureRaw?: readonly number[],
) => SimpleNote[] | null;

export type NeuralGraceGroupRealizer = (
  notes: SimpleNote[],
  marks: ScoreOrnament[],
  prev: SimpleNote | undefined,
  principal: SimpleNote | undefined,
  styleId: number,
  flourish: number,
  jointCtx?: OrnamentJointContext,
  microGestureRaw?: readonly number[],
) => SimpleNote[] | null;

export type NeuralChordTremoloRealizer = (
  leadA: SimpleNote,
  leadB: SimpleNote,
  markA: ScoreOrnament,
  count: number,
  spans: readonly [number, number],
  start: number,
  middle: number,
  prev: SimpleNote | undefined,
  next: SimpleNote | undefined,
  styleId: number,
  flourish: number,
  jointCtx?: OrnamentJointContext,
  microGestureRaw?: readonly number[],
) => { onsets: number[]; durs: number[]; velShifts: number[]; softRepeat: boolean } | null;

let activeNeuralRealizer: NeuralOrnamentRealizer | null = null;
let activeNeuralGraceGroupRealizer: NeuralGraceGroupRealizer | null = null;
let activeNeuralChordTremoloRealizer: NeuralChordTremoloRealizer | null = null;

export function registerNeuralOrnamentRealizer(fn: NeuralOrnamentRealizer | null) {
  activeNeuralRealizer = fn;
  if (!fn) {
    activeNeuralGraceGroupRealizer = null;
    activeNeuralChordTremoloRealizer = null;
  }
}
export function registerNeuralGroupRealizers(
  realizers: {
    graceGroup?: NeuralGraceGroupRealizer | null;
    chordTremolo?: NeuralChordTremoloRealizer | null;
  } | null,
) {
  activeNeuralGraceGroupRealizer = realizers?.graceGroup ?? null;
  activeNeuralChordTremoloRealizer = realizers?.chordTremolo ?? null;
}
export function hasNeuralOrnamentRealizer() {
  return activeNeuralRealizer !== null;
}

const kinds = [
  'trill',
  'prall',
  'mordent',
  'prallmordent',
  'turn',
  'reverseturn',
  'upprall',
  'downprall',
] as const;
type Kind = (typeof kinds)[number] | 'tremolo' | 'acciaccatura' | 'appoggiatura';
export interface Ornament {
  kind: Kind;
  printed?: boolean;
  /** Further written events on the same held note. */
  continuations?: number;
  tailTurn?: { offset: number; upper: number; lower: number };
  upper: number;
  lower: number;
  start?: 'upper' | 'below' | 'main';
  accelerate?: boolean;
  second?: number;
  last?: number;
  long?: boolean;
  approach?: number;
  departure?: number;
  beats?: number;
  /** One written tone of two alternating chords, in a single occurrence. */
  chordTremolo?: { pair: number; side: 0 | 1 };
  /** Shared group ID for simultaneous single-chord tremolos or consecutive grace runs. */
  group?: number;
  /** True when a trill is followed by an explicit written Nachschlag (closing turn / grace run). */
  nachschlag?: boolean;
  ending?: boolean;
}

// Indices follow the (onset, pitch) order used by every model. Store only
// decorated notes and their melodic neighbours; the written MIDI stays intact.
export interface ScoreOrnament extends Ornament {
  index: number;
  pitch: number;
  previous?: number;
  next?: number;
  writtenGap: number;
  quarterSeconds: number;
  writtenDuration: number;
  period?: 'baroque' | 'classical' | 'romantic';
  baroque?: boolean; // Earlier saved performances.
}

// Use conservative defaults only where the edition leaves phrasing open.
function ornamentPeriod(composer: string): ScoreOrnament['period'] {
  const name = composer.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/carl philipp|c\.?\s*p\.?\s*e\.?\s*bach|johann christian/i.test(name)) return 'classical';
  if (
    /\b(bach|handel|haendel|scarlatti|rameau|couperin|telemann|vivaldi|bwv)\b|巴赫|亨德尔|斯卡拉蒂/i.test(
      name,
    )
  )
    return 'baroque';
  if (/\b(mozart|haydn|beethoven|clementi|kuhlau)\b|莫扎特|海顿|贝多芬/i.test(name))
    return 'classical';
  if (
    /\b(chopin|schumann|schubert|liszt|brahms|mendelssohn|rachmaninoff|tchaikovsky|grieg|burgmuller)\b|肖邦|舒曼|舒伯特|李斯特|勃拉姆斯/i.test(
      name,
    )
  )
    return 'romantic';
}

interface Neighbours {
  previous?: Note;
  next?: Note;
}

export function collectOrnaments(
  midi: Midi,
  marks: Map<Note, Ornament>,
  composer: string,
  voiceOf: (note: Note) => string = () => '',
  links?: Map<Note, Neighbours>,
): ScoreOrnament[] {
  if (!marks.size) return [];
  const period = ornamentPeriod(composer);
  const ordered = midi.tracks
    .flatMap((track) => track.notes)
    .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
  const index = new Map(ordered.map((n, i) => [n, i]));
  const plan: ScoreOrnament[] = [];
  for (const track of midi.tracks) {
    const voices = new Map<string, Note[]>();
    for (const n of track.notes) {
      const voice = voiceOf(n);
      if (!voices.has(voice)) voices.set(voice, []);
      voices.get(voice)!.push(n);
    }
    for (const voice of voices.values())
      for (const [i, n] of voice.entries()) {
        const mark = marks.get(n);
        if (!mark) continue;
        let left = i - 1,
          right = i + 1;
        while (left >= 0 && voice[left].ticks === n.ticks) left--;
        while (right < voice.length && voice[right].ticks === n.ticks) right++;
        const adjacent = links?.get(n) ?? { previous: voice[left], next: voice[right] };
        plan.push({
          ...mark,
          index: index.get(n)!,
          pitch: n.midi,
          previous: adjacent.previous && index.get(adjacent.previous),
          next: adjacent.next && index.get(adjacent.next),
          writtenGap: adjacent.next ? adjacent.next.time - n.time : n.duration,
          writtenDuration: n.duration,
          quarterSeconds: midi.header.ticksToSeconds(n.ticks + midi.header.ppq) - n.time,
          period,
        });
      }
  }
  return plan;
}

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

function pitchesFor(mark: ScoreOrnament, span: number, interval: number, previous?: SimpleNote) {
  const { pitch: p, upper, lower, kind } = mark;
  const upperStart =
    mark.baroque ||
    mark.period === 'baroque' ||
    (mark.period === 'classical' && mark.writtenDuration >= mark.quarterSeconds);
  const start =
    mark.start ?? (kind === 'trill' && upperStart && previous?.p !== upper ? 'upper' : 'main');
  const first = start === 'upper' ? upper : start === 'below' ? lower : p;
  let pitches: number[];
  if (kind === 'turn' || kind === 'reverseturn') {
    const opening = kind === 'turn' ? upper : lower;
    const resolution = kind === 'turn' ? lower : upper;
    // Written counts include the initial attack. Keep the turn's resolving pair.
    const count = clamp(Math.round(mark.beats ?? (mark.start === 'main' ? 5 : 4)), 2, 2048);
    pitches = Array.from({ length: count - 2 }, (_, i) =>
      (i % 2 === 0) === (mark.start !== 'main') ? opening : p,
    );
    pitches.push(resolution, p);
    if (mark.start) pitches[0] = first;
  } else if (kind === 'upprall' || kind === 'downprall') {
    pitches = [kind === 'upprall' ? lower : upper, p, upper, p, upper, p];
  } else if (kind === 'prallmordent') {
    // Trillo und mordant: retain the upper preparation and lower resolution.
    const pairs = clamp(Math.round(span / (3.8 * interval)), 1, 4);
    pitches = Array.from({ length: pairs * 2 }, (_, i) => (i % 2 ? p : upper));
    pitches.push(lower, p);
  } else {
    const neighbour = kind === 'mordent' ? lower : upper;
    const defaultCount = kind === 'trill' ? Math.max(3, span / interval) : mark.long ? 5 : 3;
    const count = clamp(Math.round(mark.beats ?? defaultCount), 2, 2048);
    const pair = first === p ? [p, neighbour] : [neighbour, p];
    pitches = Array.from({ length: count }, (_, i) => pair[i % 2]);
    pitches[0] = first;
  }
  if (mark.approach !== undefined && mark.approach !== pitches[0]) pitches.unshift(mark.approach);
  if (mark.departure !== undefined) pitches.push(mark.departure, p);
  else if (mark.ending) pitches.push(lower, p);
  return pitches;
}

function performMark(
  n: SimpleNote,
  mark: ScoreOrnament,
  previous: SimpleNote | undefined,
  next: SimpleNote | undefined,
  character: number,
  flourish: number,
  styleId = 0,
  jointCtx?: OrnamentJointContext,
  microGestureRaw?: readonly number[],
): SimpleNote[] {
  if (activeNeuralRealizer && !mark.chordTremolo) {
    const realized = activeNeuralRealizer(
      n,
      mark,
      previous,
      next,
      styleId,
      flourish,
      jointCtx,
      microGestureRaw,
    );
    if (realized) return realized;
  }
  if (mark.kind === 'acciaccatura' || mark.kind === 'appoggiatura') {
    return [n];
  }
  const gap = next ? next.s - n.s : n.d;
  // A pedal tail or legato overlap is not extra time in which to insert attacks.
  const stretch = next && mark.writtenGap > 0 ? clamp(gap / mark.writtenGap, 0.4, 2.5) : 1;
  const writtenSpan = Math.min(gap, mark.writtenDuration * stretch);
  // Melodic ornaments occupy their written rhythmic slot (`writtenSpan`), never crushed
  // down to a pedaled single-note finger-lift duration `n.d`.
  const measured = mark.second !== undefined || mark.last !== undefined;
  const carry =
    measured ||
    mark.tailTurn ||
    mark.kind === 'tremolo' ||
    mark.kind === 'turn' ||
    mark.kind === 'reverseturn' ||
    mark.kind === 'prall' ||
    mark.kind === 'mordent' ||
    mark.kind === 'prallmordent' ||
    mark.kind === 'upprall' ||
    mark.kind === 'downprall' ||
    mark.kind === 'trill';
  const span = carry && next ? writtenSpan : Math.min(Math.max(0.045, n.d), writtenSpan);
  if (span < 0.018 || n.p !== mark.pitch) return [n];
  if (mark.kind === 'tremolo' && mark.beats) {
    const d = span / mark.beats;
    if (d < 0.002) return [n];
    return Array.from({ length: mark.beats }, (_, i) => ({
      p: (i % 2 === 0) === (mark.start === 'upper') ? mark.upper : mark.lower,
      s: n.s + i * d,
      d,
      v: n.v,
      scoreTime: n.scoreTime ?? n.s,
    }));
  }
  if (mark.tailTurn) {
    const { offset, upper, lower } = mark.tailTurn;
    const split = span * offset;
    const tail = { ...n, s: n.s + split, d: span - split, scoreTime: n.scoreTime ?? n.s };
    const headMark = {
      ...mark,
      tailTurn: undefined,
      writtenDuration: mark.writtenDuration * offset,
    };
    return [
      ...performMark(
        { ...n, d: split },
        { ...headMark, writtenGap: headMark.writtenDuration },
        previous,
        tail,
        character,
        flourish,
      ),
      ...performMark(
        tail,
        {
          ...headMark,
          kind: 'turn',
          upper,
          lower,
          writtenDuration: mark.writtenDuration * (1 - offset),
          writtenGap: mark.writtenGap - headMark.writtenDuration,
        },
        n,
        next,
        character,
        flourish,
      ),
    ];
  }
  const beat = mark.quarterSeconds * stretch;
  const detail = measured || mark.beats !== undefined ? 0 : flourish;
  const interval = clamp(
    (0.054 + 0.039 * beat + 0.012 * character) * (1 - detail * 0.3),
    0.043,
    0.095,
  );
  const pitches = pitchesFor(mark, span, interval, previous);
  if (
    mark.kind === 'trill' &&
    !mark.beats &&
    !mark.departure &&
    !mark.ending &&
    pitches.length >= 3
  ) {
    const wantEndMain = !(next && next.p === mark.pitch);
    const endsOnMain = pitches[pitches.length - 1] === mark.pitch;
    if (endsOnMain !== wantEndMain) pitches.push(wantEndMain ? mark.pitch : mark.upper);
  }
  if (
    pitches.some((p) => !Number.isInteger(p) || p < 0 || p > 127) ||
    span / pitches.length < 0.002
  )
    return [n];

  const last = pitches.length - 1;
  const prepared = mark.kind === 'prallmordent' || pitches[0] === mark.upper;
  const full = mark.kind === 'trill';
  const isTurn = mark.kind === 'turn' || mark.kind === 'reverseturn';
  const isShortWave = mark.kind === 'prall' || mark.kind === 'mordent';
  const isRomantic = mark.period === 'romantic' || !mark.period;
  // Smooth concert-pianist landing discipline (aligned with OrnamentNetV6 / MicroGestureHeadV12):
  // short/medium turns & pralls flow smoothly into `next` instead of rushing then stalling.
  let defaultLanding: number;
  if (full) {
    defaultLanding = last / (last + 0.35);
  } else if (isTurn) {
    const idealStep = isRomantic
      ? clamp(0.068 + 0.048 * beat, 0.082, 0.128)
      : clamp(0.054 + 0.034 * beat, 0.064, 0.104);
    defaultLanding =
      span <= pitches.length * idealStep * 1.25
        ? last / (pitches.length + 0.08)
        : clamp((last * idealStep) / span, 0.24, 0.78);
  } else if (isShortWave) {
    const idealStep = isRomantic
      ? clamp(0.056 + 0.026 * beat, 0.064, 0.088)
      : clamp(0.048 + 0.02 * beat, 0.052, 0.072);
    defaultLanding =
      span <= pitches.length * idealStep * 1.18
        ? last / (pitches.length + 0.12)
        : clamp((last * idealStep) / span, 0.18, 0.66);
  } else {
    defaultLanding = Math.min(
      prepared ? 0.78 : 0.62,
      ((last * interval) / span) * (prepared ? 1.12 : 0.92),
    );
  }
  // When only the second attack is written, fit the unwritten attacks after it.
  const inferredLanding =
    mark.second === undefined
      ? defaultLanding
      : mark.second + ((1 - mark.second) * (last - 1)) / last;
  const landing = clamp(mark.last ?? inferredLanding, 0.002, 0.999);
  const risingIntoMark = previous && previous.p < n.p;
  const leadWeight =
    isTurn || isShortWave
      ? (prepared ? 1.1 : 1.06) + 0.06 * character + (risingIntoMark ? 0.04 : 0)
      : prepared
        ? 1.24 + 0.16 * character + (risingIntoMark ? 0.12 : 0)
        : 1.08;
  const accelerate =
    mark.accelerate ??
    (full && last > 4 && last <= 12 && mark.period !== 'classical' && mark.period !== 'baroque');
  const firstWeight = accelerate ? Math.max(1.3, leadWeight) : leadWeight;
  const second =
    last === 1
      ? landing
      : clamp(
          mark.second ?? (landing * firstWeight) / (firstWeight + last - 1),
          0.001,
          landing - 0.001,
        );
  const onsets = [0, second];
  if (last > 1) {
    const weights = Array.from({ length: last - 1 }, (_, i) =>
      accelerate ? 1.2 - (0.35 * i) / Math.max(1, last - 2) : 1,
    );
    const total = weights.reduce((a, b) => a + b, 0);
    for (const weight of weights)
      onsets.push(onsets.at(-1)! + ((landing - second) * weight) / total);
  }
  const direction = clamp(((next?.v ?? n.v) - n.v) / 24, -1, 1);
  const melodicLift = next && next.p > n.p ? 0.035 : 0;
  return pitches.map((p, i) => {
    const fraction = onsets[i];
    const offset = fraction * span;
    const emphasis =
      i === 0
        ? prepared
          ? 1.0
          : 0.98
        : i === last
          ? full
            ? 0.9
            : 0.96
          : 0.85 + 0.04 * (p === n.p ? 1 : 0);
    return {
      p,
      s: n.s + offset,
      scoreTime: n.scoreTime ?? n.s,
      d: i === last ? span - offset : (onsets[i + 1] - fraction) * span,
      v: clamp(
        Math.round(
          n.v *
            (emphasis +
              (0.07 * direction + melodicLift) * fraction +
              (p !== mark.pitch ? 0.12 * detail : 0)),
        ),
        1,
        127,
      ),
    };
  });
}

// Principal notes may already have been reordered by arpeggio restoration.
export function playOrnaments(
  notes: SimpleNote[],
  plan: ScoreOrnament[],
  seed = 0,
  flourish = 0,
  inspect?: (mark: ScoreOrnament, attacks: SimpleNote[]) => void,
  styleId = 0,
  ornamentContext?: Record<number, OrnamentJointContext>,
  microGesturePreds?: Record<number, readonly number[]>,
): SimpleNote[] {
  if (!plan.length) return notes;
  const expanded = ornamentAttacks(
    notes,
    plan,
    seed,
    flourish,
    inspect,
    styleId,
    ornamentContext,
    microGesturePreds,
  );
  return notes.flatMap((n) => expanded.get(n) ?? [n]).sort((a, b) => a.s - b.s || a.p - b.p);
}

// Keep the per-note mapping when the caller must retain individual MIDI
// tracks, programs, channels and their pedal events.
export function ornamentAttacks(
  notes: SimpleNote[],
  plan: ScoreOrnament[],
  seed = 0,
  flourish = 0,
  inspect?: (mark: ScoreOrnament, attacks: SimpleNote[]) => void,
  styleId = 0,
  ornamentContext?: Record<number, OrnamentJointContext>,
  microGesturePreds?: Record<number, readonly number[]>,
) {
  const byIndex = new Map(notes.map((n, i) => [n.scoreIndex ?? i, n]));
  const expanded = new Map<SimpleNote, SimpleNote[]>();
  // Use one clock per pair/group. Independent model offsets must not split a
  // vertical chord, even when the opposite chord has a different size.
  type Head = { mark: ScoreOrnament; note: SimpleNote };
  const pairs = new Map<number, [Head[], Head[]]>();
  const singleTremGroups = new Map<number, Head[]>();
  const graceGroups = new Map<number, Head[]>();
  // One repeatable phrasing choice per take, shared across the passage.
  const character = ((Math.imul(seed, 2654435761) >>> 0) / 0xffffffff) * 2 - 1;
  for (const mark of plan) {
    const n = byIndex.get(mark.index);
    if (mark.chordTremolo && n) {
      const { pair, side } = mark.chordTremolo;
      if (!pairs.has(pair)) pairs.set(pair, [[], []]);
      pairs.get(pair)![side].push({ mark, note: n });
      continue;
    }
    if (mark.kind === 'tremolo' && mark.group !== undefined && n) {
      let grp = singleTremGroups.get(mark.group);
      if (!grp) {
        grp = [];
        singleTremGroups.set(mark.group, grp);
      }
      grp.push({ mark, note: n });
      continue;
    }
    if (
      (mark.kind === 'acciaccatura' || mark.kind === 'appoggiatura') &&
      mark.group !== undefined &&
      n
    ) {
      let grp = graceGroups.get(mark.group);
      if (!grp) {
        grp = [];
        graceGroups.set(mark.group, grp);
      }
      grp.push({ mark, note: n });
      continue;
    }
    const prev = byIndex.get(mark.previous ?? -1);
    const next = byIndex.get(mark.next ?? -1);
    const attacks = n
      ? performMark(
          n,
          mark,
          prev,
          next,
          character,
          flourish,
          styleId,
          ornamentContext?.[mark.index],
          microGesturePreds?.[mark.index],
        )
      : [];
    if (mark.kind === 'acciaccatura' || mark.kind === 'appoggiatura') {
      inspect?.(mark, next && attacks.length ? [...attacks, next] : attacks);
    } else {
      inspect?.(mark, attacks);
    }
    if (n) expanded.set(n, attacks);
  }

  // Synchronize simultaneous single-chord tremolos onto one shared neural/rule clock.
  for (const grp of singleTremGroups.values()) {
    if (!grp.length) continue;
    grp.sort((a, b) => b.note.p - a.note.p);
    const lead = grp[0];
    const leadAttacks = performMark(
      lead.note,
      lead.mark,
      byIndex.get(lead.mark.previous ?? -1),
      byIndex.get(lead.mark.next ?? -1),
      character,
      flourish,
      styleId,
      ornamentContext?.[lead.mark.index],
      microGesturePreds?.[lead.mark.index],
    );
    inspect?.(lead.mark, leadAttacks);
    expanded.set(lead.note, leadAttacks);
    for (let i = 1; i < grp.length; i++) {
      const { mark, note } = grp[i];
      const vDelta = note.v - lead.note.v;
      const attacks = leadAttacks.map((a) => ({
        ...a,
        p: note.p,
        v: clamp(Math.round(a.v + vDelta), 1, 127),
        scoreTime: note.scoreTime ?? note.s,
      }));
      inspect?.(mark, attacks);
      expanded.set(note, attacks);
    }
  }

  // Realize multi-note / chord grace runs cohesively through OrnamentNetV11 (`ctx[41..42]`).
  for (const grp of graceGroups.values()) {
    if (!grp.length) continue;
    grp.sort((a, b) => a.note.s - b.note.s || a.mark.index - b.mark.index);
    const first = grp[0];
    const last = grp[grp.length - 1];
    const prev = byIndex.get(first.mark.previous ?? -1);
    const princ = byIndex.get(last.mark.next ?? -1);
    let shaped: SimpleNote[] | null = null;
    if (activeNeuralGraceGroupRealizer) {
      shaped = activeNeuralGraceGroupRealizer(
        grp.map((g) => g.note),
        grp.map((g) => g.mark),
        prev,
        princ,
        styleId,
        flourish,
        ornamentContext?.[first.mark.index],
        microGesturePreds?.[first.mark.index],
      );
    }
    for (let i = 0; i < grp.length; i++) {
      const { mark, note } = grp[i];
      // Skip simultaneous chord members (same exact onset, distinct pitch) so
      // nextRef points to the next sequential attack (or principal note).
      let nextIdx = i + 1;
      while (
        nextIdx < grp.length &&
        grp[nextIdx].note.s === note.s &&
        grp[nextIdx].note.p !== note.p
      ) {
        nextIdx++;
      }
      const nextRef = nextIdx < grp.length ? grp[nextIdx].note : princ;
      const out = shaped?.[i]
        ? [shaped[i]]
        : performMark(
            note,
            mark,
            i === 0 ? prev : grp[i - 1].note,
            nextRef,
            character,
            flourish,
            styleId,
            ornamentContext?.[mark.index],
            microGesturePreds?.[mark.index],
          );
      inspect?.(mark, nextRef && out.length ? [...out, nextRef] : out);
      expanded.set(note, out);
    }
  }

  for (const chords of pairs.values()) {
    const [a, b] = chords;
    if (!a.length || !b.length) continue;
    const count = a[0].mark.beats!;
    const [start, middle] = chords.map((head) => Math.min(...head.map((h) => h.note.s)));
    const first = a[0];
    const last = b[0].mark;
    const prev = byIndex.get(first.mark.previous ?? -1);
    const next = byIndex.get(last.next ?? -1);
    const gap = next ? next.s - middle : last.writtenDuration;
    const stretch = next && last.writtenGap > 0 ? clamp(gap / last.writtenGap, 0.4, 2.5) : 1;
    const spans: [number, number] = [middle - start, Math.min(gap, last.writtenDuration * stretch)];
    if (spans.some((s) => s / count < 0.002)) continue;
    const neuralPair = activeNeuralChordTremoloRealizer
      ? activeNeuralChordTremoloRealizer(
          first.note,
          b[0].note,
          first.mark,
          count,
          spans,
          start,
          middle,
          prev,
          next,
          styleId,
          flourish,
          ornamentContext?.[first.mark.index],
          microGesturePreds?.[first.mark.index],
        )
      : null;
    for (const [side, chord] of chords.entries()) {
      for (const { mark, note } of chord) {
        const attacks: SimpleNote[] = [];
        for (let i = side; i < 2 * count; i += 2) {
          const half = i < count ? 0 : 1;
          const anchor = chords[half][0].note;
          const dFallback = spans[half] / count;
          const s = neuralPair
            ? neuralPair.onsets[i]
            : (half ? middle : start) + (i % count) * dFallback;
          const d = neuralPair ? neuralPair.durs[i] : dFallback;
          const v = neuralPair
            ? clamp(Math.round(note.v + neuralPair.velShifts[i]), 16, 118)
            : note.v;
          const softRepeat = Boolean(neuralPair?.softRepeat && i >= 2);
          attacks.push({
            p: note.p,
            v,
            s,
            d,
            scoreTime: anchor.scoreTime ?? anchor.s,
            ...(softRepeat ? { softRepeat: true } : {}),
          });
        }
        inspect?.(mark, attacks);
        expanded.set(note, attacks);
      }
    }
  }
  return expanded;
}

export function readLilyOrnaments(midi: Midi, sidecar: string, composer: string): ScoreOrnament[] {
  if (!sidecar.trim()) return [];
  const at = new Map<string, Note | null>();
  for (const track of midi.tracks)
    for (const note of track.notes) {
      const id = note.ticks + '/' + note.midi;
      at.set(id, at.has(id) ? null : note);
    }
  const ticks = (moment: string) => Math.round(Number(moment) * 4 * midi.header.ppq);
  function lookup(moment: string, pitch: string) {
    const tick = ticks(moment);
    for (const offset of [0, -1, 1]) {
      const key = tick + offset + '/' + pitch;
      if (at.has(key)) return at.get(key);
    }
  }
  const marks = new Map<Note, Ornament>();
  const links = new Map<Note, Neighbours>();
  // The third head of a tied trill points back to the second head, which
  // has no MIDI attack. Remember only confirmed continuations in this span.
  const trillHeads = new Map<string, Note | null>();
  for (const line of sidecar.trim().split('\n')) {
    const [moment, pitch, name, upper, lower, prevTime, prevPitch, nextTime, nextPitch, source] =
      line.split('\t');
    const kind = name === 'mordentturn' ? 'mordent' : kinds.find((k) => k === name);
    if (!kind) continue;
    const n = lookup(moment, pitch);
    if (n === null) continue; // More than one matching attack, including rounding offsets.
    const attack = lookup(prevTime, prevPitch);
    const previous =
      !n && attack === undefined && kind === 'trill'
        ? (trillHeads.get(prevTime + '/' + prevPitch) ?? undefined)
        : (attack ?? undefined);
    const next = lookup(nextTime, nextPitch) ?? undefined;
    const mark: Ornament = {
      kind,
      upper: Number(upper),
      lower: Number(lower),
      printed: source === 'glyph',
    };
    if (n) {
      if (name === 'mordentturn') {
        // Two separated glyphs on one head give an order but no exact division.
        mark.tailTurn = { offset: 0.5, upper: mark.upper, lower: mark.lower };
      }
      marks.set(n, mark);
      links.set(n, { previous, next });
      continue;
    }
    // LilyPond merges tied heads in MIDI. Only use the preceding note in
    // this voice if the sign lies strictly inside it (allow for rounding).
    if (!previous || prevPitch !== pitch) continue;
    const offset = ticks(moment) - previous.ticks;
    if (offset <= 1 || offset >= previous.durationTicks - 1) continue;
    const held = marks.get(previous);
    if (kind === 'trill' && held?.kind === 'trill' && held.upper === mark.upper) {
      const key = moment + '/' + pitch;
      trillHeads.set(key, trillHeads.has(key) ? null : previous);
      held.continuations = (held.continuations ?? 0) + 1;
      links.set(previous, { previous: links.get(previous)?.previous, next });
    } else if (kind === 'turn' && held?.kind === 'prallmordent' && !held.tailTurn) {
      held.tailTurn = {
        offset: offset / previous.durationTicks,
        upper: mark.upper,
        lower: mark.lower,
      };
      held.continuations = 1;
      links.set(previous, { previous: links.get(previous)?.previous, next });
    } else if (!held && (kind === 'turn' || kind === 'reverseturn')) {
      // Preserve the initial attack and turn on the second head (K.457, II).
      marks.set(previous, { ...mark, start: 'main', second: offset / previous.durationTicks });
      links.set(previous, { next });
    }
  }
  return collectOrnaments(midi, marks, composer, undefined, links);
}

/**
 * Synthesizes `acciaccatura` / `appoggiatura` ornaments for LilyPond grace runs (mirroring
 * `parseMusicXmlFile` so seed/catalog `.ly` scores like Schumann's Träumerei also run through
 * `OrnamentNetV11` grace realization), and flags trills immediately followed by written grace
 * notes as `nachschlag`. Also links untied grace notes into tied held bass graces (e.g.
 * `\grace{ bes16 [f'] ~ } <f-3>2.`) without ever chopping the tied note's held duration.
 */
export function mergeGraceOrnaments(
  midi: Midi,
  performanceMarks: PerformanceMarks,
  existing: ScoreOrnament[],
  composer: string,
): ScoreOrnament[] {
  const ordered = midi.tracks
    .flatMap((track) => track.notes)
    .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
  if (!ordered.length) return existing;

  const indexOf = new Map(ordered.map((n, i) => [n, i]));
  const existingByIdx = new Map<number, ScoreOrnament>();
  let nextGroupId = 0;
  for (const o of existing) {
    existingByIdx.set(o.index, o);
    if (o.group !== undefined && o.group > nextGroupId) nextGroupId = o.group;
  }

  const byVoice = new Map<number, Note[]>();
  for (const n of ordered) {
    const m = performanceMarks.get(n);
    if (!m) continue;
    let list = byVoice.get(m.voice);
    if (!list) {
      list = [];
      byVoice.set(m.voice, list);
    }
    list.push(n);
  }

  const graceMarks = new Map<Note, Ornament>();
  for (const vNotes of byVoice.values()) {
    for (let i = 0; i < vNotes.length; i++) {
      const cur = vNotes[i];
      const existingOrn = existingByIdx.get(indexOf.get(cur) ?? -1);
      if (existingOrn?.kind === 'trill' && !existingOrn.nachschlag) {
        let j = i + 1;
        while (j < vNotes.length && vNotes[j].ticks === cur.ticks) j++;
        const nextMark = j < vNotes.length ? performanceMarks.get(vNotes[j]) : undefined;
        if (nextMark && nextMark.graceOrder != null && nextMark.graceOrder < 0 && !nextMark.tied) {
          existingOrn.nachschlag = true;
        }
      }
    }

    for (let i = 0; i < vNotes.length; ) {
      const cur = vNotes[i];
      const curMark = performanceMarks.get(cur);
      const curIdx = indexOf.get(cur) ?? -1;
      if (
        !curMark ||
        existingByIdx.has(curIdx) ||
        curMark.tied ||
        !(curMark.graceOrder != null && curMark.graceOrder < 0)
      ) {
        i++;
        continue;
      }
      const runStart = i;
      while (i < vNotes.length) {
        const m = performanceMarks.get(vNotes[i]);
        const idx = indexOf.get(vNotes[i]) ?? -1;
        if (!m || existingByIdx.has(idx) || m.tied || !(m.graceOrder != null && m.graceOrder < 0)) {
          break;
        }
        i++;
      }
      const princ = i < vNotes.length ? vNotes[i] : undefined;
      const princMark = princ ? performanceMarks.get(princ) : undefined;
      // Landing note is either a normal non-grace principal OR a tied held grace note
      // (such as Schumann Träumerei's `\grace{ bes16 [f'] ~ } <f-3>2.`).
      if (
        !princ ||
        (princMark?.graceOrder != null && princMark.graceOrder < 0 && !princMark.tied)
      ) {
        continue;
      }
      const runLen = i - runStart;
      const groupId = runLen > 1 ? ++nextGroupId : undefined;
      const intoTiedBass = Boolean(princMark?.tied);
      for (let k = runStart; k < i; k++) {
        const gn = vNotes[k];
        const gm = performanceMarks.get(gn)!;
        const kind = !intoTiedBass && gm.notation[8] ? 'acciaccatura' : 'appoggiatura';
        graceMarks.set(gn, {
          kind,
          upper: Math.max(gn.midi, princ.midi),
          lower: Math.min(gn.midi, princ.midi),
          ...(groupId !== undefined ? { group: groupId } : {}),
        });
      }
    }
  }

  if (!graceMarks.size) return existing;
  const added = collectOrnaments(midi, graceMarks, composer, (note) =>
    String(performanceMarks.get(note)?.voice ?? ''),
  );
  return existing.length ? [...existing, ...added] : added;
}

const xmlKinds: Record<string, Kind> = {
  'trill-mark': 'trill',
  'inverted-mordent': 'prall',
  mordent: 'mordent',
  turn: 'turn',
  'inverted-turn': 'reverseturn',
};
const steps = 'CDEFGAB';
const semitones = [0, 2, 4, 5, 7, 9, 11];
const accidentals: Record<string, number> = {
  sharp: 1,
  flat: -1,
  natural: 0,
  'double-sharp': 2,
  'flat-flat': -2,
};

// C. P. E. Bach, Versuch I:2.4 §§28–34. The preceding upper note prepares
// the prallender Doppelschlag. The host then plays main, upper, main, lower, main.
// Keep other stacks and explicit playback instructions available for review.
export function isTrilledTurn(group: Element, composer: string, ornamentGroupCount?: number) {
  const signs = group.children;
  return (
    signs.length === 2 &&
    signs[0].tagName === 'inverted-mordent' &&
    signs[1].tagName === 'turn' &&
    !signs[0].attributes.length &&
    !signs[1].attributes.length &&
    /^(?:c\.?\s*p\.?\s*e\.?\s*bach|carl philipp emanuel bach)$/i.test(composer) &&
    (ornamentGroupCount ??
      group.closest('note')?.querySelectorAll('notations > ornaments').length) === 1
  );
}

export function readXmlOrnament(
  note: Element,
  step: string,
  octave: number,
  pitch: number,
  fifths: number,
  continuedTrill: boolean,
  measureAccidental: (step: string, octave: number) => number | undefined,
  composer = '',
  preScannedOrnamentGroups?: Element[],
): Ornament | undefined {
  const ornamentGroups =
    preScannedOrnamentGroups ?? Array.from(note.querySelectorAll('notations > ornaments'));
  const ornaments = ornamentGroups[0] ?? null;
  const allChildren = ornamentGroups.flatMap((g) => Array.from(g.children));
  const symbol = allChildren.find((el) => Object.hasOwn(xmlKinds, el.tagName));
  const kind = symbol ? xmlKinds[symbol.tagName] : continuedTrill ? 'trill' : undefined;
  const line = allChildren.find((el) => el.tagName === 'wavy-line') ?? null;
  const attribute = (name: string) => symbol?.getAttribute(name) ?? line?.getAttribute(name);
  const ending = attribute('two-note-turn');
  if (!kind) return;
  const neighbor = (dir: number) => {
    const index = steps.indexOf(step) + dir;
    const i = (index + 7) % 7;
    const oct = octave + Math.floor(index / 7);
    const letter = steps[i];
    const keyAlter =
      fifths > 0
        ? Number('FCGDAEB'.slice(0, fifths).includes(letter))
        : -Number('BEADGCF'.slice(0, -fifths).includes(letter));
    const signs = allChildren.filter((el) => el.tagName === 'accidental-mark');
    // On a single-neighbor ornament the sign modifies that neighbor, even
    // when the engraver printed the entire ornament above the staff.
    const accidental =
      signs.length === 1 && (kind === 'mordent' || kind === 'prall')
        ? dir === (kind === 'mordent' ? -1 : 1)
          ? signs[0]
          : undefined
        : signs.find((el) => (el.getAttribute('placement') === 'below') === dir < 0);
    const explicit = accidentals[accidental?.textContent?.trim() ?? ''];
    const alternatingSide = kind === 'mordent' ? -1 : 1;
    const interval = dir === alternatingSide ? attribute('trill-step') : ending;
    if (explicit == null && interval === 'unison') return pitch;
    if (explicit == null && (interval === 'half' || interval === 'whole'))
      return pitch + dir * (interval === 'half' ? 1 : 2);
    return (oct + 1) * 12 + semitones[i] + (explicit ?? measureAccidental(letter, oct) ?? keyAlter);
  };
  const start = attribute('start-note');
  const beats = Number(attribute('beats'));
  function percentage(name: string) {
    const text = attribute(name);
    const value = Number(text);
    return text && Number.isFinite(value) && value >= 0 && value <= 100 ? value / 100 : undefined;
  }
  const upper = neighbor(1),
    lower = neighbor(-1);
  if (ornaments && isTrilledTurn(ornaments, composer, ornamentGroups.length))
    return { kind: 'turn', upper, lower, start: 'main', beats: 5 };
  const auxiliary = (side?: string | null) =>
    side === 'above' ? upper : side === 'below' ? lower : undefined;
  return {
    kind,
    upper,
    lower,
    ending: ending === 'half' || ending === 'whole',
    start: start === 'upper' || start === 'below' || start === 'main' ? start : undefined,
    beats: Number.isFinite(beats) && beats > 0 ? beats : undefined,
    accelerate: attribute('accelerate') == null ? undefined : attribute('accelerate') === 'yes',
    second: percentage('second-beat'),
    last: percentage('last-beat'),
    long: attribute('long') === 'yes',
    approach: auxiliary(attribute('approach')),
    departure: auxiliary(attribute('departure')),
  };
}
