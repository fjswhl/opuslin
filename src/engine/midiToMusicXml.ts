/**
 * Clean, musicologically-accurate MIDI → MusicXML 4.0 engraver for Opuslin.
 *
 * Designed specifically for solo piano and multi-instrument transcriptions:
 * - Always engraves piano parts as a standard 2-staff grand staff (Treble G/2 + Bass F/4)
 *   with proper `<backup>` between staves and distinct voice numbers (Voice 1 RH, Voice 5 LH),
 *   never producing spurious 3-staff Alto-clef systems or overflowing measure durations.
 * - Uses pitch-continuity & hand-span-aware RH/LH splitting around Middle C (MIDI 60) with
 *   comfort bounds so treble melody notes never land on the bass staff with excessive ledger lines.
 * - Applies MuseScore-style 1/16 quantization (`divisions = 4`), legato/pedal overlap trimming,
 *   micro-gap smoothing, and beat-aligned duration splitting + beaming so raw audio transcriptions
 *   engrave as crisp, playable sheet music without altering playback MIDI timing.
 * - Estimates key signature via Krumhansl-Schmuckler tonal profiles when MIDI lacks one,
 *   spelling flats/sharps idiomatically for the key.
 */

import { Midi } from '@tonejs/midi';
import { keyNames } from './harmony';
import { medianOf, roundHalfToEven, splitPianoHandsHl } from './hlMidiHandSplit';
import { quantizeExpressiveMidiHl } from './hlMidiQuantizer';

export interface MidiToMusicXmlOptions {
  title?: string;
  creator?: string;
  /** Channels to exclude from notation (default: [9] = GM percussion). */
  muteChannels?: number[];
  /** Divisions per quarter note (default: 4 = 1/16 grid, matching MuseScore MIDI import). */
  divisions?: number;
  /** Force a single piano grand staff even if pitch range is narrow. Default: true for piano programs. */
  preferPianoGrandStaff?: boolean;
  /**
   * Rhythm quantization mode:
   * - 'auto' (default): uses HL expressive tempo-tracking & rhythm quantization when raw MIDI
   *   note timings are unquantized/expressive, and preserves exact MIDI tick grid when notes
   *   already align cleanly to a score grid.
   * - 'expressive': always run HL expressive tempo-tracking & rhythm quantization.
   * - 'grid': always quantize directly from MIDI header ticks / PPQ.
   */
  quantizationMode?: 'auto' | 'expressive' | 'grid';
}

interface RawNote {
  pitch: number;
  ticks: number;
  durationTicks: number;
  timeSec: number;
  durationSec: number;
  velocity: number;
  /** Optional preset staff (1 = RH, 2 = LH) when MIDI already separates hands into two tracks. */
  presetStaff?: 1 | 2;
}

interface QuantizedNote {
  pitch: number;
  startDiv: number;
  endDiv: number;
  staff: 1 | 2;
}

interface ChordEvent {
  startDiv: number;
  endDiv: number;
  pitches: number[];
}

interface PartSpec {
  id: string;
  name: string;
  abbr: string;
  sound: string;
  channel: number;
  program: number;
  staves: 1 | 2;
  clef: 'G' | 'F' | 'C';
  notes: RawNote[];
}

interface NotationPiece {
  startInMeasure: number;
  duration: number;
  type: string;
  dots: number;
  isRest: boolean;
  pitches: number[];
  tieStop: boolean;
  tieStart: boolean;
  wholeMeasureRest?: boolean;
}

// Krumhansl-Schmuckler major & minor key profiles (C = index 0 .. B = index 11)
const KS_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KS_MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

// Circle of fifths for major tonics (pitch class 0..11 -> preferred fifths in [-5..6])
const MAJOR_PC_TO_FIFTHS: number[] = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];
// Relative major of minor tonic `pc` is `(pc + 3) % 12`
const MINOR_PC_TO_FIFTHS: number[] = MAJOR_PC_TO_FIFTHS.map(
  (_, pc) => MAJOR_PC_TO_FIFTHS[(pc + 3) % 12],
);

// GM program names for clean part labeling
const GM_FAMILIES: Array<[number, number, string, string, string]> = [
  [0, 7, 'Piano', 'Pno.', 'keyboard.piano'],
  [8, 15, 'Mallet', 'Mlt.', 'pitched-percussion.vibraphone'],
  [16, 23, 'Organ', 'Org.', 'keyboard.organ'],
  [24, 31, 'Guitar', 'Gtr.', 'pluck.guitar'],
  [32, 39, 'Bass', 'Bs.', 'pluck.bass'],
  [40, 40, 'Violin', 'Vln.', 'strings.violin'],
  [41, 41, 'Viola', 'Vla.', 'strings.viola'],
  [42, 42, 'Cello', 'Vc.', 'strings.cello'],
  [43, 43, 'Contrabass', 'Cb.', 'strings.contrabass'],
  [44, 51, 'Strings', 'Str.', 'strings.group'],
  [52, 55, 'Choir', 'Ch.', 'voice.vocals'],
  [56, 63, 'Brass', 'Brs.', 'brass.trumpet'],
  [64, 71, 'Woodwind', 'Ww.', 'wind.reed.saxophone'],
  [72, 79, 'Flute', 'Fl.', 'wind.flutes.flute'],
  [80, 95, 'Synth', 'Syn.', 'synth.tone'],
];

function gmInstrumentMeta(
  program: number,
  trackName?: string,
): { name: string; abbr: string; sound: string } {
  for (const [lo, hi, name, abbr, sound] of GM_FAMILIES) {
    if (program >= lo && program <= hi) {
      return { name, abbr, sound };
    }
  }
  const clean = (trackName || '').trim();
  return {
    name: clean ? clean.slice(0, 24) : `Instrument ${program + 1}`,
    abbr: clean ? clean.slice(0, 4) : 'Inst.',
    sound: 'keyboard.piano',
  };
}

function isPianoProgram(program: number): boolean {
  return program >= 0 && program <= 7;
}

function isKeyboardProgram(program: number): boolean {
  return (program >= 0 && program <= 7) || (program >= 16 && program <= 20);
}

function isBassProgram(program: number): boolean {
  return (
    (program >= 32 && program <= 39) ||
    program === 42 || // Cello
    program === 43 || // Contrabass
    program === 57 || // Trombone
    program === 58 || // Tuba
    program === 70 // Bassoon
  );
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function pearsonCorr(a: number[], b: number[]): number {
  const n = a.length;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    const xa = a[i] - ma;
    const xb = b[i] - mb;
    num += xa * xb;
    da += xa * xa;
    db += xb * xb;
  }
  const denom = Math.sqrt(da * db);
  return denom > 1e-9 ? num / denom : 0;
}

