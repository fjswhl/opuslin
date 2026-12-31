import { xmlMeasureOrder } from './musicXmlRepeats';
import { measureTicksByMidi, staffByMidi, type MeasureTickSpan } from './scoreStructure';
import { LocalizedError, t } from '../i18n';
/**
 * Pure-browser multi-format score importer for Opuslin:
 *  - Standard MIDI (.mid / .midi)
 *  - Uncompressed MusicXML (.musicxml / .xml)
 *  - Compressed MusicXML (.mxl — standard ZIP archive, decompressed natively via DecompressionStream)
 *
 * Extracts a clean @tonejs/midi `Midi` object + symbolic arpeggio annotations (`RawArpeggioAnnotation[]`)
 * ready to feed directly into OpuslinRubato inference & Stage 4 arpeggio restoration.
 */
import { keyNames, readWrittenChord, type WrittenChord } from './harmony';
import { Midi } from '@tonejs/midi';
import type { RawArpeggioAnnotation } from './arpeggio';

import { collectOrnaments, readXmlOrnament, type Ornament, type ScoreOrnament } from './ornaments';
import type { Note } from '@tonejs/midi/dist/Note';
import {
  addTempoChanges,
  addWords,
  applyDirections,
  completePhrases,
  wordTempo,
  type Direction,
  type WrittenRest,
} from './performance/expression';
import type { PerformanceMarks, ScoreMark } from './performance/types';
import { indexHolds, metronomeMidi } from './performance/holds';

export type ImportedFormat = 'midi' | 'musicxml';

export interface ImportedScoreData {
  kind: ImportedFormat;
  fileName: string;
  title: string;
  composer: string;
  midi: Midi;
  rawAnnotations: RawArpeggioAnnotation[];
  musicXmlText?: string;
  /** Document indices let an arrangement edit one written head for all repeat passes. */
  xmlPositions?: { heads: Map<Note, number[]>; harmonyTicks: number[] };
  measureOrder?: number[];
  ornaments?: ScoreOrnament[];
  /** Written MusicXML heads with an explicit sign linked to playback, before repeats. */
  linkedOrnamentNotes?: number;
  performanceMarks?: PerformanceMarks;
  midiFile?: File;
  writtenChords?: WrittenChord[];
  noteCount: number;
  barCount: number;
  durationSec: number;
  tempoBpm: number;
  timeSig: string;
}

const STEP_SEMITONES: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

// MusicXML dynamics is a percentage of a MIDI forte (90), not a velocity.
function xmlVelocity(el?: Element | null) {
  const value = parseFloat(el?.getAttribute('dynamics') ?? '');
  return Number.isFinite(value) ? Math.min(1, Math.max(1 / 127, (value * 0.9) / 127)) : undefined;
}

// MusicXML sound tempo counts quarter notes; a printed metronome counts
// whichever (possibly dotted) note value is engraved next to the number.
function directionTempo(direction: Element): number {
  const sound = parseFloat(direction.querySelector('sound[tempo]')?.getAttribute('tempo') ?? '');
  if (Number.isFinite(sound) && sound > 0) return sound;
  const metro = direction.querySelector('metronome');
  const perMinute = parseFloat(metro?.querySelector('per-minute')?.textContent ?? '');
  const unit = metro?.querySelector('beat-unit')?.textContent?.trim() || 'quarter';
  const quarters: Record<string, number> = {
    maxima: 32,
    long: 16,
    breve: 8,
    whole: 4,
    half: 2,
    quarter: 1,
    eighth: 0.5,
    '16th': 0.25,
    '32nd': 0.125,
    '64th': 1 / 16,
    '128th': 1 / 32,
    '256th': 1 / 64,
    '512th': 1 / 128,
    '1024th': 1 / 256,
  };
  const dots = metro?.querySelectorAll('beat-unit-dot').length ?? 0;
  return perMinute * quarters[unit] * (2 - 2 ** -dots);
}

function cleanBaseName(fileName: string): string {
  return (
    fileName
      .replace(/\.(mid|midi|musicxml|xml|mxl)$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim() || t('导入乐谱')
  );
}

export function summarizeMidi(midi: Midi): {
  noteCount: number;
  barCount: number;
  durationSec: number;
  tempoBpm: number;
  timeSig: string;
} {
  const notes = midi.tracks.flatMap((t) => t.notes);
  const ppq = midi.header.ppq || 480;
  const ts = midi.header.timeSignatures[0]?.timeSignature ?? [4, 4];
  const barTicks = Math.max(1, (ppq * 4 * ts[0]) / ts[1]);
  const maxTick = notes.reduce((mx, n) => Math.max(mx, n.ticks), 0);
  const durationSec = notes.reduce((mx, n) => Math.max(mx, n.time + n.duration), 0);
  const tempoBpm = Math.round(midi.header.tempos[0]?.bpm ?? 100);
  return {
    noteCount: notes.length,
    barCount: notes.length ? Math.floor(maxTick / barTicks) + 1 : 0,
    durationSec: Number(durationSec.toFixed(2)),
    tempoBpm,
    timeSig: `${ts[0]}/${ts[1]}`,
  };
}

/**
 * Parse a standard .mid / .midi file into a piano-ready Midi object (filtering percussion channel 9).
 */
export async function parseMidiScoreFile(file: File): Promise<ImportedScoreData> {
  const ab = await file.arrayBuffer();
  const raw = new Midi(ab);

  // Rebuild clean piano-focused Midi filtering percussion tracks (channel 9) & empty tracks
  const clean = new Midi();
  const ppq = raw.header.ppq || 480;
  // Copy header tempos & time signatures via private-safe header API
  if (raw.header.tempos.length) {
    clean.header.tempos = raw.header.tempos.map((t) => ({
      ticks: Math.round((t.ticks * clean.header.ppq) / ppq),
      bpm: t.bpm,
    }));
  } else {
    clean.header.setTempo(100);
  }
  if (raw.header.timeSignatures.length) {
    clean.header.timeSignatures = raw.header.timeSignatures.map((ts) => ({
      ticks: Math.round((ts.ticks * clean.header.ppq) / ppq),
      timeSignature: [...ts.timeSignature],
      measures: ts.measures,
    }));
  } else {
    clean.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4] });
  }
  clean.header.keySignatures = raw.header.keySignatures.map((k) => ({
    ...k,
    ticks: Math.round((k.ticks * clean.header.ppq) / ppq),
  }));
  clean.header.update();

  const scale = clean.header.ppq / ppq;
  let totalAdded = 0;

  for (const srcTrack of raw.tracks) {
    if (srcTrack.channel === 9 || srcTrack.instrument.percussion) continue;
    if (!srcTrack.notes.length) continue;
    const dst = clean.addTrack();
    dst.name = srcTrack.name || 'Piano';
    dst.instrument.number = 0;
    for (const cc of srcTrack.controlChanges[64] ?? [])
      dst.addCC({ number: 64, ticks: Math.round(cc.ticks * scale), value: cc.value });
    for (const n of srcTrack.notes) {
      if (n.midi < 21 || n.midi > 108) continue;
      dst.addNote({
        midi: n.midi,
        ticks: Math.max(0, Math.round(n.ticks * scale)),
        durationTicks: Math.max(1, Math.round(Math.max(1, n.durationTicks) * scale)),
        velocity: Math.max(0.08, Math.min(1.0, n.velocity || 0.65)),
      });
      totalAdded++;
    }
  }

  if (totalAdded === 0) {
    throw new LocalizedError(
      '该 MIDI 文件中没有找到可用的钢琴音符（可能仅包含打击乐轨道或为空文件）。',
    );
  }

  // Upgrade raw single-track piano MIDI into coherent RH + LH staves for grand-staff engraving & voicing
  if (clean.tracks.length === 1) {
    const { splitSingleTrackPianoMidi } = await import('./midiHandSplit');
    splitSingleTrackPianoMidi(clean);
  }

  const stats = summarizeMidi(clean);
  const title = raw.name?.trim() || cleanBaseName(file.name);
  return {
    kind: 'midi',
    midiFile: file,
    fileName: file.name,
    title,
    get composer() {
      return t('MIDI 导入');
    },
    midi: clean,
    rawAnnotations: [],
    ...stats,
  };
}

const MAX_MXL_ENTRIES = 256;
const MAX_MXL_UNCOMPRESSED_BYTES = 16 * 1024 * 1024;

interface ZipEntryMeta {
  method: 0 | 8;
  compressed: Uint8Array;
}

/**
 * Lightweight zero-dependency ZIP central-directory indexer for compressed MusicXML (.mxl) files.
 * Validates archive structure, entry count, and all header/payload byte bounds before any decompression.
 */
