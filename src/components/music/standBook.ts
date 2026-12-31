import type { Midi } from '@tonejs/midi';
import type { RawArpeggioAnnotation, SimpleNote } from '../../engine/arpeggio';
import { atTime, barOccurrence, followTimeline, readFollowScore, type FollowScore } from '../../engine/followScore';
import { pianoPlayer } from '../../engine/instances';
import { hasAudioCache } from '../../engine/audioCache';
import { playOrnaments, type ScoreOrnament } from '../../engine/ornaments';
import { preparePiece } from '../../engine/piece';
import { unlockPlayback } from '../../engine/playbackContext';
import { composerName, getPreset, label } from '../../engine/presets';
import type { StandLayoutSnapshot } from '../../engine/scoreFollow/types';
import { display, t } from '../../i18n';
import type { StandMode } from '../../navigation';
import { buildFeaturedPicksQueue, getPlaybackTime, usePlaybackStore } from '../../store/playbackStore';
import { albums, recordAudio, useRecords } from '../../store/recordPlayer';
import { scoreIdentity } from '../../store/scoreKeys';
import { loadPresetSource, useScoreStore } from '../../store/useScoreStore';
import { useStudioStore } from '../../store/useStudioStore';
import { fetchEarlySheet } from './earlySheet';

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

export interface StandPlaybackSnapshot {
  playing: boolean;
  loading: boolean;
  time: number;
  duration: number;
  error?: string;
}

export interface StandPlaybackController {
  getSnapshot(): StandPlaybackSnapshot;
  getCurrentTime(): number;
  play(fromSec?: number): Promise<void> | void;
  pause(): void;
  toggle(): Promise<void> | void;
  seek(timeSec: number): void;
  subscribe(listener: () => void): () => void;
  dispose(): void;
}

export type PlaybackPageAction =
  | { action: 'none' }
  | { action: 'turn_next' }
  | { action: 'jump'; bar: number; preview: boolean };

export function midiToSimpleNotes(
  midi: Midi,
  ornaments: ScoreOrnament[] = [],
): { notes: SimpleNote[]; duration: number } {
  const base: SimpleNote[] = midi.tracks
    .flatMap((track) =>
      track.notes.map((n): SimpleNote => ({
        p: n.midi,
        s: n.time,
        d: n.duration,
        v: Math.round(n.velocity * 127),
        scoreTime: n.time,
      })),
    )
    .sort((a, b) => a.s - b.s || a.p - b.p);
  const notes = ornaments.length ? playOrnaments(base, ornaments) : base;
  const duration = notes.reduce((end, n) => Math.max(end, n.s + n.d), midi.duration);
  return { notes, duration };
}

export function createRecordPlaybackController(
  index: number,
  recording: {
    duration: number;
    time: () => number;
    seek: (time: number) => void;
    play?: (fromSec?: number) => void;
  },
): StandPlaybackController {
  const isThisRecord = () => {
    const s = useRecords.getState();
    return s.index === index && !s.studio;
  };
  const getCurrentTime = () => (isThisRecord() ? recording.time() : 0);
  const getSnapshot = (): StandPlaybackSnapshot => {
    const s = useRecords.getState();
    const active = s.index === index && !s.studio;
    return {
      playing: active && s.playing,
      loading: active && s.waiting,
      time: active ? recording.time() : 0,
      duration: recording.duration,
      error: active && s.failed ? t('这首曲子未能播放，请重试。') : undefined,
    };
  };
  return {
    getSnapshot,
    getCurrentTime,
    play(fromSec?: number) {
      if (recording.play) {
        recording.play(fromSec);
        return;
      }
      if (fromSec !== undefined) {
        useRecords.setState({ index });
        recording.seek(fromSec);
      }
      useRecords.getState().play(index);
    },
    pause() {
      const s = useRecords.getState();
      if (s.index === index && s.playing) s.pause();
    },
    toggle() {
      if (getSnapshot().playing) this.pause();
      else this.play();
    },
    seek(timeSec: number) {
      useRecords.setState({ index });
      recording.seek(timeSec);
    },
    subscribe(listener: () => void) {
      const unsubStore = useRecords.subscribe((state, prev) => {
        if (
          state.index !== prev.index ||
          state.playing !== prev.playing ||
          state.waiting !== prev.waiting ||
          state.failed !== prev.failed ||
          state.studio !== prev.studio
        ) {
          listener();
        }
      });
      const audio = recordAudio();
      const events = ['play', 'playing', 'pause', 'seeked', 'ended', 'loadedmetadata'] as const;
      if (audio) {
        for (const ev of events) audio.addEventListener(ev, listener);
      }
      return () => {
        unsubStore();
        if (audio) {
          for (const ev of events) audio.removeEventListener(ev, listener);
        }
      };
    },
    dispose() {
      // Keep active recording playback running for clean handoff back to Listening / RecordBar.
    },
  };
}

