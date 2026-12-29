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
import type { Pedal, PerformanceMarks, ScoreMark } from './types';
import { indexHolds, metronomeMidi, writtenPedalsByScore } from './holds';

interface EventNote {
  tick: number;
  staff: string;
  voice: string;
  signs: string[];
  nextTick?: number;
}

/** Strip `\midi { ... }` blocks (balanced braces) so playback-only MIDI tempos are never mistaken for printed metronomes. */
function stripLilyMidiBlocks(source: string): string {
  let out = '';
  let i = 0;
  while (i < source.length) {
    const idx = source.indexOf('\\midi', i);
    if (idx < 0) {
      out += source.slice(i);
      break;
    }
    const prev = idx > 0 ? source[idx - 1] : '';
    const after = source.slice(idx + 5);
    const openRel = after.search(/\S/);
    if ((prev && /[a-zA-Z]/.test(prev)) || openRel < 0 || after[openRel] !== '{') {
      out += source.slice(i, idx + 5);
      i = idx + 5;
      continue;
    }
    out += source.slice(i, idx);
    let pos = idx + 5 + openRel + 1;
    let depth = 1;
    while (pos < source.length && depth > 0) {
      if (source[pos] === '{') depth++;
      else if (source[pos] === '}') depth--;
      pos++;
    }
    i = pos;
  }
  return out;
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
  // LilyPond emits a default 60 QPM even for a text-only tempo. Any numeric tempo
  // (including `\midi { \tempo ... }` or `tempoWholesPerMinute`) suppresses word-tempo
  // estimation, while ONLY a real printed non-hidden `\tempo` locks `metronomeMidi`.
  const hasNumericTempo = /tempoWholesPerMinute|\\tempo\b[^\n]*?\d+\.*\s*=/.test(music);
  const printedMusic = stripLilyMidiBlocks(music);
  const hidesPrintedTempo =
    /\\hideTempo\b|\\set\s+(?:Score\.)?tempoHideNote\s*=\s*##t|\\(?:omit|hide)\s+(?:Score\.)?MetronomeMark\b|\\override\s+(?:Score\.)?MetronomeMark(?:\.|\s+#')(?:transparent\s*=\s*##t|stencil\s*=\s*##f)/.test(
      printedMusic,
    );
  const hasPrintedMetronome = !hidesPrintedTempo && /\\tempo\b[^\n]*?\d+\.*\s*=/.test(printedMusic);
  if (hasPrintedMetronome) metronomeMidi.add(midi);
  const estimateTempo = midi.header.tempos.every((t) => t.bpm === 60) && !hasNumericTempo;
  const lastRest = new Map<number, WrittenRest>();
  const written = new Map<number, EventNote[]>();
  const previous = new Map<string, EventNote>();
  const markupPedals: Pedal[] = [];
  const markupFermataTicks = new Set<number>();
  const key = (tick: number, pitch: number) => tick * 128 + pitch;
  for (const row of text.split('\n')) {
    const [moment, staff, voice, kind, value, flags] = row.split('\t');
    const tick = Math.round(Number(moment) * ppq * 4);
    const at = tick / ppq;
    const scope = staff === '0' ? undefined : staff;
    if (kind === 'entry') events.push({ at, entry: Number(value) });
    if (kind === 'd') events.push({ at, staff: scope, dynamic: value });
    if (kind === 'w') events.push({ at, staff: scope, wedge: Number(value) });
    if (kind === 't' && value) {
      const lowVal = value.toLowerCase();
      if (/pedal\.ped\b/.test(lowVal)) {
        markupPedals.push({ time: midi.header.ticksToSeconds(tick), value: 127, number: 64 });
      } else if (/pedal\.\*/.test(lowVal)) {
        markupPedals.push({ time: midi.header.ticksToSeconds(tick), value: 0, number: 64 });
      }
      if (/\buna\s+corda\b|\bcon\s+sordin[oa]\b|\bavec\s+sourdine\b/.test(lowVal)) {
        markupPedals.push({ time: midi.header.ticksToSeconds(tick), value: 127, number: 67 });
      } else if (
        /\btre\s+corde\b|\btutte\s+le\s+corde\b|\bsenza\s+sordin[oa]\b|\bsans\s+sourdine\b/.test(
          lowVal,
        )
      ) {
        markupPedals.push({ time: midi.header.ticksToSeconds(tick), value: 0, number: 67 });
      }
      if (/scripts\.[ud]?(?:short|long|verylong)?fermata\b/.test(lowVal)) {
        markupFermataTicks.add(tick);
      }
      addWords(events, at, value, scope);
    }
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
      const head = { tick, staff, voice, signs };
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
      const { staff, voice, signs } = item ?? {
        tick: note.ticks,
        staff: preferred,
        voice: preferred,
        signs: [] as string[],
      };
      const has = (...names: string[]) => Number(names.some((s) => signs.includes(s)));
      const at = note.ticks / ppq;
      const tied = Boolean(
        item?.nextTick != null &&
          item.nextTick > note.ticks &&
          item.nextTick < note.ticks + note.durationTicks - 1,
      );
      const isGrace = has('grace');
      // LilyPond writes MIDI grace durations at 9/40 written length (e.g. 8th grace = 0.1125 q).
      // Mark short untied grace attacks in notation[8] so OpuslinRubato v6's grace-slur cleaner
      // and legato guard match MusicXML; exclude tied/held bass graces (e.g. Träumerei) and long appoggiaturas.
      const shortGrace = isGrace && !tied && note.durationTicks <= Math.round(ppq * 0.25) ? 1 : 0;
      const hasMarkupFermata =
        markupFermataTicks.has(note.ticks) ||
        markupFermataTicks.has(note.ticks + 1) ||
        markupFermataTicks.has(note.ticks - 1);
      const mark: ScoreMark = {
        tied,
        voice: Number(voice),
        divisions: ppq,
        dynamic: 0,
        dynamicStart: at,
        slurBeam: [has('s', 'p'), 0, has('S', 'P'), has('b'), 0, has('B')],
        notation: [
          has(
            'trill',
            'turn',
            'reverseturn',
            'mordent',
            'prall',
            'prallmordent',
            'prallprall',
            'prallup',
            'downprall',
          ),
          has('tenuto', 'portato'),
          has('accent'),
          has('staccato', 'staccatissimo'),
          has('fermata', 'shortfermata', 'longfermata', 'verylongfermata') ||
            Number(hasMarkupFermata),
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
  // Tied continuation noteheads have no separate MIDI attack, so propagate any
  // slur start/stop attached to them (e.g. `c1~ | c16(` in Chopin Op. 48 No. 1 bar 76)
  // onto the adjacent sounding attack in the same voice/staff before completing slurs.
  const unmatched: EventNote[] = [];
  for (const list of written.values()) {
    for (const item of list) {
      if (item.signs.some((s) => s === 's' || s === 'p' || s === 'S' || s === 'P')) {
        unmatched.push(item);
      }
    }
  }
  if (unmatched.length) {
    unmatched.sort((a, b) => a.tick - b.tick);
    for (const item of unmatched) {
      const uAt = item.tick / ppq;
      const startsSlur = item.signs.includes('s') || item.signs.includes('p');
      const stopsSlur = item.signs.includes('S') || item.signs.includes('P');
      if (stopsSlur) {
        let prev: MarkedAttack | undefined;
        for (let i = attacks.length - 1; i >= 0; i--) {
          const a = attacks[i];
          if (a.at > uAt + 1e-4) continue;
          if (a.voice === item.voice) {
            prev = a;
            break;
          }
          if (!prev && a.staff === item.staff) prev = a;
        }
        if (prev) prev.mark.slurBeam[2] = 1;
      }
      if (startsSlur) {
        let next: MarkedAttack | undefined;
        for (let i = 0; i < attacks.length; i++) {
          const a = attacks[i];
          if (a.at < uAt - 1e-4) continue;
          if (a.voice === item.voice) {
            next = a;
            break;
          }
          if (!next && a.staff === item.staff) next = a;
        }
        if (next) next.mark.slurBeam[0] = 1;
      }
    }
  }
  addTempoChanges(events, midi.header.tempos, ppq);
  applyDirections(attacks, events, heading, estimateTempo);
  completePhrases(attacks, rests);
  indexHolds(midi, marks);
  if (markupPedals.length) {
    markupPedals.sort((a, b) => a.time - b.time);
    writtenPedalsByScore.set(midi, markupPedals);
  }
  return marks;
}