function indexZipEntries(ab: ArrayBuffer): Map<string, ZipEntryMeta> {
  const view = new DataView(ab);
  const bytes = new Uint8Array(ab);
  const entries = new Map<string, ZipEntryMeta>();

  // Locate End of Central Directory (EOCD signature 0x06054b50)
  let eocdOffset = -1;
  const minPos = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minPos; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new LocalizedError('无效的 .mxl 压缩文件（未找到 ZIP 目录尾）。');
  }

  const cdEntries = view.getUint16(eocdOffset + 10, true);
  if (cdEntries > MAX_MXL_ENTRIES) {
    throw new LocalizedError('压缩包 .mxl 超出安全限制（文件数量过多或解压后过大）。');
  }

  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');

  for (let i = 0; i < cdEntries; i++) {
    if (cdOffset + 46 > bytes.length || view.getUint32(cdOffset, true) !== 0x02014b50) {
      throw new LocalizedError('无效的 .mxl 压缩文件（ZIP 结构损坏或越界）。');
    }
    const method = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOff = view.getUint32(cdOffset + 42, true);

    const nameEnd = cdOffset + 46 + nameLen;
    const nextCdOffset = nameEnd + extraLen + commentLen;
    if (nameEnd > bytes.length || nextCdOffset > bytes.length) {
      throw new LocalizedError('无效的 .mxl 压缩文件（ZIP 结构损坏或越界）。');
    }
    const fileName = decoder.decode(bytes.subarray(cdOffset + 46, nameEnd));
    cdOffset = nextCdOffset;

    if (fileName.endsWith('/')) continue;

    if (localHeaderOff + 30 > bytes.length || view.getUint32(localHeaderOff, true) !== 0x04034b50) {
      throw new LocalizedError('无效的 .mxl 压缩文件（ZIP 结构损坏或越界）。');
    }
    const lhNameLen = view.getUint16(localHeaderOff + 26, true);
    const lhExtraLen = view.getUint16(localHeaderOff + 28, true);
    const dataStart = localHeaderOff + 30 + lhNameLen + lhExtraLen;
    if (dataStart > bytes.length || compSize > bytes.length - dataStart) {
      throw new LocalizedError('无效的 .mxl 压缩文件（ZIP 结构损坏或越界）。');
    }

    if (method === 0 || method === 8) {
      entries.set(fileName, {
        method,
        compressed: bytes.subarray(dataStart, dataStart + compSize),
      });
    }
  }
  return entries;
}

async function decompressZipEntry(
  entry: ZipEntryMeta,
  budget: { totalBytes: number },
): Promise<Uint8Array> {
  if (entry.method === 0) {
    const size = entry.compressed.byteLength;
    if (
      size > MAX_MXL_UNCOMPRESSED_BYTES ||
      budget.totalBytes + size > MAX_MXL_UNCOMPRESSED_BYTES
    ) {
      throw new LocalizedError('压缩包 .mxl 超出安全限制（文件数量过多或解压后过大）。');
    }
    budget.totalBytes += size;
    return entry.compressed;
  }

  const copy = new Uint8Array(entry.compressed.byteLength);
  copy.set(entry.compressed);
  const reader = new Blob([copy])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
    .getReader();
  const chunks: Uint8Array[] = [];
  let entryBytes = 0;
  let finished = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        finished = true;
        break;
      }
      entryBytes += value.byteLength;
      budget.totalBytes += value.byteLength;
      if (
        entryBytes > MAX_MXL_UNCOMPRESSED_BYTES ||
        budget.totalBytes > MAX_MXL_UNCOMPRESSED_BYTES
      ) {
        throw new LocalizedError('压缩包 .mxl 超出安全限制（文件数量过多或解压后过大）。');
      }
      chunks.push(value);
    }
  } catch (err) {
    if (err instanceof LocalizedError) throw err;
    throw new LocalizedError('无效的 .mxl 压缩文件（ZIP 结构损坏或越界）。');
  } finally {
    if (!finished) {
      await reader.cancel().catch(() => {});
    }
    reader.releaseLock();
  }

  const out = new Uint8Array(entryBytes);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function readMusicXmlText(file: File): Promise<string> {
  if (!/\.mxl$/i.test(file.name)) {
    return await file.text();
  }
  const ab = await file.arrayBuffer();
  const entries = indexZipEntries(ab);
  const budget = { totalBytes: 0 };
  const decoder = new TextDecoder('utf-8');

  // Prefer META-INF/container.xml rootfile path; decompress only the entries we need.
  let targetPath: string | null = null;
  const containerEntry = entries.get('META-INF/container.xml');
  if (containerEntry) {
    const containerBytes = await decompressZipEntry(containerEntry, budget);
    const containerXml = decoder.decode(containerBytes);
    const m = containerXml.match(/full-path\s*=\s*"([^"]+)"/i);
    if (m && entries.has(m[1])) targetPath = m[1];
  }
  if (!targetPath) {
    for (const key of entries.keys()) {
      if (!key.startsWith('META-INF/') && /\.(musicxml|xml)$/i.test(key)) {
        targetPath = key;
        break;
      }
    }
  }
  if (!targetPath) {
    throw new LocalizedError('压缩包 .mxl 中未找到有效的 MusicXML 乐谱文件。');
  }
  const targetBytes = await decompressZipEntry(entries.get(targetPath)!, budget);
  return decoder.decode(targetBytes);
}

interface PendingNote {
  heads: number[];
  continuations?: { ticks: number; staff: string; voice: string }[];
  at: number;
  staff: string;
  voice: string;
  explicitVelocity?: number;
  midi: number;
  ticks: number;
  durationTicks: number;
  velocity: number;
  ornament?: Ornament;
  mark: ScoreMark;
  grace?: { chord: boolean; previous: number; following: number };
}

// A held voice and a shorter figure can share a single piano key. Some
// editions write both stems and give the second head zero attack velocity.
// Match within one part after resolving ties and grace timing. Keep the
// shorter head for score alignment, and leave ambiguous unisons alone.
function mergeSilentUnisons(notes: PendingNote[], silent: Set<PendingNote>) {
  if (!silent.size) return notes;
  const sound = new Map<string, { note: PendingNote; voice: string } | null>();
  const key = (ticks: number, staff: string, midi: number) => [ticks, staff, midi].join('/');
  for (const n of notes) {
    if (silent.has(n) || n.grace) continue;
    for (const head of n.continuations ? [n, ...n.continuations] : [n]) {
      const source = { note: n, voice: head.voice };
      for (const staff of [head.staff, '*']) {
        const id = key(head.ticks, staff, n.midi);
        sound.set(id, sound.has(id) ? null : source);
      }
    }
  }
  return notes.filter((n) => {
    if (!silent.has(n) || n.grace || n.ornament) return true;
    let held = sound.get(key(n.ticks, n.staff, n.midi));
    // The hands can meet on a key written on both staves. Only extend
    // explicit silent heads to a unique, undecorated note in this part.
    if (held === undefined && n.explicitVelocity === 1 / 127) {
      held = sound.get(key(n.ticks, '*', n.midi));
      if (held?.note.ornament) return true;
    }
    if (
      !held ||
      held.voice === n.voice ||
      held.note.ticks + held.note.durationTicks < n.ticks + n.durationTicks
    )
      return true;
    held.note.heads.push(...n.heads);
    return false;
  });
}

// Some engravings transfer a held note to a new voice. Prefer a continuous
// voice (including a staff crossing), then accept only a unique staff match.
function tieSource(
  open: Map<string, PendingNote>,
  key: string,
  pitch: number,
  staff: string,
  at: number,
) {
  const touches = (n: PendingNote) => Math.abs(n.ticks + n.durationTicks - at) <= 1;
  const same = open.get(key);
  if (same && touches(same)) return key;
  let match: string | undefined;
  for (const [id, n] of open) {
    if (n.midi !== pitch || n.staff !== staff || !touches(n)) continue;
    if (match) return;
    match = id;
  }
  return match;
}

