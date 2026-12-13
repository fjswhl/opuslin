import { message, errorText, type DisplayText } from '../i18n';
import { create } from 'zustand';
import { getPreset, label, composerName, type ScorePreset } from '../engine/presets';
import {
  isDirectScoreFile,
  parseDirectScoreFile,
  type ImportedScoreData,
} from '../engine/scoreImport';

let revision = 0;
const sources = new Map<string, string>();

// Keep the whole order, including the chosen edition of each track. Skipping
// backwards must work even after the last track or after cancelling autoplay.
export interface AlbumPlayback {
  ids: string[];
  continuous: boolean;
}

interface ScoreState {
  lyCode: string;
  originalFile: File | null;
  selectedPresetId: string;
  selectedPreset: ScorePreset | null;
  importedScore: ImportedScoreData | null;
  loading: boolean;
  error: DisplayText;
  pipelineBusy: boolean;
  playOnReady: boolean;
  albumPlayback?: AlbumPlayback;
  selectPreset: (id: string, play?: boolean, albumPlayback?: AlbumPlayback) => Promise<void>;
  importFile: (file: File) => Promise<boolean>;
}

export const useScoreStore = create<ScoreState>((set) => ({
  lyCode: '',
  originalFile: null,
  selectedPresetId: 'short_etude',
  selectedPreset: null,
  importedScore: null,
  loading: false,
  error: '',
  pipelineBusy: false,
  playOnReady: false,

  async importFile(file) {
    const request = ++revision;
    set({ loading: true, error: '', playOnReady: false, albumPlayback: undefined });
    try {
      if (isDirectScoreFile(file.name)) {
        const parsed = await parseDirectScoreFile(file);
        if (request === revision) {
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

  async selectPreset(id, play = false, albumPlayback) {
    const request = ++revision;
    set({ selectedPresetId: id, originalFile: null, importedScore: null, loading: true, error: '', playOnReady: play, albumPlayback });
    try {
      const preset = await getPreset(id);
      if (request !== revision) return;
      set({selectedPreset:preset});
      let source = sources.get(preset.url);
      if (source === undefined) {
        const response = await fetch(preset.url);
        if (
          !response.ok ||
          response.headers.get('content-type')?.includes('text/html')
        )
          throw new Error();
        if (isDirectScoreFile(preset.url)) {
          const fileName = preset.file.split('/').pop()!;
          const file = new File([await response.blob()], fileName);
          const parsed = await parseDirectScoreFile(file);
          if (request === revision) {
            set({
              originalFile: file,
              importedScore: {
                ...parsed,
                get title() { return label(preset, 'name'); },
                get composer() { return composerName(preset.composer); },
              },
              lyCode: '',
              loading: false,
            });
          }
          return;
        }
        source = await response.text();
        sources.set(preset.url, source);
        if (sources.size > 8) sources.delete(sources.keys().next().value!);
      }
      if (request === revision) set({ lyCode: source, importedScore: null, loading: false });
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
