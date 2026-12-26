import type { Midi } from '@tonejs/midi';
import {
  addTempoChanges,
  addWords,
  applyDirections,
  completePhrases,
  type Direction,
  type MarkedAttack,
  type WrittenRest,
} from './expression';
import type { PerformanceMarks, ScoreMark } from './types';
import { indexHolds, metronomeMidi } from './holds';

interface EventNote {
  staff: string;
  voice: string;
  signs: string[];
  nextTick?: number;
}

// MIDI discards printed articulation and can merge voices into a staff.
// Match each interpreted note at most once. The MIDI writer rounds tuplets
// and grace notes to integral ticks, occasionally in the opposite direction.
export function lilyExpression(midi: Midi, source: string, text: string): PerformanceMarks {
  const ppq = midi.header.ppq;
  const events: Direction[] = [],
    rests: WrittenRest[] = [];
  const music = source.replace(/%\{[\s\S]*?%\}|%[^\n]*/g, '');
  const heading = music.match(/\bpiece\s*=\s*"([^"]+)"/)?.[1];
  // LilyPond emits a default 60 QPM even for a text-only tempo. A real
  // metronome mark (including an explicit 60) always takes priority.
  const hasNumericTempo = /tempoWholesPerMinute|\\tempo\b[^\n]*?\d+\.*\s*=/.test(music);
  if (hasNumericTempo) metronomeMidi.add(midi);
  const estimateTempo = midi.header.tempos.every((t) => t.bpm === 60) && !hasNumericTempo;
  const lastRest = new Map<number, WrittenRest>();
  const written = new Map<number, EventNote[]>();
  const previous = new Map<string, EventNote>();
  const key = (tick: number, pitch: number) => tick * 128 + pitch;
  for (const row of text.split('\n')) {
    const [moment, staff, voice, kind, value, flags] = row.split('\t');
    const tick = Math.round(Number(moment) * ppq * 4);
    const at = tick / ppq;
    const scope = staff === '0' ? undefined : staff;
    if (kind === 'entry') events.push({ at, entry: Number(value) });
    if (kind === 'd') events.push({ at, staff: scope, dynamic: value });
    if (kind === 'w') events.push({ at, staff: scope, wedge: Number(value) });
    if (kind === 't' && value) addWords(events, at, value, scope);
    if (kind === 'r') {
      const rest = { at, voice: Number(voice), length: Number(value) * 4 };
      lastRest.set(rest.voice, rest);
      rests.push(rest);
    }
    if (kind !== 'n') continue;
    const signs = flags?.split(',') ?? [];
    if (!value && signs.includes('fermata')) {
      const rest = lastRest.get(Number(voice));
      if (rest?.at === at) rest.fermata = true;
    }
    if (!value) continue;
    for (const pitch of value.split(',')) {
      const id = key(tick, Number(pitch));
      if (!written.has(id)) written.set(id, []);
      // LilyPond keeps every written notehead here but merges a successful
      // tie in MIDI. A continuation lies strictly inside that same MIDI
      // note. Match each chord tone by voice and pitch, including cached scores.
      const line = voice + '/' + pitch;
      const last = previous.get(line);
      if (last) last.nextTick = tick;
      const head = { staff, voice, signs };
      previous.set(line, head);
      written.get(id)!.push(head);
    }
  }
  const marks: PerformanceMarks = new Map();
  const attacks: MarkedAttack[] = [];
  midi.tracks.forEach((track, index) => {
    for (const note of track.notes) {
      const preferred = String(index + 1);
      let item: EventNote | undefined;
      for (const tick of [note.ticks, note.ticks + 1, note.ticks - 1]) {
        const list = written.get(key(tick, note.midi));
        if (!list?.length) continue;
        const i = list.findIndex((e) => e.staff === preferred);
        [item] = list.splice(Math.max(i, 0), 1);
        break;
      }
      const { staff, voice, signs } = item ?? { staff: preferred, voice: preferred, signs: [] };
      const has = (...names: string[]) => Number(names.some((s) => signs.includes(s)));
      const at = note.ticks / ppq;
      const tied = Boolean(
        item?.nextTick != null && item.nextTick > note.ticks &&
          item.nextTick < note.ticks + note.durationTicks - 1,
      );
      const isGrace = has('grace');
      // LilyPond writes MIDI grace durations at 9/40 written length (e.g. 8th grace = 0.1125 q).
      // Mark short untied grace attacks in notation[8] so OpuslinRubato v6's grace-slur cleaner
      // and legato guard match MusicXML; exclude tied/held bass graces (e.g. Träumerei) and long appoggiaturas.
      const shortGrace = isGrace && !tied && note.durationTicks <= Math.round(ppq * 0.25) ? 1 : 0;
      const mark: ScoreMark = {
        tied,
        voice: Number(voice),
        divisions: ppq,
        dynamic: 0,
        dynamicStart: at,
        slurBeam: [has('s', 'p'), 0, has('S', 'P'), has('b'), 0, has('B')],
        notation: [
          has('trill'),
          has('tenuto'),
          has('accent'),
          has('staccato', 'staccatissimo'),
          has('fermata', 'shortfermata', 'longfermata', 'verylongfermata'),
          has('arpeggio'),
          has('marcato'),
          0,
          shortGrace,
        ],
      };
      marks.set(note, mark);
      attacks.push({ at, staff, voice, mark, grace: !!isGrace });
    }
  });
  attacks.sort((a, b) => a.at - b.at);
  addTempoChanges(events, midi.header.tempos, ppq);
  applyDirections(attacks, events, heading, estimateTempo);
  completePhrases(attacks, rests);
  indexHolds(midi, marks);
  return marks;
}