// MusicXML may write a whole voice before going back to the first beat
// for the next voice. A stop can precede its start in the file, or a
// later attack can already have replaced the start in the voice map.
// Reconcile only unmatched, unambiguous ties within the same staff.
function joinScheduledTies(notes: PendingNote[], starts: Set<PendingNote>, stops: PendingNote[]) {
  if (!starts.size || !stops.length) return notes;
  const key = (ticks: number, staff: string, midi: number) => [ticks, staff, midi].join('/');
  const sources = new Map<string, PendingNote | null>();
  const targets = new Map<string, PendingNote | null>();
  // A grace arpeggio can anticipate several notes of one chord. The first
  // key is held while the remaining grace notes sound. Index by written
  // onset before borrowing time, and reject repeated notes on that key.
  const graces = new Map<string, PendingNote | null>();
  for (const n of notes) {
    if (!n.grace) continue;
    const id = key(n.at, n.staff, n.midi);
    graces.set(id, starts.has(n) && !graces.has(id) ? n : null);
  }
  for (const n of starts) {
    const tail = n.continuations?.at(-1) ?? n;
    const id = key(n.ticks + n.durationTicks, tail.staff, n.midi);
    sources.set(id, sources.has(id) ? null : n);
  }
  for (const n of stops) {
    const id = key(n.ticks, n.staff, n.midi);
    targets.set(id, targets.has(id) ? null : n);
  }
  // Join a chain from the end so a middle note carries its whole tail.
  const joined = new Set<PendingNote>();
  let voiceNotes: Map<string, PendingNote[]> | undefined;
  for (const n of stops.sort((a, b) => b.ticks - a.ticks)) {
    const id = key(n.ticks, n.staff, n.midi);
    const prev = sources.has(id) ? sources.get(id) : graces.get(key(n.at, n.staff, n.midi));
    if (!prev || targets.get(id) !== n || n.grace || prev.ornament || n.ornament) continue;
    if (prev.grace) {
      // A held key may pass to an inner voice on the same staff.
      if (prev.at !== n.at || prev.ticks + prev.durationTicks > n.ticks) continue;
    } else if ((prev.continuations?.at(-1) ?? prev).voice === n.voice) continue;
    prev.heads.push(...n.heads);
    if (!prev.continuations) prev.continuations = [];
    prev.continuations.push(
      { ticks: n.ticks, staff: n.staff, voice: n.voice },
      ...(n.continuations ?? []),
    );
    prev.durationTicks = n.ticks + n.durationTicks - prev.ticks;
    prev.mark.tied = true;
    if (n.mark.slurBeam[2]) prev.mark.slurBeam[2] = 1;
    if (n.mark.slurBeam[0]) {
      if (!voiceNotes) {
        voiceNotes = new Map();
        for (const cand of notes) {
          const vKey = cand.staff + '/' + cand.voice;
          let list = voiceNotes.get(vKey);
          if (!list) {
            list = [];
            voiceNotes.set(vKey, list);
          }
          list.push(cand);
        }
        for (const list of voiceNotes.values()) {
          list.sort((a, b) => a.ticks - b.ticks);
        }
      }
      const list = voiceNotes.get(n.staff + '/' + n.voice);
      if (list) {
        let lo = 0;
        let hi = list.length;
        while (lo < hi) {
          const mid = (lo + hi) >>> 1;
          if (list[mid].ticks < n.ticks) lo = mid + 1;
          else hi = mid;
        }
        for (let i = lo; i < list.length; i++) {
          const cand = list[i];
          if (cand === n || joined.has(cand)) continue;
          cand.mark.slurBeam[0] = 1;
          break;
        }
      }
    }
    joined.add(n);
  }
  return joined.size ? notes.filter((n) => !joined.has(n)) : notes;
}

interface TremoloHead {
  element: Element;
  notes: PendingNote[];
  beats: number;
}

// MusicXML gives each side of a measured tremolo half the duration. A sign
// on the leading note also covers all following <chord/> tones. Wait for
// both complete chords before assigning any ornament, including across staves.
function pairTremolos(
  notes: Map<Element, PendingNote>,
  linked: Set<Element>,
  silent: Set<PendingNote>,
  ppq: number,
  nextPair: () => number,
) {
  const open = new Map<number, TremoloHead>();
  const decorated = new Set<string>();
  const key = (n: PendingNote) => [n.staff, n.ticks, n.durationTicks, n.midi].join('/');
  for (const [element, note] of notes) {
    if (element.querySelector('chord')) continue;
    const voice = note.mark.voice;
    const first = open.get(voice);
    open.delete(voice);
    const signs = element.querySelectorAll('ornaments > tremolo');
    if (
      signs.length !== 1 ||
      note.ornament ||
      note.grace ||
      element.querySelector('tie, tied') ||
      !['whole', 'half', 'quarter', 'eighth'].includes(
        element.querySelector('type')?.textContent?.trim() ?? '',
      )
    )
      continue;
    const strokes = Number(signs[0].textContent);
    if (!Number.isInteger(strokes) || strokes < 1 || strokes > 8) continue;
    const beats = (note.durationTicks * 2 ** strokes) / ppq;
    if (!Number.isInteger(beats) || beats < 2 || beats > 2048) continue;
    const tones = [note];
    let sibling = element.nextElementSibling;
    while (sibling?.tagName === 'note' && sibling.querySelector('chord')) {
      const tone = notes.get(sibling);
      if (
        !tone ||
        tone.grace ||
        tone.ornament ||
        tone.mark.voice !== voice ||
        tone.ticks !== note.ticks ||
        tone.durationTicks !== note.durationTicks ||
        sibling.querySelector('tie, tied, tremolo')
      )
        break;
      tones.push(tone);
      sibling = sibling.nextElementSibling;
    }
    if (sibling?.querySelector('chord')) continue;
    const type = signs[0].getAttribute('type') ?? 'single';
    if (type === 'single') {
      const group = tones.length > 1 ? nextPair() : undefined;
      for (const n of tones) {
        n.ornament = {
          kind: 'tremolo',
          upper: n.midi,
          lower: n.midi,
          beats,
          start: 'main',
          ...(group !== undefined ? { group } : {}),
        };
        decorated.add(key(n));
      }
      linked.add(element);
      continue;
    }
    if (type === 'start') {
      open.set(voice, { element, notes: tones, beats });
      continue;
    }
    if (type !== 'stop' || !first || beats !== first.beats) continue;
    const a = first.notes[0];
    if (a.durationTicks !== note.durationTicks || a.ticks + a.durationTicks !== note.ticks)
      continue;
    if (first.notes.length === 1 && tones.length === 1) {
      if (a.staff !== note.staff || a.midi === note.midi) continue;
      const upper = Math.max(a.midi, note.midi);
      const lower = Math.min(a.midi, note.midi);
      const start = a.midi === upper ? 'upper' : 'below';
      a.ornament = { kind: 'tremolo', upper, lower, beats, start };
      note.ornament = {
        ...a.ornament,
        start: beats % 2 ? (start === 'upper' ? 'below' : 'upper') : start,
      };
    } else {
      const pair = nextPair();
      for (const chord of [first.notes, tones]) {
        for (const n of chord) {
          n.ornament = {
            kind: 'tremolo',
            upper: n.midi,
            lower: n.midi,
            beats,
            chordTremolo: { pair, side: chord === tones ? 1 : 0 },
          };
          decorated.add(key(n));
        }
      }
    }
    linked.add(first.element);
    linked.add(element);
  }
  // Some exports duplicate the written heads in a hidden playback voice.
  // Merge only identical unisons. Independently timed hidden figures survive.
  if (decorated.size) {
    for (const [el, n] of notes)
      if (
        el.getAttribute('print-object') === 'no' &&
        !n.ornament &&
        !el.querySelector('tie, tied') &&
        decorated.has(key(n))
      )
        silent.add(n);
  }
}

// A trill line may end in a hidden playback voice or have no closing
// symbol in an extracted movement. Only extend it over subsequent notes
// when its stop belongs to the same voice. The written attack still plays.
function pairedTrillStarts(measures: Element[], parallel: Set<string>) {
  const pending = new Map<string, { voice: string; line: Element }>();
  const paired = new Set<Element>();
  for (const measure of measures) {
    for (const line of measure.querySelectorAll('ornaments > wavy-line')) {
      const note = line.closest('note');
      if (!note) continue;
      const voice = note.querySelector('voice')?.textContent?.trim() || '';
      const staff = note.querySelector('staff')?.textContent?.trim() || '1';
      const id = (!voice || parallel.has(voice) ? staff : '') + '/' + (voice || '1');
      const number = line.getAttribute('number') || '1';
      if (line.getAttribute('type') === 'start') {
        pending.set(number, { voice: id, line });
      } else if (line.getAttribute('type') === 'stop') {
        const start = pending.get(number);
        if (start?.voice === id && note.querySelector('pitch')) paired.add(start.line);
        pending.delete(number);
      }
    }
  }
  return paired;
}

// A named voice can move between staves without breaking its slur or
// tie. Some exporters instead reuse a voice number on parallel staves
// after <backup>. Detect those names before allocating the part's IDs.
function parallelVoices(measures: Element[]) {
  const parallel = new Set<string>();
  for (const measure of measures) {
    const mChildren = measure.children;
    let hasBackup = false;
    for (let i = 0, len = mChildren.length; i < len; i++) {
      if (mChildren[i].tagName === 'backup') {
        hasBackup = true;
        break;
      }
    }
    if (!hasBackup) continue;
    const seen = new Map<string, number>();
    let pass = 0;
    for (let i = 0, len = mChildren.length; i < len; i++) {
      const el = mChildren[i];
      if (el.tagName === 'backup') pass++;
      if (el.tagName !== 'note') continue;
      let voice: string | undefined;
      const nChildren = el.children;
      for (let j = 0, nLen = nChildren.length; j < nLen; j++) {
        if (nChildren[j].tagName === 'voice') {
          voice = nChildren[j].textContent?.trim();
          break;
        }
      }
      if (!voice) continue;
      if (seen.has(voice) && seen.get(voice) !== pass) parallel.add(voice);
      seen.set(voice, pass);
    }
  }
  return parallel;
}