export function createTrackPlaybackController(duration: number): StandPlaybackController {
  const getSnapshot = (): StandPlaybackSnapshot => {
    const st = useStudioStore.getState();
    return {
      playing: st.isPlaying,
      loading: st.pianoLoading,
      time: pianoPlayer.getCurrentTime(),
      duration,
      error: st.pianoError ? display(st.pianoError) : undefined,
    };
  };
  return {
    getSnapshot,
    getCurrentTime: () => pianoPlayer.getCurrentTime(),
    async play(fromSec?: number) {
      unlockPlayback();
      const st = useStudioStore.getState();
      if (!pianoPlayer.ready) {
        await st.switchTimbre(st.activeTimbreId, false);
        if (!pianoPlayer.ready) return;
      }
      const cur = useStudioStore.getState();
      if (fromSec !== undefined) cur.playFrom(fromSec);
      else if (!cur.isPlaying) cur.togglePlay();
    },
    pause() {
      const st = useStudioStore.getState();
      if (st.isPlaying || pianoPlayer.isPlaying) st.togglePlay();
    },
    async toggle() {
      if (useStudioStore.getState().isPlaying) this.pause();
      else await this.play();
    },
    seek(timeSec: number) {
      useStudioStore.getState().seekTo(timeSec);
    },
    subscribe(listener: () => void) {
      const unsubStore = useStudioStore.subscribe((state, prev) => {
        if (
          state.isPlaying !== prev.isPlaying ||
          state.pianoLoading !== prev.pianoLoading ||
          state.pianoReady !== prev.pianoReady ||
          state.pianoError !== prev.pianoError
        ) {
          listener();
        }
      });
      const unsubClock = pianoPlayer.subscribeClock(listener);
      return () => {
        unsubStore();
        unsubClock();
      };
    },
    dispose() {
      // Keep active studio/editor playback running for clean handoff back to Studio / Editor.
    },
  };
}

