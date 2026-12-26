import { create } from 'zustand';
import type { SimpleNote } from '../engine/arpeggio';
import type {
  TranscriberVariant,
  TranscriptionDoneResult,
  TranscriptionTrackMode,
} from '../engine/transcription/client';

export type PreviewTab = 'sheet' | 'roll';
export type ListenSource = 'synth' | 'original' | 'mix';

export interface PreviewNote {
  index: number;
  pitch: number;
  start: number;
  end: number;
  instrument: string;
}

export interface TranscribeSessionItem {
  id: string;
  title: string;
  result: TranscriptionDoneResult;
  trackMode: TranscriptionTrackMode;
  notes: PreviewNote[];
  playableNotes: SimpleNote[];
  durationSec: number;
  isMultiInstrument: boolean;
  originalUrl: string | null;
  sheetPages: string[];
  musicXml: string | null;
}

export const MAX_TRANSCRIBE_SESSIONS = 8;

function safeRevokeObjectUrl(url: string | null | undefined): void {
  if (!url) return;
  if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url);
  }
}

function isUrlReferenced(
  url: string,
  sessions: readonly TranscribeSessionItem[],
  pendingUploadUrl: string | null,
): boolean {
  if (pendingUploadUrl === url) return true;
  return sessions.some((session) => session.originalUrl === url);
}

export interface TranscribeState {
  sessions: TranscribeSessionItem[];
  activeSessionId: string | null;
  listenSource: ListenSource;
  previewTab: PreviewTab;
  pendingUploadUrl: string | null;

  // Transcription settings
  trackMode: TranscriptionTrackMode;
  variant: TranscriberVariant;
  autoOpenStudio: boolean;
  bpmInput: string;
  timeSig: string;
  metronome: boolean;

  // Actions
  setPendingUploadUrl: (url: string | null) => void;
  addSession: (session: TranscribeSessionItem) => void;
  updateSession: (
    id: string,
    updater: (session: TranscribeSessionItem) => TranscribeSessionItem,
  ) => void;
  selectSession: (id: string) => void;
  setListenSource: (source: ListenSource) => void;
  setPreviewTab: (tab: PreviewTab) => void;
  setTrackMode: (mode: TranscriptionTrackMode) => void;
  setVariant: (variant: TranscriberVariant) => void;
  setAutoOpenStudio: (value: boolean) => void;
  setBpmInput: (value: string) => void;
  setTimeSig: (value: string) => void;
  setMetronome: (value: boolean) => void;
  clearSessions: () => void;
  resetStore: () => void;
}

const DEFAULT_SETTINGS = {
  previewTab: 'sheet' as PreviewTab,
  trackMode: 'piano_only' as TranscriptionTrackMode,
  variant: 'piano' as TranscriberVariant,
  autoOpenStudio: false,
  bpmInput: '',
  timeSig: '4/4',
  metronome: false,
};

export const useTranscribeStore = create<TranscribeState>((set, get) => ({
  sessions: [],
  activeSessionId: null,
  listenSource: 'synth',
  pendingUploadUrl: null,
  ...DEFAULT_SETTINGS,

  setPendingUploadUrl: (url) => {
    const prev = get();
    const oldUrl = prev.pendingUploadUrl;
    set({ pendingUploadUrl: url });
    if (oldUrl && oldUrl !== url && !isUrlReferenced(oldUrl, prev.sessions, url)) {
      safeRevokeObjectUrl(oldUrl);
    }
  },

  addSession: (session) => {
    const prev = get();
    const nextSessions = [session, ...prev.sessions.slice(0, MAX_TRANSCRIBE_SESSIONS - 1)];
    const evicted = prev.sessions.slice(MAX_TRANSCRIBE_SESSIONS - 1);
    set({
      sessions: nextSessions,
      activeSessionId: session.id,
      listenSource: 'synth',
    });
    const revoked = new Set<string>();
    for (const item of evicted) {
      const url = item.originalUrl;
      if (!url || revoked.has(url)) continue;
      if (!isUrlReferenced(url, nextSessions, prev.pendingUploadUrl)) {
        revoked.add(url);
        safeRevokeObjectUrl(url);
      }
    }
  },

  updateSession: (id, updater) => {
    set((state) => ({
      sessions: state.sessions.map((item) => (item.id === id ? updater(item) : item)),
    }));
  },

  selectSession: (id) => {
    set({ activeSessionId: id, listenSource: 'synth' });
  },

  setListenSource: (listenSource) => set({ listenSource }),
  setPreviewTab: (previewTab) => set({ previewTab }),

  setTrackMode: (trackMode) => {
    set((state) => ({
      trackMode,
      variant:
        trackMode === 'piano_only'
          ? 'piano'
          : state.variant === 'piano'
            ? 'small'
            : state.variant,
    }));
  },

  setVariant: (variant) => set({ variant }),
  setAutoOpenStudio: (autoOpenStudio) => set({ autoOpenStudio }),
  setBpmInput: (bpmInput) => set({ bpmInput }),
  setTimeSig: (timeSig) => set({ timeSig }),
  setMetronome: (metronome) => set({ metronome }),

  clearSessions: () => {
    const prev = get();
    const urls = new Set<string>();
    for (const session of prev.sessions) {
      if (session.originalUrl) urls.add(session.originalUrl);
    }
    if (prev.pendingUploadUrl) urls.add(prev.pendingUploadUrl);
    set({
      sessions: [],
      activeSessionId: null,
      listenSource: 'synth',
      pendingUploadUrl: null,
    });
    for (const url of urls) {
      safeRevokeObjectUrl(url);
    }
  },

  resetStore: () => {
    get().clearSessions();
    set({ ...DEFAULT_SETTINGS });
  },
}));