interface ScannedNote {
  grace: Element | null;
  isChord: boolean;
  isRest: boolean;
  duration: Element | null;
  type: Element | null;
  voice: Element | null;
  staff: Element | null;
  pitch: Element | null;
  hasCue: boolean;
  hasSoundTie: boolean;
  soundTieStart: boolean;
  soundTieStop: boolean;
  notatedTieStart: boolean;
  notatedTieStop: boolean;
  beamBegin: boolean;
  beamContinue: boolean;
  beamEnd: boolean;
  slurStart: boolean;
  slurContinue: boolean;
  slurStop: boolean;
  hasFermata: boolean;
  hasArpeggiate: number; // 0 = none, +1 = up/default, -1 = down
  hasTenuto: boolean;
  hasAccent: boolean;
  hasStaccato: boolean;
  hasStrongAccent: boolean;
  hasSlash: boolean;
  hasTrillMark: boolean;
  hasOrnamentSymbol: boolean;
  dynamicsEl: Element | null;
  ornamentGroups: Element[];
  wavyLines: Element[];
}

function scanNoteElement(note: Element): ScannedNote {
  let grace: Element | null = null;
  let isChord = false;
  let isRest = false;
  let duration: Element | null = null;
  let type: Element | null = null;
  let voice: Element | null = null;
  let staff: Element | null = null;
  let pitch: Element | null = null;
  let hasCue = false;
  let hasSoundTie = false;
  let soundTieStart = false;
  let soundTieStop = false;
  let notatedTieStart = false;
  let notatedTieStop = false;
  let beamBegin = false;
  let beamContinue = false;
  let beamEnd = false;
  let slurStart = false;
  let slurContinue = false;
  let slurStop = false;
  let hasFermata = false;
  let hasArpeggiate = 0;
  let hasTenuto = false;
  let hasAccent = false;
  let hasStaccato = false;
  let hasStrongAccent = false;
  let hasSlash = false;
  let hasTrillMark = false;
  let hasOrnamentSymbol = false;
  let dynamicsEl: Element | null = null;
  const ornamentGroups: Element[] = [];
  const wavyLines: Element[] = [];

  const children = note.children;
  for (let i = 0, len = children.length; i < len; i++) {
    const el = children[i];
    switch (el.tagName) {
      case 'grace':
        if (!grace) grace = el;
        break;
      case 'chord':
        isChord = true;
        break;
      case 'rest':
        isRest = true;
        break;
      case 'duration':
        if (!duration) duration = el;
        break;
      case 'type':
        if (!type) type = el;
        break;
      case 'voice':
        if (!voice) voice = el;
        break;
      case 'staff':
        if (!staff) staff = el;
        break;
      case 'pitch':
        if (!pitch) pitch = el;
        break;
      case 'cue':
        hasCue = true;
        break;
      case 'slash':
        hasSlash = true;
        break;
      case 'fermata':
        hasFermata = true;
        break;
      case 'tie': {
        hasSoundTie = true;
        const tieType = el.getAttribute('type');
        if (tieType === 'start') soundTieStart = true;
        else if (tieType === 'stop') soundTieStop = true;
        else if (tieType === 'continue') {
          soundTieStart = true;
          soundTieStop = true;
        }
        break;
      }
      case 'beam': {
        const beamType = el.textContent?.trim();
        if (beamType === 'begin') beamBegin = true;
        else if (beamType === 'continue') beamContinue = true;
        else if (beamType === 'end') beamEnd = true;
        break;
      }
      case 'notations': {
        const nChildren = el.children;
        for (let j = 0, nLen = nChildren.length; j < nLen; j++) {
          const sub = nChildren[j];
          switch (sub.tagName) {
            case 'tied': {
              const tiedType = sub.getAttribute('type');
              if (tiedType === 'start') notatedTieStart = true;
              else if (tiedType === 'stop') notatedTieStop = true;
              else if (tiedType === 'continue') {
                notatedTieStart = true;
                notatedTieStop = true;
              }
              break;
            }
            case 'slur': {
              const slurType = sub.getAttribute('type');
              if (slurType === 'start') slurStart = true;
              else if (slurType === 'continue') slurContinue = true;
              else if (slurType === 'stop') slurStop = true;
              break;
            }
            case 'fermata':
              hasFermata = true;
              break;
            case 'arpeggiate':
              hasArpeggiate = sub.getAttribute('direction')?.toLowerCase() === 'down' ? -1 : 1;
              break;
            case 'dynamics':
              if (!dynamicsEl) dynamicsEl = sub;
              break;
            case 'slash':
              hasSlash = true;
              break;
            case 'articulations': {
              const aChildren = sub.children;
              for (let k = 0, aLen = aChildren.length; k < aLen; k++) {
                switch (aChildren[k].tagName) {
                  case 'tenuto':
                  case 'detached-legato':
                    hasTenuto = true;
                    break;
                  case 'accent':
                    hasAccent = true;
                    break;
                  case 'staccato':
                  case 'staccatissimo':
                    hasStaccato = true;
                    break;
                  case 'strong-accent':
                    hasStrongAccent = true;
                    break;
                  case 'slash':
                    hasSlash = true;
                    break;
                }
              }
              break;
            }
            case 'ornaments': {
              ornamentGroups.push(sub);
              const oChildren = sub.children;
              for (let k = 0, oLen = oChildren.length; k < oLen; k++) {
                const orn = oChildren[k];
                switch (orn.tagName) {
                  case 'wavy-line':
                    wavyLines.push(orn);
                    break;
                  case 'trill-mark':
                    hasTrillMark = true;
                    hasOrnamentSymbol = true;
                    break;
                  case 'inverted-mordent':
                  case 'mordent':
                  case 'turn':
                  case 'inverted-turn':
                    hasOrnamentSymbol = true;
                    break;
                }
              }
              break;
            }
          }
        }
        break;
      }
    }
  }

  return {
    grace,
    isChord,
    isRest,
    duration,
    type,
    voice,
    staff,
    pitch,
    hasCue,
    hasSoundTie,
    soundTieStart,
    soundTieStop,
    notatedTieStart,
    notatedTieStop,
    beamBegin,
    beamContinue,
    beamEnd,
    slurStart,
    slurContinue,
    slurStop,
    hasFermata,
    hasArpeggiate,
    hasTenuto,
    hasAccent,
    hasStaccato,
    hasStrongAccent,
    hasSlash,
    hasTrillMark,
    hasOrnamentSymbol,
    dynamicsEl,
    ornamentGroups,
    wavyLines,
  };
}

// MusicXML grace notes don't advance the measure cursor. Allocate their time
// in voice order, before MIDI sorting destroys the order of equal-tick notes.
function scheduleGraces(notes: PendingNote[]) {
  const voices = new Map<number, PendingNote[]>();
  for (const n of notes) {
    if (!voices.has(n.mark.voice)) voices.set(n.mark.voice, []);
    voices.get(n.mark.voice)!.push(n);
  }
  for (const voice of voices.values()) {
    for (let i = 0; i < voice.length; ) {
      if (!voice[i].grace) {
        i++;
        continue;
      }
      const at = voice[i].ticks;
      const last = i - 1;
      const previous = voice[last];
      const groups: PendingNote[][] = [];
      while (voice[i]?.grace && voice[i].ticks === at) {
        const note = voice[i++];
        if (!note.grace!.chord || !groups.length) groups.push([]);
        groups[groups.length - 1].push(note);
      }
      const host = voice[i]?.ticks === at ? voice[i] : undefined;
      const following =
        host && (at < groups.length || groups.some(([n]) => n.grace!.following > 0));
      const gap = at - (previous?.ticks ?? 0);
      const source = following ? host.durationTicks : Math.min(previous?.durationTicks ?? gap, gap);
      const desired = groups.map(([n]) => {
        const pct = following ? n.grace!.following : n.grace!.previous;
        return Number.isFinite(pct) && pct > 0 && source > 0
          ? (source * Math.min(pct, 100)) / 100
          : n.durationTicks;
      });
      const total = desired.reduce((a, b) => a + b, 0);
      const available = following ? host.durationTicks : gap;
      const span = Math.min(
        Math.max(groups.length, Math.round(total)),
        Math.max(groups.length, Math.floor(available * 0.75)),
      );
      const start = following ? at : Math.max(0, at - span);
      if (following) {
        for (let k = i; voice[k]?.ticks === at && !voice[k].grace; k++) {
          voice[k].ticks += span;
          voice[k].durationTicks = Math.max(1, voice[k].durationTicks - span);
        }
      } else if (previous) {
        for (let k = last; k >= 0 && voice[k].ticks === previous.ticks; k--) {
          const n = voice[k];
          if (n.ticks + n.durationTicks === at) n.durationTicks = Math.max(1, start - n.ticks);
        }
      }
      let cursor = start,
        used = 0;
      groups.forEach((chord, j) => {
        used += desired[j];
        const end = Math.min(
          start + span - (groups.length - j - 1),
          Math.max(cursor + 1, start + Math.round((used / (total || 1)) * span)),
        );
        for (const n of chord) {
          n.ticks = cursor;
          n.durationTicks = end - cursor;
          if (previous && cursor < (n.mark.measureStart ?? 0)) {
            n.mark.measure = previous.mark.measure;
            n.mark.measureStart = previous.mark.measureStart;
          }
        }
        cursor = end;
      });
    }
  }
}

