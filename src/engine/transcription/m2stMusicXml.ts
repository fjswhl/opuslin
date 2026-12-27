/**
 * Pure-TypeScript MIDI tokenizer, greedy constraint decoder, and MusicXML 4.0 engraver
 * for MIDI2ScoreTransformer (ISMIR 2024, Beyer & Duan).
 *
 * Converts expressive performance MIDI notes into a clean 2-staff Piano Grand Staff
 * MusicXML 4.0 score (compatible with OpenSheetMusicDisplay and MuseScore 4) without
 * requiring Python or `music21`.
 */

export interface M2STInputNote {
  pitch: number;
  start: number;
  end: number;
  velocity: number;
}

export interface M2STMeta {
  chunk: number;
  overlap: number;
  numLayers: number;
  numHeads: number;
  headDim: number;
  decInputKeys: string[];
  decOutputKeys: string[];
  vocabSizes: Record<string, number>;
  vocabSlices: Record<string, [number, number]>;
  totalLogitDim: number;
}

export interface M2STMusicXmlOptions {
  title?: string;
  creator?: string;
  bpm?: number;
}

// Column layout inside each 13-int decoded row:
// 0:offset, 1:downbeat, 2:duration, 3:pitch, 4:accidental, 5:keysignature,
// 6:grace, 7:trill, 8:staccato, 9:voice, 10:stem, 11:hand, 12:pad
export const M2ST_ROW_COLS = 13;

const DIVISIONS = 24; // Exact LCM for 1/24 quarter-note step (16ths, 32nds, and triplets)

const LOG_ONSET_SCALE = 4 / Math.log(4 * 8.0 + 1);
const LOG_DUR_SCALE = 4 / Math.log(4 * 16.0 + 1);

const NEVER_ALLOWED_ACC = [0, 4, 6];
const IMPOSSIBLE_ACC: Record<number, number[]> = {
  0: [1, 4],
  1: [0, 2, 5],
  2: [1, 3],
  3: [2, 4, 5],
  4: [0, 3],
  5: [1, 4],
  6: [0, 2, 5],
  7: [1, 3],
  8: [0, 2, 4, 5],
  9: [1, 3],
  10: [2, 4, 5],
  11: [0, 3],
};

function bucketIndex(val: number, min: number, max: number, buckets: number): number {
  const raw = Math.floor(((val - min) / (max - min)) * buckets);
  return raw < 0 ? 0 : raw >= buckets ? buckets - 1 : raw;
}

/**
 * Exact TypeScript counterpart of `MultistreamTokenizer.tokenize_midi`.
 * Returns a flat `BigInt64Array` of shape `[N, 4]` with columns `[onset, duration, pitch, velocity]`.
 */
export function tokenizeNotesForM2ST(rawNotes: M2STInputNote[]): {
  tokens: BigInt64Array;
  count: number;
} {
  const sorted = [...rawNotes]
    .filter((n) => n.pitch >= 0 && n.pitch <= 127 && n.end > n.start)
    .sort((a, b) => a.start - b.start || a.pitch - b.pitch || a.end - a.start - (b.end - b.start));

  const n = sorted.length;
  const tokens = new BigInt64Array(n * 4);
  let prevOnset = 0;

  for (let i = 0; i < n; i++) {
    const note = sorted[i];
    const dt = Math.max(0, note.start - prevOnset);
    prevOnset = note.start;
    const dur = Math.max(0, note.end - note.start);

    const onsetSquashed = Math.log(4 * dt + 1) * LOG_ONSET_SCALE;
    const durSquashed = Math.log(4 * dur + 1) * LOG_DUR_SCALE;

    const base = i * 4;
    tokens[base] = BigInt(bucketIndex(onsetSquashed, 0, 4, 200));
    tokens[base + 1] = BigInt(bucketIndex(durSquashed, 0, 4, 200));
    tokens[base + 2] = BigInt(bucketIndex(note.pitch, 0, 127, 128));
    tokens[base + 3] = BigInt(bucketIndex(note.velocity, 0, 127, 8));
  }

  return { tokens, count: n };
}

