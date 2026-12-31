import { startTransition } from 'react';
import { defaultArpeggioMs, renderPerformance, restorePerformance } from '../engine/performance/render';
import type { SheetLoader } from '../engine/sheetLayout';
import { beatGrid, measureGrid, resolveCountInPlan, staffByMidi } from '../engine/scoreStructure';
import {
  clampMetronomeVolume,
  type CountInBars,
  type MetronomeMode,
} from '../engine/metronome';
import { ornamentAttacks, playOrnaments, type ScoreOrnament } from '../engine/ornaments';
import {
  defaultModel,
  supportsLiveInterpretation,
  takeModelNames,
  type LocalModel,
  type Pedal,
  type Performance,
} from '../engine/performance/types';
import {
  DEFAULT_RUBATO_CFG,
  DEFAULT_RUBATO_STYLE_ID,
  getRubatoStyle,
  type RubatoStyleId,
} from '../engine/performance/rubatoStyles';
import { timeChange, naturalStyle, type Interpretation, type VirtuosoSource } from '../engine/performance/interpretation';
import { listeningSeed } from '../engine/performance/listening';
import { hasNeuralOrnamentRealizer } from '../engine/ornaments';
import { performanceToScoreTime, scoreToPerformanceTime } from '../engine/performanceClock';
import { trackPerformanceGenerated, trackScoreExported } from '../lib/analytics';
import { withSustain } from '../engine/performance/playback';
import { holdsByScore } from '../engine/performance/holds';
import type { WrittenChord } from '../engine/harmony';
import { errorText, LocalizedError, t, message, type DisplayText } from '../i18n';
import { create } from 'zustand';
import { Midi } from '@tonejs/midi';
import {
  type RawArpeggioAnnotation,
  type RestoredArpeggioInfo,
  type SimpleNote,
} from '../engine/arpeggio';
import {
  DEFAULT_TIMBRE,
  DEFAULT_TIMBRE_ID,
  GM_TIMBRE_ID,
  HALL_IR_PRESETS,
  PIANO_PRESETS,
} from '../engine/pianoAudio';
import { unlockPlayback } from '../engine/playbackContext';
import { useScoreStore } from './useScoreStore';
import { lilypondEngine, pianoPlayer } from '../engine/instances';
import { importedSheetLoader } from '../engine/importedSheet';
import { parseDirectScoreFile, isDirectScoreFile } from '../engine/scoreFormat';

import type { SavedNotation } from '../engine/savedNotation';
import { readFollowScore } from '../engine/followScore';
import { finalTakeMidi, notesToMidiBytes, scoreMidiBytes } from '../engine/takeMidi';
import { isPersistableTimbreId, loadAudioPrefs, saveAudioPrefs } from './audioPrefs';
import {
  clampPlaybackRate,
  getSharedPlaybackRate,
  setSharedPlaybackRate,
  subscribePlaybackRate,
} from './playbackRate';

export type TrackKey = 'score' | 'final_restored';
export type StageStatus = 'idle' | 'active' | 'done';

export interface TakeRecord {
  id: string;
  label: DisplayText;
  subtitle: DisplayText;
  seed: number;
  model: keyof typeof takeModelNames;
  rubatoStyleId?: RubatoStyleId;
  rubatoCfgScale?: number;
  scoreClock?: SavedNotation['clock'];
  finalMidi?: Uint8Array<ArrayBuffer>;
  // Direct listening retains the edition for switching and lossless score export.
  scoreBytes?: Uint8Array<ArrayBuffer>;
  ornamentSeed?: number; // Keep the parent take’s ornament character during local edits.
  principalNotes?: SimpleNote[]; // Before chord rolls and ornament realization, for live adjustments
  virtuoso?: VirtuosoSource;
  midi?: { raw: SimpleNote[]; restored: SimpleNote[]; pedals: Pedal[] };
  rawNotes: SimpleNote[];
  rawDuration: number;
  restoredNotes: SimpleNote[];
  restoredDuration: number;
  arpeggios: RestoredArpeggioInfo[];
}

export interface CustomTimbreItem {
  file: File;
  id: string;
  name: string;
}

export interface PianoLoadProgress {
  loaded: number;
  total: number;
  cachedParts?: number;
  fetchedParts?: number;
  totalParts?: number;
}

