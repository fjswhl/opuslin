import { message, errorText, type DisplayText } from '../i18n';
import { create } from 'zustand';
import type { ScorePreset } from '../engine/presets';
import { isDirectScoreFile, parseDirectScoreFile } from '../engine/scoreFormat';
import type { ImportedScoreData } from '../engine/scoreImport';
import { nextPlaybackMode, readPlaybackMode, savePlaybackMode } from '../engine/playbackMode';
import { currentPage, editorHref, editorPageId, editorStartTime, replaceUrl } from '../navigation';
import { trackLocalFileImported, trackPieceOpened } from '../lib/analytics';
import {
  classifyError,
  classifyResponseFailure,
  DetailLoadError,
  type DetailErrorKind,
} from '../lib/routeError';

import type { KeyChoice } from '../engine/modes';
import type { Transposition } from '../engine/transpose';

export type PlaybackMode = 'sequential' | 'shuffle' | 'repeat-one';
export type StageView = 'score' | 'split' | 'waterfall' | 'grand';

export interface QueueTrack {
  id: string;
  title: string;
  subtitle?: string;
}

let revision = 0;
type CachedPreset = string | { originalFile: File; parsed: ImportedScoreData };
const sources = new Map<string, CachedPreset>();
const inflightSources = new Map<string, Promise<CachedPreset>>();

function materializePreset(
  preset: ScorePreset,
  entry: CachedPreset,
  helpers: Pick<typeof import('../engine/presets'), 'label' | 'composerName'>,
) {
  if (typeof entry === 'string') return { lyCode: entry, importedScore: null, originalFile: null };
  return {
    originalFile: entry.originalFile,
    importedScore: {
      ...entry.parsed,
      get title() { return helpers.label(preset, 'name'); },
      get composer() { return helpers.composerName(preset.composer); },
    },
    lyCode: '',
  };
}

// Reading a catalogue score must not replace the editor's current take or queue.
export async function loadPresetSource(preset: ScorePreset, signal?: AbortSignal) {
  const helpers = await import('../engine/presets');
  signal?.throwIfAborted();
  const cached = sources.get(preset.url);
  if (cached !== undefined) {
    sources.delete(preset.url);
    sources.set(preset.url, cached);
    return materializePreset(preset, cached, helpers);
  }
  let job = inflightSources.get(preset.url);
  if (!job) {
    job = (async (): Promise<CachedPreset> => {
      const response = await fetch(preset.url);
      const failure = classifyResponseFailure(response, isDirectScoreFile(preset.url) ? 'binary' : 'text');
      if (failure) throw failure;
      const entry: CachedPreset = isDirectScoreFile(preset.url)
        ? await (async () => {
            const originalFile = new File([await response.blob()], preset.file.split('/').pop()!);
            try {
              return { originalFile, parsed: await parseDirectScoreFile(originalFile) };
            } catch (err) {
              if (err instanceof DetailLoadError) throw err;
              throw new DetailLoadError('invalid_payload', 'Invalid score file');
            }
          })()
        : await response.text();
      sources.set(preset.url, entry);
      if (sources.size > 6) sources.delete(sources.keys().next().value!);
      return entry;
    })().finally(() => inflightSources.delete(preset.url));
    inflightSources.set(preset.url, job);
  }
  const entry = await job;
  signal?.throwIfAborted();
  return materializePreset(preset, entry, helpers);
}

// Keep the whole order, including the chosen edition of each track. Skipping
// backwards must work even after the last track or after cancelling autoplay.
export interface AlbumPlayback {
  albumId?: string;
  /** Built-in virtual playlist title (e.g., full-library radio, genre, era, composer). */
  playlistTitle?: string;
  /** Optional link back to the playlist source view. */
  playlistHref?: string;
  /** Optional explicit track entries for virtual playlists outside a single album. */
  tracks?: QueueTrack[];
  ids: string[];
  continuous: boolean;
  /** Optional explicit mode override when launching a queue (e.g. 'shuffle' or 'sequential'). */
  mode?: PlaybackMode;
  /** Shuffled playback order over `ids` so previous/next stays deterministic in shuffle mode. */
  shuffleOrder?: string[];
  /** Return to the opening track once at the end of a complete performance. */
  daCapo?: boolean;
}

export interface PlaybackHandoff {
  play?: boolean;
  albumPlayback?: AlbumPlayback;
  startAtScoreTime?: number;
  startAtMeasure?: number;
  startAtPlaybackTime?: number;
  requestedShift?: KeyChoice;
  openTranspose?: boolean;
}

export const CLEAR_START = {
  startAtScoreTime: undefined,
  startAtMeasure: undefined,
  startAtPlaybackTime: undefined,
} as const;

interface ScoreState {
  transposition?: Transposition;
  requestedShift?: KeyChoice;
  openTranspose?: boolean;
  lyCode: string;
  originalFile: File | null;
  selectedPresetId: string;
  selectedPreset: ScorePreset | null;
  importedScore: ImportedScoreData | null;
  loading: boolean;
  error: DisplayText;
  errorKind: DetailErrorKind | null;
  pipelineBusy: boolean;
  playOnReady: boolean;
  startAtScoreTime?: number;
  startAtMeasure?: number;
  startAtPlaybackTime?: number;
  albumPlayback?: AlbumPlayback;
  playbackMode: PlaybackMode;
  stageView: StageView;
  setStageView: (view: StageView) => void;
  setPlaybackMode: (mode: PlaybackMode) => void;
  cyclePlaybackMode: () => PlaybackMode;
  selectPreset: (
    id: string,
    playOrHandoff?: boolean | PlaybackHandoff,
    albumPlayback?: AlbumPlayback,
    startAtScoreTime?: number,
    requestedShift?: KeyChoice,
    startAtPlaybackTime?: number,
  ) => Promise<void>;
  importFile: (file: File, requestedShift?: KeyChoice) => Promise<boolean>;
}