function estimateKeyFifths(allNotes: RawNote[], midi: Midi): number {
  // Tone stores the relative major key for minor signatures as well.
  const index = keyNames.indexOf(midi.header.keySignatures[0]?.key);
  if (index >= 0) return index - 7;

  if (allNotes.length < 16) return 0;

  const hist = new Array(12).fill(0);
  for (const n of allNotes) {
    const pc = ((n.pitch % 12) + 12) % 12;
    // Weight by capped duration so long sustained bass pedal notes don't overwhelm harmony
    const w = Math.max(0.25, Math.min(2.0, n.durationTicks / Math.max(1, midi.header.ppq || 480)));
    hist[pc] += w;
  }

  let bestCorr = -Infinity;
  let bestFifths = 0;
  const rotated = new Array(12);

  for (let tonic = 0; tonic < 12; tonic++) {
    for (let i = 0; i < 12; i++) rotated[i] = hist[(tonic + i) % 12];
    const cMaj = pearsonCorr(rotated, KS_MAJOR);
    const fMaj = MAJOR_PC_TO_FIFTHS[tonic];
    // Slight simplicity preference against 6-accidental keys unless clearly stronger
    const penMaj = Math.abs(fMaj) >= 6 ? 0.03 : 0;
    if (cMaj - penMaj > bestCorr) {
      bestCorr = cMaj - penMaj;
      bestFifths = fMaj;
    }

    const cMin = pearsonCorr(rotated, KS_MINOR);
    const fMin = MINOR_PC_TO_FIFTHS[tonic];
    const penMin = Math.abs(fMin) >= 6 ? 0.03 : 0;
    if (cMin - penMin > bestCorr) {
      bestCorr = cMin - penMin;
      bestFifths = fMin;
    }
  }

  return bestCorr >= 0.45 ? bestFifths : 0;
}

// Spelling tables for sharp keys vs flat keys
const SHARP_SPELLINGS: Array<[string, number]> = [
  ['C', 0],
  ['C', 1],
  ['D', 0],
  ['D', 1],
  ['E', 0],
  ['F', 0],
  ['F', 1],
  ['G', 0],
  ['G', 1],
  ['A', 0],
  ['A', 1],
  ['B', 0],
];
const FLAT_SPELLINGS: Array<[string, number]> = [
  ['C', 0],
  ['D', -1],
  ['D', 0],
  ['E', -1],
  ['E', 0],
  ['F', 0],
  ['G', -1],
  ['G', 0],
  ['A', -1],
  ['A', 0],
  ['B', -1],
  ['B', 0],
];

function midiPitchToSpelling(
  midiPitch: number,
  fifths: number,
): { step: string; alter: number; octave: number } {
  const clamped = Math.max(12, Math.min(120, Math.round(midiPitch)));
  const pc = clamped % 12;
  let [step, alter] = fifths < 0 ? FLAT_SPELLINGS[pc] : SHARP_SPELLINGS[pc];
  let octave = Math.floor(clamped / 12) - 1;

  // Handle key-specific enharmonics for 6-sharp / 6-flat keys
  if (fifths >= 6 && pc === 5) {
    step = 'E';
    alter = 1;
  } else if (fifths <= -6 && pc === 11) {
    step = 'C';
    alter = -1;
    octave += 1;
  }

  return { step, alter, octave };
}

/**
 * Build PartSpecs from a parsed @tonejs/midi file.
 * - Excludes muted channels (default channel 9 percussion).
 * - Merges two-track RH/LH piano MIDIs into a single 2-staff Piano Grand Staff preserving track hand assignment.
 * - Ensures any Piano/Keyboard part gets a standard 2-staff Grand Staff (G/2 + F/4), NEVER 3 staves / Alto clef.
 */