export function fmtTime(sec: number): string {
  sec = Math.max(0, sec || 0);
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function summarizeNotes(notes: SimpleNote[]): DisplayText {
  if (!notes.length) return message("0 音");
  let sumV = 0;
  let minV = 127;
  let maxV = 0;
  for (const n of notes) {
    sumV += n.v;
    if (n.v < minV) minV = n.v;
    if (n.v > maxV) maxV = n.v;
  }
  return message("均力 {0} ({1}–{2})", Math.round(sumV / notes.length), minV, maxV);
}

function renderTake(...args: Parameters<typeof renderPerformance>) {
  const take = renderPerformance(...args);
  return { ...take, subtitle: summarizeNotes(take.restoredNotes) };
}

let generationController: AbortController | null = null;
let studioPresetRequest = 0;

export type StudioReturnOrigin = 'transcribe' | 'records' | null;

export interface StudioState {
  pieceId?: string;
  returnOrigin: StudioReturnOrigin;
  historyWarning: DisplayText;
  openPerformanceMidi: (
    sourceMidi: Uint8Array<ArrayBuffer> | Midi,
    title: string,
    label: string | null,
    notation?: SavedNotation,
    options?: {
      autoShowSheet?: boolean;
      returnOrigin?: StudioReturnOrigin;
      suppressMissingOriginal?: boolean;
      pieceId?: string;
      musicXmlText?: string;
      artist?: DisplayText;
      album?: DisplayText;
      skipTimbreLoad?: boolean;
      piece?: {
        source: File; ornaments: ScoreOrnament[]; loadPages: SheetLoader;
        writtenChords: WrittenChord[]; midiNotation: boolean; id?: string;
        rawAnnotations: RawArpeggioAnnotation[]; performance?: Performance;
        performanceModel?: LocalModel; rubatoStyleId?: RubatoStyleId; rubatoCfgScale?: number;
        interpretation?: Interpretation;
        cachedSyncNotes?: SimpleNote[];
        cachedSyncDuration?: number;
      };
    },
  ) => void;
  openGeneration: (id: number) => Promise<boolean>;
  openPresetInStudio: (id: string, measureNumber?: number) => Promise<boolean>;
  // Engine status pills
  wasmReady: boolean;
  wasmStatus: DisplayText;
  pianoReady: boolean;
  pianoLoading: boolean;
  pianoStatus: DisplayText;
  pianoError: DisplayText;
  pianoProgress: PianoLoadProgress | null;
  lastWorkingTimbreId: string;
  failedTimbreId: string | null;
  hallError: DisplayText;
  lastWorkingHallId: string;
  failedHallId: string | null;

  // Audio controls
  activeTimbreId: string;
  timbreDesc: DisplayText;
  customTimbres: CustomTimbreItem[];
  activeHallId: string;
  reverbWet: number;
  resonanceAmount: number;
  metronomeEnabled: boolean;
  metronomeMode: MetronomeMode;
  metronomeVolume: number;
  countInBars: CountInBars;
  countingIn: boolean;
  countInBeat: { beatInBar: number; beatsPerBar: number; index: number; total: number } | null;
  playbackRate: number;
  isPlaying: boolean;
  exportingWav: boolean;

  // Score & Pipeline params
  performanceTitle: DisplayText;
  performanceArtist: DisplayText;
  performanceAlbum: DisplayText;
  savedNotation: SavedNotation | null;
  performanceSource: File | null;
  rubatoStyleId: RubatoStyleId;
  rubatoCfgScale: number;
  setRubatoStyleId: (styleId: RubatoStyleId) => void;
  setRubatoCfgScale: (cfgScale: number) => void;
  virtuosoStyle: Interpretation;
  setVirtuosoStyle: (style: Interpretation, live: boolean) => void;
  saveInterpretation: () => Promise<void>;
  cancelGeneration: () => void;
  activeMidi: (track?: TrackKey) => Uint8Array;
  seed: number;
  batchCount: number;
  arpMs: number;

  // Pipeline execution
  busy: boolean;
  streamingReady: boolean;
  progressMsg: DisplayText;
  progressPct: number;
  errorMsg: DisplayText;
  stages: Record<'st1' | 'st2' | 'st3' | 'st4' | 'st5', { status: StageStatus; stat: DisplayText }>;

  // Compiled score & Takes pool
  ornaments: ScoreOrnament[];
  scoreMidi: Midi | null;
  writtenChords: WrittenChord[];
  scoreNotes: SimpleNote[];
  scoreDuration: number;
  rawAnnotations: RawArpeggioAnnotation[];
  midiNotation: boolean;
  autoShowSheet: boolean;
  suppressMissingOriginal: boolean;
  isMultiInstrument: boolean;
  loadSheetPages: SheetLoader | null;
  totalBars: number;
  takes: TakeRecord[];
  activeTakeId: string;
  activeTrack: TrackKey;

  // Actions
  setSeed: (v: number) => void;
  setBatchCount: (v: number) => void;
  setArpMs: (v: number) => void;

  switchTimbre: (presetId: string, userInitiated?: boolean) => Promise<void>;
  retryTimbre: () => Promise<void>;
  importCustomSf2: (file: File) => Promise<void>;
  switchHallIr: (hallId: string) => Promise<void>;
  retryHallIr: () => Promise<void>;
  setReverbWet: (v: number) => void;
  setResonanceAmount: (v: number) => void;
  setMetronomeEnabled: (enabled: boolean) => void;
  setMetronomeMode: (mode: MetronomeMode) => void;
  setMetronomeVolume: (volume: number) => void;
  setCountInBars: (bars: CountInBars) => void;
  cancelCountIn: () => void;
  setPlaybackRate: (rate: number) => void;

  runFullPipeline: () => Promise<void>;
  patchActivePerformance: (performance: Performance, readyNotes?: number) => void;
  selectTake: (id: string, fromSec?: number) => void;
  selectTrack: (track: TrackKey, fromSec?: number) => void;
  getActiveTrackData: () => { notes: SimpleNote[]; duration: number; pedals?: Pedal[] };

  togglePlay: () => void;
  playFrom: (sec: number, opts?: { skipCountIn?: boolean }) => void;
  stopPlayback: () => void;
  seekTo: (sec: number) => void;
  downloadMidi: () => void;
  exportWav: () => Promise<void>;
}

// OpuslinRubato leaves room for attacks ahead of the first beat.
// Skip that padding only on transport start, never a written rest or a resumed phrase.
// Keep the original timeline intact for seeking, saving and MIDI export.
function listeningStart(state: StudioState) {
  const take = state.takes.find(t => t.id === state.activeTakeId);
  if (!take || !supportsLiveInterpretation(take.model) || state.activeTrack === 'score' || state.scoreNotes[0]?.s !== 0) return 0;
  return state.getActiveTrackData().notes[0]?.s ?? 0;
}

export const useStudioStore = create<StudioState>((set, get) => {
  const initialPrefs = loadAudioPrefs();
  const initialTimbre = PIANO_PRESETS.find((p) => p.id === initialPrefs.activeTimbreId) ?? DEFAULT_TIMBRE;
  if (pianoPlayer) {
    pianoPlayer.activeHallId = initialPrefs.activeHallId;
    pianoPlayer.setReverbWet?.(initialPrefs.reverbWet);
    pianoPlayer.setResonanceAmount?.(initialPrefs.resonanceAmount);
    pianoPlayer.setMetronomeSettings?.({
      enabled: initialPrefs.metronomeEnabled,
      mode: initialPrefs.metronomeMode,
      volume: initialPrefs.metronomeVolume,
    });
    pianoPlayer.setPlaybackRate?.(getSharedPlaybackRate());
  }
  let timbreSwitchGen = 0;
  let hallSwitchGen = 0;
  let countInGen = 0;

  const computeActiveBeatGrid = (st: StudioState) => {
    if (!st.scoreMidi) return [];
    const tr = st.getActiveTrackData();
    const take = st.takes.find((t) => t.id === st.activeTakeId);
    const clockNotes =
      st.activeTrack === 'score'
        ? []
        : (take?.scoreClock ?? tr.notes);
    return beatGrid(st.scoreMidi, clockNotes, tr.duration);
  };

  const cancelActiveCountIn = () => {
    countInGen++;
    pianoPlayer.cancelCountIn?.();
    if (get().countingIn || get().countInBeat) {
      set({ countingIn: false, countInBeat: null });
    }
  };

  const startPlaybackAt = (targetSec: number, skipCountIn = false) => {
    const st = get();
    if (!pianoPlayer.ready) return;
    cancelActiveCountIn();
    const beats = computeActiveBeatGrid(st);
    pianoPlayer.setBeatGrid?.(beats);

    if ((st.countInBars === 1 || st.countInBars === 2) && !skipCountIn) {
      const myGen = ++countInGen;
      const fallbackBpm = st.scoreMidi?.header.tempos[0]?.bpm || 120;
      const plan = resolveCountInPlan(beats, targetSec, st.countInBars, fallbackBpm);
      set({
        isPlaying: true,
        countingIn: true,
        countInBeat: { beatInBar: 0, beatsPerBar: plan.beatsPerBar, index: 1, total: plan.totalBeats },
      });
      void pianoPlayer.startCountIn(plan, st.metronomeVolume).then((completed) => {
        if (myGen !== countInGen) return;
        set({ countingIn: false, countInBeat: null });
        if (!completed || !pianoPlayer.ready) {
          set({ isPlaying: false });
          return;
        }
        void pianoPlayer.play(targetSec, () => set({ isPlaying: false }));
      });
      return;
    }

    set({ isPlaying: true, countingIn: false, countInBeat: null });
    void pianoPlayer.play(targetSec, () => set({ isPlaying: false }));
  };

  const neuralOrnamentTakes = new Set<string>();
  const renderTakeWithTracking = (
    takeId: string,
    ...args: Parameters<typeof renderPerformance>
  ) => {
    const usedNeural = hasNeuralOrnamentRealizer();
    const rendered = renderTake(...args);
    if (usedNeural) neuralOrnamentTakes.add(takeId);
    else neuralOrnamentTakes.delete(takeId);
    return rendered;
  };
  const scheduleLazyOrnamentUpgrade = (takeIds: readonly string[]) => {
    const st = get();
    if (!takeIds.length || st.ornaments.length === 0 || hasNeuralOrnamentRealizer()) return;
    const targetIds = new Set(takeIds);
    void import('../engine/performance/ornamentNetV6')
      .then((m) => m.ensureOrnamentNetV6())
      .then((eng) => {
        if (!eng && !hasNeuralOrnamentRealizer()) return;
        const cur = get();
        if (!cur.scoreMidi || cur.ornaments.length === 0) return;
        const upgradedIds = new Set<string>();
        const nextTakes = cur.takes.map((item) => {
          if (
            !targetIds.has(item.id) ||
            neuralOrnamentTakes.has(item.id) ||
            !item.virtuoso ||
            item.finalMidi
          ) {
            return item;
          }
          const rendered = renderTakeWithTracking(
            item.id,
            item.virtuoso.original,
            item.seed,
            cur.scoreMidi!,
            cur.rawAnnotations,
            cur.arpMs,
            cur.ornaments,
            item.virtuoso.style,
          );
          neuralOrnamentTakes.add(item.id);
          upgradedIds.add(item.id);
          return { ...item, ...rendered };
        });
        if (!upgradedIds.size) return;
        set({ takes: nextTakes });
        const activeUpgraded = upgradedIds.has(cur.activeTakeId)
          ? nextTakes.find((item) => item.id === cur.activeTakeId)
          : undefined;
        if (activeUpgraded && cur.activeTrack === 'final_restored') {
          // Update upcoming notes cleanly without triggering a mid-playback audio restart
          pianoPlayer.hotReplaceNotes(
            activeUpgraded.restoredNotes,
            activeUpgraded.restoredDuration,
            undefined,
            pianoPlayer.getCurrentTime() + 0.5,
            activeUpgraded.midi?.pedals,
          );
        }
      })
      .catch(() => {});
  };
  const remember = async (takes: TakeRecord[]) => {
    try {
      const { rememberGeneration } = await import('./generationHistory');
      await rememberGeneration(get(), takes);
      set({ historyWarning: '' });
      window.dispatchEvent(new Event('pianora:history'));
    } catch {
      set({ historyWarning: message("演奏已生成，但浏览器未能保存本次记录。") });
    }
  };

  return {
    historyWarning: '',
    openPerformanceMidi: (input, title, label, notation, options) => {
      const st = get();
      if (st.busy) throw new LocalizedError("请在当前演奏生成结束后试听。");
      const piece = options?.piece;
      const midi = input instanceof Uint8Array ? new Midi(input) : input;
      const isMultiInstrument = !piece?.performance && midi.tracks.some(
        (track) => track.notes.length > 0 && (track.channel === 9 || (track.instrument?.number ?? 0) !== 0),
      );
      const ornaments = piece?.ornaments ?? [];
      const tracks = midi.tracks.map(track => track.notes.map((n): SimpleNote => ({
        p: n.midi, s: n.time, d: n.duration, v: Math.round(n.velocity * 127),
        ...(piece ? {scoreTime:n.time} : {}),
      })));
      // Expand before sustain, leaving the score and its follow cursor intact.
      // Some editions use separate harpsichord tracks for the two staves.
      const rendered = ornaments.length ? midi.clone() : undefined;
      const attacks = rendered
        ? ornamentAttacks(tracks.flat().sort((a,b) => a.s-b.s || a.p-b.p), ornaments)
        : undefined;
      const midiPedals: Pedal[] = [];
      const notes = midi.tracks
        .flatMap((track, index) => {
          const ch = track.channel;
          const prog = ch === 9 ? 0 : (track.instrument?.number ?? 0);
          let strikes = tracks[index];
          if (rendered && attacks && strikes.some(n => attacks.has(n))) {
            strikes = strikes.flatMap(n => attacks.get(n) ?? [n]).sort((a,b) => a.s-b.s);
            const target = rendered.tracks[index];
            target.notes = [];
            for (const n of strikes)
              target.addNote({midi:n.p, time:n.s, duration:n.d, velocity:n.v/127});
          }
          if (isMultiInstrument) strikes = strikes.map(n => ({...n, ch, prog}));
          const pedal =
            ch === 9
              ? []
              : [
                  ...(track.controlChanges[64] ?? []).map((cc) => ({
                    number: 64 as const,
                    time: cc.time,
                    value: Math.round(cc.value * 127),
                  })),
                  ...(track.controlChanges[67] ?? []).map((cc) => ({
                    number: 67 as const,
                    time: cc.time,
                    value: Math.round(cc.value * 127),
                  })),
                ];
          if (!isMultiInstrument && pedal.length) midiPedals.push(...pedal);
          const continuous =
            track.name === takeModelNames.rubato ||
            (piece && !piece.midiNotation);
          return withSustain(strikes, pedal, continuous);
        })
        .sort((a, b) => a.s - b.s);
      midiPedals.sort((a, b) => a.time - b.time);
      const bytes = !rendered && input instanceof Uint8Array ? input : scoreMidiBytes(rendered ?? midi);
      if (!notes.length) throw new LocalizedError("无法打开这份演奏 MIDI。");
      const duration = notes.reduce((end, n) => Math.max(end, n.s + n.d), 0);
      const scoreMidi = notation ? new Midi() : midi;
      if (notation) {
        scoreMidi.fromJSON(notation.score);
        if (Array.isArray(notation.staves)) staffByMidi.set(scoreMidi, new Map(notation.staves));
        // MIDI export rounds note onsets. Map each attack back to the nearest
        // written onset so the keyboard retains the saved score's staff colors.
        const anchors = notation.clock.toSorted((a, b) => a.s - b.s);
        if (anchors.length) {
          let i = 0;
          for (const note of notes) {
            while (i+1 < anchors.length && Math.abs(anchors[i+1].s-note.s) <= Math.abs(anchors[i].s-note.s)) i++;
            note.scoreTime = anchors[i].scoreTime;
          }
        }
      }
      const source = piece?.source ?? new File([bytes], title + '.mid', { type: 'audio/midi' });
      const perfModel = piece?.performanceModel ?? defaultModel;
      const perfStyleId = piece?.rubatoStyleId ?? DEFAULT_RUBATO_STYLE_ID;
      const perfStyle = getRubatoStyle(perfStyleId);
      const cachedSyncNotes = piece?.cachedSyncNotes;
      const needLazyOrnNet = Boolean(piece?.performance && ornaments.length > 0 && !hasNeuralOrnamentRealizer());
      const takeSeed = piece?.performance?.seed ?? listeningSeed;
      const takeId = crypto.randomUUID();
      const take: TakeRecord = piece?.performance ? {
        id: takeId,
        model: perfModel,
        rubatoStyleId: perfStyleId,
        rubatoCfgScale: piece.rubatoCfgScale ?? DEFAULT_RUBATO_CFG,
        label: message(perfStyle.shortKey),
        seed: takeSeed,
        scoreBytes: bytes,
        ...renderTakeWithTracking(
          takeId,
          piece.performance,
          takeSeed,
          scoreMidi,
          piece.rawAnnotations,
          st.arpMs,
          ornaments,
          piece.interpretation ?? naturalStyle,
        ),
      } : cachedSyncNotes ? {
        id: takeId,
        model: perfModel,
        rubatoStyleId: perfStyleId,
        rubatoCfgScale: piece?.rubatoCfgScale ?? DEFAULT_RUBATO_CFG,
        label: message(perfStyle.shortKey),
        subtitle: summarizeNotes(cachedSyncNotes),
        seed: takeSeed,
        scoreBytes: bytes,
        rawNotes: cachedSyncNotes,
        rawDuration: piece?.cachedSyncDuration ?? duration,
        restoredNotes: cachedSyncNotes,
        restoredDuration: piece?.cachedSyncDuration ?? duration,
        arpeggios: [],
      } : {
        id: takeId,
        model: 'midi',
        label: label || message("最终演奏"),
        subtitle: fmtTime(duration),
        seed: 0,
        scoreClock: notation?.clock,
        finalMidi: bytes,
        midi: midiPedals.length ? { raw: notes, restored: notes, pedals: midiPedals } : undefined,
        rawNotes: notes,
        rawDuration: duration,
        restoredNotes: notes,
        restoredDuration: duration,
        arpeggios: [],
      };
      if (!options?.skipTimbreLoad) {
        pianoPlayer.stop(true);
        pianoPlayer.setTrack(take.restoredNotes, take.restoredDuration, take.midi?.pedals);
        pianoPlayer.seek(0);
      }
      const lastTick = midi.tracks.reduce((last, track) => Math.max(last, track.notes.at(-1)?.ticks ?? 0), 0);
      set({
        performanceTitle: title,
        performanceArtist: options?.artist ?? '',
        performanceAlbum: options?.album ?? '',
        pieceId: piece?.id ?? options?.pieceId,
        performanceSource: piece?.source ?? null,
        ornaments,
        savedNotation: notation ?? null,
        scoreMidi,
        scoreNotes: notes,
        scoreDuration: duration,
        totalBars: notation?.bars ?? (1 + Math.floor(midi.header.ticksToMeasures(lastTick))),
        takes: [take],
        activeTakeId: take.id,
        activeTrack: 'final_restored',
        rawAnnotations: piece?.rawAnnotations ?? [],
        writtenChords: piece?.writtenChords ?? notation?.writtenChords ?? [],
        loadSheetPages:
          piece?.loadPages ??
          (notation
            ? async () => notation.pages
            : options?.musicXmlText
              ? importedSheetLoader({ musicXmlText: options.musicXmlText, title, composer: '' })
              : importedSheetLoader({ midiFile: source, title, composer: '' })),
        midiNotation: piece?.midiNotation ?? notation?.midiNotation ?? true,
        autoShowSheet: Boolean(options?.autoShowSheet),
        suppressMissingOriginal: Boolean(
          options?.suppressMissingOriginal || options?.returnOrigin === 'transcribe',
        ),
        returnOrigin: options?.returnOrigin ?? null,
        isMultiInstrument,
        isPlaying: false,
        progressMsg: '',
        progressPct: 100,
        errorMsg: '',
      });
      if (!options?.skipTimbreLoad) {
        if (isMultiInstrument) {
          if (st.activeTimbreId !== GM_TIMBRE_ID || (!st.pianoReady && !st.pianoLoading)) {
            void st.switchTimbre(GM_TIMBRE_ID, false);
          }
        } else if (st.activeTimbreId === GM_TIMBRE_ID) {
          void st.switchTimbre(DEFAULT_TIMBRE_ID, false);
        } else if (!st.pianoReady && !st.pianoLoading) {
          void st.switchTimbre(st.activeTimbreId, false);
        }
      }
      if (needLazyOrnNet) {
        scheduleLazyOrnamentUpgrade([take.id]);
      }
    },
    openGeneration: async id => {
      const previous = get();
      if (previous.busy || previous.exportingWav) return false;
      set({ busy: true, errorMsg: '', progressMsg: message("正在打开演奏…") });
      try {
        const { getGeneration, getGenerationPages, storeGenerationPages } = await import('./generationHistory');
        const saved = await getGeneration(id);
        if (!saved) throw new LocalizedError("这条生成记录已不可用。");
        const { score, mixer, staves, holds } = saved;
        const scoreMidi = new Midi();
        scoreMidi.fromJSON(score);
        if(staves)staffByMidi.set(scoreMidi,new Map(staves));
        if (holds) holdsByScore.set(scoreMidi, holds);
        const source = saved.performanceSource;
        let pending: Promise<string[]> | undefined;
        const loadPages = async () => {
          const cached = await getGenerationPages(id).catch(() => undefined);
          // MusicXML geometry is registered in memory by OSMD and older page caches lack it.
          if (cached && (!isDirectScoreFile(source.name) || readFollowScore(cached).rows.length)) return cached;
          const loader = isDirectScoreFile(source.name)
            ? importedSheetLoader(await parseDirectScoreFile(source))
            : lilypondEngine.sheetLoader(await source.text());
          const pages = await loader();
          void storeGenerationPages(id, pages).catch(() => {});
          return pages;
        };
        const take = saved.takes.find(item => item.id === saved.activeTakeId)!;
        pianoPlayer.stop(true);
        pianoPlayer.setTrack(take.restoredNotes, take.restoredDuration, take.midi?.pedals);
        pianoPlayer.seek(0);
        set({
          pieceId: saved.pieceId,
          performanceTitle: saved.performanceTitle,
          performanceSource: saved.performanceSource,
          writtenChords: saved.writtenChords,
          scoreNotes: saved.scoreNotes,
          scoreDuration: saved.scoreDuration,
          rawAnnotations: saved.rawAnnotations,
          midiNotation: saved.midiNotation,
          totalBars: saved.totalBars,
          arpMs: saved.arpMs,
          takes: saved.takes,
          activeTakeId: saved.activeTakeId,
          ornaments: saved.ornaments ?? [],
          savedNotation: null,
          scoreMidi,
          isPlaying: false,
          activeTrack: 'final_restored',
          autoShowSheet: false,
          suppressMissingOriginal: false,
          returnOrigin: null,
          isMultiInstrument: false,
          loadSheetPages: () => pending ??= loadPages().catch(e => { pending = undefined; throw e; }),
          stages: { ...saved.stages, st5: get().stages.st5 },
          progressMsg: '',
          progressPct: 100,
        });
        get().setReverbWet(mixer.reverbWet);
        get().setResonanceAmount(mixer.resonanceAmount);
        if (mixer.activeHallId !== previous.activeHallId) await get().switchHallIr(mixer.activeHallId);
        if (mixer.customFile) await get().importCustomSf2(mixer.customFile);
        else if (!pianoPlayer.ready || pianoPlayer.activePresetId !== mixer.activeTimbreId)
          await get().switchTimbre(mixer.activeTimbreId, false);
        return true;
      } catch (error) {
        set({ errorMsg: errorText(error) });
        return false;
      } finally { set({ busy: false }); }
    },
    openPresetInStudio: async (id, measureNumber) => {
      const request = ++studioPresetRequest;
      set({
        busy: true,
        errorMsg: '',
        progressMsg: message('正在打开演奏室…'),
        progressPct: 0,
        takes: [],
      });
      try {
        const [{ getPreset, label, composerName }, { loadPresetSource }, { preparePiece }] = await Promise.all([
          import('../engine/presets'),
          import('./useScoreStore'),
          import('../engine/piece'),
        ]);
        const preset = await getPreset(id);
        if (request !== studioPresetRequest) return false;
        const input = await loadPresetSource(preset);
        if (request !== studioPresetRequest) return false;
        useScoreStore.setState({
          selectedPresetId: id,
          selectedPreset: preset,
          lyCode: input.lyCode,
          importedScore: input.importedScore,
          originalFile: input.originalFile,
          loading: false,
          error: '',
          playOnReady: false,
          startAtScoreTime: undefined,
          startAtPlaybackTime: undefined,
        });
        const piece = await preparePiece(id, input.lyCode.trim(), input.importedScore, preset.url);
        if (request !== studioPresetRequest) return false;
        const title = label(preset, 'displayName') || preset.title || label(preset, 'name');
        const source = input.originalFile ?? new File([input.lyCode], `${id}.ly`);
        const grid = measureGrid(piece.scoreMidi, [], piece.scoreMidi.duration);
        const startTime =
          measureNumber && measureNumber > 1 && grid.length > 0
            ? (grid[Math.max(0, Math.min(grid.length - 1, Math.floor(measureNumber) - 1))]?.start ?? 0)
            : 0;
        set({ busy: false });
        get().openPerformanceMidi(piece.scoreMidi, title, t('原谱演奏'), undefined, {
          autoShowSheet: true,
          pieceId: preset.id,
          artist: () => label(preset, 'credit') || composerName(preset.composer),
          piece: {
            ...piece,
            source,
            id: preset.id,
            midiNotation: input.importedScore?.kind === 'midi',
          },
        });
        const duration = get().getActiveTrackData().duration;
        const clampedStart = startTime > 0 && startTime < duration - 0.1 ? startTime : 0;
        if (clampedStart > 0) {
          get().seekTo(clampedStart);
        }
        const st = get();
        if (!pianoPlayer.ready) {
          await st.switchTimbre(st.activeTimbreId, false);
        }
        if (request !== studioPresetRequest) return false;
        const { currentPage } = await import('../navigation');
        if (currentPage() === 'studio') {
          get().playFrom(clampedStart);
        }
        return true;
      } catch (error) {
        if (request === studioPresetRequest) {
          set({
            errorMsg:
              errorText(error) ||
              (navigator.onLine
                ? message('曲谱加载失败，请重新选择。')
                : message('本机尚未缓存这份乐谱，请联网打开一次。')),
          });
        }
        return false;
      } finally {
        if (request === studioPresetRequest) {
          set({ busy: false });
        }
      }
    },

    wasmReady: false,
    wasmStatus: message("LilyPond WASM 待命"),
    pianoReady: false,
    pianoLoading: false,
    pianoStatus: message("钢琴音色待加载"),
    pianoError: '',
    pianoProgress: null,
    lastWorkingTimbreId: initialPrefs.activeTimbreId,
    failedTimbreId: null,
    hallError: '',
    lastWorkingHallId: initialPrefs.activeHallId,
    failedHallId: null,

    activeTimbreId: initialPrefs.activeTimbreId,
    timbreDesc: () => initialTimbre.desc,
    customTimbres: [],
    activeHallId: initialPrefs.activeHallId,
    reverbWet: initialPrefs.reverbWet,
    resonanceAmount: initialPrefs.resonanceAmount,
    metronomeEnabled: initialPrefs.metronomeEnabled,
    metronomeMode: initialPrefs.metronomeMode,
    metronomeVolume: initialPrefs.metronomeVolume,
    countInBars: initialPrefs.countInBars,
    countingIn: false,
    countInBeat: null,
    playbackRate: getSharedPlaybackRate(),
    isPlaying: false,
    exportingWav: false,

    savedNotation: null,
    performanceSource: null,
    performanceTitle: '',
    performanceArtist: '',
    performanceAlbum: '',
    rubatoStyleId: initialPrefs.rubatoStyleId,
    rubatoCfgScale: initialPrefs.rubatoCfgScale,
    setRubatoStyleId: (rubatoStyleId) => {
      set({ rubatoStyleId });
      saveAudioPrefs({ rubatoStyleId });
    },
    setRubatoCfgScale: (rubatoCfgScale) => {
      const clamped = Math.max(1, Math.min(1.65, rubatoCfgScale));
      set({ rubatoCfgScale: clamped });
      saveAudioPrefs({ rubatoCfgScale: clamped });
    },
    virtuosoStyle: naturalStyle,
    setVirtuosoStyle: (style,live) => {
      const st=get();
      if (st.busy || st.exportingWav) return;
      if (!live) { set({ virtuosoStyle:style }); return; }
      const tk=st.takes.find(t=>t.id===st.activeTakeId);
      if (!tk?.virtuoso || !st.scoreMidi) return;
      const rendered=renderTakeWithTracking(tk.id,tk.virtuoso.original,tk.seed,st.scoreMidi,st.rawAnnotations,st.arpMs,st.ornaments,style);
      set({ takes: st.takes.map(t=>t===tk ? {...tk,...rendered} : t) });
      if (st.activeTrack === 'score') get().selectTrack('final_restored');
      else {
        const {notes,duration,pedals}=get().getActiveTrackData();
        const warp = timeChange(tk.virtuoso.original.tempo, style, tk.virtuoso.style);
        pianoPlayer.hotReplaceNotes(notes, duration, warp, undefined, pedals);
      }
    },
    patchActivePerformance: (performance, safePrefixNotes) => {
      const st = get();
      const tk = st.takes.find((t) => t.id === st.activeTakeId);
      if (!tk?.virtuoso || !st.scoreMidi || tk.finalMidi) return;
      const rendered = renderTakeWithTracking(
        tk.id,
        performance, tk.seed, st.scoreMidi, st.rawAnnotations, st.arpMs, st.ornaments, tk.virtuoso.style,
      );
      if (st.activeTrack === 'final_restored') {
        const safeSec =
          safePrefixNotes !== undefined && safePrefixNotes > 0
            ? performance.notes[Math.min(performance.notes.length - 1, safePrefixNotes)]?.s
            : undefined;
        pianoPlayer.hotReplaceNotes(
          rendered.restoredNotes,
          rendered.restoredDuration,
          undefined,
          safeSec,
          rendered.midi?.pedals,
        );
      }
      const commitTake = () => {
        startTransition(() => {
          set((cur) => {
            if (cur.activeTakeId !== tk.id) return cur;
            return {
              takes: cur.takes.map((t) => (t.id === tk.id ? { ...t, ...rendered } : t)),
            };
          });
        });
      };
      // Yield one frame between audio render/hotReplace and React score-timeline recomputation
      // during active playback so large 6,000+ note patches never cause a >50 ms Long Task!
      if (st.isPlaying && typeof window !== 'undefined') {
        window.setTimeout(commitTake, 0);
      } else {
        commitTake();
      }
    },
    saveInterpretation: async () => {
      const st=get();
      const tk=st.takes.find(t=>t.id===st.activeTakeId);
      if (tk?.virtuoso && !st.busy) await remember([tk]);
    },
    cancelGeneration: () => generationController?.abort(new LocalizedError("已取消生成")),
    seed: listeningSeed,
    batchCount: 1,
    arpMs: defaultArpeggioMs,

    busy: false,
    streamingReady: false,
    progressMsg: '',
    progressPct: 0,
    errorMsg: '',
    stages: {
      st1: { status: 'idle', stat: message("待运行") },
      st2: { status: 'idle', stat: message("待运行") },
      st3: { status: 'idle', stat: message("待运行") },
      st4: { status: 'idle', stat: message("待运行") },
      st5: { status: 'idle', stat: () => specShort(get().activeTimbreId) },
    },

    ornaments: [],
    scoreMidi: null,
    writtenChords: [],
    scoreNotes: [],
    scoreDuration: 0,
    rawAnnotations: [],
    midiNotation: false,
    autoShowSheet: false,
    suppressMissingOriginal: false,
    returnOrigin: null,
    isMultiInstrument: false,
    loadSheetPages: null,
    totalBars: 0,
    takes: [],
    activeTakeId: '',
    activeTrack: 'final_restored',

    setSeed: (v) => set({ seed: v }),
    setBatchCount: (v) => set({ batchCount: v }),

    setArpMs: (v) => {
      set({ arpMs: v });
      const st = get();
      const tk = st.takes.find((t) => t.id === st.activeTakeId);
      if (!st.scoreMidi || !tk || tk.finalMidi) return;
      if (tk.virtuoso) {
        // Rebuild rolls on the unscaled clock even when the live rate is not 100%.
        const rendered = renderTakeWithTracking(tk.id, tk.virtuoso.original, tk.seed, st.scoreMidi, st.rawAnnotations,
          v, st.ornaments, tk.virtuoso.style);
        set({ takes: st.takes.map(t => t === tk ? { ...tk, ...rendered } : t) });
        if (st.activeTrack === 'final_restored')
          pianoPlayer.hotReplaceNotes(rendered.restoredNotes, rendered.restoredDuration, undefined, undefined, rendered.midi?.pedals);
        return;
      }
      const t0 = performance.now();
      const fixed = restorePerformance(st.scoreMidi, tk.principalNotes ?? tk.midi?.raw ?? tk.rawNotes,
        st.rawAnnotations, v, st.ornaments, tk.ornamentSeed ?? tk.seed);
      const restored = tk.midi ? withSustain(fixed.notes, tk.midi.pedals, !!tk.virtuoso) : fixed.notes;
      const length = restored.reduce((end,n) => Math.max(end,n.s+n.d),fixed.duration);
      const updatedTakes = st.takes.map((item) =>
        item.id === tk.id
          ? {
              ...item,
              midi: tk.midi && { ...tk.midi, restored: fixed.notes },
              restoredNotes: restored,
              restoredDuration: length,
              arpeggios: fixed.arpeggios,
              subtitle: message("{0} · {1}", fmtTime(length), summarizeNotes(restored)),
            }
          : item,
      );
      set({
        takes: updatedTakes,
        stages: { ...st.stages, st4: { status: 'done', stat: message("{0} ms 即时重调", (performance.now() - t0).toFixed(1)) } },
      });
      if (st.activeTrack === 'final_restored') {
        const cur = pianoPlayer.getCurrentTime();
        const wasPlaying = pianoPlayer.isPlaying;
        pianoPlayer.setTrack(restored, length, tk.midi?.pedals);
        if (wasPlaying) void pianoPlayer.play(cur, () => set({ isPlaying: false }));
      }
    },

    switchTimbre: async (presetId, userInitiated = true) => {
      const gen = ++timbreSwitchGen;
      const before = get();
      const prevTimbreId = before.lastWorkingTimbreId;
      const prevReady = before.pianoReady;
      const prevTimbreDesc = before.timbreDesc;
      const wasPlaying = pianoPlayer.isPlaying;
      const curT = pianoPlayer.getCurrentTime();
      if (wasPlaying) pianoPlayer.pause();
      set({
        activeTimbreId: presetId,
        failedTimbreId: null,
        pianoLoading: true,
        pianoReady: false,
        pianoError: '',
        pianoProgress: null,
      });
      try {
        const spec = await pianoPlayer.loadPreset(
          presetId,
          (loading, text) => {
            if (gen !== timbreSwitchGen) return;
            set((s) => ({
              pianoLoading: loading,
              pianoReady: !loading,
              pianoStatus: text,
              pianoError: loading ? s.pianoError : '',
              pianoProgress: loading ? s.pianoProgress : null,
              stages: {
                ...s.stages,
                st5: { status: loading ? 'active' : 'done', stat: loading ? message("加载音色中...") : () => specShort(presetId) },
              },
            }));
          },
          (loaded, total, parts) => {
            if (gen !== timbreSwitchGen) return;
            set({
              pianoProgress: {
                loaded,
                total,
                cachedParts: parts?.cached,
                fetchedParts: parts?.fetched,
                totalParts: parts?.total,
              },
            });
          },
        );
        if (gen !== timbreSwitchGen) return;
        if (userInitiated && isPersistableTimbreId(presetId)) {
          saveAudioPrefs({ activeTimbreId: presetId });
        }
        set({
          activeTimbreId: presetId,
          lastWorkingTimbreId: presetId,
          failedTimbreId: null,
          timbreDesc: () => spec.desc,
          pianoError: '',
          pianoProgress: null,
        });
        if (wasPlaying) {
          set({ isPlaying: true });
          void pianoPlayer.play(curT, () => set({ isPlaying: false }));
        }
      } catch (e) {
        if (gen !== timbreSwitchGen) return;
        console.error(e);
        const rolledBack = prevReady && prevTimbreId !== presetId;
        const rollbackMsg = message(
          "无法加载「{0}」，已回退到「{1}」",
          () => specShort(presetId),
          () => specShort(prevTimbreId),
        );
        set((s) => ({
          activeTimbreId: prevTimbreId,
          failedTimbreId: presetId,
          timbreDesc: rolledBack ? prevTimbreDesc : s.timbreDesc,
          pianoLoading: false,
          pianoReady: rolledBack,
          pianoProgress: null,
          pianoError: rolledBack ? rollbackMsg : (errorText(e) || message("音色加载失败，请重试")),
          pianoStatus: rolledBack ? rollbackMsg : message("音色加载失败，请重试"),
          stages: rolledBack
            ? { ...s.stages, st5: { status: 'done', stat: () => specShort(prevTimbreId) } }
            : s.stages,
        }));
      }
    },

    retryTimbre: async () => {
      const st = get();
      if (st.pianoLoading) return;
      const targetId = st.failedTimbreId ?? st.activeTimbreId;
      const custom = st.customTimbres.find((c) => c.id === targetId);
      if (custom) {
        await st.importCustomSf2(custom.file);
        return;
      }
      const userInitiated = Boolean(st.failedTimbreId) && !(st.isMultiInstrument && targetId === GM_TIMBRE_ID);
      await st.switchTimbre(targetId, userInitiated);
    },

    importCustomSf2: async (file) => {
      const gen = ++timbreSwitchGen;
      const wasPlaying = pianoPlayer.isPlaying;
      const curT = pianoPlayer.getCurrentTime();
      if (wasPlaying) pianoPlayer.pause();
      set({ pianoError: '', pianoProgress: null });
      try {
        const name = await pianoPlayer.loadCustomSf2File(file, (loading, text) => {
          if (gen !== timbreSwitchGen) return;
          set((s) => ({
            pianoLoading: loading,
            pianoReady: !loading,
            pianoStatus: text,
            stages: {
              ...s.stages,
              st5: { status: loading ? 'active' : 'done', stat: loading ? message("加载本地 SF2...") : file.name.slice(0, 18) },
            },
          }));
        });
        if (gen !== timbreSwitchGen) return;
        const id = `custom_${file.name}`;
        set((s) => ({
          activeTimbreId: id,
          lastWorkingTimbreId: id,
          failedTimbreId: null,
          pianoError: '',
          pianoProgress: null,
          timbreDesc: message("本地导入 SoundFont2 ({0}, {1} MB) · 琴弦共鸣 + 音乐厅卷积", file.name, (file.size / 1e6).toFixed(1)),
          customTimbres: [...s.customTimbres.filter(c => c.id !== id),
            { id, file, get name() { return t("{0} (本地 SF2)", name); } }],
        }));
        if (wasPlaying) {
          set({ isPlaying: true });
          void pianoPlayer.play(curT, () => set({ isPlaying: false }));
        }
      } catch (err) {
        if (gen !== timbreSwitchGen) return;
        set({
          pianoLoading: false,
          pianoReady: false,
          pianoProgress: null,
          pianoError: errorText(err),
          errorMsg: message("本地 SF2 加载失败: {0}", errorText(err)),
        });
      }
    },

    switchHallIr: async (hallId) => {
      const gen = ++hallSwitchGen;
      const prevHallId = get().lastWorkingHallId;
      const targetSpec = HALL_IR_PRESETS.find((h) => h.id === hallId) ?? HALL_IR_PRESETS[0];
      set({ activeHallId: hallId, hallError: '', failedHallId: null });
      try {
        const loaded = await pianoPlayer.loadHallIr(hallId);
        if (gen !== hallSwitchGen) return;
        set({
          activeHallId: loaded.id,
          lastWorkingHallId: loaded.id,
          hallError: '',
          failedHallId: null,
        });
        saveAudioPrefs({ activeHallId: loaded.id });
      } catch (err) {
        if (gen !== hallSwitchGen) return;
        console.error(t("IR 加载失败:"), err);
        set({
          activeHallId: prevHallId,
          hallError: message("无法加载「{0}」，已恢复先前声场", () => targetSpec.shortName),
          failedHallId: targetSpec.id,
        });
      }
    },

    retryHallIr: async () => {
      const failedId = get().failedHallId;
      if (!failedId) return;
      await get().switchHallIr(failedId);
    },

    setReverbWet: (v) => {
      const clamped = Math.max(0, Math.min(0.65, v));
      set({ reverbWet: clamped });
      pianoPlayer.setReverbWet(clamped);
      saveAudioPrefs({ reverbWet: clamped });
    },

    setResonanceAmount: (v) => {
      const clamped = Math.max(0, Math.min(1, v));
      set({ resonanceAmount: clamped });
      pianoPlayer.setResonanceAmount(clamped);
      saveAudioPrefs({ resonanceAmount: clamped });
    },

    setMetronomeEnabled: (enabled) => {
      set({ metronomeEnabled: enabled });
      pianoPlayer.setMetronomeSettings?.({ enabled });
      saveAudioPrefs({ metronomeEnabled: enabled });
    },

    setMetronomeMode: (mode) => {
      set({ metronomeMode: mode });
      pianoPlayer.setMetronomeSettings?.({ mode });
      saveAudioPrefs({ metronomeMode: mode });
    },

    setMetronomeVolume: (volume) => {
      const clamped = clampMetronomeVolume(volume);
      set({ metronomeVolume: clamped });
      pianoPlayer.setMetronomeSettings?.({ volume: clamped });
      saveAudioPrefs({ metronomeVolume: clamped });
    },

    setCountInBars: (bars) => {
      set({ countInBars: bars });
      saveAudioPrefs({ countInBars: bars });
    },

    cancelCountIn: () => {
      const wasCountingIn = get().countingIn;
      cancelActiveCountIn();
      if (wasCountingIn && !pianoPlayer.isPlaying) {
        set({ isPlaying: false });
      }
    },

    setPlaybackRate: (rate) => {
      const clamped = clampPlaybackRate(rate);
      set({ playbackRate: clamped });
      pianoPlayer.setPlaybackRate(clamped);
      setSharedPlaybackRate(clamped);
    },

    getActiveTrackData: () => {
      const st = get();
      const tk = st.takes.find((t) => t.id === st.activeTakeId) ?? st.takes[0];
      if (st.activeTrack === 'score' || !tk) {
        return { notes: st.scoreNotes, duration: st.scoreDuration, pedals: undefined as Pedal[] | undefined };
      }
      return { notes: tk.restoredNotes, duration: tk.restoredDuration, pedals: tk.midi?.pedals };
    },

    selectTake: (id, fromSec) => {
      const st = get();
      if (!st.takes.some((t) => t.id === id)) return;
      set({ activeTakeId: id });
      get().selectTrack(st.activeTrack, fromSec);
    },

    selectTrack: (track, fromSec) => {
      const st = get();
      cancelActiveCountIn();
      const wasPlaying = pianoPlayer.isPlaying;
      let curT = fromSec ?? pianoPlayer.getCurrentTime();
      const take = st.takes.find(t => t.id === st.activeTakeId);
      if (fromSec === undefined && take?.scoreBytes && track !== st.activeTrack) {
        if (track === 'score') curT = performanceToScoreTime(st.getActiveTrackData().notes)(curT);
        else if (st.activeTrack === 'score')
          curT = scoreToPerformanceTime(take.restoredNotes)(curT);
      }
      if (wasPlaying) pianoPlayer.pause();
      set({ activeTrack: track });
      const tr = get().getActiveTrackData();
      pianoPlayer.setTrack(tr.notes, tr.duration, tr.pedals);
      const clamped = Math.min(curT, tr.duration);
      pianoPlayer.seek(clamped);
      if (wasPlaying) {
        set({ isPlaying: true });
        void pianoPlayer.play(clamped, () => set({ isPlaying: false }));
      }
    },

    runFullPipeline: async () => {
      const st = get();
      const score = useScoreStore.getState();
      const edition = score.transposition?.current;
      const imported = edition ? edition.importedScore : score.importedScore;
      const lyCode = (edition ?? score).lyCode.trim();
      if ((!imported && !lyCode) || st.busy || score.loading || score.error) return;

      pianoPlayer.stop(true);
      set({
        busy: true,
        streamingReady: false,
        isPlaying: false,
        errorMsg: '',
        progressMsg: imported ? message("准备解析 {0} 乐谱并加载 AI 引擎...", imported.kind.toUpperCase()) : message("准备编译乐谱..."),
        progressPct: 4,
        stages: {
          ...st.stages,
          st1: { status: 'active', stat: imported ? message("{0} 直通解析", imported.kind.toUpperCase()) : message("WASM 编译中...") },
          st2: { status: 'active', stat: imported ? message("读取符号标记...") : message("Scheme 监听中...") },
          st3: { status: 'active', stat: message("等待 MIDI...") },
          st4: { status: 'active', stat: message("等待 AI...") },
        },
      });

      const pipelineStartedAt = performance.now();
      try {
        const controller = new AbortController();
        generationController = controller;
        const modelId = defaultModel;
        controller.signal.throwIfAborted();
        let compileProgress = imported ? 100 : 0;
        const report = (msg: DisplayText) => set({
          progressMsg: msg,
          progressPct: 4 + compileProgress * 0.16,
        });
        let compiled: Awaited<ReturnType<typeof lilypondEngine.compile>> | {
          ornaments: ScoreOrnament[]; scoreMidi: Midi; writtenChords: WrittenChord[]; rawAnnotations: RawArpeggioAnnotation[]; compileSec: number;
          loadPages: SheetLoader | null; method: DisplayText;
        };
        if (imported) {
          const method = imported.kind === 'musicxml' ? 'MusicXML' : 'MIDI';
          const loadPages = importedSheetLoader(imported);
          compiled = { method, ornaments: imported.ornaments ?? [], writtenChords: imported.writtenChords ?? [], scoreMidi: imported.midi, rawAnnotations: imported.rawAnnotations, compileSec: 0, loadPages };
          set(s => ({ stages: { ...s.stages,
            st1: { status: 'done', stat: message("{0} · {1} 音", method, imported.noteCount) },
            st2: { status: 'done', stat: message("提取 {0} 条事件", imported.rawAnnotations.length) },
          } }));
        } else {
          const compileStarted = performance.now();
          compiled = await lilypondEngine.compile(lyCode, (msg, pct) => {
            compileProgress = pct ?? compileProgress;
            report(msg);
          }).then(res => {
            performance.measure('pianora:score-compile', { start: compileStarted });
            set(s => ({
              wasmReady: true,
              wasmStatus: res.method,
              stages: {
                ...s.stages,
                st1: { status: 'done', stat: message("{0} {1}s", res.method, res.compileSec) },
                st2: { status: 'done', stat: message("提取 {0} 条事件", res.rawAnnotations.length) },
              },
            }));
            return res;
          }).catch(error => { controller.abort(); throw error; });
          // Start the listening view's engraving alongside inference when a core is available.
          // sheetLoader shares this promise and lets the view retry an engraving failure.
          if (navigator.hardwareConcurrency >= 4) void compiled.loadPages?.().catch(() => {});
        }

        if (score.transposition && edition && edition !== score.transposition.original)
          compiled = { ...compiled, ornaments: edition.piece.ornaments };
        const { seed, batchCount } = get();
        const t3 = performance.now();
        const perfClient = await import('../engine/performance/client');
        perfClient.setRubatoPlaybackActivePredicate(() => get().isPlaying || pianoPlayer.isPlaying);
        const input = perfClient.modelScore(
          compiled.scoreMidi,
          imported?.composer ?? lyCode.match(/composer\s*=\s*"([^"]+)"/)?.[1],
          'performanceMarks' in compiled ? compiled.performanceMarks : imported?.performanceMarks,
          compiled.ornaments,
          compiled.rawAnnotations,
        );
        const generated: Array<{ seed: number; performance: Performance }> = [];
        const backends = new Set<string>();
        let streamedTakeId = '';
        const makeRubatoTake = (id: string, idx: number, sd: number, perf: Performance): TakeRecord => {
          const styleId = st.rubatoStyleId;
          const styleProfile = getRubatoStyle(styleId);
          return {
            id,
            model: modelId,
            rubatoStyleId: styleId,
            rubatoCfgScale: st.rubatoCfgScale,
            label: message('{0} #{1}', () => t(styleProfile.shortKey), idx + 1),
            seed: sd,
            ...renderTakeWithTracking(
              id,
              perf,
              sd,
              compiled.scoreMidi,
              compiled.rawAnnotations,
              st.arpMs,
              compiled.ornaments,
              st.virtuosoStyle,
            ),
          };
        };
        for (let b = 0; b < batchCount; b++) {
          const sd = seed + b;
          controller.signal.throwIfAborted();
          const canStreamTake = batchCount === 1;
          const performance = await perfClient.renderLocal({
            model: modelId,
            score: input,
            seed: sd,
            styleId: st.rubatoStyleId,
            cfgScale: st.rubatoCfgScale,
          }, (done, total, loading) => {
            const pct = Math.round(done / total * 100);
            const status = loading ? message("正在加载表现力演奏 · {0}%", pct)
              : message("正在本机演奏 · 第 {0}/{1} 版 · {2}%", b+1, batchCount, pct);
            const takeFraction = loading ? 0.25 * done / total : 0.25 + 0.75 * done / total;
            set(s => ({
              progressMsg: status,
              progressPct: 20 + 75 * (b + takeFraction) / batchCount,
              stages: { ...s.stages, st3: { status: 'active', stat: status } },
            }));
          }, controller.signal, !backends.has('WASM'), canStreamTake
            ? (partialPerf, _doneW, _totalW, readyNotes) => {
                if (controller.signal.aborted) return;
                if (!streamedTakeId) {
                  const totalBarsP = input.notes.reduce((max, n) => Math.max(max, n.bar + 1), 1);
                  const scoreNotesP = playOrnaments(input.notes, compiled.ornaments);
                  const scoreDurP = scoreNotesP.reduce((end, n) => Math.max(end, n.s + n.d), 0);
                  const take0 = makeRubatoTake(`take_${Date.now()}_0`, 0, sd, partialPerf);
                  streamedTakeId = take0.id;
                  set({
                    savedNotation: null,
                    pieceId: score.selectedPreset?.id === score.selectedPresetId ? score.selectedPresetId : undefined,
                    performanceSource: edition?.source ?? score.originalFile ?? new File([lyCode], score.selectedPresetId + '.ly'),
                    performanceTitle: st.pieceId && score.selectedPresetId === st.pieceId ? st.performanceTitle
                      : imported ? () => imported.title
                      : lyCode.match(/^\s*title\s*=\s*"([^"\n]+)"/m)?.[1] || message('自定义乐谱'),
                    scoreMidi: compiled.scoreMidi,
                    ornaments: compiled.ornaments,
                    writtenChords: compiled.writtenChords,
                    scoreNotes: scoreNotesP,
                    scoreDuration: scoreDurP,
                    rawAnnotations: compiled.rawAnnotations,
                    midiNotation: imported?.kind === 'midi',
                    autoShowSheet: false,
                    suppressMissingOriginal: false,
                    returnOrigin: null,
                    isMultiInstrument: false,
                    loadSheetPages: compiled.loadPages,
                    totalBars: totalBarsP,
                    takes: [take0],
                    activeTakeId: take0.id,
                    activeTrack: 'final_restored',
                    streamingReady: true,
                  });
                  pianoPlayer.setTrack(take0.restoredNotes, take0.restoredDuration, take0.midi?.pedals);
                  pianoPlayer.seek(0);
                  if (compiled.ornaments.length > 0 && !hasNeuralOrnamentRealizer()) {
                    scheduleLazyOrnamentUpgrade([take0.id]);
                  }
                } else if (get().activeTakeId === streamedTakeId) {
                  get().patchActivePerformance(partialPerf, readyNotes);
                }
              }
            : undefined);
          backends.add(performance.backend);
          generated.push({ seed: sd, performance });
        }
        const dt3 = ((performance.now() - t3) / 1000).toFixed(2);

        // Stage 4: Symbolic Arpeggio Restoration
        set({ progressMsg: message("Stage 4/5: 正在执行符号级琶音精准还原..."), progressPct: 97 });
        const t4 = performance.now();
        const totalBars = input.notes.reduce((max, n) => Math.max(max, n.bar + 1), 1);
        const scoreNotes = playOrnaments(input.notes, compiled.ornaments);
        const duration = (notes: SimpleNote[]) => notes.reduce((end, n) => Math.max(end, n.s + n.d), 0);

        set({
          savedNotation: null,
          pieceId: score.selectedPreset?.id===score.selectedPresetId?score.selectedPresetId:undefined,
          performanceSource: edition?.source ?? score.originalFile ?? new File([lyCode], score.selectedPresetId + ".ly"),
          performanceTitle: st.pieceId && score.selectedPresetId === st.pieceId ? st.performanceTitle :
            imported ? () => imported.title :
            lyCode.match(/^\s*title\s*=\s*"([^"\n]+)"/m)?.[1] ||
            message("自定义乐谱"),
          scoreMidi: compiled.scoreMidi, ornaments: compiled.ornaments,
          writtenChords: compiled.writtenChords,
          scoreNotes,
          scoreDuration: duration(scoreNotes),
          rawAnnotations: compiled.rawAnnotations,
          midiNotation: imported?.kind === 'midi',
          autoShowSheet: false,
          suppressMissingOriginal: false,
          returnOrigin: null,
          isMultiInstrument: false,
          loadSheetPages: compiled.loadPages,
          totalBars,
        });

        const takes: TakeRecord[] = generated.map((item, idx) => {
          const id = idx === 0 && streamedTakeId ? streamedTakeId : `take_${Date.now()}_${idx}`;
          return makeRubatoTake(id, idx, item.seed, item.performance);
        });
        const dt4 = (performance.now() - t4).toFixed(1);

        const preserveStreamPos = Boolean(
          streamedTakeId && get().activeTakeId === streamedTakeId && (get().isPlaying || pianoPlayer.getCurrentTime() > 0.05),
        );
        set((s) => ({
          takes,
          activeTakeId: takes[0].id,
          activeTrack: 'final_restored',
          stages: {
            ...s.stages,
            st3: { status: 'done', stat: () => [t("{0}s · {1} 版", dt3, batchCount), ...backends].join(" · ") },
            st4: { status: 'done', stat: message("{0} ms · {1} 处琶音", dt4, takes[0].arpeggios.length) },
          },
          progressMsg: message("演奏已生成({0} {1}s + {2}s AI × {3}版 + {4}ms 还原)", compiled.method, compiled.compileSec, dt3, batchCount, dt4),
          progressPct: 100,
        }));

        if (preserveStreamPos) {
          const finalSafeIdx = Math.max(0, takes[0].restoredNotes.length - 1024);
          const finalSafeSec = takes[0].restoredNotes[finalSafeIdx]?.s;
          pianoPlayer.hotReplaceNotes(
            takes[0].restoredNotes,
            takes[0].restoredDuration,
            undefined,
            finalSafeSec,
            takes[0].midi?.pedals,
          );
        } else {
          pianoPlayer.setTrack(takes[0].restoredNotes, takes[0].restoredDuration, takes[0].midi?.pedals);
          pianoPlayer.seek(0);
        }
        if (compiled.ornaments.length > 0 && !hasNeuralOrnamentRealizer()) {
          scheduleLazyOrnamentUpgrade(takes.map((item) => item.id));
        }
        trackPerformanceGenerated({
          model: modelId,
          trigger: 'manual',
          outcome: 'success',
          durationMs: performance.now() - pipelineStartedAt,
        });
        await remember(takes);
      } catch (err) {
        if (!(err instanceof DOMException && err.name === 'AbortError')) {
          trackPerformanceGenerated({
            model: defaultModel,
            trigger: 'manual',
            outcome: 'error',
            durationMs: performance.now() - pipelineStartedAt,
          });
        }
        console.error(err);
        set((s) => ({
          errorMsg: errorText(err),
          stages: {
            ...s.stages,
            st1: s.stages.st1.status === 'active' ? { status: 'idle', stat: message("失败") } : s.stages.st1,
            st2: s.stages.st2.status === 'active' ? { status: 'idle', stat: message("中止") } : s.stages.st2,
            st3: s.stages.st3.status === 'active' ? { status: 'idle', stat: message("中止") } : s.stages.st3,
            st4: s.stages.st4.status === 'active' ? { status: 'idle', stat: message("中止") } : s.stages.st4,
          },
        }));
      } finally {
        generationController = null;
        set({ busy: false, streamingReady: false });
      }
    },

    togglePlay: () => {
      const st = get();
      if (!pianoPlayer.ready) return;
      if (st.countingIn) {
        cancelActiveCountIn();
        set({ isPlaying: false });
        return;
      }
      if (pianoPlayer.isPlaying || st.isPlaying) {
        if (pianoPlayer.isPlaying) pianoPlayer.pause(); else pianoPlayer.stop();
        set({ isPlaying: false });
      } else {
        unlockPlayback();
        const at = pianoPlayer.getCurrentTime();
        startPlaybackAt(at === 0 ? listeningStart(st) : at, false);
      }
    },

    playFrom: (sec, opts) => {
      if (!pianoPlayer.ready) return;
      unlockPlayback();
      const target = sec === 0 ? listeningStart(get()) : sec;
      startPlaybackAt(target, Boolean(opts?.skipCountIn));
    },

    stopPlayback: () => {
      cancelActiveCountIn();
      pianoPlayer.stop(true);
      set({ isPlaying: false });
    },

    seekTo: (sec) => {
      if (get().countingIn) {
        cancelActiveCountIn();
        set({ isPlaying: false });
      }
      pianoPlayer.seek(sec);
    },

    activeMidi: (track = get().activeTrack) => {
      const st = get();
      const take = st.takes.find(t => t.id === st.activeTakeId);
      if (track === 'score' && take?.scoreBytes) return take.scoreBytes;
      if (track === 'final_restored' && take && st.scoreMidi) return finalTakeMidi(take);
      if (track !== 'score' && take?.finalMidi) return take.finalMidi;
      const scoreHeader = track === 'score' ? st.scoreMidi?.header : undefined;
      if (take?.midi && track !== 'score') {
        const label = take.model in takeModelNames ? takeModelNames[take.model] : takeModelNames.rubato;
        return notesToMidiBytes(take.midi.restored, label, take.midi.pedals, scoreHeader);
      }
      return notesToMidiBytes(track === 'final_restored' && take ? take.restoredNotes : st.getActiveTrackData().notes, track, [], scoreHeader);
    },
    downloadMidi: () => {
      const st = get();
      if (!st.scoreMidi) return;
      const bytes = st.activeMidi();
      const blob = new Blob([bytes as BlobPart], { type: 'audio/midi' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `opuslin_${st.activeTrack}.mid`;
      a.click();
      trackScoreExported('midi');
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    },

    exportWav: async () => {
      const st = get();
      if (!st.scoreMidi || st.exportingWav) return;
      set({ exportingWav: true, errorMsg: '' });
      try {
        const tr = st.getActiveTrackData();
        const blob = await pianoPlayer.renderOfflineWav(tr.notes, tr.duration, st.reverbWet, st.resonanceAmount);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `opuslin_${st.activeTrack}.wav`;
        a.click();
        trackScoreExported('wav');
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      } catch (e) {
        set({ errorMsg: message("WAV 导出失败: {0}", errorText(e)) });
      } finally {
        set({ exportingWav: false });
      }
    },
  };
});