// An explicit mark at a repeat destination supersedes the restored state.
function addChange<T extends { ticks: number }>(events: T[], event: T) {
  if (events.at(-1)?.ticks === event.ticks) events.pop();
  events.push(event);
}

// MusicXML can supply both visual pedal directions and numeric sound data.
// Retain a change as a real lift and re-depression, even on a single beat.
function readPedal(element: Element) {
  const mark = element.querySelector('direction-type > pedal')?.getAttribute('type');
  const sound = (
    element.tagName === 'sound' ? element : element.querySelector('sound')
  )?.getAttribute('damper-pedal');
  let value: number | undefined;
  if (sound === 'yes') value = 127;
  else if (sound === 'no') value = 0;
  else if (sound && Number.isFinite(Number(sound)))
    value = Math.round((Math.max(0, Math.min(100, Number(sound))) * 127) / 100);
  if (mark === 'change') return [0, value || 127];
  if (value !== undefined) return [value];
  // Discontinue/resume only interrupt the printed line at a system break.
  if (mark === 'start') return [127];
  if (mark === 'stop') return [0];
}

/** Parse MusicXML, keeping the written rhythm independent from grace attacks. */
export async function parseMusicXmlFile(file: File): Promise<ImportedScoreData> {
  const xmlText = await readMusicXmlText(file);
  const voices = new Map<Note, string>();
  const ornamentMarks = new Map<Note, Ornament>();
  const linked = new Set<Element>();
  const performanceMarks: PerformanceMarks = new Map();
  const voiceIds = new Map<string, number>();
  const usedIds = new Set<number>();
  function voiceNumber(part: number, staff: string, voice: string) {
    const key = JSON.stringify([part, staff, voice]);
    const prior = voiceIds.get(key);
    if (prior != null) return prior;
    let id = Number(voice);
    if (!Number.isSafeInteger(id) || id <= 0 || usedIds.has(id)) id = voiceIds.size + 1;
    while (usedIds.has(id)) ++id;
    voiceIds.set(key, id);
    usedIds.add(id);
    return id;
  }
  const writtenChords = new Map<number, WrittenChord>();
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new LocalizedError('MusicXML 文件解析失败，请检查 XML 格式是否完整。');
  }

  const indices = new Map<Element, number>();
  for (const selector of ['note > pitch', 'harmony'])
    doc.querySelectorAll(selector).forEach((el, i) => {
      indices.set(el, i);
    });
  const heads = new Map<Note, number[]>();
  const harmonyTicks: number[] = [];
  const rawWorkTitle = doc.querySelector('work > work-title')?.textContent?.trim() ?? '';
  const rawMovementTitle = doc.querySelector('movement-title')?.textContent?.trim() ?? '';
  const workTitle = rawWorkTitle || rawMovementTitle || cleanBaseName(file.name);
  const composer = doc
    .querySelector('identification > creator[type="composer"]')
    ?.textContent?.trim();

  const midi = new Midi();
  const PPQ = midi.header.ppq; // 480
  const toTick = (quarters: number) => Math.round(quarters * PPQ);
  const measureSpans: MeasureTickSpan[] = [];
  let measureSpansConsistent = true;
  let tremoloPair = 0;
  const tempos: Array<{ ticks: number; bpm: number }> = [];
  let hasExplicitTempo = false;
  let visibleMetronomeCount = 0;
  let hasOpeningMetronome = false;
  const staves = new Map<string, number>();
  staffByMidi.set(midi, staves);
  const timeSigs: Array<{ ticks: number; timeSignature: number[] }> = [];
  const rawAnnotations: RawArpeggioAnnotation[] = [];
  const arpDedup = new Set<string>();
  const pedals = new Map<number, number[]>();
  const softPedals = new Map<number, number>();

  const parts = Array.from(doc.querySelectorAll('score-partwise > part'));
  if (!parts.length) {
    throw new LocalizedError(
      '仅支持标准 score-partwise 格式的 MusicXML 文件（未找到 <part> 节点）。',
    );
  }

  const written = parts.map((part) =>
    Array.from(part.children).filter((el) => el.tagName === 'measure'),
  );
  const measureOrder = xmlMeasureOrder(written);
  const returns = new Set(measureOrder?.filter((n, i, order) => i && n <= order[i - 1]));
  let totalNotes = 0;

  for (let pIdx = 0; pIdx < parts.length; pIdx++) {
    const part = parts[pIdx];
    const partId = part.getAttribute('id') || '';
    const partName =
      doc
        .querySelector(`part-list > score-part[id="${partId}"] > part-name`)
        ?.textContent?.trim() || `Part ${pIdx + 1}`;

    const track = midi.addTrack();
    track.name = partName;
    track.instrument.number = 0;

    let divisions = 1;
    let partQuarter = 0;
    const partStaves = Math.max(
      1,
      ...Array.from(
        part.querySelectorAll('attributes > staves'),
        (el) => parseInt(el.textContent || '1', 10) || 1,
      ),
    );
    const directions: Direction[] = [];
    const betweenStavesDirs = new Set<Direction>();
    const rests: WrittenRest[] = [];
    let barNum = 0;
    let fifths = 0;
    const staffKeys = new Map<string, number>();
    const trillLines = new Map<string, { pitch: number; endedByGrace: boolean }>();

    // Tie identity follows the logical voice even across staves.
    const openTies = new Map<string, PendingNote>();
    const pendingSlurStarts = new Map<string, boolean>();
    const unmatchedStarts = new Set<PendingNote>();
    const unmatchedStops: PendingNote[] = [];
    const pendingNotes: PendingNote[] = [];
    const silentHeads = new Set<PendingNote>();

    const restore = new Map<number, () => void>();
    const measures = written[pIdx];
    const parallel = parallelVoices(measures);
    const paired = pairedTrillStarts(measures, parallel);
    const order = measureOrder ?? Array.from(measures.keys());
    for (let stepIdx = 0; stepIdx < order.length; stepIdx++) {
      const index = order[stepIdx];
      const measure = measures[index];
      if (returns.has(index)) {
        // A later key, tempo or duration unit must not leak into a replay.
        directions.push({ at: partQuarter, entry: index });
        const reset = restore.get(index);
        if (reset) reset();
        else {
          const entry = {
            divisions,
            fifths,
            keys: new Map(staffKeys),
            tempo: tempos.at(-1)?.bpm ?? 92,
            meter: timeSigs.at(-1)?.timeSignature ?? [4, 4],
            key: midi.header.keySignatures.at(-1) ?? { key: 'C', scale: 'major' },
          };
          restore.set(index, () => {
            ({ divisions, fifths } = entry);
            staffKeys.clear();
            entry.keys.forEach((key, staff) => {
              staffKeys.set(staff, key);
            });
            // The last note of a repeat can sustain into its first beat.
            // Keep the actual approach. tieSource requires a touching
            // duration and a matching stop in the replayed measure.
            trillLines.clear();
            if (pIdx !== 0) return;
            const pt = toTick(partQuarter);
            if (tempos.length && entry.tempo !== tempos.at(-1)?.bpm)
              addChange(tempos, { ticks: pt, bpm: entry.tempo });
            const meter = timeSigs.at(-1)?.timeSignature;
            if (meter && (meter[0] !== entry.meter[0] || meter[1] !== entry.meter[1]))
              addChange(timeSigs, { ticks: pt, timeSignature: entry.meter });
            const key = midi.header.keySignatures.at(-1);
            if (key && (entry.key.key !== key.key || entry.key.scale !== key.scale))
              addChange(midi.header.keySignatures, { ...entry.key, ticks: pt });
          });
        }
      }
      barNum++;
      const tremolos = measure.querySelector('ornaments > tremolo')
        ? new Map<Element, PendingNote>()
        : null;
      const accidentals = new Map<string, number>();
      const measureStartQuarter = partQuarter;
      const measureStartTick = toTick(measureStartQuarter);
      let cursorQuarter = measureStartQuarter;
      let lastNoteOnsetQuarter = measureStartQuarter;
      let maxMeasureEndQuarter = measureStartQuarter;

      for (const child of Array.from(measure.children)) {
        const tag = child.tagName;

        if (tag === 'direction' || tag === 'sound') {
          const sound = tag === 'sound' ? child : child.querySelector('sound');
          const offset = child.querySelector(':scope > offset');
          // A sound's own offset takes precedence. Direction offsets can
          // move printed symbols only, unless sound="yes" was specified.
          const delay =
            sound?.querySelector('offset') ??
            (offset?.getAttribute('sound') === 'yes' ? offset : null);
          const dirQuarter = Math.max(
            0,
            cursorQuarter + (Number(delay?.textContent) || 0) / divisions,
          );
          const tick = toTick(dirQuarter);
          const values = readPedal(child);
          if (values && !pedals.has(tick)) pedals.set(tick, values);
          const words = Array.from(child.querySelectorAll('direction-type > words'))
            .map((el) => el.textContent?.trim())
            .join(' ');
          if (pIdx === 0) {
            const metro = child.querySelector('metronome');
            if (metro) {
              const hiddenDir = child.getAttribute('print-object')?.trim().toLowerCase() === 'no';
              const hiddenMetro = metro.getAttribute('print-object')?.trim().toLowerCase() === 'no';
              if (!hiddenDir && !hiddenMetro) {
                visibleMetronomeCount++;
                if (barNum <= 2 || tick <= PPQ * 8) hasOpeningMetronome = true;
              }
            }
            const number =
              tag === 'sound'
                ? parseFloat(child.getAttribute('tempo') ?? '')
                : directionTempo(child);
            if (Number.isFinite(number) && number > 0) hasExplicitTempo = true;
            const bpm = Number.isFinite(number) && number > 0 ? number : wordTempo(words);
            if (bpm && (number > 0 || !tempos.some((t) => t.ticks === tick)))
              addChange(tempos, { ticks: tick, bpm });
          }
          if (words) {
            const lowWords = words.toLowerCase();
            if (/\buna\s+corda\b|\bcon\s+sordin[oa]\b|\bavec\s+sourdine\b/.test(lowWords))
              softPedals.set(tick, 127);
            else if (
              /\btre\s+corde\b|\btutte\s+le\s+corde\b|\bsenza\s+sordin[oa]\b|\bsans\s+sourdine\b/.test(
                lowWords,
              )
            )
              softPedals.set(tick, 0);
          }
          const dynamic = child.querySelector('direction-type > dynamics')?.firstElementChild
            ?.tagName;
          const wedge = child.querySelector('direction-type > wedge')?.getAttribute('type');
          const at = tick / PPQ;
          const staff = child.querySelector('staff')?.textContent?.trim();
          const voice = child.querySelector('voice')?.textContent?.trim();
          const placement = child.getAttribute('placement')?.trim().toLowerCase();
          const isBetweenStaves =
            partStaves === 2 &&
            !voice &&
            ((staff === '1' && placement === 'below') || (staff === '2' && placement === 'above'));
          const velocity = xmlVelocity(sound);
          if (dynamic || velocity != null || wedge) {
            const dir: Direction = {
              at,
              staff,
              voice,
              velocity,
              dynamic,
              wedge:
                wedge === 'crescendo'
                  ? 1
                  : wedge === 'diminuendo'
                    ? -1
                    : wedge === 'stop'
                      ? 0
                      : undefined,
            };
            directions.push(dir);
            if (isBetweenStaves) betweenStavesDirs.add(dir);
          }
          if (words) {
            const beforeLen = directions.length;
            addWords(directions, at, words, staff, voice);
            if (isBetweenStaves) {
              for (let k = beforeLen; k < directions.length; k++) {
                if (
                  directions[k].staff &&
                  (directions[k].dynamic != null || directions[k].wedge != null)
                ) {
                  betweenStavesDirs.add(directions[k]);
                }
              }
            }
          }
        }
        if (tag === 'attributes') {
          const divTxt = child.querySelector('divisions')?.textContent;
          if (divTxt) {
            const parsed = parseFloat(divTxt);
            if (parsed > 0) divisions = parsed;
          }
          for (const key of child.querySelectorAll('key')) {
            const value = key.querySelector('fifths')?.textContent;
            if (value == null) continue;
            const number = key.getAttribute('number');
            if (number) staffKeys.set(number, Number(value));
            else {
              fifths = Number(value);
              staffKeys.clear();
            }
          }
          if (pIdx === 0) {
            const attrTick = toTick(cursorQuarter);
            const key = child.querySelector('key');
            if (key?.querySelector('fifths')) {
              const name = keyNames[7 + Number(key.querySelector('fifths')?.textContent)];
              const scale = key.querySelector('mode')?.textContent || 'major';
              if (name && (scale === 'minor' || scale === 'major'))
                addChange(midi.header.keySignatures, { ticks: attrTick, key: name, scale });
            }
            const beatsEl = child.querySelector('time > beats');
            const beatTypeEl = child.querySelector('time > beat-type');
            if (beatsEl && beatTypeEl) {
              const num = parseInt(beatsEl.textContent || '4', 10) || 4;
              const den = parseInt(beatTypeEl.textContent || '4', 10) || 4;
              addChange(timeSigs, { ticks: attrTick, timeSignature: [num, den] });
            }
          }
        } else if (tag === 'harmony') {
          const offset = Number(child.querySelector('offset')?.textContent ?? 0);
          const tick = Math.max(0, toTick(cursorQuarter + offset / divisions));
          harmonyTicks[indices.get(child)!] ??= tick;
          if (Number.isFinite(tick) && !writtenChords.has(tick))
            writtenChords.set(tick, { tick, chord: readWrittenChord(child) });
        } else if (tag === 'backup') {
          const dur = parseFloat(child.querySelector('duration')?.textContent || '0');
          cursorQuarter -= dur / divisions;
          if (cursorQuarter < measureStartQuarter + 1e-9) cursorQuarter = measureStartQuarter;
        } else if (tag === 'forward') {
          const dur = parseFloat(child.querySelector('duration')?.textContent || '0');
          cursorQuarter += dur / divisions;
          if (cursorQuarter > maxMeasureEndQuarter) maxMeasureEndQuarter = cursorQuarter;
        } else if (tag === 'note') {
          const scanned = scanNoteElement(child);
          const grace = scanned.grace;
          const isGrace = Boolean(grace);
          const isChord = scanned.isChord;
          const isRest = scanned.isRest;
          const durDiv = parseFloat(scanned.duration?.textContent || '0');
          const short = scanned.type?.textContent?.trim();
          const isSlashedGrace = grace?.getAttribute('slash') === 'yes';
          const graceBeats = isSlashedGrace
            ? short === '32nd'
              ? 0.065
              : short === '16th'
                ? 0.09
                : 0.12
            : short === '32nd'
              ? 0.12
              : short === '16th'
                ? 0.15
                : 0.16;
          const durQuarter = isGrace ? graceBeats : durDiv / divisions;
          const onsetQuarter = isGrace
            ? cursorQuarter
            : isChord
              ? lastNoteOnsetQuarter
              : cursorQuarter;
          const onsetTick = toTick(onsetQuarter);
          const durTicks = isGrace
            ? Math.max(1, Math.round(PPQ * graceBeats))
            : Math.max(1, toTick(onsetQuarter + durQuarter) - onsetTick);

          const name = scanned.voice?.textContent?.trim();
          const voice = name || '1';
          const staff = scanned.staff?.textContent?.trim() || '1';
          const id = voiceNumber(pIdx, !name || parallel.has(name) ? staff : '', voice);
          if (isRest) {
            rests.push({
              at: onsetTick / PPQ,
              length: durTicks / PPQ,
              voice: id,
              fermata: scanned.hasFermata,
            });
          } else {
            const pitchEl = scanned.pitch;
            // A zero-dynamics cue can be a complete visual guide above the piano.
            // Keep its duration in the measure without attacking the key. Some
            // legacy editions also use cue notation for played alternatives.
            const silentCue =
              parseFloat(child.getAttribute('dynamics') ?? '') === 0 && scanned.hasCue;
            if (pitchEl && !silentCue) {
              let stepEl: Element | null = null;
              let alterEl: Element | null = null;
              let octaveEl: Element | null = null;
              const pChildren = pitchEl.children;
              for (let i = 0, len = pChildren.length; i < len; i++) {
                const pChild = pChildren[i];
                if (pChild.tagName === 'step' && !stepEl) stepEl = pChild;
                else if (pChild.tagName === 'alter' && !alterEl) alterEl = pChild;
                else if (pChild.tagName === 'octave' && !octaveEl) octaveEl = pChild;
              }
              const step = (stepEl?.textContent || 'C').trim().toUpperCase();
              const alter = parseFloat(alterEl?.textContent || '0') || 0;
              const octave = parseInt(octaveEl?.textContent || '4', 10);
              const semi = STEP_SEMITONES[step] ?? 0;
              const midiPitch = Math.round((octave + 1) * 12 + semi + alter);

              if (midiPitch >= 21 && midiPitch <= 108) {
                const accidentalKey = (s: string, o: number) => [staff, s, o].join('/');
                accidentals.set(accidentalKey(step, octave), alter);
                const tieKey = id + '/' + midiPitch;
                // Prefer the sounding tie. Some editions supply only the
                // printed mark. A slur or a let-ring is not a tie.
                const hasTieStart = scanned.hasSoundTie
                  ? scanned.soundTieStart
                  : scanned.notatedTieStart;
                const hasTieStop = scanned.hasSoundTie
                  ? scanned.soundTieStop
                  : scanned.notatedTieStop;

                const lineKey = id + '/';
                const lines = scanned.wavyLines;
                if (isGrace && trillLines.size) {
                  // Grace notes inside an open trill span are its written Nachschlag (closing turn);
                  // the trill line never restarts on the resolution note after them.
                  for (const [k, entry] of trillLines) {
                    if (k.startsWith(lineKey)) entry.endedByGrace = true;
                  }
                }
                let hasStartLine = false;
                for (const line of lines) {
                  if (paired.has(line))
                    trillLines.set(lineKey + (line.getAttribute('number') || '1'), {
                      pitch: midiPitch,
                      endedByGrace: false,
                    });
                  if (line.getAttribute('type') === 'start') hasStartLine = true;
                }
                // MusicXML exporters (e.g. music21 / converter21) attach <wavy-line type="stop"/> to
                // the resolution note where the trill visually ends. Close the line before reading
                // the ornament unless this note is a same-pitch / tied continuation (e.g. Waldstein).
                if (!isGrace && !hasStartLine && lines.length) {
                  for (const line of lines) {
                    if (line.getAttribute('type') === 'stop') {
                      const k = lineKey + (line.getAttribute('number') || '1');
                      const entry = trillLines.get(k);
                      if (
                        entry &&
                        (entry.endedByGrace || (!hasTieStop && midiPitch !== entry.pitch))
                      ) {
                        trillLines.delete(k);
                      }
                    }
                  }
                }
                let activeTrill = false;
                if (!isChord && trillLines.size) {
                  for (const [key, entry] of trillLines) {
                    if (key.startsWith(lineKey) && !entry.endedByGrace) {
                      activeTrill = true;
                      break;
                    }
                  }
                }
                const continuedTrill = !isGrace && (hasStartLine || activeTrill);
                const ornament =
                  scanned.ornamentGroups.length || continuedTrill
                    ? readXmlOrnament(
                        child,
                        step,
                        octave,
                        midiPitch,
                        staffKeys.get(staff) ?? fifths,
                        continuedTrill,
                        (s, o) => accidentals.get(accidentalKey(s, o)),
                        composer,
                        scanned.ornamentGroups,
                      )
                    : undefined;
                if (lines.length) {
                  for (const line of lines)
                    if (line.getAttribute('type') === 'stop')
                      trillLines.delete(lineKey + (line.getAttribute('number') || '1'));
                }

                // Extract symbolic <arpeggiate/> moment for Stage 4 restoration!
                if (scanned.hasArpeggiate) {
                  const wholeTicks = PPQ * 4;
                  const key = `${barNum}:${onsetTick}`;
                  if (!arpDedup.has(key)) {
                    arpDedup.add(key);
                    rawAnnotations.push({ bar: barNum, num: onsetTick, den: wholeTicks });
                  }
                }

                const from = hasTieStop && tieSource(openTies, tieKey, midiPitch, staff, onsetTick);
                const slurVoiceKey = staff + '/' + voice;
                if (from) {
                  const prev = openTies.get(from)!;
                  prev.heads.push(indices.get(pitchEl)!);
                  if (!prev.continuations) prev.continuations = [];
                  prev.continuations.push({ ticks: onsetTick, staff, voice });
                  prev.durationTicks = onsetTick + durTicks - prev.ticks;
                  prev.mark.tied = true;
                  if (scanned.slurStop) prev.mark.slurBeam[2] = 1;
                  if (scanned.slurStart) pendingSlurStarts.set(slurVoiceKey, true);
                  if (
                    prev.ornament?.kind === 'trill' &&
                    ornament?.kind === 'trill' &&
                    prev.ornament.upper === ornament.upper &&
                    scanned.hasTrillMark
                  ) {
                    prev.ornament.continuations = (prev.ornament.continuations ?? 0) + 1;
                    linked.add(child);
                  }
                  openTies.delete(from);
                  if (hasTieStart) openTies.set(tieKey, prev);
                  else unmatchedStarts.delete(prev);
                } else {
                  openTies.delete(tieKey);
                  const carriedSlurStart = pendingSlurStarts.get(slurVoiceKey) ? 1 : 0;
                  if (carriedSlurStart) pendingSlurStarts.delete(slurVoiceKey);
                  const mark: ScoreMark = {
                    voice: id,
                    divisions,
                    measure: barNum - 1,
                    measureStart: measureStartTick,
                    dynamic: 0,
                    dynamicStart: onsetTick / PPQ,
                    slurBeam: [
                      Number(Boolean(carriedSlurStart || scanned.slurStart)),
                      Number(scanned.slurContinue),
                      Number(scanned.slurStop),
                      Number(scanned.beamBegin),
                      Number(scanned.beamContinue),
                      Number(scanned.beamEnd),
                    ],
                    notation: [
                      Number(scanned.hasOrnamentSymbol),
                      Number(scanned.hasTenuto),
                      Number(scanned.hasAccent),
                      Number(scanned.hasStaccato),
                      Number(scanned.hasFermata),
                      scanned.hasArpeggiate,
                      Number(scanned.hasStrongAccent),
                      Number(scanned.hasCue),
                      Number(scanned.hasSlash || isSlashedGrace),
                    ],
                  };
                  const noteObj: PendingNote = {
                    heads: [indices.get(pitchEl)!],
                    at: onsetTick / PPQ,
                    staff,
                    voice,
                    explicitVelocity: xmlVelocity(child),
                    ornament,
                    mark,
                    midi: midiPitch,
                    ticks: onsetTick,
                    durationTicks: durTicks,
                    velocity: 0.65,
                    grace: grace
                      ? {
                          chord: isChord,
                          previous: Number(grace.getAttribute('steal-time-previous')),
                          following: Number(grace.getAttribute('steal-time-following')),
                        }
                      : undefined,
                  };
                  if (ornament && scanned.hasOrnamentSymbol) linked.add(child);
                  tremolos?.set(child, noteObj);
                  const local = scanned.dynamicsEl?.firstElementChild;
                  if (local)
                    directions.push({ at: noteObj.at, staff, voice, dynamic: local.tagName });
                  pendingNotes.push(noteObj);
                  if (
                    noteObj.explicitVelocity === 1 / 127 &&
                    Number(child.getAttribute('dynamics')) === 0
                  )
                    silentHeads.add(noteObj);
                  if (hasTieStop) unmatchedStops.push(noteObj);
                  if (hasTieStart) {
                    openTies.set(tieKey, noteObj);
                    unmatchedStarts.add(noteObj);
                  }
                }
              }
            }
          }

          if (!isGrace && !isChord) {
            lastNoteOnsetQuarter = cursorQuarter;
            cursorQuarter += durQuarter;
            if (cursorQuarter > maxMeasureEndQuarter) maxMeasureEndQuarter = cursorQuarter;
          }
        }
      }

      if (tremolos) pairTremolos(tremolos, linked, silentHeads, PPQ, () => ++tremoloPair);
      partQuarter = maxMeasureEndQuarter;
      const measureEndTick = toTick(partQuarter);
      if (pIdx === 0) {
        measureSpans.push({ startTick: measureStartTick, endTick: measureEndTick });
      } else {
        const ref = measureSpans[stepIdx];
        if (
          !ref ||
          Math.abs(ref.startTick - measureStartTick) > 2 ||
          Math.abs(ref.endTick - measureEndTick) > 2
        ) {
          measureSpansConsistent = false;
        }
      }
    }

    // In two-staff piano MusicXML (MuseScore, Finale, music21, NIFC), shared
    // grand-staff dynamics/wedges placed between the staves are encoded on
    // staff 1 with placement="below" (or staff 2 with placement="above"). Apply
    // them to both hands unless the other staff specifies an explicit
    // conflicting marking at the same beat.
    if (betweenStavesDirs.size) {
      const explicit = directions.filter(
        (d) => d.staff && (d.dynamic != null || d.velocity != null || d.wedge != null),
      );
      const shared: Direction[] = [];
      for (const d of betweenStavesDirs) {
        if (!d.staff) continue;
        const isDyn = d.dynamic != null || d.velocity != null;
        const isWedge = d.wedge != null;
        const hasConflict = explicit.some(
          (other) =>
            other !== d &&
            other.staff &&
            other.staff !== d.staff &&
            Math.abs(other.at - d.at) < 1e-4 &&
            ((isDyn && (other.dynamic != null || other.velocity != null)) ||
              (isWedge && other.wedge != null)),
        );
        if (!hasConflict) shared.push(d);
      }
      for (const d of shared) d.staff = undefined;
    }

    // Backup moves the cursor, not the scope of subsequent markings.
    // Resolve the directions before borrowing any time for grace notes.
    addTempoChanges(directions, midi.header.tempos, PPQ);
    applyDirections(
      pendingNotes.toSorted((a, b) => a.at - b.at),
      directions,
    );
    if (pendingNotes.some((n) => n.grace)) scheduleGraces(pendingNotes);
    // A grace may have borrowed time from either side of the proposed tie.
    const joined = joinScheduledTies(pendingNotes, unmatchedStarts, unmatchedStops);
    joined.sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
    for (const n of joined) {
      n.at = n.ticks / PPQ;
      n.mark.dynamicStart = Math.min(n.at, n.mark.dynamicStart);
    }
    const sounding = mergeSilentUnisons(joined, silentHeads);
    completePhrases(sounding, rests);
    // Emit neural-realizable grace ornaments (`acciaccatura` / `appoggiatura`) grouped by voice run,
    // and flag trills immediately followed by written closing grace notes as `nachschlag` (`ctx[43]=1`).
    {
      const byVoice = new Map<number, PendingNote[]>();
      for (const n of sounding) {
        let list = byVoice.get(n.mark.voice);
        if (!list) {
          list = [];
          byVoice.set(n.mark.voice, list);
        }
        list.push(n);
      }
      for (const vNotes of byVoice.values()) {
        for (let i = 0; i < vNotes.length; i++) {
          const cur = vNotes[i];
          if (cur.ornament?.kind === 'trill' && !cur.ornament.nachschlag) {
            let j = i + 1;
            while (j < vNotes.length && vNotes[j].ticks === cur.ticks) j++;
            if (j < vNotes.length && vNotes[j].grace && !vNotes[j].mark.tied) {
              cur.ornament.nachschlag = true;
            }
          }
        }
        for (let i = 0; i < vNotes.length; ) {
          const cur = vNotes[i];
          if (
            !cur.grace ||
            cur.ornament ||
            cur.mark.tied ||
            !(cur.mark.graceOrder != null && cur.mark.graceOrder < 0)
          ) {
            i++;
            continue;
          }
          const runStart = i;
          while (
            i < vNotes.length &&
            vNotes[i].grace &&
            !vNotes[i].ornament &&
            !vNotes[i].mark.tied &&
            vNotes[i].mark.graceOrder != null &&
            vNotes[i].mark.graceOrder! < 0
          ) {
            i++;
          }
          const princ = i < vNotes.length && !vNotes[i].grace ? vNotes[i] : undefined;
          if (!princ) continue;
          const runLen = i - runStart;
          const groupId = runLen > 1 ? ++tremoloPair : undefined;
          for (let k = runStart; k < i; k++) {
            const gn = vNotes[k];
            const kind = gn.mark.notation[8] ? 'acciaccatura' : 'appoggiatura';
            gn.ornament = {
              kind,
              upper: Math.max(gn.midi, princ.midi),
              lower: Math.min(gn.midi, princ.midi),
              ...(groupId !== undefined ? { group: groupId } : {}),
            };
          }
        }
      }
    }
    for (const n of sounding) {
      const { ornament, mark } = n;
      staves.set(n.ticks + '/' + n.midi, Number(n.staff));
      track.addNote({
        midi: n.midi,
        ticks: n.ticks,
        durationTicks: n.durationTicks,
        velocity: n.velocity,
      });
      heads.set(track.notes[track.notes.length - 1], n.heads);
      performanceMarks.set(track.notes[track.notes.length - 1], mark);
      voices.set(track.notes[track.notes.length - 1], String(mark.voice));
      if (ornament) ornamentMarks.set(track.notes[track.notes.length - 1], ornament);
      totalNotes++;
    }
  }

  for (const track of midi.tracks) {
    if (!track.notes.length) continue;
    for (const [ticks, values] of pedals)
      values.forEach((value, i) => {
        track.addCC({ number: 64, ticks: ticks + i * Math.round(PPQ / 24), value: value / 127 });
      });
    for (const [ticks, value] of softPedals) {
      track.addCC({ number: 67, ticks, value: value / 127 });
    }
  }

  if (measureSpans.length && measureSpansConsistent) {
    measureTicksByMidi.set(midi, measureSpans);
  }
  if (totalNotes === 0) {
    throw new LocalizedError('该 MusicXML 文件中未解析到任何音符。');
  }

  const titleMeta = `${rawWorkTitle} ${rawMovementTitle}`.trim();
  const is34 = timeSigs[0]?.timeSignature?.[0] === 3 && timeSigs[0]?.timeSignature?.[1] === 4;
  const isFastWaltzTitle =
    is34 &&
    /\b(valse|waltz)\b/i.test(titleMeta) &&
    !/\b(lento|lente|adagio|largo|andante|sostenuto|triste|melancol\w*|funebr\w*)\b/i.test(
      titleMeta,
    );
  const fallbackBpm = wordTempo(rawMovementTitle) ?? wordTempo(rawWorkTitle) ?? 92;

  if (tempos.length) {
    // Different voices can attach directions out of chronological order.
    tempos.sort((a, b) => a.ticks - b.ticks);
    if (tempos[0].ticks > 0) tempos.unshift({ ticks: 0, bpm: fallbackBpm });
    if (!hasExplicitTempo && isFastWaltzTitle && tempos[0].bpm >= 95 && tempos[0].bpm <= 116) {
      // A 3/4 Valse marked Moderato / Allegretto without an explicit metronome is felt in one (~152 BPM).
      tempos[0] = { ticks: tempos[0].ticks, bpm: 152 };
    }
    midi.header.tempos = tempos.filter((t, i) => t.ticks !== tempos[i + 1]?.ticks);
  } else {
    const initBpm = isFastWaltzTitle && fallbackBpm >= 95 && fallbackBpm <= 116 ? 152 : fallbackBpm;
    midi.header.setTempo(initBpm);
  }
  if (timeSigs.length) {
    midi.header.timeSignatures = timeSigs;
  } else {
    midi.header.timeSignatures.push({ ticks: 0, timeSignature: [4, 4] });
  }
  midi.header.update();
  // Ignore hidden <metronome print-object="no"> and MuseScore mid-piece playback-hack
  // metronome clusters (>=3 changes, or mid-piece metronomes with no opening metronome).
  const hasPrintedMetronome =
    hasOpeningMetronome && visibleMetronomeCount >= 1 && visibleMetronomeCount <= 2;
  if (hasPrintedMetronome) metronomeMidi.add(midi);
  indexHolds(midi, performanceMarks);
  const ornaments = collectOrnaments(
    midi,
    ornamentMarks,
    composer ?? '',
    (note) => voices.get(note) ?? '',
  );

  const stats = summarizeMidi(midi);
  return {
    kind: 'musicxml',
    fileName: file.name,
    title: workTitle,
    get composer() {
      return composer || t('MusicXML 导入');
    },
    midi,
    rawAnnotations,
    ornaments,
    musicXmlText: xmlText,
    xmlPositions: { heads, harmonyTicks },
    linkedOrnamentNotes: linked.size,
    measureOrder,
    performanceMarks,
    writtenChords: [...writtenChords.values()],
    ...stats,
    // A tie or rest can fill the final measure without another MIDI attack.
    barCount: Math.max(...written.map((part) => part.length)),
  };
}

export { isDirectScoreFile } from './scoreFormat';

export async function parseDirectScoreFile(file: File): Promise<ImportedScoreData> {
  if (/\.(mid|midi)$/i.test(file.name)) {
    return parseMidiScoreFile(file);
  }
  if (/\.(musicxml|xml|mxl)$/i.test(file.name)) {
    return parseMusicXmlFile(file);
  }
  throw new LocalizedError(
    '不支持的文件格式，请导入 .ly、.mid / .midi、.musicxml / .mxl 乐谱文件。',
  );
}
