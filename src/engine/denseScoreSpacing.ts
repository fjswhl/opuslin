import type {
  GraphicalMusicPage,
  Note as ScoreNote,
  VexFlowMeasure,
  VexFlowVoiceEntry,
} from 'opensheetmusicdisplay';
import type Vex from 'vexflow';

type StaveNote = Vex.Flow.StaveNote & {
  getXShift?(): number;
  getModifiers?(): Vex.Flow.Modifier[];
};
type Onset = {
  context: Vex.Flow.TickContext;
  tick: number;
  lines: Map<VexFlowMeasure, number[]>;
  shift: number;
  grace?: boolean;
  instruction?: boolean;
  x: number;
};

// Overfull VexFlow systems subtract space in proportion to duration. In
// tuplets this can even reverse consecutive notes. Keep every simultaneous
// event on a shared horizontal axis before OSMD draws beams and follow points.
function spaceOnsets(column: VexFlowMeasure[]) {
  if (!column[0]?.getVFStave || column.some((m) => !m?.vfVoices || !m.staffEntries)) return;
  const staff = column[0].getVFStave();
  const width = staff.getNoteEndX() - staff.getNoteStartX() - 10;
  if (!(width >= 100)) return;

  // Invisible or playback-only voices still consume time. Only a printed
  // pitched note can request a change in spacing.
  const printed = new Set<Vex.Flow.StemmableNote>();
  const tied = new Map<ScoreNote, StaveNote>();
  for (const measure of column) {
    for (const entry of measure.staffEntries)
      for (const voice of entry.graphicalVoiceEntries) {
        const note = (voice as VexFlowVoiceEntry).vfStaveNote;
        if (!note) continue;
        for (const { sourceNote } of voice.notes) {
          if (sourceNote.isRest() || !sourceNote.isVisible()) continue;
          printed.add(note);
          if (sourceNote.NoteTies?.length) tied.set(sourceNote, note as StaveNote);
        }
      }
  }

  const events = new Map<Vex.Flow.TickContext, Onset>();
  for (const measure of column) {
    for (const voice of Object.values(measure.vfVoices)) {
      let tick = 0;
      for (const item of voice.getTickables()) {
        const note = item as StaveNote;
        const context = note.getTickContext?.();
        const length = note.getTicks().value();
        if (!Number.isFinite(length) || (length > 0 && !context)) return;
        if (context && length > 0) {
          let event = events.get(context);
          if (!event) {
            event = { context, tick, lines: new Map(), shift: 0, x: 0 };
            events.set(context, event);
          }
          // OSMD can attach an in-staff clef to a hidden rhythmic carrier.
          const modifiers = note.getModifiers?.() ?? [];
          if (modifiers.some((m) => m.getCategory() === 'notesubgroup')) event.instruction = true;
          if (printed.has(note) && note.getKeyProps && !note.isRest?.()) {
            const keys = note.getKeyProps();
            if (modifiers.some((m) => m.getCategory() === 'gracenotegroups')) event.grace = true;
            const lines = event.lines.get(measure) ?? [];
            lines.push(...keys.map((key) => key.line));
            event.lines.set(measure, lines);
            event.shift = Math.max(
              event.shift,
              note.getXShift?.() ?? 0,
              keys.some((k) => k.displaced) ? 1.6 : 0,
            );
          }
        }
        tick += length;
      }
    }
  }
  if (events.size < 14) return;

  const ordered = Array.from(events.values()).sort((a, b) => a.tick - b.tick);
  // Separate grace groups have independent lead-ins. Keep their native
  // alignment when more than one beat carries an ornament.
  if (ordered.filter((event) => event.grace).length > 1) return;
  const previous = new Map<VexFlowMeasure, Onset>();
  let crowded = false,
    x = 0,
    shift = 0;
  for (const event of ordered) {
    // Separate successive onsets across the piano. Give each staff extra
    // space for seconds, unisons, displaced heads and leading accidentals.
    x += 6.5 + shift;
    shift = event.shift * 1.2;
    for (const [measure, lines] of event.lines) {
      const last = previous.get(measure);
      if (last) {
        const close = last.lines.get(measure)!.some((a) => lines.some((b) => Math.abs(a - b) < 1));
        const gap = event.context.getX() - last.context.getX();
        if (gap < (close ? 9.5 : 3)) crowded = true;
        const accidental = Math.min(21, event.context.getMetrics().extraLeftPx) * 0.64;
        x = Math.max(x, last.x + last.shift * 1.2 + (close ? 13.5 : 7) + accidental);
      }
      previous.set(measure, event);
    }
    event.x = x;
  }
  if (!crowded) return;

  const left = ordered[0].context.getMetrics().extraLeftPx;
  const last = ordered[ordered.length - 1].context;
  const right = width - (last.getWidth() - last.getMetrics().extraLeftPx - 4);
  const scale = (right - left) / (x - ordered[0].x);
  if (!(scale >= 0.5 && scale <= 2)) return;
  for (const event of ordered) event.context.setX(left + (event.x - ordered[0].x) * scale);

  // Grace notes and clefs lead into a note. Ties start past its head.
  // Reserve only the missing span, including ties to the next system.
  const padding = new Map<Vex.Flow.TickContext, number>();
  for (let i = 1; i < ordered.length; i++) {
    if (!ordered[i].grace && !ordered[i].instruction) continue;
    const end = ordered[i].context;
    const margin = end.getExtraPx();
    const deficit =
      margin.left + margin.extraLeft + 13 - (end.getX() - ordered[i - 1].context.getX());
    if (deficit > 0) padding.set(end, deficit);
  }
  let tail = 0;
  for (const [note, from] of tied) {
    if (!events.has(from.getTickContext?.()) || !from.getTieRightX) continue;
    for (const tie of note.NoteTies) {
      const next = tie.Notes[tie.Notes.indexOf(note) + 1];
      if (!next || tie.Type) continue;
      const to = tied.get(next);
      if (!to) {
        if (from.getTickContext() === last) tail = 6;
        continue;
      }
      const end = to.getTickContext?.();
      if (!events.has(end) || end === from.getTickContext() || !to.getTieLeftX) continue;
      const deficit = 6 + from.getTieRightX() - to.getTieLeftX();
      if (deficit > 0) padding.set(end, Math.max(padding.get(end) ?? 0, deficit));
    }
  }
  if (padding.size || tail) {
    const extra = [...padding.values()].reduce((n, v) => n + v, tail);
    const shrink = 1 - extra / (right - left);
    if (shrink >= 0.85) {
      let inset = 0;
      for (const { context } of ordered) {
        inset += padding.get(context) ?? 0;
        context.setX(left + inset + (context.getX() - left) * shrink);
      }
    }
  }
  return true;
}