export function createScorePlaybackController(
  midi: Midi,
  ornaments: ScoreOrnament[] = [],
): StandPlaybackController {
  let playing = false;
  let loading = false;
  let error: string | undefined;
  let offsetSec = 0;
  let disposed = false;
  let ownedPlayback = false;
  let playToken = 0;
  let cachedTrack: { notes: SimpleNote[]; duration: number } | null = null;
  const listeners = new Set<() => void>();

  const notify = () => {
    for (const listener of listeners) {
      try {
        listener();
      } catch { /* ignore subscriber errors */ }
    }
  };

  const getTrack = () => {
    if (!cachedTrack) cachedTrack = midiToSimpleNotes(midi, ornaments);
    return cachedTrack;
  };

  const getDuration = () => cachedTrack?.duration ?? midi.duration;

  const getCurrentTime = () => (ownedPlayback && playing ? pianoPlayer.getCurrentTime() : offsetSec);

  const getSnapshot = (): StandPlaybackSnapshot => ({
    playing,
    loading,
    time: getCurrentTime(),
    duration: getDuration(),
    error,
  });

  const controller: StandPlaybackController = {
    getSnapshot,
    getCurrentTime,
    async play(fromSec?: number) {
      if (disposed) return;
      unlockPlayback();
      const token = ++playToken;
      if (fromSec !== undefined) {
        offsetSec = Math.max(0, Math.min(fromSec, getDuration()));
      }
      error = undefined;
      if (useRecords.getState().playing) useRecords.getState().pause();
      if (usePlaybackStore.getState().playing) usePlaybackStore.getState().pause();

      if (!pianoPlayer.ready) {
        loading = true;
        playing = false;
        notify();
        const studio = useStudioStore.getState();
        await studio.switchTimbre(studio.activeTimbreId, false);
        if (disposed || token !== playToken) {
          loading = false;
          notify();
          return;
        }
        if (!pianoPlayer.ready) {
          loading = false;
          const err = useStudioStore.getState().pianoError;
          error = err ? display(err) : t('这首曲子未能播放，请重试。');
          notify();
          return;
        }
      }

      const track = getTrack();
      if (!track.notes.length) {
        loading = false;
        playing = false;
        notify();
        return;
      }

      loading = false;
      ownedPlayback = true;
      playing = true;
      pianoPlayer.setTrack(track.notes, track.duration);
      notify();
      await pianoPlayer.play(
        offsetSec,
        () => {
          if (!disposed && token === playToken) {
            playing = false;
            offsetSec = 0;
            notify();
          }
        },
        () => !disposed && token === playToken,
      );
    },
    pause() {
      playToken++;
      loading = false;
      if (ownedPlayback && pianoPlayer.isPlaying) {
        offsetSec = pianoPlayer.getCurrentTime();
        pianoPlayer.pause();
      }
      playing = false;
      notify();
    },
    async toggle() {
      if (playing || loading) controller.pause();
      else await controller.play();
    },
    seek(timeSec: number) {
      offsetSec = Math.max(0, Math.min(timeSec, getDuration()));
      if (ownedPlayback) pianoPlayer.seek(offsetSec);
      notify();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      disposed = true;
      playToken++;
      loading = false;
      playing = false;
      if (ownedPlayback) {
        ownedPlayback = false;
        pianoPlayer.stop(false);
        const st = useStudioStore.getState();
        if (st.takes.length > 0) {
          const tr = st.getActiveTrackData();
          if (tr.notes.length) pianoPlayer.setTrack(tr.notes, tr.duration, tr.pedals);
        }
      }
      listeners.clear();
    },
  };

  return controller;
}

/**
 * Pure page-turn decision for inline playback in Music Stand.
 * Supports both half-page pre-turning (flips the finished half before reaching the end
 * of the visible spread) and full-page spread turning, plus jumps on repeats or mid-piece entry.
 */
