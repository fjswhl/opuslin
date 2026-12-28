import type { RawArpeggioAnnotation, SimpleNote } from '../../engine/arpeggio';
import { atTime, barOccurrence, followTimeline, readFollowScore, type FollowScore } from '../../engine/followScore';
import { pianoPlayer } from '../../engine/instances';
import { hasAudioCache } from '../../engine/audioCache';
import type { ScoreOrnament } from '../../engine/ornaments';
import { preparePiece } from '../../engine/piece';
import { composerName, getPreset, label } from '../../engine/presets';
import { display, t } from '../../i18n';
import type { StandMode } from '../../navigation';
import { buildFeaturedPicksQueue, getPlaybackTime, usePlaybackStore } from '../../store/playbackStore';
import { albums } from '../../store/recordPlayer';
import { loadPresetSource, useScoreStore } from '../../store/useScoreStore';
import { useStudioStore } from '../../store/useStudioStore';

export type StandRequest = { mode: StandMode; id: string };
export type StandBookmark = { id: string; bar: number; label: string };
type Timeline = ReturnType<typeof followTimeline>;
type Measure = FollowScore['measures'][number];
export const positionKey = (id: string) => 'opuslin.stand.measure.' + id;
export const bookmarksKey = (id: string) => 'opuslin.stand.bookmarks.' + id;

export function clampMeasureNumber(
  measures: readonly { number: number }[],
  target: number,
): number | undefined {
  if (!measures.length || !Number.isFinite(target)) return undefined;
  let best = measures[0].number;
  let bestDist = Math.abs(best - target);
  for (let i = 1; i < measures.length; i++) {
    const num = measures[i].number;
    if (num === target) return num;
    const dist = Math.abs(num - target);
    if (dist < bestDist || (dist === bestDist && num < best)) {
      best = num;
      bestDist = dist;
    }
  }
  return best;
}

export function loadStandBookmarks(id: string): StandBookmark[] {
  if (!id) return [];
  try {
    const raw = localStorage.getItem(bookmarksKey(id));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: StandBookmark[] = [];
    for (const entry of parsed) {
      if (
        entry &&
        typeof entry === 'object' &&
        typeof (entry as StandBookmark).id === 'string' &&
        typeof (entry as StandBookmark).bar === 'number' &&
        Number.isFinite((entry as StandBookmark).bar) &&
        typeof (entry as StandBookmark).label === 'string'
      ) {
        items.push({
          id: (entry as StandBookmark).id,
          bar: (entry as StandBookmark).bar,
          label: (entry as StandBookmark).label,
        });
      }
    }
    return items.sort((a, b) => a.bar - b.bar);
  } catch {
    return [];
  }
}

export function saveStandBookmarks(id: string, bookmarks: readonly StandBookmark[]): void {
  if (!id) return;
  try {
    localStorage.setItem(bookmarksKey(id), JSON.stringify(bookmarks));
  } catch { /* Private browsing may disable storage. */ }
}

async function openSource({ id, mode }: StandRequest, direct: boolean, signal: AbortSignal) {
  const album = albums.find(a => a.score === id);
  const pb = usePlaybackStore.getState();
  const useCachedSync = (mode === 'record' && Boolean(album)) ||
    (mode === 'track' && !direct && pb.backend === 'cache' && pb.activePiece?.scoreId === id && hasAudioCache(id));
  if (useCachedSync && album) {
    const [{ loadCachedSyncData }, marksMod] = await Promise.all([
      import('../../engine/audioCacheSync'),
      import('../../engine/editionMarks').catch(() => undefined),
    ]);
    const syncData = await loadCachedSyncData(album.score, signal);
    const marks = marksMod?.editionMarks(album.score, syncData.midi, `composer = "${album.artist}"`);
    return {
      midi: syncData.midi,
      notes: syncData.notes,
      duration: syncData.duration,
      loadPages: syncData.loadPages,
      title: t(album.title),
      credit: album.artist + ' · ' + album.opus,
      composer: album.artist as string | undefined,
      ornaments: marks?.ornaments ?? ([] as ScoreOrnament[]),
      rawAnnotations: marks?.rawAnnotations ?? ([] as RawArpeggioAnnotation[]),
      performanceNotes: syncData.notes,
      at: direct ? undefined : getPlaybackTime(),
      play(time: number) {
        usePlaybackStore.getState().playPiece(album.score, {
          queue: pb.queue?.ids.includes(album.score) ? pb.queue : buildFeaturedPicksQueue(),
          startAtPlaybackTime: time,
        });
      },
    };
  }
  if (mode === 'track' && !direct) {
    const studio = useStudioStore.getState();
    const take = studio.takes.find(item => item.id === studio.activeTakeId);
    if (!studio.loadSheetPages || !studio.scoreMidi || !take || (studio.pieceId ?? '') !== id)
      throw Error('No active edition');
    const track = studio.getActiveTrackData();
    const scoreState = useScoreStore.getState();
    const matchedPreset = scoreState.selectedPreset?.id === id ? scoreState.selectedPreset : null;
    const lyComposer = scoreState.lyCode.match(/\bcomposer\s*=\s*"([^"]+)"/)?.[1];
    const composer =
      album?.artist ||
      matchedPreset?.composer ||
      scoreState.importedScore?.composer ||
      lyComposer ||
      undefined;
    const performanceNotes = studio.activeTrack === 'score' ? ([] as SimpleNote[]) : track.notes;
    return {
      title: display(studio.performanceTitle),
      credit: album ? album.artist + ' · ' + album.opus : t('演奏室'),
      composer,
      ornaments: studio.ornaments,
      rawAnnotations: studio.rawAnnotations,
      midi: studio.scoreMidi,
      notes: studio.activeTrack === 'score' ? [] : take.scoreClock ?? track.notes,
      performanceNotes,
      duration: track.duration, loadPages: studio.loadSheetPages,
      at: pianoPlayer.getCurrentTime(), play: studio.playFrom,
    };
  }
  if (!id) throw Error('No public score');
  const preset = await getPreset(id, signal);
  signal.throwIfAborted();
  const { lyCode, importedScore } = await loadPresetSource(preset, signal);
  signal.throwIfAborted();
  const piece = await preparePiece(id, lyCode.trim(), importedScore, preset.url);
  const lyComposer = lyCode.match(/\bcomposer\s*=\s*"([^"]+)"/)?.[1];
  const composer = preset.composer || importedScore?.composer || album?.artist || lyComposer || undefined;
  return {
    title: album ? t(album.title) : label(preset, 'displayName') || preset.title || label(preset, 'name'),
    credit: album ? album.artist + ' · ' + album.opus : composerName(preset.composer),
    composer,
    ornaments: piece.ornaments,
    rawAnnotations: piece.rawAnnotations,
    midi: piece.scoreMidi,
    notes: [] as SimpleNote[],
    performanceNotes: [] as SimpleNote[],
    duration: piece.scoreMidi.duration,
    loadPages: piece.loadPages, at: undefined, play: undefined,
  };
}