// Read the final note positions, including hidden voices and ties, in the
// same order as the follow-score registration. A shifted chord can otherwise
// put the next cursor target behind the preceding one.
function usable(column: VexFlowMeasure[]) {
  const anchors = new Map<number, number>();
  let left = Infinity,
    right = -Infinity;
  for (const measure of column) {
    const box = measure.PositionAndShape;
    left = Math.min(left, box.AbsolutePosition.x + (box.BorderLeft ?? 0));
    right = Math.max(right, box.AbsolutePosition.x + (box.BorderRight ?? 0));
    for (const entry of measure.staffEntries) {
      const time = entry.getAbsoluteTimestamp().RealValue;
      const x = entry.PositionAndShape.AbsolutePosition.x;
      const pitched = entry.graphicalVoiceEntries.some((voice) =>
        voice.notes.some((n) => !n.sourceNote.isRest()),
      );
      if (!Number.isFinite(time) || !Number.isFinite(x)) return false;
      if (pitched || !anchors.has(time)) anchors.set(time, x);
    }
  }
  const xs = [...anchors].sort(([a], [b]) => a - b).map(([, x]) => x);
  return (
    xs.length > 1 &&
    xs.every(
      (x, i) =>
        x >= left &&
        x <= right &&
        (i === 0 || x > xs[i - 1]) &&
        (i + 1 < xs.length ? (x + xs[i + 1]) / 2 : right) - (i ? (x + xs[i - 1]) / 2 : left) >=
          0.25,
    )
  );
}

// Keep the existing second layout pass. Only wrap measure instances on
// single-measure systems. Never replace a prototype or a shared formatter.
export function renderDenseSystems(pages: GraphicalMusicPage[], render: () => void) {
  const saved = new Map<VexFlowMeasure, VexFlowMeasure['format']>();
  const adjusted = new Set<VexFlowMeasure[]>();
  try {
    for (const page of pages)
      for (const system of page.MusicSystems ?? []) {
        if (system.GraphicalMeasures?.length !== 1) continue;
        const column = system.GraphicalMeasures[0] as VexFlowMeasure[];
        if (!column?.some((m) => m?.staffEntries?.length >= 20)) continue;
        const measure = column[0];
        if (!measure?.format || saved.has(measure)) continue;
        const original = measure.format;
        saved.set(measure, original);
        measure.format = function (...args) {
          original.apply(this, args);
          if (spaceOnsets(column)) adjusted.add(column);
        };
      }
    render();
    // If a cross-voice adjustment made an onset unusable, keep normal
    // spacing for that column and lay out the passage once more.
    let retry = false;
    for (const column of adjusted) {
      if (usable(column)) continue;
      column[0].format = saved.get(column[0])!;
      retry = true;
    }
    if (retry) render();
  } finally {
    for (const [measure, original] of saved) measure.format = original;
  }
}
