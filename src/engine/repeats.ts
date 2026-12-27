import { parseMidi, writeMidi, type MidiEvent } from 'midi-file';
import type { RawArpeggioAnnotation } from './arpeggio';

function eventsOf(repeats: string) {
  // Old saved layouts can contain one copy of the events per voice.
  return [...new Set(repeats.split(';'))].map((value) => {
    const [moment, kind, numbers] = value.split(':');
    return { moment: Number(moment), kind, numbers: numbers ? numbers.split(',').map(Number) : [] };
  });
}

// The same walk orders printed measures and the intervals between MIDI jumps.
export function repeatOrder<T extends { moment: number }>(measures: T[], repeats: string) {
  if (!repeats) return measures;
  const events = eventsOf(repeats);
  type Section = { passes: number[]; bars: T[] };
  const stack: { count: number; sections: Section[] }[] = [];
  const order: T[] = [];
  const current = () => stack.at(-1)?.sections.at(-1)?.bars ?? order;
  // Bound expansion for imported and shared scores with malformed repeat metadata.
  let work = 0;
  const budget = Math.max(100_000, measures.length * 16);
  let next = 0;
  for (let i = 0; i <= measures.length; i++) {
    const bar = measures[i];
    while (next < events.length && events[next].moment <= (bar?.moment ?? Infinity)) {
      const { kind, numbers } = events[next++];
      const frame = stack.at(-1);
      if (kind === 'start') {
        if (!Number.isSafeInteger(numbers[0]) || numbers[0] < 1 || numbers[0] > 64) return measures;
        stack.push({ count: numbers[0], sections: [{ passes: [], bars: [] }] });
      } else if (frame && kind === 'ending' && numbers.length) {
        frame.sections.push({ passes: numbers, bars: [] });
      } else if (frame && (kind === 'ending' || (kind === 'end' && frame.sections.length === 1))) {
        stack.pop();
        const target = current();
        for (let pass = 1; pass <= frame.count; pass++) {
          for (const section of frame.sections) {
            work += 1 + section.bars.length;
            if (work > budget) return measures;
            if (!section.passes.length || section.passes.includes(pass))
              for (const measure of section.bars) target.push(measure);
          }
        }
      }
    }
    if (bar) current().push(bar);
  }
  return stack.length || !order.length ? measures : order;
}

type Span = { start: number; end: number; shift: number };

function playbackSpans(repeats: string, length: number, whole: number) {
  const cuts = [...new Set([0, ...eventsOf(repeats).map((event) => event.moment), length])].sort(
    (a, b) => a - b,
  );
  if (cuts[0] !== 0 || cuts.at(-1) !== length) return [];
  const sections = cuts.slice(0, -1).map((moment, i) => ({
    moment,
    start: Math.round(moment * whole),
    end: Math.round(cuts[i + 1] * whole),
  }));
  const spans: Span[] = [];
  let tick = 0;
  for (const { start, end } of repeatOrder(sections, repeats)) {
    const last = spans.at(-1);
    // Keep ties and controllers intact across ordinary barlines.
    if (last?.end === start) last.end = end;
    else spans.push({ start, end, shift: tick - start });
    tick += end - start;
  }
  return tick > length * whole * 64 ? [] : spans;
}

function settingKey(event: MidiEvent) {
  if (event.type === 'setTempo' || event.type === 'keySignature' || event.type === 'timeSignature')
    return event.type;
  if (event.type === 'controller') return event.channel + '/' + event.controllerType;
  if (event.type === 'programChange') return 'program/' + event.channel;
}

function unfoldTrack(track: MidiEvent[], spans: Span[]) {
  let tick = 0;
  const events = track.map((event) => {
    tick += event.deltaTime;
    return { tick, event };
  });
  // Snapshot state once at each destination. A replay can change key, tempo,
  // meter and pedal together, including when a sign is on the other staff.
  const entries = new Map<number, { index: number; settings: Map<string, MidiEvent> }>();
  const settings = new Map<string, MidiEvent>();
  let index = 0;
  for (const start of [...new Set(spans.map((span) => span.start))].sort((a, b) => a - b)) {
    while (index < events.length && events[index].tick < start) {
      const { event } = events[index++];
      const key = settingKey(event);
      if (key) settings.set(key, event);
    }
    entries.set(start, { index, settings: new Map(settings) });
  }

  const result: MidiEvent[] = [];
  const current = new Map<string, MidiEvent>();
  let cursor = 0;
  function emit(time: number, event: MidiEvent) {
    const key = settingKey(event);
    if (key) {
      if (current.get(key) === event) return;
      current.set(key, event);
    }
    result.push({ ...event, deltaTime: time - cursor });
    cursor = time;
  }

  for (const { start, end, shift } of spans) {
    const active = new Map<number, Extract<MidiEvent, { type: 'noteOn' }>>();
    const entry = entries.get(start)!;
    for (const [key, event] of current) {
      if (
        event.type === 'controller' &&
        event.controllerType === 64 &&
        event.value &&
        !entry.settings.has(key)
      )
        emit(start + shift, { ...event, value: 0 });
    }
    for (const event of entry.settings.values()) emit(start + shift, event);
    for (let i = entry.index; i < events.length; i++) {
      const { tick, event } = events[i];
      if (tick > end) break;
      if (event.type === 'endOfTrack') continue;
      // Attacks belong to the new section. Releases at the same tick end the old one.
      if (
        tick === end &&
        event.type !== 'noteOff' &&
        !(event.type === 'controller' && event.value === 0)
      )
        continue;
      if (event.type === 'noteOn') active.set(event.channel * 128 + event.noteNumber, event);
      if (event.type === 'noteOff' && !active.delete(event.channel * 128 + event.noteNumber))
        continue;
      if (
        shift &&
        (event.type === 'trackName' ||
          event.type === 'instrumentName' ||
          event.type === 'copyrightNotice')
      )
        continue;
      emit(tick + shift, event);
    }
    for (const { channel, noteNumber } of active.values())
      emit(end + shift, { type: 'noteOff', channel, noteNumber, velocity: 0, deltaTime: 0 });
  }
  const last = spans.at(-1)!;
  emit(last.end + last.shift, { type: 'endOfTrack', meta: true, deltaTime: 0 });
  return result;
}