export function resolvePlaybackPageAction(
  layout: Pick<StandLayoutSnapshot, 'systemsPerGroup' | 'groupCount' | 'half' | 'first' | 'second' | 'base' | 'preview'>,
  timeline: ReadonlyArray<{ bar: { number: number; row: number }; start: number; end: number; pass: number }>,
  timelineIndex: number,
  currentSec: number,
  preTurnLeadSec = 2.2,
): PlaybackPageAction {
  if (layout.groupCount <= 0 || timelineIndex < 0 || timelineIndex >= timeline.length) {
    return { action: 'none' };
  }
  const entry = timeline[timelineIndex];
  const systemsPerGroup = Math.max(1, layout.systemsPerGroup);
  const activeGroup = Math.max(0, Math.min(layout.groupCount - 1, Math.floor(entry.bar.row / systemsPerGroup)));

  const onFirst = activeGroup === layout.first;
  const onSecond = activeGroup === layout.second;

  if (!onFirst && !onSecond) {
    const nextGroupAfterSpread = layout.preview ? layout.first + 1 : layout.second + 1;
    if (activeGroup === nextGroupAfterSpread && activeGroup < layout.groupCount) {
      return { action: 'turn_next' };
    }
    return { action: 'jump', bar: entry.bar.number, preview: false };
  }

  if (!layout.half) return { action: 'none' };

  // In half-page mode, pre-turn the already-finished half before playback reaches the end
  // of the currently trailing visible half.
  const trailingGroup = layout.preview ? layout.first : layout.second;
  const nextUnshownGroup = layout.preview ? layout.base + 3 : layout.base + 2;
  if (activeGroup !== trailingGroup || nextUnshownGroup >= layout.groupCount) {
    return { action: 'none' };
  }

  let lastInGroup = timelineIndex;
  while (lastInGroup + 1 < timeline.length) {
    const next = timeline[lastInGroup + 1];
    if (next.pass !== entry.pass) break;
    const nextGroup = Math.max(0, Math.min(layout.groupCount - 1, Math.floor(next.bar.row / systemsPerGroup)));
    if (nextGroup !== trailingGroup) break;
    lastInGroup++;
  }

  const remainingSec = timeline[lastInGroup].end - currentSec;
  const remainingBars = lastInGroup - timelineIndex;
  if (remainingSec <= preTurnLeadSec || remainingBars === 0) {
    return { action: 'turn_next' };
  }
  return { action: 'none' };
}

async function openSource({ id, mode }: StandRequest, direct: boolean, compact: boolean, signal: AbortSignal) {
  const album = albums.find(a => a.score === id);
  const pb = usePlaybackStore.getState();
  const useCachedSync = (mode === 'record' && Boolean(album)) ||
    (mode === 'track' && !direct && pb.backend === 'cache' && pb.activePiece?.scoreId === id && hasAudioCache(id));
  if (useCachedSync && album) {
    const earlyPagesPromise = fetchEarlySheet(album.score, undefined, compact, signal).catch(() => undefined);
    const [{ loadCachedSyncData }, marksMod] = await Promise.all([
      import('../../engine/audioCacheSync'),
      import('../../engine/editionMarks').catch(() => undefined),
    ]);
    const index = albums.indexOf(album);
    const syncData = await loadCachedSyncData(album.score, signal);
    const marks = marksMod?.editionMarks(album.score, syncData.midi, `composer = "${album.artist}"`);
    const playback = createRecordPlaybackController(index, {
      duration: syncData.duration,
      time: () => getPlaybackTime(),
      seek: (time: number) => usePlaybackStore.getState().seek(time),
      play: (fromSec?: number) => {
        const cur = usePlaybackStore.getState();
        cur.playPiece(album.score, {
          queue: cur.queue?.ids.includes(album.score) ? cur.queue : buildFeaturedPicksQueue(),
          startAtPlaybackTime: fromSec,
        });
      },
    });
    return {
      scoreKey: 'catalog:' + album.score,
      midi: syncData.midi,
      notes: syncData.notes,
      duration: syncData.duration,
      loadPages: syncData.loadPages,
      earlyPagesPromise,
      title: t(album.title),
      credit: album.artist + ' · ' + album.opus,
      composer: album.artist as string | undefined,
      ornaments: marks?.ornaments ?? ([] as ScoreOrnament[]),
      rawAnnotations: marks?.rawAnnotations ?? ([] as RawArpeggioAnnotation[]),
      performanceNotes: syncData.notes,
      at: direct ? undefined : getPlaybackTime(),
      play(time: number) {
        playback.play(time);
      },
      playback,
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
    const sourceFile = scoreState.originalFile ?? studio.performanceSource;
    const scoreKey = studio.pieceId
      ? 'catalog:' + studio.pieceId
      : sourceFile
        ? await scoreIdentity(sourceFile).catch(() => '')
        : '';
    const playback = createTrackPlaybackController(track.duration);
    return {
      scoreKey,
      title: display(studio.performanceTitle),
      credit: album ? album.artist + ' · ' + album.opus : t('演奏室'),
      composer,
      ornaments: studio.ornaments,
      rawAnnotations: studio.rawAnnotations,
      midi: studio.scoreMidi,
      notes: studio.activeTrack === 'score' ? [] : take.scoreClock ?? track.notes,
      performanceNotes,
      duration: track.duration, loadPages: studio.loadSheetPages,
      earlyPagesPromise: undefined as Promise<string[] | undefined> | undefined,
      at: pianoPlayer.getCurrentTime(), play: studio.playFrom,
      playback,
    };
  }
  if (!id) throw Error('No public score');
  const preset = await getPreset(id, signal);
  signal.throwIfAborted();
  // Fetch the precompiled / bundled sheet layout in parallel with raw source download & MIDI preparation.
  const earlyPagesPromise = fetchEarlySheet(preset.id, preset.url, compact, signal).catch(() => undefined);
  const { lyCode, importedScore } = await loadPresetSource(preset, signal);
  signal.throwIfAborted();
  const piece = await preparePiece(id, lyCode.trim(), importedScore, preset.url);
  const lyComposer = lyCode.match(/\bcomposer\s*=\s*"([^"]+)"/)?.[1];
  const composer = preset.composer || importedScore?.composer || album?.artist || lyComposer || undefined;
  const playback = createScorePlaybackController(piece.scoreMidi, piece.ornaments);
  return {
    scoreKey: 'catalog:' + id,
    title: album ? t(album.title) : label(preset, 'displayName') || preset.title || label(preset, 'name'),
    credit: album ? album.artist + ' · ' + album.opus : composerName(preset.composer),
    composer,
    ornaments: piece.ornaments,
    rawAnnotations: piece.rawAnnotations,
    midi: piece.scoreMidi,
    notes: [] as SimpleNote[],
    performanceNotes: [] as SimpleNote[],
    duration: piece.scoreMidi.duration,
    loadPages: piece.loadPages,
    earlyPagesPromise,
    at: undefined,
    play(time: number) {
      void playback.play(time);
    },
    playback,
  };
}

