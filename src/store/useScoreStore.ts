import { message, errorText, type DisplayText } from '../i18n';
import { create } from 'zustand';
import type { ScorePreset } from '../engine/presets';
import { isDirectScoreFile, parseDirectScoreFile } from '../engine/scoreFormat';
import type { ImportedScoreData } from '../engine/scoreImport';
import { nextPlaybackMode, readPlaybackMode, savePlaybackMode } from '../engine/playbackMode';
import { currentPage, editorHref, editorPageId, editorStartTime, replaceUrl } from '../navigation';
import { trackLocalFileImported, trackPieceOpened } from '../lib/analytics';

import type { KeyChoice } from '../engine/modes';
import type { Transposition } from '../engine/transpose';

export type PlaybackMode = 'sequential' | 'shuffle' | 'repeat-one';
export type StageView = 'score' | 'split' | 'waterfall' | 'grand';

const STAGE_VIEW_KEY = 'opuslin.stageView';
const VALID_STAGE_VIEWS: readonly StageView[] = ['score', 'waterfall', 'grand'];

export function readStageView(): StageView {
  try {
    const saved = localStorage.getItem(STAGE_VIEW_KEY);
    if (saved && (VALID_STAGE_VIEWS as readonly string[]).includes(saved)) {
      return saved as StageView;
    }
  } catch {
    /* Private browsing may disable localStorage. */
  }
  return 'score';
}

export function saveStageView(view: StageView): void {
  try {
    localStorage.setItem(STAGE_VIEW_KEY, view);
  } catch {
    /* Ignore storage quota / privacy errors. */
  }
}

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
      if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error();
      const entry: CachedPreset = isDirectScoreFile(preset.url)
        ? await (async () => {
            const originalFile = new File([await response.blob()], preset.file.split('/').pop()!);
            return { originalFile, parsed: await parseDirectScoreFile(originalFile) };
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
  pipelineBusy: false,
  playOnReady: false,
  playbackMode: readPlaybackMode(),
  stageView: readStageView(),

  setStageView(view) {
    saveStageView(view);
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
    set({ transposition: undefined, requestedShift, openTranspose: false, loading: true, error: '', playOnReady: false, albumPlayback: undefined, ...CLEAR_START });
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
        });
      }
      return true;
    } catch (err) {
      if (request === revision) {
        set({
          loading: false,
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
    } catch {
      if (request === revision)
        set({
          selectedPreset: null, lyCode: '',
          loading: false,
          error: navigator.onLine ? message("曲谱加载失败，请重新选择。") : message("本机尚未缓存这份乐谱，请联网打开一次。"),
        });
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
