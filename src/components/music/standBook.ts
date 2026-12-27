import {
  atTime,
  barOccurrence,
  followTimeline,
  readFollowScore,
  type FollowScore,
} from '../../engine/followScore';
import { pianoPlayer } from '../../engine/instances';
import { preparePiece } from '../../engine/piece';
import { composerName, getPreset, label } from '../../engine/presets';
import { display, t } from '../../i18n';
import type { StandMode } from '../../navigation';
import { albums, useRecords } from '../../store/recordPlayer';
import { loadPresetSource } from '../../store/useScoreStore';
import { useStudioStore } from '../../store/useStudioStore';

export type StandRequest = { mode: StandMode; id: string };
type Timeline = ReturnType<typeof followTimeline>;
type Measure = FollowScore['measures'][number];
export const positionKey = (id: string) => 'opuslin.stand.measure.' + id;

async function openSource({ id, mode }: StandRequest, direct: boolean, signal: AbortSignal) {
  const album = albums.find((a) => a.score === id);
  if (mode === 'record' && album) {
    const index = albums.indexOf(album);
    const { loadRecording } = await import('../records/RecordSheet');
    const recording = await loadRecording(index, signal);
    return {
      ...recording,
      title: t(album.title),
      credit: album.artist + ' · ' + album.opus,
      at: direct ? undefined : recording.time(),
      play(time: number) {
        useRecords.setState({ index });
        recording.seek(time);
        useRecords.getState().play(index);
      },
    };
  }
  if (mode === 'track' && !direct) {
    const studio = useStudioStore.getState();
    const take = studio.takes.find((item) => item.id === studio.activeTakeId);
    if (!studio.loadSheetPages || !studio.scoreMidi || !take || (studio.pieceId ?? '') !== id)
      throw Error('No active edition');
    const track = studio.getActiveTrackData();
    return {
      title: display(studio.performanceTitle),
      credit: album ? album.artist + ' · ' + album.opus : t('演奏室'),
      midi: studio.scoreMidi,
      notes: studio.activeTrack === 'score' ? [] : (take.scoreClock ?? track.notes),
      duration: track.duration,
      loadPages: studio.loadSheetPages,
      at: pianoPlayer.getCurrentTime(),
      play: studio.playFrom,
    };
  }
  if (!id) throw Error('No public score');
  const preset = await getPreset(id, signal);
  signal.throwIfAborted();
  const { lyCode, importedScore } = await loadPresetSource(preset, signal);
  signal.throwIfAborted();
  const piece = await preparePiece(id, lyCode.trim(), importedScore, preset.url);
  return {
    title: album
      ? t(album.title)
      : label(preset, 'displayName') || preset.title || label(preset, 'name'),
    credit: album ? album.artist + ' · ' + album.opus : composerName(preset.composer),
    midi: piece.scoreMidi,
    notes: [],
    duration: piece.scoreMidi.duration,
    loadPages: piece.loadPages,
    at: undefined,
    play: undefined,
  };
}

// Anchor by printed measure, not by page. The same measure may move between
// systems as the screen changes, or occur twice in the performed timeline.
export async function openBook(
  request: StandRequest,
  direct: boolean,
  compact: boolean,
  signal: AbortSignal,
) {
  const source = await openSource(request, direct, signal);
  signal.throwIfAborted();
  const pages = await source.loadPages(compact);
  signal.throwIfAborted();
  const score = readFollowScore(pages);
  if (!score.rows.length || !score.measures.length) throw Error('No readable systems');
  const timeline = followTimeline(score, source.midi, source.notes, source.duration, false);
  const pivot = Math.max(0, atTime(timeline, source.at ?? 0));
  const occurrences = new Map<Measure, number[]>();
  timeline.forEach(({ bar }, i) => {
    const indexes = occurrences.get(bar);
    if (indexes) indexes.push(i);
    else occurrences.set(bar, [i]);
  });
  const times = new Map<Measure, Timeline[number]>();
  for (const [bar, indexes] of occurrences) {
    times.set(bar, timeline[barOccurrence(timeline, indexes, pivot)]);
  }
  const rows = score.rows.map((row, index) => ({
    row,
    index,
    measures: [] as Measure[],
    ratio: (row.bottom - row.top + 1.4) / (row.right - row.left + 4),
  }));
  for (const measure of score.measures) rows[measure.row].measures.push(measure);
  let anchor = timeline[pivot]?.bar.number ?? score.measures[0].number;
  if (source.at === undefined && request.id) {
    try {
      const raw = localStorage.getItem(positionKey(request.id));
      const saved = raw === null ? NaN : Number(raw);
      if (score.measures.some((m) => m.number === saved)) anchor = saved;
    } catch {
      /* Private browsing may disable preferences. */
    }
  }
  return {
    score,
    rows,
    pages,
    anchor,
    times,
    title: source.title,
    credit: source.credit,
    play: source.play,
    midi: source.midi,
    pausedBar: source.at !== undefined && source.at > 0 ? timeline[pivot]?.bar : undefined,
  };
}
export type Book = Awaited<ReturnType<typeof openBook>>;

export function fitBook(
  rows: Book['rows'],
  width: number,
  height: number,
  spread: boolean,
  large: boolean,
) {
  const available = spread ? (width - Math.round(width * 0.04)) / 2 : width;
  const slot = (spread ? height : height / 2) - (height < 280 ? 0 : 26);
  // Keep a constant system count across the book. Taller passages fit locally
  // without forcing unrelated pages to shrink or either half to scroll.
  const nominal = rows.reduce((total, row) => total + row.ratio, 0) / rows.length;
  const limit = large ? 2 : 3;
  let count = Math.max(1, Math.min(limit, Math.round(slot / (available * nominal + 12))));
  if (large && width > height * 1.55) count = 1;
  const groups = [];
  for (let start = 0; start < rows.length; start += count) {
    const lines = rows.slice(start, start + count);
    const ratio = lines.reduce((sum, line) => sum + line.ratio, 0);
    const lineWidth = Math.max(1, Math.min(available, (slot - 8 * count) / ratio));
    const first = lines[0].measures[0]?.number ?? start + 1;
    const last = lines.at(-1)?.measures.at(-1)?.number ?? first;
    groups.push({ lines, lineWidth, first, last });
  }
  return { count, groups };
}