export const useScoreStore = create<ScoreState>((set, get) => ({
  lyCode: '',
  originalFile: null,
  selectedPresetId: 'short_etude',
  selectedPreset: null,
  importedScore: null,
  loading: false,
  error: '',
  errorKind: null,
  pipelineBusy: false,
  playOnReady: false,
  playbackMode: readPlaybackMode(),
  stageView: 'score',

  setStageView(view) {
    set({ stageView: view });
  },

  setPlaybackMode(mode) {
    savePlaybackMode(mode);
    set({ playbackMode: mode });
  },

  cyclePlaybackMode() {
    const next = nextPlaybackMode(get().playbackMode);
    savePlaybackMode(next);
    set({ playbackMode: next });
    return next;
  },

  async importFile(file, requestedShift) {
    const request = ++revision;
    if (currentPage() === 'editor') replaceUrl('/editor');
    set({ transposition: undefined, requestedShift, openTranspose: false, loading: true, error: '', errorKind: null, playOnReady: false, albumPlayback: undefined, ...CLEAR_START });
    try {
      if (isDirectScoreFile(file.name)) {
        const parsed = await parseDirectScoreFile(file);
        if (request === revision) {
          const ext = file.name.split('.').pop()?.toLowerCase() || 'unknown';
          trackLocalFileImported({ format: ext, bytes: file.size });
          trackPieceOpened({ source: 'local_import', isPublic: false, format: ext });
          set({
            lyCode: '', selectedPreset: null,
            originalFile: file,
            importedScore: parsed,
            selectedPresetId: 'imported',
            loading: false,
            error: '',
            errorKind: null,
          });
        }
        return true;
      }
      const text = await file.text();
      if (request === revision) {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'ly';
        trackLocalFileImported({ format: ext, bytes: file.size });
        trackPieceOpened({ source: 'local_import', isPublic: false, format: ext });
        set({
          originalFile: file,
          selectedPreset: null, lyCode: text,
          importedScore: null,
          selectedPresetId: 'custom',
          loading: false,
          error: '',
          errorKind: null,
        });
      }
      return true;
    } catch (err) {
      if (request === revision) {
        set({
          loading: false,
          errorKind: 'invalid_payload',
          error: errorText(err) || message("无法读取乐谱文件，请确认格式为 .ly / .mid / .musicxml / .mxl"),
        });
      }
      return false;
    }
  },

  async selectPreset(id, playOrHandoff = false, albumPlayback, startAtScoreTime, requestedShift, startAtPlaybackTime) {
    const request = ++revision;
    const h: PlaybackHandoff =
      typeof playOrHandoff === 'object' && playOrHandoff
        ? playOrHandoff
        : { play: playOrHandoff, albumPlayback, startAtScoreTime, requestedShift, startAtPlaybackTime };
    if (h.albumPlayback?.mode) savePlaybackMode(h.albumPlayback.mode);
    if (currentPage() === 'editor') replaceUrl(editorHref(id));
    set((state) => ({
      transposition: undefined,
      requestedShift: h.requestedShift,
      openTranspose: Boolean(h.openTranspose),
      selectedPresetId: id,
      originalFile: null,
      importedScore: null,
      loading: true,
      error: '',
      errorKind: null,
      playOnReady: Boolean(h.play),
      albumPlayback: h.albumPlayback,
      startAtScoreTime: h.startAtScoreTime,
      startAtMeasure: h.startAtMeasure,
      startAtPlaybackTime: h.startAtPlaybackTime,
      playbackMode: h.albumPlayback?.mode ?? state.playbackMode,
    }));
    try {
      const { getPreset } = await import('../engine/presets');
      const preset = await getPreset(id);
      if (request !== revision) return;
      set({selectedPreset:preset});
      const input = await loadPresetSource(preset);
      if (request === revision) set({ ...input, loading: false });
    } catch (err) {
      if (request === revision) {
        const kind = classifyError(err);
        set({
          selectedPreset: null,
          lyCode: '',
          loading: false,
          errorKind: kind,
          error:
            kind === 'not_found'
              ? message('找不到这份乐谱。')
              : kind === 'offline'
                ? message('本机尚未缓存这份乐谱，请联网打开一次。')
                : kind === 'invalid_payload'
                  ? message('这份乐谱数据无效，暂时无法打开。')
                  : message('曲谱加载失败，请重新选择。'),
        });
      }
    }
  },
}));

export function followEditorLink(id = editorPageId(), search = location.search) {
  if (!id) return false;
  const time = editorStartTime(search);
  const state = useScoreStore.getState();
  const same =
    state.selectedPresetId === id &&
    (state.loading ||
      Boolean(state.lyCode) ||
      Boolean(state.importedScore) ||
      state.selectedPreset?.id === id ||
      Boolean(state.error));
  if (!same) {
    void state.selectPreset(id, false, undefined, undefined, undefined, time);
    return true;
  }
  if (time !== undefined) {
    useScoreStore.setState({ startAtPlaybackTime: time });
  }
  const canonical = editorHref(id);
  if (location.pathname + location.search !== canonical) {
    replaceUrl(canonical);
  }
  return true;
}