// Anchor by printed measure, not by page. The same measure may move between
// systems as the screen changes, or occur twice in the performed timeline.
export async function openBook(request: StandRequest, direct: boolean, compact: boolean, signal: AbortSignal): Promise<Book> {
  const source = await openSource(request, direct, compact, signal);
  signal.throwIfAborted();
  const earlyPages = source.earlyPagesPromise ? await source.earlyPagesPromise : undefined;
  signal.throwIfAborted();
  const pages = earlyPages?.length ? earlyPages : await source.loadPages(compact);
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
    scoreKey: source.scoreKey as string | undefined,
    score, rows, pages, anchor, times, timeline, playback: source.playback,
    title: source.title, credit: source.credit, play: source.play,
    midi: source.midi,
    ornaments: source.ornaments,
    rawAnnotations: source.rawAnnotations,
    composer: source.composer,
    notes: source.performanceNotes,
    pausedBar: source.at !== undefined && source.at > 0 ? timeline[pivot]?.bar : undefined,
  };
}
export type Book = {
  scoreKey?: string;
  score: FollowScore;
  rows: Array<{ row: FollowScore['rows'][number]; index: number; measures: Measure[]; ratio: number }>;
  pages: string[];
  anchor: number;
  times: Map<Measure, Timeline[number]>;
  timeline?: Timeline;
  playback?: StandPlaybackController;
  title: string;
  credit: string;
  play?: (time: number) => void;
  midi: Midi;
  ornaments: ScoreOrnament[];
  rawAnnotations: RawArpeggioAnnotation[];
  composer: string | undefined;
  notes: SimpleNote[];
  pausedBar: Measure | undefined;
};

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
