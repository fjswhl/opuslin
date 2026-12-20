import { message, errorText, type DisplayText } from '../i18n';
import { create } from 'zustand';
import { getPreset, label, composerName, type ScorePreset } from '../engine/presets';
import { isDirectScoreFile, parseDirectScoreFile } from '../engine/scoreFormat';
import type { ImportedScoreData } from '../engine/scoreImport';
import { nextPlaybackMode, readPlaybackMode, savePlaybackMode } from '../engine/playlist';
import { currentPage, editorHref, editorPageId, editorStartTime, replaceUrl } from '../navigation';
import { trackLocalFileImported, trackPieceOpened } from '../lib/analytics';

import type { KeyChoice } from '../engine/modes';
import type { Transposition } from '../engine/transpose';

export type PlaybackMode = 'sequential' | 'shuffle' | 'repeat-one';

export interface QueueTrack {
  id: string;
  title: string;
  subtitle?: string;
}

let revision = 0;
const sources = new Map<string, string>();

// Reading a catalogue score must not replace the editor's current take or queue.
export async function loadPresetSource(preset: ScorePreset, signal?: AbortSignal) {
  let source = sources.get(preset.url);
  if (source === undefined) {
    const response = await fetch(preset.url, { signal });
    if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error();
    if (isDirectScoreFile(preset.url)) {
      const file = new File([await response.blob()], preset.file.split('/').pop()!);
      const parsed = await parseDirectScoreFile(file);
      return {
        originalFile: file,
        importedScore: {
          ...parsed,
          get title() { return label(preset, 'name'); },
          get composer() { return composerName(preset.composer); },
        },
        lyCode: '',
      };
    }
    source = await response.text();
    sources.set(preset.url, source);
    if (sources.size > 8) sources.delete(sources.keys().next().value!);
  }
  return { lyCode: source, importedScore: null, originalFile: null };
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
  startAtPlaybackTime?: number;
  albumPlayback?: AlbumPlayback;
  playbackMode: PlaybackMode;
  setPlaybackMode: (mode: PlaybackMode) => void;
  cyclePlaybackMode: () => PlaybackMode;
  selectPreset: (
    id: string,
    play?: boolean,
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
    set({ transposition: undefined, requestedShift, openTranspose: false, loading: true, error: '', playOnReady: false, albumPlayback: undefined, startAtScoreTime: undefined, startAtPlaybackTime: undefined });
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

  async selectPreset(id, play = false, albumPlayback, startAtScoreTime, requestedShift, startAtPlaybackTime) {
    const request = ++revision;
    if (albumPlayback?.mode) savePlaybackMode(albumPlayback.mode);
    if (currentPage() === 'editor') replaceUrl(editorHref(id));
    set((state) => ({
      transposition: undefined,
      requestedShift,
      openTranspose: false,
      selectedPresetId: id,
      originalFile: null,
      importedScore: null,
      loading: true,
      error: '',
      playOnReady: play,
      albumPlayback,
      startAtScoreTime,
      startAtPlaybackTime,
      playbackMode: albumPlayback?.mode ?? state.playbackMode,
    }));
    try {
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