function specShort(id: string): string {
  return PIANO_PRESETS.find((p) => p.id === id)?.shortName ?? 'SF2 Grand';
}

useStudioStore.subscribe((state, previous) => {
  if (state.busy !== previous.busy) useScoreStore.setState({ pipelineBusy: state.busy });
  if (state.isPlaying !== previous.isPlaying) {
    const active = state.isPlaying;
    void import('../engine/performance/client')
      .then((perfClient) => {
        perfClient.setRubatoPlaybackActivePredicate(() => useStudioStore.getState().isPlaying || pianoPlayer.isPlaying);
        perfClient.setRubatoPlaybackActive(active);
      })
      .catch(() => {});
  }
  if (
    state.scoreMidi !== previous.scoreMidi ||
    state.activeTrack !== previous.activeTrack ||
    state.activeTakeId !== previous.activeTakeId ||
    state.takes !== previous.takes ||
    state.scoreNotes !== previous.scoreNotes
  ) {
    if (!state.scoreMidi) {
      pianoPlayer.setBeatGrid?.([]);
    } else {
      const tr = state.getActiveTrackData();
      const take = state.takes.find((t) => t.id === state.activeTakeId);
      const clockNotes =
        state.activeTrack === 'score'
          ? []
          : (take?.scoreClock ?? tr.notes);
      pianoPlayer.setBeatGrid?.(beatGrid(state.scoreMidi, clockNotes, tr.duration));
    }
  }
});

pianoPlayer?.subscribeMetronomePulse?.((pulse) => {
  const st = useStudioStore.getState();
  if (!st.countingIn) return;
  if (pulse && pulse.isCountIn) {
    useStudioStore.setState({
      countInBeat: {
        beatInBar: pulse.beatInBar,
        beatsPerBar: pulse.beatsPerBar,
        index: pulse.countInIndex ?? 1,
        total: pulse.countInTotal ?? pulse.beatsPerBar,
      },
    });
  } else if (!pulse && st.countInBeat) {
    useStudioStore.setState({ countInBeat: null });
  }
});

subscribePlaybackRate((rate) => {
  if (useStudioStore.getState().playbackRate !== rate) {
    useStudioStore.setState({ playbackRate: rate });
  }
  if (pianoPlayer && pianoPlayer.playbackRate !== rate) {
    pianoPlayer.setPlaybackRate(rate);
  }
});