function argmaxRange(arr: Float32Array, start: number, end: number, forbid?: number[]): number {
  let bestIdx = 0;
  let bestVal = -Infinity;
  for (let i = start; i < end; i++) {
    const rel = i - start;
    if (forbid && forbid.includes(rel)) continue;
    const v = arr[i];
    if (v > bestVal) {
      bestVal = v;
      bestIdx = rel;
    }
  }
  return bestIdx;
}

/**
 * Applies exact greedy sampling + structural constraints from `BaseModel.generate`
 * to a flat 567-element decoder logit vector.
 */
export function decodeM2STLogitsRow(
  logitsFlat: Float32Array,
  slices: Record<string, [number, number]>,
  hasPrevStep: boolean,
  prevOffset: number,
  outRow: Int32Array,
): number {
  const sOff = slices.offset;
  const offTok = argmaxRange(logitsFlat, sOff[0], sOff[1]);

  const sDb = slices.downbeat;
  const dbForbid = hasPrevStep && offTok < prevOffset ? [0] : undefined;
  const dbTok = argmaxRange(logitsFlat, sDb[0], sDb[1], dbForbid);

  const sDur = slices.duration;
  const durTok = argmaxRange(logitsFlat, sDur[0], sDur[1]);

  const sPitch = slices.pitch;
  const pitchTok = argmaxRange(logitsFlat, sPitch[0], sPitch[1]);

  const sAcc = slices.accidental;
  const accForbid = [...IMPOSSIBLE_ACC[pitchTok % 12], ...NEVER_ALLOWED_ACC];
  const accTok = argmaxRange(logitsFlat, sAcc[0], sAcc[1], accForbid);

  const ksTok = argmaxRange(logitsFlat, slices.keysignature[0], slices.keysignature[1]);
  const graceTok = argmaxRange(logitsFlat, slices.grace[0], slices.grace[1]);
  const trillTok = argmaxRange(logitsFlat, slices.trill[0], slices.trill[1]);
  const staccTok = argmaxRange(logitsFlat, slices.staccato[0], slices.staccato[1]);
  const voiceTok = argmaxRange(logitsFlat, slices.voice[0], slices.voice[1]);
  const stemTok = argmaxRange(logitsFlat, slices.stem[0], slices.stem[1]);
  const handTok = argmaxRange(logitsFlat, slices.hand[0], slices.hand[1]);
  const padTok = logitsFlat[slices.pad[0]] >= 0 ? 1 : 0;

  if (padTok === 0) {
    outRow.fill(0);
    return 0;
  }

  outRow[0] = offTok;
  outRow[1] = dbTok;
  outRow[2] = durTok;
  outRow[3] = pitchTok;
  outRow[4] = accTok;
  outRow[5] = ksTok;
  outRow[6] = graceTok;
  outRow[7] = trillTok;
  outRow[8] = staccTok;
  outRow[9] = voiceTok;
  outRow[10] = stemTok;
  outRow[11] = handTok;
  outRow[12] = 1;
  return offTok;
}

// ---------------------------------------------------------------------------
// Detokenizer + Postprocessor + MusicXML 4.0 Writer
// ---------------------------------------------------------------------------

interface DecodedNote {
  offsetDivs: number; // 0..measureDivs-1 (in units of 1/24 quarter note)
  durDivs: number; // 0 for grace, else >= 1
  pitch: number; // MIDI 0..127
  accTok: number; // 0..6
  isGrace: boolean;
  trill: boolean;
  staccato: boolean;
  voicePref: number;
  stemTok: number; // 0:up, 1:down, 2:noStem, 3:default
  staff: 1 | 2; // 1 = RH treble, 2 = LH bass
}

