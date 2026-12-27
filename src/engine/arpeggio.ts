import type { Midi } from '@tonejs/midi';

export interface SimpleNote {
  scoreIndex?: number; // Written attack identity when a rolled chord reorders voices
  scoreTime?: number; // Original onset before expressive timing or arpeggio restoration
  p: number; // MIDI pitch 0..127
  s: number; // start time (seconds)
  d: number; // duration (seconds)
  keyDuration?: number; // Finger contact before a damper pedal extends the sounding duration
  pedalRelease?: number; // Additional damper release, 0 (dry) to 1 (slow)
  unaCorda?: number; // Soft pedal (CC67) depth at strike, 0 (tre corde) to 1 (una corda)
  softRepeat?: boolean; // Double-escapement soft-felt repetition on rapid sustained trills
  v: number; // velocity 1..127
  ch?: number; // Optional MIDI channel 0..15 (9 = GM percussion) for multi-instrument playback
  prog?: number; // Optional GM program 0..127 for multi-instrument playback
  hand?: 'left' | 'right'; // Optional hand classification for per-hand playback filtering
}

export interface RawArpeggioAnnotation {
  bar: number;
  num: number;
  den: number;
}

export interface RestoredArpeggioInfo {
  bar: number;
  time_sec: number;
  note_count: number;
  pitches: number[];
  before_ms: number;
  after_ms: number;
  action: string;
}

function easeCurve(u: number): number {
  return 0.72 * u + 0.28 * Math.pow(u, 1.65);
}

/**
 * Generic Stage 4: restores every \arpeggio moment extracted by the LilyPond Scheme Engraver
 * into a smooth bottom-to-top rolled chord while preserving 100% of the model's dynamics & rubato.
 */
export function restoreArpeggios(
  scoreMidi: Midi,
  perfNotesIn: SimpleNote[],
  rawAnnotations: RawArpeggioAnnotation[],
  baseSweepMs = 240,
): { notes: SimpleNote[]; arpeggios: RestoredArpeggioInfo[]; duration: number } {
  const ppq = scoreMidi.header.ppq || 384;

  // Score notes sorted in the exact order used by SyMuPe tokenizer: (ticks, pitch)
  const scNotes: Array<{ ticks: number; pitch: number }> = [];
  for (const tr of scoreMidi.tracks) {
    for (const n of tr.notes) {
      scNotes.push({ ticks: n.ticks, pitch: n.midi });
    }
  }
  scNotes.sort((a, b) => a.ticks - b.ticks || a.pitch - b.pitch);

  // Clone perfNotes so original performance track stays untouched for A/B comparison
  const perfNotes: SimpleNote[] = perfNotesIn.map((n) => ({ ...n }));
  const aligned = scNotes.length === perfNotes.length;

  // Deduplicate identical whole-note moments across LH & RH voices
  const uniqueMap = new Map<string, { bar: number; num: number; den: number }>();
  for (const a of rawAnnotations) {
    const key = `${a.num}/${a.den}`;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, { bar: a.bar, num: a.num, den: a.den });
    }
  }
  const moments = Array.from(uniqueMap.values()).sort((a, b) => a.num / a.den - b.num / b.den);

  const restoredInfo: RestoredArpeggioInfo[] = [];

  for (const mom of moments) {
    const targetTick = Math.round((ppq * 4.0 * mom.num) / mom.den);
    const tol = Math.max(6, Math.round(ppq * 0.02));
    const idxs: number[] = [];
    for (let i = 0; i < scNotes.length; i++) {
      if (Math.abs(scNotes[i].ticks - targetTick) <= tol) idxs.push(i);
    }
    if (idxs.length < 2 || !aligned) continue;

    const chord = idxs.map((i) => perfNotes[i]);
    const beforeOrd = chord.toSorted((a, b) => a.s - b.s);
    const beforeSpanMs = Math.round((beforeOrd[beforeOrd.length - 1].s - beforeOrd[0].s) * 1000);
    const sortedPitches = [...chord].map((n) => n.p).sort((a, b) => a - b);
    const beforeAsc = beforeOrd.every((n, idx) => n.p === sortedPitches[idx]);

    chord.sort((a, b) => a.p - b.p);
    const k = chord.length;

    // Preserve if AI already rolled smoothly upward >= 280ms (e.g. final chord)
    if (beforeAsc && beforeSpanMs >= 280) {
      restoredInfo.push({
        bar: mom.bar,
        time_sec: Number(beforeOrd[0].s.toFixed(2)),
        note_count: k,
        pitches: chord.map((n) => n.p),
        before_ms: beforeSpanMs,
        after_ms: beforeSpanMs,
        action: 'preserved (AI already rolled upward)',
      });
      continue;
    }

    const sweepSec = (baseSweepMs / 1000) * (0.62 + 0.065 * Math.min(k, 10));
    const preShift = Math.min(0.11, sweepSec * 0.36);

    const origMinStart = Math.min(...chord.map((n) => n.s));
    const origMaxEnd = Math.max(...chord.map((n) => n.s + n.d));
    const rollStart = Math.max(0, origMinStart - preShift);

    for (let j = 0; j < k; j++) {
      const u = j / Math.max(1, k - 1);
      const newStart = rollStart + sweepSec * easeCurve(u);
      const newEnd = Math.max(chord[j].s + chord[j].d, origMaxEnd, newStart + 0.25);
      chord[j].s = Number(newStart.toFixed(4));
      chord[j].d = Number(Math.max(0.03, newEnd - newStart).toFixed(4));
    }

    restoredInfo.push({
      bar: mom.bar,
      time_sec: Number(rollStart.toFixed(2)),
      note_count: k,
      pitches: chord.map((n) => n.p),
      before_ms: beforeSpanMs,
      after_ms: Math.round(sweepSec * 1000),
      action: 'restored bottom-to-top roll',
    });
  }

  // Sort cleanly and prevent same-pitch overlaps
  perfNotes.sort((a, b) => a.s - b.s || a.p - b.p);
  const byPitch = new Map<number, SimpleNote[]>();
  for (const n of perfNotes) {
    let arr = byPitch.get(n.p);
    if (!arr) {
      arr = [];
      byPitch.set(n.p, arr);
    }
    arr.push(n);
  }
  for (const arr of byPitch.values()) {
    for (let i = 0; i < arr.length - 1; i++) {
      const maxEnd = arr[i + 1].s - 0.015;
      if (arr[i].s + arr[i].d > maxEnd) {
        arr[i].d = Number(Math.max(0.03, maxEnd - arr[i].s).toFixed(4));
      }
    }
  }

  const duration = perfNotes.reduce((mx, n) => Math.max(mx, n.s + n.d), 0);
  return { notes: perfNotes, arpeggios: restoredInfo, duration: Number(duration.toFixed(2)) };
}
