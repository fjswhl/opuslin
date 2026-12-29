import type { Midi } from '@tonejs/midi';
import { restoreArpeggios, type RawArpeggioAnnotation, type SimpleNote } from '../arpeggio';
import { playOrnaments, type ScoreOrnament } from '../ornaments';
import { holdWrittenNotes } from './holds';
import { retimeNotes, timeChange, interpret, type Interpretation } from './interpretation';
import { withSustain } from './playback';
import type { Performance } from './types';

export const defaultArpeggioMs = 240;

export function restorePerformance(
  score: Midi,
  principals: SimpleNote[],
  annotations: RawArpeggioAnnotation[],
  sweep: number,
  ornaments: ScoreOrnament[],
  seed: number,
  flourish = 0,
  nativeArpeggios = false,
  styleId = 0,
  ornamentContext?: Performance['ornamentContext'],
  microGesturePreds?: Performance['microGesturePreds'],
) {
  const indexed = ornaments.length
    ? principals.map((n, scoreIndex) => ({ ...n, scoreIndex }))
    : principals;
  // OpuslinRubato v5/v6 synthesizes cross-hand neural arpeggio rolls natively inside the Flow model;
  // keep its organic rolls unless the user explicitly overrides the arpeggio sweep slider.
  const fixed =
    nativeArpeggios && sweep === defaultArpeggioMs
      ? {
          notes: indexed,
          arpeggios: [],
          duration: indexed.reduce((end, n) => Math.max(end, n.s + n.d), 0),
        }
      : restoreArpeggios(score, indexed, annotations, sweep);
  if (!ornaments.length) return fixed;
  const notes = playOrnaments(
    fixed.notes,
    ornaments,
    seed,
    flourish,
    undefined,
    styleId,
    ornamentContext,
    microGesturePreds,
  );
  return {
    notes,
    arpeggios: fixed.arpeggios,
    duration: notes.reduce((end, n) => Math.max(end, n.s + n.d), 0),
  };
}

// Initial rendering and live edits share the same path, including pedal CCs
// for MIDI downloads and note tails for the synthesizer.
export function renderPerformance(
  original: Performance,
  seed: number,
  score: Midi,
  annotations: RawArpeggioAnnotation[],
  sweep: number,
  ornaments: ScoreOrnament[],
  style?: Interpretation,
) {
  const virtuoso = style && { original, style };
  const { notes: predicted, pedals: strokes } = virtuoso ? interpret(virtuoso, score) : original;
  const principals = holdWrittenNotes(score, predicted);
  const flourish = (style?.ornaments ?? 0) / 100;
  const styleId = original.styleId ?? 0;
  const ornamentContext = original.ornamentContext;
  const microGesturePreds = original.microGesturePreds;
  const warp = timeChange(original.tempo, style);
  const nativeOnly = Boolean(original.nativeArpeggios) && sweep === defaultArpeggioMs;
  let notes: SimpleNote[];
  let fixed: ReturnType<typeof restorePerformance>;
  let restored: SimpleNote[];
  if (nativeOnly) {
    fixed = restorePerformance(
      score,
      principals,
      annotations,
      sweep,
      ornaments,
      seed,
      flourish,
      true,
      styleId,
      ornamentContext,
      microGesturePreds,
    );
    restored = retimeNotes(fixed.notes, warp);
    notes = restored;
  } else {
    notes = retimeNotes(
      playOrnaments(
        principals,
        ornaments,
        seed,
        flourish,
        undefined,
        styleId,
        ornamentContext,
        microGesturePreds,
      ),
      warp,
    );
    fixed = restorePerformance(
      score,
      principals,
      annotations,
      sweep,
      ornaments,
      seed,
      flourish,
      false,
      styleId,
      ornamentContext,
      microGesturePreds,
    );
    restored = retimeNotes(fixed.notes, warp);
  }
  const pedals = warp ? strokes.map((cc) => ({ ...cc, time: warp(cc.time) })) : strokes;
  const arpeggios = !warp
    ? fixed.arpeggios
    : fixed.arpeggios.map((roll) => {
        const time = warp(roll.time_sec);
        const span = (ms: number) => (warp(roll.time_sec + ms / 1000) - time) * 1000;
        return {
          ...roll,
          time_sec: time,
          before_ms: span(roll.before_ms),
          after_ms: span(roll.after_ms),
        };
      });
  const restoredNotes = withSustain(restored, pedals, !!virtuoso);
  const rawNotes = nativeOnly
    ? restoredNotes
    : withSustain(notes, pedals, !!virtuoso).sort((a, b) => a.s - b.s || a.p - b.p);
  const duration = (list: SimpleNote[]) => list.reduce((t, n) => Math.max(t, n.s + n.d), 0);
  const restoredDuration = duration(restoredNotes);
  return {
    virtuoso,
    rawNotes,
    restoredNotes,
    arpeggios,
    rawDuration: nativeOnly ? restoredDuration : duration(rawNotes),
    restoredDuration,
    principalNotes: ornaments.length ? principals : undefined,
    midi: { raw: notes, restored, pedals },
  };
}
