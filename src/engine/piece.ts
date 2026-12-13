import { Midi } from '@tonejs/midi';
import digests from '../assets/score-playback/index.json';
import signs from '../assets/score-playback/ornaments.json';
import { readLilyOrnaments, type ScoreOrnament } from './ornaments';
import { lilypondEngine } from './instances';
import { importedSheetLoader } from './importedSheet';
import type { ImportedScoreData } from './scoreImport';
import { t } from '../i18n';
import type { WrittenChord } from './harmony';
import type { SimpleNote } from './arpeggio';
import type { TakeRecord } from '../store/useStudioStore';
import { notesToMidiBytes } from './pianoflow';
import { handsFor } from './practice';

const editions = import.meta.glob<string>('../assets/score-playback/*.mid', {
  query: '?url',
  import: 'default',
  eager: true,
});
const inflight = new Map<string, ReturnType<typeof prepare>>();
async function prepare(id: string, source: string, imported: ImportedScoreData | null) {
  if (imported)
    return {
      scoreMidi: imported.midi,
      ornaments: imported.ornaments ?? [],
      loadPages: importedSheetLoader(imported),
      writtenChords: imported.writtenChords ?? [],
    };
  if (!crypto.subtle || id === 'custom') return lilypondEngine.compile(source);
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
  const hash = Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, '0')).join('');
  const bundled = (digests as Record<string, string>)[id] === hash;
  // Only cache catalog scores. A new edition or a compiler change gets a fresh key.
  const key = '/score-playback/v2/' + hash;
  const cache =
    !bundled && 'caches' in window
      ? await caches.open('pianora-score-playback-v1').catch(() => undefined)
      : undefined;
  try {
    const res = bundled
      ? await fetch(editions['../assets/score-playback/' + id + '.mid'])
      : await cache?.match(key);
    if (res?.ok) {
      let scoreMidi: Midi;
      let ornaments: ScoreOrnament[];
      let writtenChords: WrittenChord[] = [];
      if (bundled) {
        scoreMidi = new Midi(await res.arrayBuffer());
        const composer = source.match(/\bcomposer\s*=\s*"([^"]+)"/)?.[1] ?? '';
        ornaments = readLilyOrnaments(scoreMidi, (signs as Record<string, string>)[id] ?? '', composer);
      } else {
        const entry = await res.formData();
        scoreMidi = new Midi(await (entry.get('midi') as Blob).arrayBuffer());
        ornaments = JSON.parse(String(entry.get('ornaments')));
        writtenChords = JSON.parse(String(entry.get('chords')));
        if (!Array.isArray(ornaments) || !Array.isArray(writtenChords)) throw Error('Incomplete cached score');
      }
      if (scoreMidi.duration > 0)
        return { scoreMidi, ornaments, loadPages: lilypondEngine.sheetLoader(source), writtenChords };
    }
  } catch {
    /* Fall back to the source when a browser cache is incomplete. */
  }
  const compiled = await lilypondEngine.compile(source);
  if (cache) {
    // Commit the MIDI and its note-indexed plan together. A bare MIDI cannot
    // distinguish a written trill from a single sustained note.
    const entry = new FormData();
    entry.set('midi', new Blob([new Uint8Array(compiled.midiBytes)]));
    entry.set('chords', JSON.stringify(compiled.writtenChords));
    entry.set('ornaments', JSON.stringify(compiled.ornaments));
    void cache.put(key, new Response(entry)).catch(() => {});
  }
  return compiled;
}

export function preparePiece(id: string, source: string, imported: ImportedScoreData | null) {
  if (imported) return prepare(id, '', imported);
  const key = id + '\n' + source;
  const prior = inflight.get(key);
  if (prior) return prior;
  const job = prepare(id, source, null).finally(() => inflight.delete(key));
  inflight.set(key, job);
  return job;
}

export const gestures = ['渐慢', '更温柔', '突出旋律', '更有活力', '换一种弹法'] as const;
export type Gesture = (typeof gestures)[number];
export function phraseTake(midi: Midi, notes: SimpleNote[], start: number, end: number, gesture: Gesture) {
  const span = Math.max(0.01, end - start);
  // Slow the approach to a sustained final chord, without stretching its release.
  const lastAttack = notes.reduce(
    (last, n) => (n.s >= start && n.s < end ? Math.max(last, n.s) : last),
    start,
  );
  const arrival = end - lastAttack > 1 && lastAttack > start + 0.5 ? lastAttack : end;
  const length = Math.min(Math.max(0.01, arrival - start), 6);
  const begin = arrival - length;
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const velocity = gesture === '更温柔' ? 0.69 : gesture === '更有活力' ? 1.17 : 1;
  const stretch = gesture === '渐慢' ? 0.32 : gesture === '换一种弹法' ? 0.07 + (seed % 8) * 0.012 : 0;
  function warp(t: number) {
    if (t <= begin) return t;
    const dt = Math.min(t, arrival) - begin;
    return t + (stretch * dt * dt) / length;
  }
  const hands = gesture === '突出旋律' ? handsFor(midi, notes).hand : null;
  const result = notes.map((n) => {
    const at = warp(n.s);
    const gain =
      n.s < start - 0.001 || n.s >= end
        ? 1
        : hands
          ? hands.get(n) === 'right'
            ? 1.18
            : 0.68
          : gesture === '换一种弹法'
            ? 1 + 0.18 * Math.sin((seed % 11) + (Math.PI * 2 * (n.s - start)) / span)
            : velocity;
    return {
      ...n,
      scoreTime: n.scoreTime ?? n.s,
      s: at,
      d: Math.max(0.01, warp(n.s + n.d) - at),
      v: Math.max(1, Math.min(127, Math.round(n.v * gain))),
    };
  });
  const duration = result.reduce((d, n) => Math.max(d, n.s + n.d), 0);
  const take: TakeRecord = {
    id: crypto.randomUUID(),
    model: 'midi',
    label: () => t(gesture),
    subtitle: '',
    seed,
    rawNotes: result,
    rawDuration: duration,
    restoredNotes: result,
    restoredDuration: duration,
    arpeggios: [],
    finalMidi: new Uint8Array(notesToMidiBytes(result, 'Pianora', [], midi.header)),
  };
  return { take, end: warp(end) };
}