function buildPartsFromMidi(
  midi: Midi,
  muteChannels: Set<number>,
  preferPianoGrandStaff: boolean,
): PartSpec[] {
  interface RawTrackBucket {
    channel: number;
    program: number;
    name: string;
    notes: RawNote[];
    medianPitch: number;
  }

  const buckets: RawTrackBucket[] = [];
  for (const track of midi.tracks) {
    const ch = track.channel ?? 0;
    if (muteChannels.has(ch)) continue;
    if (!track.notes || track.notes.length === 0) continue;
    const program = track.instrument?.number ?? 0;
    const notes: RawNote[] = track.notes.map((n) => {
      const ticks = Math.max(0, Math.round(n.ticks));
      const durationTicks = Math.max(1, Math.round(n.durationTicks));
      const timeSec = Number.isFinite(n.time) ? n.time : midi.header.ticksToSeconds(ticks);
      const durationSec =
        Number.isFinite(n.duration) && n.duration > 0
          ? n.duration
          : Math.max(0.015, midi.header.ticksToSeconds(ticks + durationTicks) - timeSec);
      return {
        pitch: n.midi,
        ticks,
        durationTicks,
        timeSec,
        durationSec,
        velocity: n.velocity ?? 0.7,
      };
    });
    const sortedP = notes.map((n) => n.pitch).sort((a, b) => a - b);
    const medianPitch = sortedP[Math.floor(sortedP.length / 2)];
    buckets.push({
      channel: ch,
      program,
      name: track.name || '',
      notes,
      medianPitch,
    });
  }

  if (buckets.length === 0) return [];

  // Special case: 2 separate piano tracks (typical RH + LH classical piano MIDI export)
  if (
    buckets.length === 2 &&
    isPianoProgram(buckets[0].program) &&
    isPianoProgram(buckets[1].program)
  ) {
    const highIdx = buckets[0].medianPitch >= buckets[1].medianPitch ? 0 : 1;
    const lowIdx = 1 - highIdx;
    const sep = buckets[highIdx].medianPitch - buckets[lowIdx].medianPitch;
    const mergedNotes: RawNote[] =
      sep >= 5
        ? [
            ...buckets[highIdx].notes.map((n) => ({ ...n, presetStaff: 1 as const })),
            ...buckets[lowIdx].notes.map((n) => ({ ...n, presetStaff: 2 as const })),
          ]
        : [...buckets[0].notes, ...buckets[1].notes];
    return [
      {
        id: 'P1',
        name: 'Piano',
        abbr: 'Pno.',
        sound: 'keyboard.piano',
        channel: buckets[0].channel,
        program: buckets[0].program,
        staves: 2,
        clef: 'G',
        notes: mergedNotes,
      },
    ];
  }

  // Group remaining buckets by (channel, program) to avoid duplicate parts on the same channel
  const grouped = new Map<string, RawTrackBucket>();
  for (const b of buckets) {
    const key = `${b.channel}:${b.program}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.notes.push(...b.notes);
    } else {
      grouped.set(key, { ...b, notes: [...b.notes] });
    }
  }

  const parts: PartSpec[] = [];
  let partIdx = 1;
  const totalGroups = grouped.size;

  for (const g of grouped.values()) {
    const pitches = g.notes.map((n) => n.pitch);
    const minP = Math.min(...pitches);
    const maxP = Math.max(...pitches);
    const range = maxP - minP;
    const sorted = pitches.toSorted((a, b) => a - b);
    const medP = sorted[Math.floor(sorted.length / 2)];

    const pianoPart =
      isPianoProgram(g.program) ||
      (totalGroups === 1 && preferPianoGrandStaff && isKeyboardProgram(g.program)) ||
      (isKeyboardProgram(g.program) && range >= 16);

    const meta = gmInstrumentMeta(g.program, g.name);
    let clef: 'G' | 'F' | 'C' = 'G';
    if (!pianoPart) {
      if (isBassProgram(g.program) || (medP < 55 && maxP <= 74)) {
        clef = 'F';
      } else if (g.program === 41) {
        clef = 'C'; // Genuine Viola only
      }
    }

    parts.push({
      id: `P${partIdx++}`,
      name: pianoPart ? 'Piano' : meta.name,
      abbr: pianoPart ? 'Pno.' : meta.abbr,
      sound: pianoPart ? 'keyboard.piano' : meta.sound,
      channel: g.channel,
      program: g.program,
      staves: pianoPart ? 2 : 1,
      clef,
      notes: g.notes,
    });
  }

  return parts;
}

/**
 * Detect whether a MIDI file's note onsets already lie on a clean score-quantized grid
 * (e.g., DAW/engraver/MusicXML/LilyPond exports) vs. unquantized expressive performance
 * or audio transcription timings.
 */
function isAlreadyScoreQuantized(allNotes: RawNote[], ppq: number): boolean {
  const n = allNotes.length;
  if (n < 6 || ppq <= 0) return true;
  let on16 = 0;
  let on24 = 0;
  for (let i = 0; i < n; i++) {
    const q = allNotes[i].ticks / ppq;
    const err16 = Math.abs(q * 4 - Math.round(q * 4)) / 4;
    if (err16 <= 0.015) on16++;
    const err12 = Math.abs(q * 12 - Math.round(q * 12)) / 12;
    const err24 = Math.abs(q * 24 - Math.round(q * 24)) / 24;
    if (Math.min(err16, err12, err24) <= 0.008) on24++;
  }
  return on16 / n >= 0.9 || on24 / n >= 0.94;
}

/**
 * Assign quantized piano notes to Staff 1 (RH, Treble) or Staff 2 (LH, Bass).
 *
 * Uses explicit preset track separation when present; otherwise delegates to the
 * 2-pass non-causal EM-Viterbi HL piano hand splitter (`splitPianoHandsHl`) with
 * biomechanical 14-semitone hand-span and adaptive register tracking.
 */
function splitPianoHands(
  rawNotes: RawNote[],
  ppq: number,
  divisions: number,
  preQuantized?: Array<{ startDiv: number; endDiv: number }>,
  preHands?: Int8Array,
): QuantizedNote[] {
  const n = rawNotes.length;
  if (n === 0) return [];

  const quantized = rawNotes.map((note, idx) => {
    if (preQuantized) {
      return {
        pitch: note.pitch,
        startDiv: preQuantized[idx].startDiv,
        endDiv: preQuantized[idx].endDiv,
        presetStaff: note.presetStaff,
      };
    }
    const startDiv = Math.max(0, Math.round((note.ticks * divisions) / ppq));
    const durDiv = Math.max(1, Math.round((note.durationTicks * divisions) / ppq));
    return {
      pitch: note.pitch,
      startDiv,
      endDiv: startDiv + durDiv,
      presetStaff: note.presetStaff,
    };
  });

  // If the MIDI already had explicit RH/LH track separation, respect it cleanly
  const allPreset = quantized.every((q) => q.presetStaff !== undefined);
  if (allPreset) {
    return quantized.map((q) => ({
      pitch: q.pitch,
      startDiv: q.startDiv,
      endDiv: q.endDiv,
      staff: q.presetStaff!,
    }));
  }

  let hands = preHands;
  if (!hands) {
    const onsetSec = new Float64Array(n);
    const offsetSec = new Float64Array(n);
    const pitch = new Int32Array(n);
    const velocity = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const rn = rawNotes[i];
      onsetSec[i] = rn.timeSec;
      offsetSec[i] = rn.timeSec + rn.durationSec;
      pitch[i] = rn.pitch;
      velocity[i] = rn.velocity <= 1 ? rn.velocity * 127 : rn.velocity;
    }
    hands = splitPianoHandsHl(onsetSec, offsetSec, pitch, velocity);
  }

  const result: QuantizedNote[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const q = quantized[i];
    result[i] = {
      pitch: q.pitch,
      startDiv: q.startDiv,
      endDiv: q.endDiv,
      staff: hands[i] === 1 ? 1 : 2,
    };
  }
  return result;
}

const CLEAN_DURS = new Set([1, 2, 3, 4, 6, 8, 12, 16]);

function isCleanDur(dur: number, divisions: number): boolean {
  if (divisions === 4) return CLEAN_DURS.has(dur);
  return dur <= divisions * 4 && durationToTypeAndDots(dur, divisions) !== null;
}

/**
 * Turn a single staff's quantized notes into a clean, non-overlapping monophonic-chord timeline:
 * 1. Merge simultaneous notes (same `startDiv`) into deduplicated chords.
 * 2. Trim legato/sustain-pedal overlap (`prev.endDiv = min(prev.endDiv, next.startDiv)`),
 *    guaranteeing strict non-overlap and exact measure-duration compliance.
 * 3. Smooth distracting 1/16 micro-gaps between sustained chords when extending yields a clean note value.
 */
function buildCleanStaffTimeline(
  notes: QuantizedNote[],
  barDivStarts: Set<number>,
  divisions = 4,
): ChordEvent[] {
  if (notes.length === 0) return [];

  // Group by startDiv
  const byStart = new Map<number, Map<number, number>>();
  for (const n of notes) {
    let pitchMap = byStart.get(n.startDiv);
    if (!pitchMap) {
      pitchMap = new Map();
      byStart.set(n.startDiv, pitchMap);
    }
    const prevEnd = pitchMap.get(n.pitch) ?? 0;
    if (n.endDiv > prevEnd) pitchMap.set(n.pitch, n.endDiv);
  }

  const starts = [...byStart.keys()].sort((a, b) => a - b);
  const events: ChordEvent[] = [];
  const sixteenthDiv = Math.max(1, Math.round(divisions / 4));

  for (let i = 0; i < starts.length; i++) {
    const startDiv = starts[i];
    const pitchMap = byStart.get(startDiv)!;
    const pitches = [...pitchMap.keys()].sort((a, b) => a - b);
    // Use median-high duration among notes in the chord (avoids single ghost release shortening a chord)
    const ends = [...pitchMap.values()].sort((a, b) => a - b);
    let endDiv = ends[Math.floor((ends.length * 2) / 3)];
    if (endDiv <= startDiv) endDiv = startDiv + 1;

    // Trim overlap cleanly at the next chord onset on this staff
    if (i + 1 < starts.length) {
      const nextStart = starts[i + 1];
      if (endDiv > nextStart) {
        endDiv = nextStart;
      } else {
        const gap = nextStart - endDiv;
        const curDur = endDiv - startDiv;
        // Close tiny 1/16 micro-rests between legato chords if it doesn't cross a barline
        // and yields a cleaner standard notation value (matching MuseScore SimplifyDurations)
        if (
          gap === sixteenthDiv &&
          curDur >= sixteenthDiv * 2 &&
          !barDivStarts.has(endDiv) &&
          isCleanDur(curDur + sixteenthDiv, divisions)
        ) {
          endDiv = nextStart;
        }
      }
    }

    // Simplify awkward non-standard durations followed by rest (e.g. 5 -> 4, 7 -> 6)
    const dur = endDiv - startDiv;
    if (!isCleanDur(dur, divisions) && dur > divisions && dur < divisions * 4) {
      const nextStart = i + 1 < starts.length ? starts[i + 1] : Infinity;
      // Prefer snapping UP by 1/16 if it fits before nextStart & doesn't cross a barline
      if (
        isCleanDur(dur + sixteenthDiv, divisions) &&
        startDiv + dur + sixteenthDiv <= nextStart &&
        !barDivStarts.has(endDiv)
      ) {
        endDiv = startDiv + dur + sixteenthDiv;
      } else if (
        isCleanDur(dur - sixteenthDiv, divisions) &&
        dur - sixteenthDiv >= sixteenthDiv * 2
      ) {
        // Otherwise only shorten if the tail is free (followed by silence, not legato into next note)
        if (nextStart > endDiv) {
          endDiv = startDiv + dur - sixteenthDiv;
        }
      }
    }

    if (endDiv > startDiv) {
      events.push({ startDiv, endDiv, pitches });
    }
  }

  return events;
}

/**
 * Duration lookup for `divisions = 4` (quarter = 4).
 * Also scales gracefully if another `divisions` value is ever supplied.
 */
function durationToTypeAndDots(
  dur: number,
  divisions: number,
): { type: string; dots: number } | null {
  const q = divisions;
  if (dur === q * 4) return { type: 'whole', dots: 0 };
  if (dur === q * 3) return { type: 'half', dots: 1 };
  if (dur === q * 2) return { type: 'half', dots: 0 };
  if (dur * 2 === q * 3) return { type: 'quarter', dots: 1 };
  if (dur === q) return { type: 'quarter', dots: 0 };
  if (dur * 4 === q * 3) return { type: 'eighth', dots: 1 };
  if (dur * 2 === q) return { type: 'eighth', dots: 0 };
  if (dur * 8 === q * 3) return { type: '16th', dots: 1 };
  if (dur * 4 === q) return { type: '16th', dots: 0 };
  if (dur * 8 === q) return { type: '32nd', dots: 0 };
  return null;
}

/**
 * Split an interval `[startInMeasure, endInMeasure)` inside a measure into clean,
 * beat-aligned representable notation pieces (for notes or rests).
 * Guarantees the sum of returned piece durations === `endInMeasure - startInMeasure`.
 */
function splitIntervalIntoPieces(
  startInMeasure: number,
  endInMeasure: number,
  measureDivs: number,
  beats: number,
  beatType: number,
  divisions: number,
  isRest: boolean,
  pitches: number[],
  tieStopIn: boolean,
  tieStartOut: boolean,
): NotationPiece[] {
  const pieces: NotationPiece[] = [];
  if (endInMeasure <= startInMeasure) return pieces;

  // Whole-measure rest shortcut (authentic piano engraving)
  if (isRest && startInMeasure === 0 && endInMeasure === measureDivs) {
    const info = durationToTypeAndDots(measureDivs, divisions) ?? { type: 'whole', dots: 0 };
    return [
      {
        startInMeasure: 0,
        duration: measureDivs,
        type: info.type,
        dots: info.dots,
        isRest: true,
        pitches: [],
        tieStop: false,
        tieStart: false,
        wholeMeasureRest: true,
      },
    ];
  }

  // Determine musical beat & half-bar boundaries
  const isCompound = beatType === 8 && beats >= 6 && beats % 3 === 0;
  const beatDivs = isCompound
    ? Math.round((3 * divisions * 4) / beatType) // dotted quarter = 6 in 6/8
    : Math.round((divisions * 4) / beatType); // quarter = 4 in 4/4, 3/4, 2/4
  const halfBarDiv = beats === 4 && beatType === 4 ? measureDivs / 2 : -1;

  // Candidate representable durations from largest to smallest
  const candidates = [
    divisions * 4,
    divisions * 3,
    divisions * 2,
    Math.round(divisions * 1.5),
    divisions,
    Math.round(divisions * 0.75),
    Math.round(divisions * 0.5),
    Math.round(divisions * 0.375),
    Math.round(divisions * 0.25),
    Math.round(divisions * 0.125),
    1,
  ].filter(
    (d, idx, arr) =>
      d >= 1 && arr.indexOf(d) === idx && durationToTypeAndDots(d, divisions) !== null,
  );

  let pos = startInMeasure;
  while (pos < endInMeasure) {
    const remaining = endInMeasure - pos;

    // Respect half-bar boundary in 4/4 for rests (and for awkward cross-midbar ties)
    let limit = remaining;
    if (halfBarDiv > 0 && pos < halfBarDiv && pos + limit > halfBarDiv) {
      // Allow a whole note (0..16) or dotted half (0..12) for notes, otherwise split at beat 3
      const allowAcrossMid =
        !isRest &&
        ((pos === 0 && remaining === measureDivs) ||
          (pos === 0 && remaining === divisions * 3) ||
          (pos === divisions && remaining === divisions * 2));
      if (!allowAcrossMid) {
        limit = halfBarDiv - pos;
      }
    }

    // For off-beat starts, keep rests (and short notes) aligned to the next beat boundary
    const modBeat = pos % beatDivs;
    if (modBeat !== 0) {
      const toNextBeat = beatDivs - modBeat;
      const eighthDiv = Math.max(2, Math.round(divisions / 2));
      if (isRest && limit > toNextBeat) {
        limit = toNextBeat;
      } else if (!isRest && modBeat % eighthDiv !== 0 && limit > toNextBeat) {
        // Off-sixteenth/off-32nd syncopation: split at beat boundary for clean readability
        limit = toNextBeat;
      }
    }

    // Choose largest valid candidate <= limit that doesn't create awkward off-beat dotted rests
    let chosen = 1;
    for (const c of candidates) {
      if (c > limit) continue;
      const info = durationToTypeAndDots(c, divisions);
      if (!info) continue;
      // Avoid dotted rests unless compound meter or starting on a strong beat
      if (isRest && info.dots > 0 && !isCompound && pos % beatDivs !== 0) continue;
      // Avoid half rest starting on beat 2 in 4/4
      if (
        isRest &&
        beats === 4 &&
        beatType === 4 &&
        c === divisions * 2 &&
        pos !== 0 &&
        pos !== halfBarDiv
      ) {
        continue;
      }
      chosen = c;
      break;
    }

    const info = durationToTypeAndDots(chosen, divisions) ?? { type: '16th', dots: 0 };
    pieces.push({
      startInMeasure: pos,
      duration: chosen,
      type: info.type,
      dots: info.dots,
      isRest,
      pitches,
      tieStop: false,
      tieStart: false,
    });
    pos += chosen;
  }

  // Wire internal & external ties for notes
  if (!isRest && pieces.length > 0) {
    for (let i = 0; i < pieces.length; i++) {
      pieces[i].tieStop = i === 0 ? tieStopIn : true;
      pieces[i].tieStart = i === pieces.length - 1 ? tieStartOut : true;
    }
  }

  return pieces;
}

function isBeamableType(type: string): boolean {
  return type === 'eighth' || type === '16th' || type === '32nd';
}

function computeBeams(
  pieces: NotationPiece[],
  beats: number,
  beatType: number,
  divisions: number,
): Array<Array<{ num: number; value: 'begin' | 'continue' | 'end' }>> {
  const out: Array<Array<{ num: number; value: 'begin' | 'continue' | 'end' }>> = pieces.map(
    () => [],
  );
  const isCompound = beatType === 8 && beats >= 6 && beats % 3 === 0;
  // Beam in quarter-note beats (4/4, 3/4, 2/4) or dotted-quarter groups (6/8, 12/8)
  const groupDivs = isCompound
    ? Math.round((3 * divisions * 4) / beatType)
    : Math.round((divisions * 4) / beatType);

  let i = 0;
  while (i < pieces.length) {
    if (pieces[i].isRest || !isBeamableType(pieces[i].type)) {
      i++;
      continue;
    }
    const groupIdx = Math.floor(pieces[i].startInMeasure / groupDivs);
    let j = i + 1;
    while (
      j < pieces.length &&
      !pieces[j].isRest &&
      isBeamableType(pieces[j].type) &&
      Math.floor(pieces[j].startInMeasure / groupDivs) === groupIdx
    ) {
      j++;
    }
    const runLen = j - i;
    if (runLen >= 2) {
      for (let k = i; k < j; k++) {
        const val = k === i ? 'begin' : k === j - 1 ? 'end' : 'continue';
        out[k].push({ num: 1, value: val });
      }
      // Secondary beam (number="2") for consecutive 16th/32nd notes within the same beam group
      let s = i;
      while (s < j) {
        if (pieces[s].type !== '16th' && pieces[s].type !== '32nd') {
          s++;
          continue;
        }
        let e = s + 1;
        while (e < j && (pieces[e].type === '16th' || pieces[e].type === '32nd')) e++;
        if (e - s >= 2) {
          for (let k = s; k < e; k++) {
            const val = k === s ? 'begin' : k === e - 1 ? 'end' : 'continue';
            out[k].push({ num: 2, value: val });
          }
        }
        s = e;
      }
      // Tertiary beam (number="3") for consecutive 32nd notes within the same beam group
      let t32 = i;
      while (t32 < j) {
        if (pieces[t32].type !== '32nd') {
          t32++;
          continue;
        }
        let e32 = t32 + 1;
        while (e32 < j && pieces[e32].type === '32nd') e32++;
        if (e32 - t32 >= 2) {
          for (let k = t32; k < e32; k++) {
            const val = k === t32 ? 'begin' : k === e32 - 1 ? 'end' : 'continue';
            out[k].push({ num: 3, value: val });
          }
        }
        t32 = e32;
      }
    }
    i = j;
  }
  return out;
}

const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

function keySignatureAlter(step: string, fifths: number): number {
  if (fifths > 0) {
    return SHARP_ORDER.slice(0, Math.min(7, fifths)).includes(step) ? 1 : 0;
  }
  if (fifths < 0) {
    return FLAT_ORDER.slice(0, Math.min(7, -fifths)).includes(step) ? -1 : 0;
  }
  return 0;
}

function alterToAccidentalName(alter: number): string {
  if (alter === 1) return 'sharp';
  if (alter === -1) return 'flat';
  if (alter === 2) return 'double-sharp';
  if (alter === -2) return 'flat-flat';
  return 'natural';
}

function emitStaffMeasureXml(
  events: ChordEvent[],
  measureStartDiv: number,
  measureDivs: number,
  beats: number,
  beatType: number,
  divisions: number,
  fifths: number,
  voiceNum: number,
  staffNum: number | null,
  startIndex = 0,
): { xml: string; nextIndex: number } {
  const measureEndDiv = measureStartDiv + measureDivs;
  const pieces: NotationPiece[] = [];
  let cursor = measureStartDiv;

  let i = startIndex;
  while (i < events.length && events[i].endDiv <= measureStartDiv) {
    i++;
  }
  let nextIndex = i;

  for (; i < events.length; i++) {
    const ev = events[i];
    if (ev.startDiv >= measureEndDiv) break;
    if (ev.endDiv <= measureStartDiv) continue;
    if (nextIndex === i && ev.endDiv <= measureEndDiv) {
      nextIndex = i + 1;
    }

    const clippedStart = Math.max(ev.startDiv, measureStartDiv);
    const clippedEnd = Math.min(ev.endDiv, measureEndDiv);
    if (clippedEnd <= clippedStart) continue;

    if (clippedStart > cursor) {
      pieces.push(
        ...splitIntervalIntoPieces(
          cursor - measureStartDiv,
          clippedStart - measureStartDiv,
          measureDivs,
          beats,
          beatType,
          divisions,
          true,
          [],
          false,
          false,
        ),
      );
      cursor = clippedStart;
    }

    const tieStopIn = ev.startDiv < measureStartDiv;
    const tieStartOut = ev.endDiv > measureEndDiv;
    pieces.push(
      ...splitIntervalIntoPieces(
        clippedStart - measureStartDiv,
        clippedEnd - measureStartDiv,
        measureDivs,
        beats,
        beatType,
        divisions,
        false,
        ev.pitches,
        tieStopIn,
        tieStartOut,
      ),
    );
    cursor = clippedEnd;
  }

  if (cursor < measureEndDiv) {
    pieces.push(
      ...splitIntervalIntoPieces(
        cursor - measureStartDiv,
        measureDivs,
        measureDivs,
        beats,
        beatType,
        divisions,
        true,
        [],
        false,
        false,
      ),
    );
  }

  const beams = computeBeams(pieces, beats, beatType, divisions);
  // Track per-measure active accidental state per (step, octave) on this staff
  const activeAlter = new Map<string, number>();
  let xml = '';

  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (p.isRest) {
      xml += '      <note>\n';
      xml += p.wholeMeasureRest ? '        <rest measure="yes"/>\n' : '        <rest/>\n';
      xml += `        <duration>${p.duration}</duration>\n`;
      xml += `        <voice>${voiceNum}</voice>\n`;
      if (!p.wholeMeasureRest) {
        xml += `        <type>${p.type}</type>\n`;
        for (let d = 0; d < p.dots; d++) xml += '        <dot/>\n';
      }
      if (staffNum !== null) xml += `        <staff>${staffNum}</staff>\n`;
      xml += '      </note>\n';
      continue;
    }

    for (let pi = 0; pi < p.pitches.length; pi++) {
      const isChord = pi > 0;
      const { step, alter, octave } = midiPitchToSpelling(p.pitches[pi], fifths);
      const stepKey = `${step}${octave}`;
      const expectedAlter = activeAlter.has(stepKey)
        ? activeAlter.get(stepKey)!
        : keySignatureAlter(step, fifths);
      let accidentalTag = '';
      if (!p.tieStop && alter !== expectedAlter) {
        accidentalTag = `        <accidental>${alterToAccidentalName(alter)}</accidental>\n`;
        activeAlter.set(stepKey, alter);
      }

      xml += '      <note>\n';
      if (isChord) xml += '        <chord/>\n';
      xml += '        <pitch>\n';
      xml += `          <step>${step}</step>\n`;
      if (alter !== 0) xml += `          <alter>${alter}</alter>\n`;
      xml += `          <octave>${octave}</octave>\n`;
      xml += '        </pitch>\n';
      xml += `        <duration>${p.duration}</duration>\n`;
      if (p.tieStop) xml += '        <tie type="stop"/>\n';
      if (p.tieStart) xml += '        <tie type="start"/>\n';
      xml += `        <voice>${voiceNum}</voice>\n`;
      xml += `        <type>${p.type}</type>\n`;
      for (let d = 0; d < p.dots; d++) xml += '        <dot/>\n';
      if (accidentalTag) xml += accidentalTag;
      if (staffNum !== null) xml += `        <staff>${staffNum}</staff>\n`;
      if (!isChord && beams[i].length > 0) {
        for (const b of beams[i]) {
          xml += `        <beam number="${b.num}">${b.value}</beam>\n`;
        }
      }
      if (p.tieStop || p.tieStart) {
        xml += '        <notations>\n';
        if (p.tieStop) xml += '          <tied type="stop"/>\n';
        if (p.tieStart) xml += '          <tied type="start"/>\n';
        xml += '        </notations>\n';
      }
      xml += '      </note>\n';
    }
  }

  return { xml, nextIndex };
}

/**
 * Convert a Standard MIDI File buffer to clean, valid MusicXML 4.0 text.
 */
export function convertMidiToMusicXml(
  midiInput: ArrayBuffer | Uint8Array,
  options: MidiToMusicXmlOptions = {},
): string {
  const bytes = midiInput instanceof Uint8Array ? midiInput : new Uint8Array(midiInput);
  const midi = new Midi(bytes);
  const ppq = midi.header.ppq || 480;
  let divisions = options.divisions ?? 4;
  const muteChannels = new Set(options.muteChannels ?? [9]);
  const preferPianoGrandStaff = options.preferPianoGrandStaff ?? true;

  const parts = buildPartsFromMidi(midi, muteChannels, preferPianoGrandStaff);
  if (parts.length === 0) {
    // Fallback empty 1-measure Piano grand staff so OSMD still renders gracefully
    parts.push({
      id: 'P1',
      name: 'Piano',
      abbr: 'Pno.',
      sound: 'keyboard.piano',
      channel: 0,
      program: 0,
      staves: 2,
      clef: 'G',
      notes: [],
    });
  }

  const allNotes = parts.flatMap((p) => p.notes);
  const initialFifths = estimateKeyFifths(allNotes, midi);

  const qMode = options.quantizationMode ?? 'auto';
  const useExpressiveHl =
    allNotes.length > 0 &&
    (qMode === 'expressive' || (qMode === 'auto' && !isAlreadyScoreQuantized(allNotes, ppq)));

  let expressiveDivs: Array<Array<{ startDiv: number; endDiv: number }>> | null = null;
  let expressiveSoloHands: Int8Array | null = null;
  let expressiveInitialBpm: number | null = null;
  let expressiveMeasureBpms: Map<number, number> | null = null;
  let mapTicksToDiv = (ticks: number): number => Math.max(0, Math.round((ticks * divisions) / ppq));

  if (useExpressiveHl) {
    const totalN = allNotes.length;
    const onsetSec = new Float64Array(totalN);
    const offsetSec = new Float64Array(totalN);
    const pitch = new Int32Array(totalN);
    const velocity = new Float64Array(totalN);
    for (let i = 0; i < totalN; i++) {
      const rn = allNotes[i];
      onsetSec[i] = rn.timeSec;
      offsetSec[i] = rn.timeSec + rn.durationSec;
      pitch[i] = rn.pitch;
      velocity[i] = rn.velocity <= 1 ? rn.velocity * 127 : rn.velocity;
    }

    const hlq = quantizeExpressiveMidiHl(onsetSec, offsetSec, pitch, velocity);
    if (parts.length === 1) expressiveSoloHands = hlq.hands;

    // Auto-upgrade divisions to 8 (32nd-note grid) when caller didn't pin divisions and HL detected 32nd runs
    if (options.divisions === undefined) {
      for (let i = 0; i < totalN; i++) {
        const q4 = hlq.onsetQuarter[i] * 4;
        const d4 = hlq.durationQuarter[i] * 4;
        if (
          (Math.abs(q4 - Math.round(q4)) > 0.2 && Math.abs(q4 * 2 - Math.round(q4 * 2)) < 0.05) ||
          (Math.abs(d4 - Math.round(d4)) > 0.2 && Math.abs(d4 * 2 - Math.round(d4 * 2)) < 0.05)
        ) {
          divisions = 8;
          break;
        }
      }
    }

    expressiveDivs = [];
    let offset = 0;
    for (const part of parts) {
      const partArr: Array<{ startDiv: number; endDiv: number }> = new Array(part.notes.length);
      for (let i = 0; i < part.notes.length; i++) {
        const gIdx = offset + i;
        const startDiv = Math.max(0, roundHalfToEven(hlq.onsetQuarter[gIdx] * divisions));
        const durDiv = Math.max(1, roundHalfToEven(hlq.durationQuarter[gIdx] * divisions));
        partArr[i] = { startDiv, endDiv: startDiv + durDiv };
      }
      expressiveDivs.push(partArr);
      offset += part.notes.length;
    }

    // Build chronological (sec -> quarter) map for opening BPM, mid-piece markers, and per-measure tempos
    const order = new Int32Array(totalN);
    for (let i = 0; i < totalN; i++) order[i] = i;
    order.sort((a, b) => onsetSec[a] - onsetSec[b]);

    const openCount = Math.min(32, totalN);
    const openBpms = new Float64Array(openCount);
    for (let i = 0; i < openCount; i++) openBpms[i] = hlq.localBpm[order[i]];
    expressiveInitialBpm = Math.max(30, Math.min(300, Math.round(medianOf(openBpms))));

    const sortedSec = new Float64Array(totalN);
    const sortedQ = new Float64Array(totalN);
    for (let i = 0; i < totalN; i++) {
      const idx = order[i];
      sortedSec[i] = onsetSec[idx];
      sortedQ[i] = hlq.onsetQuarter[idx];
    }

    mapTicksToDiv = (ticks: number): number => {
      if (ticks <= 0) return 0;
      const sec = midi.header.ticksToSeconds(ticks);
      if (sec <= sortedSec[0]) return Math.max(0, roundHalfToEven(sortedQ[0] * divisions));
      if (sec >= sortedSec[totalN - 1])
        return Math.max(0, roundHalfToEven(sortedQ[totalN - 1] * divisions));
      let lo = 0;
      let hi = totalN - 1;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >>> 1;
        if (sortedSec[mid] <= sec) lo = mid;
        else hi = mid;
      }
      const dx = sortedSec[hi] - sortedSec[lo];
      const q =
        dx > 1e-9
          ? sortedQ[lo] + ((sec - sortedSec[lo]) / dx) * (sortedQ[hi] - sortedQ[lo])
          : sortedQ[lo];
      return Math.max(0, roundHalfToEven(q * divisions));
    };

    // Collect local BPM samples per division bucket for clean bare <sound tempo="..."/> updates
    expressiveMeasureBpms = new Map<number, number>();
    const bpmByDiv = new Map<number, number[]>();
    for (let i = 0; i < totalN; i++) {
      const d = Math.max(0, roundHalfToEven(hlq.onsetQuarter[i] * divisions));
      let arr = bpmByDiv.get(d);
      if (!arr) {
        arr = [];
        bpmByDiv.set(d, arr);
      }
      arr.push(hlq.localBpm[i]);
    }
    for (const [d, arr] of bpmByDiv) {
      expressiveMeasureBpms.set(d, medianOf(arr));
    }
  }

  // Build time-signature timeline in quantized division units
  const rawSigs = (midi.header.timeSignatures || [])
    .map((ts) => ({
      startDiv: mapTicksToDiv(ts.ticks),
      beats: ts.timeSignature?.[0] || 4,
      beatType: ts.timeSignature?.[1] || 4,
    }))
    .sort((a, b) => a.startDiv - b.startDiv);

  const initialBeats = rawSigs[0]?.startDiv === 0 ? rawSigs[0].beats : 4;
  const initialBeatType = rawSigs[0]?.startDiv === 0 ? rawSigs[0].beatType : 4;

  // Determine total end division across all notes
  let maxEndDiv = Math.round((initialBeats * 4 * divisions) / initialBeatType);
  if (expressiveDivs) {
    for (const partArr of expressiveDivs) {
      for (const q of partArr) {
        if (q.endDiv > maxEndDiv) maxEndDiv = q.endDiv;
      }
    }
  } else {
    for (const n of allNotes) {
      const endDiv = Math.max(1, Math.round(((n.ticks + n.durationTicks) * divisions) / ppq));
      if (endDiv > maxEndDiv) maxEndDiv = endDiv;
    }
  }

  // Construct exact measure grid
  const measures: Array<{
    number: number;
    startDiv: number;
    measureDivs: number;
    beats: number;
    beatType: number;
    timeSigChanged: boolean;
    soundTempo?: number;
  }> = [];
  const barDivStarts = new Set<number>();

  let curDiv = 0;
  let curBeats = initialBeats;
  let curBeatType = initialBeatType;
  let sigIdx = rawSigs[0]?.startDiv === 0 ? 1 : 0;
  let measureNum = 1;

  while (curDiv < maxEndDiv || measureNum === 1) {
    let timeSigChanged = measureNum === 1;
    while (sigIdx < rawSigs.length && rawSigs[sigIdx].startDiv <= curDiv) {
      if (rawSigs[sigIdx].beats !== curBeats || rawSigs[sigIdx].beatType !== curBeatType) {
        curBeats = rawSigs[sigIdx].beats;
        curBeatType = rawSigs[sigIdx].beatType;
        timeSigChanged = true;
      }
      sigIdx++;
    }
    const measureDivs = Math.max(1, Math.round((curBeats * 4 * divisions) / curBeatType));
    barDivStarts.add(curDiv);
    measures.push({
      number: measureNum,
      startDiv: curDiv,
      measureDivs,
      beats: curBeats,
      beatType: curBeatType,
      timeSigChanged,
    });
    curDiv += measureDivs;
    measureNum++;
    if (measureNum > 4000) break; // safety cap
  }
  barDivStarts.add(curDiv);

  // Initial tempo (BPM)
  const initialBpm =
    expressiveInitialBpm ??
    Math.max(30, Math.min(300, Math.round(midi.header.tempos?.[0]?.bpm ?? 100)));

  // For expressive MIDI, attach bare <sound tempo="..."/> updates when local tempo shifts noticeably
  if (expressiveMeasureBpms && measures.length > 1) {
    let lastBpm = initialBpm;
    const divKeys = [...expressiveMeasureBpms.keys()].sort((a, b) => a - b);
    let dkIdx = 0;
    for (const m of measures) {
      const mEnd = m.startDiv + m.measureDivs;
      while (dkIdx < divKeys.length && divKeys[dkIdx] < m.startDiv) dkIdx++;
      const samples: number[] = [];
      let scan = dkIdx;
      while (scan < divKeys.length && divKeys[scan] < mEnd) {
        samples.push(expressiveMeasureBpms.get(divKeys[scan])!);
        scan++;
      }
      dkIdx = scan;
      if (m.number > 1 && samples.length > 0) {
        const mBpm = Math.max(30, Math.min(300, Math.round(medianOf(samples))));
        if (Math.abs(mBpm - lastBpm) >= Math.max(4, lastBpm * 0.05)) {
          m.soundTempo = mBpm;
          lastBpm = mBpm;
        }
      }
    }
  }

  // Prepare per-part timelines
  const preparedParts = parts.map((part, pIdx) => {
    const preQ = expressiveDivs ? expressiveDivs[pIdx] : undefined;
    if (part.staves === 2) {
      const preH = pIdx === 0 && expressiveSoloHands ? expressiveSoloHands : undefined;
      const split = splitPianoHands(part.notes, ppq, divisions, preQ, preH);
      const rh = buildCleanStaffTimeline(
        split.filter((n) => n.staff === 1),
        barDivStarts,
        divisions,
      );
      const lh = buildCleanStaffTimeline(
        split.filter((n) => n.staff === 2),
        barDivStarts,
        divisions,
      );
      return { part, stavesEvents: [rh, lh] };
    } else {
      const qNotes: QuantizedNote[] = part.notes.map((n, idx) => {
        if (preQ) {
          return {
            pitch: n.pitch,
            startDiv: preQ[idx].startDiv,
            endDiv: preQ[idx].endDiv,
            staff: 1,
          };
        }
        const startDiv = Math.max(0, Math.round((n.ticks * divisions) / ppq));
        const durDiv = Math.max(1, Math.round((n.durationTicks * divisions) / ppq));
        return { pitch: n.pitch, startDiv, endDiv: startDiv + durDiv, staff: 1 };
      });
      return { part, stavesEvents: [buildCleanStaffTimeline(qNotes, barDivStarts, divisions)] };
    }
  });

  // Assemble MusicXML 4.0 document
  const title = (options.title || '').trim();
  const creator = (options.creator || '').trim();

  let xml = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n';
  xml +=
    '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n';
  xml += '<score-partwise version="4.0">\n';
  if (title) {
    xml += '  <work>\n';
    xml += `    <work-title>${escapeXml(title)}</work-title>\n`;
    xml += '  </work>\n';
  }
  xml += '  <identification>\n';
  if (creator) {
    xml += `    <creator type="composer">${escapeXml(creator)}</creator>\n`;
  }
  xml += '    <encoding>\n';
  xml += '      <software>Opuslin MusicXML Engraver</software>\n';
  xml += '    </encoding>\n';
  xml += '  </identification>\n';

  // Part list
  xml += '  <part-list>\n';
  for (const { part } of preparedParts) {
    const instId = `${part.id}-I1`;
    xml += `    <score-part id="${part.id}">\n`;
    xml += `      <part-name>${escapeXml(part.name)}</part-name>\n`;
    xml += `      <part-abbreviation>${escapeXml(part.abbr)}</part-abbreviation>\n`;
    xml += `      <score-instrument id="${instId}">\n`;
    xml += `        <instrument-name>${escapeXml(part.name)}</instrument-name>\n`;
    xml += `        <instrument-sound>${part.sound}</instrument-sound>\n`;
    xml += '      </score-instrument>\n';
    xml += `      <midi-instrument id="${instId}">\n`;
    xml += `        <midi-channel>${part.channel + 1}</midi-channel>\n`;
    xml += `        <midi-program>${part.program + 1}</midi-program>\n`;
    xml += '      </midi-instrument>\n';
    xml += '    </score-part>\n';
  }
  xml += '  </part-list>\n';

  // Precompute sorted key-signature timeline in quantized division units
  const keyChanges = (midi.header.keySignatures || [])
    .map((k, order) => ({
      startDiv: mapTicksToDiv(k.ticks),
      key: k.key,
      scale: k.scale,
      order,
    }))
    .sort((a, b) => a.startDiv - b.startDiv || a.order - b.order);

  // Parts & measures
  for (let pIdx = 0; pIdx < preparedParts.length; pIdx++) {
    const { part, stavesEvents } = preparedParts[pIdx];
    xml += `  <part id="${part.id}">\n`;

    let keyIdx = 0;
    let activeSignature: (typeof keyChanges)[number] | undefined;
    let fifths = initialFifths;
    let mode = midi.header.keySignatures[0]?.scale;
    let staff0Idx = 0;
    let staff1Idx = 0;
    for (const m of measures) {
      while (keyIdx < keyChanges.length && keyChanges[keyIdx].startDiv <= m.startDiv) {
        activeSignature = keyChanges[keyIdx];
        keyIdx++;
      }
      const index = activeSignature ? keyNames.indexOf(activeSignature.key) : -1;
      const newKey = index >= 0 && (index - 7 !== fifths || activeSignature?.scale !== mode);
      if (newKey) {
        fifths = index - 7;
        mode = activeSignature!.scale;
      }
      xml += `    <measure number="${m.number}">\n`;

      if (m.number === 1 || m.timeSigChanged || newKey) {
        xml += '      <attributes>\n';
        if (m.number === 1) {
          xml += `        <divisions>${divisions}</divisions>\n`;
        }
        if (m.number === 1 || newKey) {
          xml += '        <key>\n';
          xml += `          <fifths>${fifths}</fifths>\n`;
          if (mode) xml += `          <mode>${mode}</mode>\n`;
          xml += '        </key>\n';
        }
        if (m.timeSigChanged) {
          xml += '        <time>\n';
          xml += `          <beats>${m.beats}</beats>\n`;
          xml += `          <beat-type>${m.beatType}</beat-type>\n`;
          xml += '        </time>\n';
        }
        if (m.number === 1) {
          if (part.staves === 2) {
            xml += '        <staves>2</staves>\n';
            xml += '        <clef number="1">\n';
            xml += '          <sign>G</sign>\n';
            xml += '          <line>2</line>\n';
            xml += '        </clef>\n';
            xml += '        <clef number="2">\n';
            xml += '          <sign>F</sign>\n';
            xml += '          <line>4</line>\n';
            xml += '        </clef>\n';
          } else {
            const clefLine = part.clef === 'F' ? 4 : part.clef === 'C' ? 3 : 2;
            xml += '        <clef>\n';
            xml += `          <sign>${part.clef}</sign>\n`;
            xml += `          <line>${clefLine}</line>\n`;
            xml += '        </clef>\n';
          }
        }
        xml += '      </attributes>\n';
      }

      // Emit metronome tempo on first part, measure 1 (and bare <sound tempo="..."/> on expressive tempo shifts)
      if (pIdx === 0 && m.number === 1) {
        xml += '      <direction placement="above">\n';
        xml += '        <direction-type>\n';
        xml += '          <metronome>\n';
        xml += '            <beat-unit>quarter</beat-unit>\n';
        xml += `            <per-minute>${initialBpm}</per-minute>\n`;
        xml += '          </metronome>\n';
        xml += '        </direction-type>\n';
        xml += `        <sound tempo="${initialBpm}"/>\n`;
        xml += '      </direction>\n';
      } else if (pIdx === 0 && m.soundTempo !== undefined) {
        xml += `      <sound tempo="${m.soundTempo}"/>\n`;
      }

      if (part.staves === 2) {
        // Staff 1 (Treble / Right Hand) -> Voice 1
        const rhOut = emitStaffMeasureXml(
          stavesEvents[0],
          m.startDiv,
          m.measureDivs,
          m.beats,
          m.beatType,
          divisions,
          fifths,
          1,
          1,
          staff0Idx,
        );
        xml += rhOut.xml;
        staff0Idx = rhOut.nextIndex;
        // Rewind exact measure duration before Staff 2 (MusicXML grand-staff requirement!)
        xml += '      <backup>\n';
        xml += `        <duration>${m.measureDivs}</duration>\n`;
        xml += '      </backup>\n';
        // Staff 2 (Bass / Left Hand) -> Voice 5
        const lhOut = emitStaffMeasureXml(
          stavesEvents[1],
          m.startDiv,
          m.measureDivs,
          m.beats,
          m.beatType,
          divisions,
          fifths,
          5,
          2,
          staff1Idx,
        );
        xml += lhOut.xml;
        staff1Idx = lhOut.nextIndex;
      } else {
        const out = emitStaffMeasureXml(
          stavesEvents[0],
          m.startDiv,
          m.measureDivs,
          m.beats,
          m.beatType,
          divisions,
          fifths,
          1,
          null,
          staff0Idx,
        );
        xml += out.xml;
        staff0Idx = out.nextIndex;
      }

      // Final barline on last measure
      if (m.number === measures.length) {
        xml += '      <barline location="right">\n';
        xml += '        <bar-style>light-heavy</bar-style>\n';
        xml += '      </barline>\n';
      }

      xml += '    </measure>\n';
    }

    xml += '  </part>\n';
  }

  xml += '</score-partwise>\n';
  return xml;
}