interface MeasureData {
  number: number;
  beats: number;
  beatType: number;
  barDivs: number; // beats * (4 / beatType) * DIVISIONS
  fifths: number;
  notes: DecodedNote[];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/** Exact port of Python `Fraction(x).limit_denominator(maxDen)` for time signature inference. */
function limitDenominator(x: number, maxDen = 16): [number, number] {
  if (!Number.isFinite(x) || x <= 0) return [0, 1];
  let bestNum = Math.round(x);
  let bestDen = 1;
  let bestErr = Math.abs(x - bestNum);
  for (let d = 1; d <= maxDen; d++) {
    const n = Math.round(x * d);
    const err = Math.abs(x - n / d);
    if (err < bestErr - 1e-9) {
      bestErr = err;
      bestNum = n;
      bestDen = d;
    }
  }
  const g = gcd(bestNum, bestDen);
  return [bestNum / g, bestDen / g];
}

function findTimeSignature(measureQuarterLen: number): { beats: number; beatType: number } | null {
  const [num, den] = limitDenominator(measureQuarterLen / 4 + 1e-5, 16);
  if (num <= 0) return null;
  if (den === 1) return { beats: num * 4, beatType: 4 };
  if (den === 2) return { beats: num * 4, beatType: 8 };
  if (den === 4) return { beats: num, beatType: 4 };
  if (den === 8) return { beats: num, beatType: 8 };
  if (den === 16) return { beats: num, beatType: 16 };
  return null;
}

function barDivsOf(beats: number, beatType: number): number {
  return Math.max(1, Math.round((beats * 4 * DIVISIONS) / beatType));
}

const NATURAL_PC_TO_STEP: Record<number, string> = {
  0: 'C',
  2: 'D',
  4: 'E',
  5: 'F',
  7: 'G',
  9: 'A',
  11: 'B',
};

const FLAT_SPELLING: Array<[string, number]> = [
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

const SHARP_SPELLING: Array<[string, number]> = [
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

const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

function keySignatureAlterMap(fifths: number): Record<string, number> {
  const m: Record<string, number> = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  if (fifths > 0) {
    for (let i = 0; i < Math.min(7, fifths); i++) m[SHARP_ORDER[i]] = 1;
  } else if (fifths < 0) {
    for (let i = 0; i < Math.min(7, -fifths); i++) m[FLAT_ORDER[i]] = -1;
  }
  return m;
}

function spellPitch(
  midi: number,
  accTok: number,
  fifths: number,
): { step: string; alter: number; octave: number } {
  const accMap: Record<number, [number, number]> = {
    0: [2, -2], // double-flat
    1: [1, -1], // flat
    2: [0, 0], // natural
    3: [-1, 1], // sharp
    4: [-2, 2], // double-sharp
  };
  const entry = accMap[accTok];
  if (entry) {
    const [adj, alter] = entry;
    const natMidi = midi + adj;
    const pc = ((natMidi % 12) + 12) % 12;
    const step = NATURAL_PC_TO_STEP[pc];
    if (step) {
      return { step, alter, octave: Math.floor(natMidi / 12) - 1 };
    }
  }
  const pc = ((midi % 12) + 12) % 12;
  const [step, alter] = fifths < 0 ? FLAT_SPELLING[pc] : SHARP_SPELLING[pc];
  return { step, alter, octave: Math.floor((midi - alter) / 12) - 1 };
}

function alterToAccidentalName(alter: number): string {
  switch (alter) {
    case -2:
      return 'flat-flat';
    case -1:
      return 'flat';
    case 0:
      return 'natural';
    case 1:
      return 'sharp';
    case 2:
      return 'double-sharp';
    default:
      return 'natural';
  }
}

interface DurationAtom {
  divs: number;
  type: string;
  dots: number;
  triplet?: boolean;
}

const STANDARD_ATOMS: DurationAtom[] = [
  { divs: 96, type: 'whole', dots: 0 },
  { divs: 72, type: 'half', dots: 1 },
  { divs: 48, type: 'half', dots: 0 },
  { divs: 36, type: 'quarter', dots: 1 },
  { divs: 24, type: 'quarter', dots: 0 },
  { divs: 18, type: 'eighth', dots: 1 },
  { divs: 12, type: 'eighth', dots: 0 },
  { divs: 9, type: '16th', dots: 1 },
  { divs: 6, type: '16th', dots: 0 },
  { divs: 3, type: '32nd', dots: 0 },
];

function decomposeDuration(divs: number): DurationAtom[] {
  const atoms: DurationAtom[] = [];
  let rem = Math.max(3, Math.round(divs / 3) * 3);
  while (rem > 0) {
    let picked = STANDARD_ATOMS[STANDARD_ATOMS.length - 1];
    for (const a of STANDARD_ATOMS) {
      if (a.divs <= rem) {
        picked = a;
        break;
      }
    }
    atoms.push(picked);
    rem -= picked.divs;
  }
  return atoms;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface VoiceChord {
  offsetDivs: number;
  durDivs: number;
  isGrace: boolean;
  notes: DecodedNote[];
}

function buildVoiceChordsForStaff(notes: DecodedNote[], barDivs: number): VoiceChord[][] {
  // 1. Quantize to clean 32nd-note grid (3 divs = 1/8 quarter) except clean 8th/16th triplet
  //    positions, and deduplicate identical (offsetDivs, pitch, isGrace), keeping longest duration.
  const snap3 = (v: number) => Math.round(v / 3) * 3;
  const maxBar = Math.max(3, Math.floor(barDivs / 3) * 3);
  const dedupMap = new Map<string, DecodedNote>();
  for (const raw of notes) {
    const isGrace = raw.isGrace || raw.durDivs <= 0;
    const rawOff = Math.max(0, Math.min(maxBar - 3, snap3(raw.offsetDivs)));
    const snappedEnd = Math.min(maxBar, Math.max(rawOff + 3, snap3(raw.offsetDivs + raw.durDivs)));
    const dur = isGrace ? 0 : Math.max(3, snappedEnd - rawOff);
    const key = `${rawOff}:${raw.pitch}:${isGrace ? 1 : 0}`;
    const existing = dedupMap.get(key);
    if (!existing || dur > existing.durDivs) {
      dedupMap.set(key, { ...raw, offsetDivs: rawOff, durDivs: dur, isGrace });
    }
  }

  const clean = [...dedupMap.values()].sort(
    (a, b) =>
      a.offsetDivs - b.offsetDivs ||
      (a.isGrace === b.isGrace ? 0 : a.isGrace ? -1 : 1) ||
      a.pitch - b.pitch,
  );
  if (clean.length === 0) return [];

  // 2. Group simultaneous notes with identical (offsetDivs, durDivs, isGrace) into chords
  const chordMap = new Map<string, VoiceChord>();
  for (const n of clean) {
    const key = `${n.offsetDivs}:${n.durDivs}:${n.isGrace ? 1 : 0}`;
    let ch = chordMap.get(key);
    if (!ch) {
      ch = { offsetDivs: n.offsetDivs, durDivs: n.durDivs, isGrace: n.isGrace, notes: [] };
      chordMap.set(key, ch);
    }
    ch.notes.push(n);
  }
  const chords = [...chordMap.values()].sort(
    (a, b) =>
      a.offsetDivs - b.offsetDivs ||
      (a.isGrace === b.isGrace ? 0 : a.isGrace ? -1 : 1) ||
      b.durDivs - a.durDivs,
  );

  // 3. Assign chords to non-overlapping voices (up to 4 voices per staff)
  const MAX_VOICES = 4;
  const voices: VoiceChord[][] = [];
  const voiceEnd: number[] = [];

  for (const ch of chords) {
    if (ch.isGrace) {
      // Attach grace notes to voice 0 (or first voice whose cursor <= ch.offsetDivs)
      let target = 0;
      for (let v = 0; v < voices.length; v++) {
        if (voiceEnd[v] <= ch.offsetDivs) {
          target = v;
          break;
        }
      }
      if (!voices[target]) {
        voices[target] = [];
        voiceEnd[target] = 0;
      }
      voices[target].push(ch);
      continue;
    }

    let chosen = -1;
    for (let v = 0; v < voices.length; v++) {
      if (voiceEnd[v] <= ch.offsetDivs) {
        chosen = v;
        break;
      }
    }
    if (chosen < 0) {
      if (voices.length < MAX_VOICES) {
        chosen = voices.length;
        voices.push([]);
        voiceEnd.push(0);
      } else {
        // Trim previous note in voice with earliest end so zero overlap occurs
        let bestV = 0;
        for (let v = 1; v < voices.length; v++) {
          if (voiceEnd[v] < voiceEnd[bestV]) bestV = v;
        }
        chosen = bestV;
        const prevList = voices[chosen];
        for (let k = prevList.length - 1; k >= 0; k--) {
          if (!prevList[k].isGrace) {
            const avail = ch.offsetDivs - prevList[k].offsetDivs;
            if (avail >= 1) {
              prevList[k].durDivs = Math.min(prevList[k].durDivs, avail);
            } else {
              // Merge pitches into previous chord if exact same onset
              for (const nn of ch.notes) {
                if (!prevList[k].notes.some((x) => x.pitch === nn.pitch)) {
                  prevList[k].notes.push(nn);
                }
              }
              chosen = -2;
            }
            break;
          }
        }
        if (chosen === -2) continue;
      }
    }
    voices[chosen].push(ch);
    voiceEnd[chosen] = ch.offsetDivs + ch.durDivs;
  }

  return voices.filter((v) => v.length > 0);
}

function renderDurationXml(atom: DurationAtom): string {
  let xml = `<duration>${atom.divs}</duration>`;
  return xml;
}

function renderTypeAndDots(atom: DurationAtom): string {
  let xml = `<type>${atom.type}</type>`;
  for (let d = 0; d < atom.dots; d++) xml += '<dot/>';
  return xml;
}

function renderTimeMod(atom: DurationAtom): string {
  return atom.triplet
    ? `<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes><normal-type>${atom.type}</normal-type></time-modification>`
    : '';
}

function emitRestXml(divs: number, voiceId: number, staff: 1 | 2): string {
  if (divs <= 0) return '';
  let out = '';
  for (const atom of decomposeDuration(divs)) {
    out +=
      `<note><rest/>${renderDurationXml(atom)}<voice>${voiceId}</voice>` +
      `${renderTypeAndDots(atom)}${renderTimeMod(atom)}<staff>${staff}</staff></note>`;
  }
  return out;
}

/**
 * Converts decoded `MIDI2ScoreTransformer` token rows (`Int32Array` of `N * 13`)
 * directly into a clean 2-staff Piano Grand Staff MusicXML 4.0 document.
 */
export function detokenizeM2STToMusicXml(
  rowsFlat: Int32Array,
  totalRows: number,
  opts: M2STMusicXmlOptions = {},
): string {
  // 1. Filter valid (pad === 1) rows
  const validRows: number[][] = [];
  for (let i = 0; i < totalRows; i++) {
    const base = i * M2ST_ROW_COLS;
    if (rowsFlat[base + 12] === 1) {
      validRows.push([
        rowsFlat[base],
        rowsFlat[base + 1],
        rowsFlat[base + 2],
        rowsFlat[base + 3],
        rowsFlat[base + 4],
        rowsFlat[base + 5],
        rowsFlat[base + 6],
        rowsFlat[base + 7],
        rowsFlat[base + 8],
        rowsFlat[base + 9],
        rowsFlat[base + 10],
        rowsFlat[base + 11],
      ]);
    }
  }

  // Fallback empty score
  const title = escapeXml((opts.title || 'Piano Transcription').trim() || 'Piano Transcription');
  const creator = escapeXml((opts.creator || '').trim());
  const bpm = Math.max(30, Math.min(260, Math.round(opts.bpm ?? 96)));

  if (validRows.length === 0) {
    return (
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n` +
      `<score-partwise version="4.0"><work><work-title>${title}</work-title></work>` +
      `<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>` +
      `<part id="P1"><measure number="1"><attributes><divisions>${DIVISIONS}</divisions>` +
      `<key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time>` +
      `<staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef>` +
      `<clef number="2"><sign>F</sign><line>4</line></clef></attributes>` +
      `<note><rest measure="yes"/><duration>96</duration><voice>1</voice><staff>1</staff></note>` +
      `<backup><duration>96</duration></backup>` +
      `<note><rest measure="yes"/><duration>96</duration><voice>5</voice><staff>2</staff></note>` +
      `</measure></part></score-partwise>\n`
    );
  }

  // 2. Split into measures using exact `Downbeat.MEASURE_LENGTH` rule (`tokenizer.py` lines 463-522)
  const measures: MeasureData[] = [];
  let curNotes: DecodedNote[] = [];
  let curFifths = 0;
  let hasKey = false;
  let lastBeats = 4;
  let lastBeatType = 4;
  let lastMeasureDurDivs = 0;

  const flushMeasure = (downbeatDivs: number | null) => {
    let beats = lastBeats;
    let beatType = lastBeatType;
    if (downbeatDivs !== null && downbeatDivs > 0 && downbeatDivs !== lastMeasureDurDivs) {
      const ts = findTimeSignature(downbeatDivs / DIVISIONS);
      if (ts) {
        beats = ts.beats;
        beatType = ts.beatType;
      } else if (lastMeasureDurDivs === 0) {
        beats = 4;
        beatType = 4;
      }
      lastBeats = beats;
      lastBeatType = beatType;
      lastMeasureDurDivs = downbeatDivs;
    }
    const barDivs = barDivsOf(beats, beatType);
    measures.push({
      number: measures.length + 1,
      beats,
      beatType,
      barDivs,
      fifths: curFifths,
      notes: curNotes,
    });
    curNotes = [];
  };

  for (let i = 0; i < validRows.length; i++) {
    const r = validRows[i];
    const offDivs = r[0];
    const dbDivs = r[1] - 1; // bucket 0 -> -1 (no downbeat), bucket k>=1 -> (k-1) divs

    if (
      i > 0 &&
      i + 1 < validRows.length &&
      dbDivs >= 0 &&
      !(validRows[i + 1][1] - 1 >= 0 && validRows[i - 1][0] !== 0 && validRows[i + 1][0] <= offDivs)
    ) {
      flushMeasure(dbDivs);
    }

    const ksVal = r[5] - 7;
    if (ksVal >= -7 && ksVal <= 7 && (!hasKey || ksVal !== curFifths)) {
      curFifths = ksVal;
      hasKey = true;
    }

    const handTok = r[11];
    const staff: 1 | 2 = handTok === 0 ? 1 : handTok === 1 ? 2 : r[3] >= 60 ? 1 : 2;
    curNotes.push({
      offsetDivs: offDivs,
      durDivs: r[2],
      pitch: r[3],
      accTok: r[4],
      isGrace: r[6] === 1 || r[2] === 0,
      trill: r[7] === 1,
      staccato: r[8] === 1,
      voicePref: r[9],
      stemTok: r[10],
      staff,
    });
  }
  flushMeasure(null);

  // 3. Merge adjacent split measures (`score_utils.py` lines 133-166)
  for (let i = measures.length - 2; i >= 0; i--) {
    const cur = measures[i];
    const nxt = measures[i + 1];
    if (cur.barDivs > nxt.barDivs) continue;
    let canMerge = true;
    for (const staff of [1, 2] as const) {
      const curS = cur.notes.filter((n) => n.staff === staff);
      const nxtS = nxt.notes.filter((n) => n.staff === staff);
      const curMax = curS.reduce(
        (m, n) => (n.offsetDivs < cur.barDivs ? Math.max(m, n.offsetDivs) : m),
        0,
      );
      const nxtMin = nxtS.reduce((m, n) => Math.min(m, n.offsetDivs), Infinity);
      if (!(curMax <= nxtMin && nxtMin !== 0 && nxtS.length <= 6)) {
        canMerge = false;
        break;
      }
    }
    if (canMerge) {
      if (cur.barDivs < nxt.barDivs) {
        cur.beats = nxt.beats;
        cur.beatType = nxt.beatType;
        cur.barDivs = nxt.barDivs;
      }
      cur.notes.push(...nxt.notes);
      measures.splice(i + 1, 1);
    }
  }

  // Renumber measures cleanly
  for (let i = 0; i < measures.length; i++) measures[i].number = i + 1;

  // 4. Emit clean MusicXML 4.0 Grand Staff
  const xml: string[] = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">`,
    `<score-partwise version="4.0">`,
    `  <work><work-title>${title}</work-title></work>`,
    `  <identification>`,
    ...(creator ? [`    <creator type="composer">${creator}</creator>`] : []),
    `    <encoding><software>Opuslin (Transkun + MIDI2ScoreTransformer)</software></encoding>`,
    `  </identification>`,
    `  <part-list>`,
    `    <score-part id="P1">`,
    `      <part-name>Piano</part-name>`,
    `      <part-abbreviation>Pno.</part-abbreviation>`,
    `      <score-instrument id="P1-I1"><instrument-name>Acoustic Grand Piano</instrument-name><instrument-sound>keyboard.piano</instrument-sound></score-instrument>`,
    `      <midi-instrument id="P1-I1"><midi-channel>1</midi-channel><midi-program>1</midi-program></midi-instrument>`,
    `    </score-part>`,
    `  </part-list>`,
    `  <part id="P1">`,
  ];

  let prevFifths: number | null = null;
  let prevBeats: number | null = null;
  let prevBeatType: number | null = null;

  for (let mi = 0; mi < measures.length; mi++) {
    const m = measures[mi];
    xml.push(`    <measure number="${m.number}">`);

    const needKey = prevFifths === null || m.fifths !== prevFifths;
    const needTime = prevBeats === null || m.beats !== prevBeats || m.beatType !== prevBeatType;
    if (mi === 0 || needKey || needTime) {
      let attr = `      <attributes>`;
      if (mi === 0) attr += `<divisions>${DIVISIONS}</divisions>`;
      if (needKey) attr += `<key><fifths>${m.fifths}</fifths></key>`;
      if (needTime)
        attr += `<time><beats>${m.beats}</beats><beat-type>${m.beatType}</beat-type></time>`;
      if (mi === 0) {
        attr +=
          `<staves>2</staves>` +
          `<clef number="1"><sign>G</sign><line>2</line></clef>` +
          `<clef number="2"><sign>F</sign><line>4</line></clef>`;
      }
      attr += `</attributes>`;
      xml.push(attr);
      prevFifths = m.fifths;
      prevBeats = m.beats;
      prevBeatType = m.beatType;
    }

    if (mi === 0) {
      xml.push(
        `      <direction placement="above"><direction-type><metronome parentheses="no">` +
          `<beat-unit>quarter</beat-unit><per-minute>${bpm}</per-minute>` +
          `</metronome></direction-type><sound tempo="${bpm}"/></direction>`,
      );
    }

    const baseKeyAlters = keySignatureAlterMap(m.fifths);

    const renderStaff = (staff: 1 | 2, baseVoiceId: number) => {
      const staffNotes = m.notes.filter((n) => n.staff === staff);
      const voices = buildVoiceChordsForStaff(staffNotes, m.barDivs);
      // Track active accidental per diatonic (step+octave) within this measure & staff
      const activeAlters = new Map<string, number>();
      const getActiveAlter = (step: string, octave: number) => {
        const k = `${step}${octave}`;
        return activeAlters.has(k) ? activeAlters.get(k)! : (baseKeyAlters[step] ?? 0);
      };

      if (voices.length === 0) {
        xml.push(
          `      <note><rest measure="yes"/><duration>${m.barDivs}</duration><voice>${baseVoiceId}</voice><staff>${staff}</staff></note>`,
        );
        return;
      }

      for (let vi = 0; vi < voices.length; vi++) {
        if (vi > 0) {
          xml.push(`      <backup><duration>${m.barDivs}</duration></backup>`);
        }
        const voiceId = baseVoiceId + vi;
        const list = voices[vi];
        let cursor = 0;
        let line = '      ';

        for (let ci = 0; ci < list.length; ci++) {
          const ch = list[ci];
          if (ch.isGrace) {
            // MusicXML requires grace notes to precede a real pitched note in the same voice
            // at the same offset (never an orphan before a rest or barline).
            let hasHost = false;
            for (let k = ci + 1; k < list.length; k++) {
              if (!list[k].isGrace) {
                hasHost = list[k].offsetDivs === ch.offsetDivs;
                break;
              }
            }
            if (!hasHost) continue;
          }

          if (ch.offsetDivs > cursor) {
            line += emitRestXml(ch.offsetDivs - cursor, voiceId, staff);
            cursor = ch.offsetDivs;
          }

          const sortedNotes = ch.notes.toSorted((a, b) => a.pitch - b.pitch);

          if (ch.isGrace) {
            for (let ni = 0; ni < sortedNotes.length; ni++) {
              const n = sortedNotes[ni];
              const sp = spellPitch(n.pitch, n.accTok, m.fifths);
              const showAcc = sp.alter !== getActiveAlter(sp.step, sp.octave);
              if (showAcc) activeAlters.set(`${sp.step}${sp.octave}`, sp.alter);
              line +=
                `<note><grace slash="yes"/>${ni > 0 ? '<chord/>' : ''}` +
                `<pitch><step>${sp.step}</step>${sp.alter !== 0 ? `<alter>${sp.alter}</alter>` : ''}<octave>${sp.octave}</octave></pitch>` +
                `<voice>${voiceId}</voice><type>eighth</type>` +
                `${showAcc ? `<accidental>${alterToAccidentalName(sp.alter)}</accidental>` : ''}` +
                `<staff>${staff}</staff></note>`;
            }
            continue;
          }

          const atoms = decomposeDuration(ch.durDivs);
          const leadNote = sortedNotes[0];
          const stemStr = leadNote.stemTok === 0 ? 'up' : leadNote.stemTok === 1 ? 'down' : '';

          for (let ai = 0; ai < atoms.length; ai++) {
            const atom = atoms[ai];
            const tieStop = ai > 0;
            const tieStart = ai < atoms.length - 1;

            for (let ni = 0; ni < sortedNotes.length; ni++) {
              const n = sortedNotes[ni];
              const sp = spellPitch(n.pitch, n.accTok, m.fifths);
              const showAcc = ai === 0 && sp.alter !== getActiveAlter(sp.step, sp.octave);
              if (showAcc) activeAlters.set(`${sp.step}${sp.octave}`, sp.alter);

              let notations = '';
              if (tieStop) notations += '<tied type="stop"/>';
              if (tieStart) notations += '<tied type="start"/>';
              if (ai === 0 && ni === 0 && n.trill)
                notations += '<ornaments><trill-mark/></ornaments>';
              if (ai === 0 && ni === 0 && n.staccato)
                notations += '<articulations><staccato/></articulations>';

              // Strict MusicXML 4.0 <note> element order:
              // chord? -> pitch -> duration -> tie* -> voice -> type -> dot* -> accidental? -> time-modification? -> stem? -> staff -> notations?
              line +=
                `<note>${ni > 0 ? '<chord/>' : ''}` +
                `<pitch><step>${sp.step}</step>${sp.alter !== 0 ? `<alter>${sp.alter}</alter>` : ''}<octave>${sp.octave}</octave></pitch>` +
                `${renderDurationXml(atom)}` +
                `${tieStop ? '<tie type="stop"/>' : ''}${tieStart ? '<tie type="start"/>' : ''}` +
                `<voice>${voiceId}</voice>${renderTypeAndDots(atom)}` +
                `${showAcc ? `<accidental>${alterToAccidentalName(sp.alter)}</accidental>` : ''}` +
                `${renderTimeMod(atom)}` +
                `${stemStr ? `<stem>${stemStr}</stem>` : ''}` +
                `<staff>${staff}</staff>` +
                `${notations ? `<notations>${notations}</notations>` : ''}</note>`;
            }
          }
          cursor = ch.offsetDivs + ch.durDivs;
        }

        if (cursor < m.barDivs) {
          line += emitRestXml(m.barDivs - cursor, voiceId, staff);
        }
        xml.push(line);
      }
    };

    renderStaff(1, 1);
    xml.push(`      <backup><duration>${m.barDivs}</duration></backup>`);
    renderStaff(2, 5);
    xml.push(`    </measure>`);
  }

  xml.push(`  </part>`, `</score-partwise>`);
  return xml.join('\n') + '\n';
}