// Anchor by printed measure, not by page. The same measure may move between
// systems as the screen changes, or occur twice in the performed timeline.
export async function openBook(request: StandRequest, direct: boolean, compact: boolean, signal: AbortSignal) {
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
    row, index, measures: [] as Measure[], ratio: (row.bottom - row.top + 1.4) / (row.right - row.left + 4),
  }));
  for (const measure of score.measures) rows[measure.row].measures.push(measure);
  let anchor = timeline[pivot]?.bar.number ?? score.measures[0].number;
  if (source.at === undefined && request.id) {
    try {
      const raw = localStorage.getItem(positionKey(request.id));
      const saved = raw === null ? NaN : Number(raw);
      if (score.measures.some(m => m.number === saved)) anchor = saved;
    } catch { /* Private browsing may disable preferences. */ }
  }
  return {
    score, rows, pages, anchor, times, title: source.title, credit: source.credit, play: source.play,
    midi: source.midi,
    ornaments: source.ornaments,
    rawAnnotations: source.rawAnnotations,
    composer: source.composer,
    notes: source.performanceNotes,
    pausedBar: source.at !== undefined && source.at > 0 ? timeline[pivot]?.bar : undefined,
  };
}
export type Book = Awaited<ReturnType<typeof openBook>>;

/**
 * Map within-measure alignment progress (`barProgress` in [0..1] or discrete `cueIndex`)
 * onto the measure's engraved SVG X coordinate, following printed notehead anchors when
 * available so uneven engraving density and leading clef padding stay visually aligned.
 */
export function measureProgressX(
  measure: Measure,
  barProgress: number | undefined,
  cueIndex: number | undefined,
): number | null {
  const barWidth = measure.right - measure.left;
  if (!(barWidth > 0)) return null;
  const anchors = measure.anchors;

  if (typeof barProgress === 'number' && Number.isFinite(barProgress)) {
    const p = Math.max(0, Math.min(1, barProgress));
    const span = measure.end - measure.moment;
    if (anchors && anchors.length > 0 && span > 1e-6) {
      const firstU = Math.max(0, Math.min(1, (anchors[0].moment - measure.moment) / span));
      const firstX = Math.max(measure.left, Math.min(measure.right, anchors[0].x));
      let prevU = 0;
      let prevX = firstU <= 0.025 ? firstX : measure.left;
      if (p <= prevU) return prevX;

      for (let i = 0; i < anchors.length; i++) {
        const u = Math.max(prevU, Math.min(1, (anchors[i].moment - measure.moment) / span));
        const x = Math.max(prevX, Math.min(measure.right, anchors[i].x));
        if (p <= u) {
          const du = u - prevU;
          const frac = du > 1e-6 ? (p - prevU) / du : 1;
          return prevX + (x - prevX) * frac;
        }
        prevU = u;
        prevX = x;
      }
      const endX = Math.max(prevX, measure.right - Math.min(1.2, barWidth * 0.04));
      const du = 1 - prevU;
      const frac = du > 1e-6 ? (p - prevU) / du : 1;
      return prevX + (endX - prevX) * frac;
    }
    const pad = Math.min(1.2, barWidth * 0.04);
    return measure.left + pad + (barWidth - 2 * pad) * p;
  }

  if (typeof cueIndex === 'number' && cueIndex >= 0 && anchors && cueIndex < anchors.length) {
    return Math.max(measure.left, Math.min(measure.right, anchors[cueIndex].x));
  }

  return null;
}

export function fitBook(rows: Book['rows'], width: number, height: number, spread: boolean, large: boolean) {
  const available = spread ? (width - Math.round(width * .04)) / 2 : width;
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