// A LilyPond score can mark the repeat on just one staff (e.g. Goldberg).
// Unfold the whole keyboard together, before either model inference or export.
export function lilyPlayback(midi: Uint8Array, files: Record<string, Uint8Array>) {
  const decoder = new TextDecoder();
  const ornamentText = decoder.decode(files['pn-ornaments-0.tsv']);
  const rawAnnotations: RawArpeggioAnnotation[] = JSON.parse(
    decoder.decode(files['annotations.json']) || '[]',
  );
  const dynamicLine = decoder.decode(files['pn-dynamics-0.tsv']);
  const original = {
    midi,
    ornamentText,
    rawAnnotations,
    expressionText: decoder.decode(files['pn-expression-0.tsv']),
  };
  const [length, repeats] = decoder.decode(files['pn-repeats-0.tsv']).trim().split('\t');
  if (!repeats && !dynamicLine) return original;
  const data = parseMidi(midi);
  const whole = (data.header.ticksPerBeat ?? 0) * 4;
  // Some editions already provide a separate, unfolded MIDI score (Mozart K.331).
  const endTick = Math.max(
    ...data.tracks.map((track) => track.reduce((n, e) => n + e.deltaTime, 0)),
  );
  const aligned = (duration: string) =>
    whole > 0 && Math.abs(endTick - Number(duration) * whole) <= 1;
  if (dynamicLine) {
    const [duration, ...rows] = dynamicLine.split('\n');
    if (aligned(duration)) original.expressionText += '\n' + rows.join('\n');
  }
  if (!repeats || !aligned(length)) return original;
  const spans = playbackSpans(repeats, Number(length), whole);
  if (spans.length < 2) return original;
  data.tracks = data.tracks.map((track) => unfoldTrack(track, spans));

  const marks = ornamentText
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => line.split('\t'));
  const directions = original.expressionText
    .split('\n')
    .filter(Boolean)
    .map((row) => row.split('\t'));
  const expressions: string[] = [];
  const ornaments: string[] = [];
  const rolls: RawArpeggioAnnotation[] = [];
  const entries = new Set(spans.map((span) => span.start));
  for (const { start, end, shift } of spans) {
    const inside = (moment: number) =>
      Math.round(moment * whole) >= start && Math.round(moment * whole) < end;
    // The first pass may cross a repeat entry without a MIDI jump. Store
    // its expression state there and restore it before replaying the notes.
    for (const tick of entries)
      if (tick >= start && tick < end)
        expressions.push([(tick + shift) / whole, 0, 0, 'entry', tick].join('\t'));
    for (const [position, ...detail] of directions) {
      const time = Number(position);
      if (inside(time)) expressions.push([time + shift / whole, ...detail].join('\t'));
    }
    for (const mark of marks) {
      if (!inside(Number(mark[0]))) continue;
      const copy = mark.slice();
      // Previous and next attacks are only valid within a continuous passage.
      for (const i of [0, 5, 7]) {
        const moment = Number(mark[i]);
        copy[i] = inside(moment) ? String(moment + shift / whole) : '-';
      }
      ornaments.push(copy.join('\t'));
    }
    for (const roll of rawAnnotations) {
      if (inside(roll.num / roll.den))
        rolls.push({
          bar: roll.bar,
          num: Math.round((roll.num / roll.den) * whole) + shift,
          den: whole,
        });
    }
  }
  return {
    midi: new Uint8Array(writeMidi(data)),
    ornamentText: ornaments.join('\n'),
    expressionText: expressions.join('\n'),
    rawAnnotations: rolls,
  };
}
