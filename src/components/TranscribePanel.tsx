import { useGuestAllowance } from './GuestAllowance';
import { trackTranscription } from '../lib/analytics';
import './transcription.css';
import { Proofread } from './music/Proofread';
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { Midi } from '@tonejs/midi';
import {
  ArrowUpRight,
  AudioLines,
  BookOpenText,
  Download,
  FileAudio,
  FileCode2,
  FileMusic,
  Loader2,
  Mic,
  MonitorSpeaker,
  Pause,
  Play,
  Printer,
  Sparkles,
  Square,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { t, display } from '../i18n';
import { navigate, standHref } from '../navigation';
import { useScoreStore } from '../store/useScoreStore';
import {
  useTranscribeStore,
  type ListenSource,
  type PreviewNote,
  type PreviewTab,
  type TranscribeSessionItem,
} from '../store/useTranscribeStore';
import { SaveRecord } from './records/SaveRecord';
import { Jacket } from './records/Artwork';
import { useStudioStore } from '../store/useStudioStore';
import { pianoPlayer } from '../engine/instances';
import { DEFAULT_TIMBRE_ID, GM_TIMBRE_ID } from '../engine/pianoAudio';
import { withSustain } from '../engine/performance/playback';
import type { SimpleNote } from '../engine/arpeggio';
import { buildMidiBytes } from '../engine/transcription/midiWriter';
import { renderMusicXmlToSvgPages } from '../engine/musicXmlSheet';
import { convertMidiToMusicXml } from '../engine/midiToMusicXml';
import {
  abortTranscription,
  decodeAudioFileTo16k,
  getTranscriberModelStatus,
  preloadTranscriberModel,
  startLiveRecordingTranscription,
  subscribeTranscriberStatus,
  supportsSystemAudioCapture,
  transcribeAudioFile,
  TRANSCRIBER_MODELS,
  type CaptureSource,
  type LiveNoteEvent,
  type LiveSessionController,
  type TranscriberModelStatus,
  type TranscriberVariant,
  type TranscriptionDoneResult,
  type TranscriptionTrackMode,
} from '../engine/transcription/client';
import { Alert, AlertDescription } from './ui/alert';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { FileUploadButton } from './ui/file-upload-button';
import { Card } from './ui/card';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { LiveStatus } from './ui/live-status';
import { Progress } from './ui/progress';
import { Select, SelectOption } from './ui/select';
import { Slider } from './ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

type Mode = 'upload' | 'mic';
type RunPhase = 'idle' | 'running' | 'finishing' | 'done';
type SessionItem = TranscribeSessionItem;

const engravingInFlight = new Set<string>();

const LiveSvgPage = memo(function LiveSvgPage({ svg, alt }: { svg: string; alt: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const object = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    setUrl(object);
    return () => URL.revokeObjectURL(object);
  }, [svg]);
  return url ? <img src={url} alt={alt} className="block h-auto w-full" /> : null;
});

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function fmtSavedAgo(ts: number | undefined): string {
  if (!ts) return t('刚刚');
  const diffMin = Math.floor(Math.max(0, Date.now() - ts) / 60_000);
  if (diffMin < 1) return t('刚刚');
  if (diffMin < 60) return t('{0} 分钟前', diffMin);
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return t('{0} 小时前', diffHr);
  return t('{0} 天前', Math.floor(diffHr / 24));
}

function populatePrintDocument(doc: Document, title: string, pages: string[]): void {
  doc.title = title;
  if (!doc.querySelector('meta[charset]')) {
    const meta = doc.createElement('meta');
    meta.setAttribute('charset', 'utf-8');
    doc.head.append(meta);
  }
  const style = doc.createElement('style');
  style.textContent =
    'body{margin:0;padding:16px;background:#fff}svg{width:100%;height:auto;display:block;page-break-after:always}@media print{body{padding:0}}';
  doc.head.append(style);
  doc.body.replaceChildren();
  const parser = new DOMParser();
  for (const pageSvg of pages) {
    const parsed = parser.parseFromString(pageSvg, 'image/svg+xml');
    const root = parsed.documentElement;
    if (!root || root.localName !== 'svg' || parsed.querySelector('parsererror')) continue;
    root.querySelectorAll('script, foreignObject').forEach((el) => {
      el.remove();
    });
    for (const el of [root, ...root.querySelectorAll('*')]) {
      for (const attr of Array.from(el.attributes)) {
        if (
          /^on/i.test(attr.name) ||
          ((attr.name === 'href' || attr.name === 'xlink:href') &&
            /^\s*javascript:/i.test(attr.value))
        ) {
          el.removeAttribute(attr.name);
        }
      }
    }
    doc.body.append(doc.importNode(root, true));
  }
}

const VU_SEGMENTS = Array.from({ length: 24 }, (_, idx) => idx);

function parseSettingsFrom(bpmStr: string, tsStr: string) {
  const parsedBpm = bpmStr.trim() ? Number(bpmStr.trim()) : null;
  const bpm =
    parsedBpm !== null && Number.isFinite(parsedBpm) && parsedBpm >= 30 && parsedBpm <= 260
      ? Math.round(parsedBpm)
      : null;
  const [numStr, denStr] = tsStr.split('/');
  return {
    bpm,
    timeSigNum: Number(numStr) || 4,
    timeSigDen: Number(denStr) || 4,
  };
}

interface RefChannel<T> {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => T;
  set: (next: T) => void;
}

function createRefChannel<T>(initial: T): RefChannel<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return value;
    },
    set(next) {
      if (Object.is(value, next)) return;
      value = next;
      for (const listener of listeners) listener();
    },
  };
}

const LiveMicMeter = memo(function LiveMicMeter({
  isRecording,
  elapsedChannel,
  segmentsChannel,
}: {
  isRecording: boolean;
  elapsedChannel: RefChannel<number>;
  segmentsChannel: RefChannel<number>;
}) {
  const elapsedSec = useSyncExternalStore(
    elapsedChannel.subscribe,
    elapsedChannel.getSnapshot,
    elapsedChannel.getSnapshot,
  );
  const litSegments = useSyncExternalStore(
    segmentsChannel.subscribe,
    segmentsChannel.getSnapshot,
    segmentsChannel.getSnapshot,
  );

  return (
    <>
      <div className="flex items-center gap-2.5">
        {isRecording && (
          <span
            className="inline-block h-2.5 w-2.5 animate-pulse rounded-full"
            style={{ backgroundColor: '#c8361f' }}
          />
        )}
        <span className="tn font-mono text-2xl font-bold tracking-tight text-foreground">
          {fmtSec(elapsedSec)}
        </span>
      </div>

      {/* 24-segment Studio VU Meter */}
      <div className="tx-vu" aria-hidden="true">
        {VU_SEGMENTS.map((idx) => (
          <i key={idx} data-lit={idx < litSegments ? (idx >= 19 ? 'red' : 'ink') : undefined} />
        ))}
      </div>
    </>
  );
});

const PlaybackTimeline = memo(function PlaybackTimeline({
  durationSec,
  playheadChannel,
  onSeek,
}: {
  durationSec: number;
  playheadChannel: RefChannel<number>;
  onSeek: (sec: number) => void;
}) {
  const playheadSec = useSyncExternalStore(
    playheadChannel.subscribe,
    playheadChannel.getSnapshot,
    playheadChannel.getSnapshot,
  );

  return (
    <div className="tx-playback-timeline">
      <Slider
        aria-label={t('播放进度')}
        min={0}
        max={Math.max(0.1, durationSec)}
        step={0.1}
        value={Math.min(playheadSec, durationSec)}
        onChange={(e) => onSeek(Number(e.target.value))}
      />
      <span className="tn whitespace-nowrap font-mono text-xs text-muted-foreground">
        {fmtSec(playheadSec)} / {fmtSec(durationSec)}
      </span>
    </div>
  );
});

const PianoRollCanvas = memo(function PianoRollCanvas({
  canvasRef,
  interactive,
  durationSec,
  playheadChannel,
  onKeyDown,
  onSeek,
}: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  interactive: boolean;
  durationSec: number;
  playheadChannel: RefChannel<number>;
  onKeyDown: (e: KeyboardEvent<HTMLCanvasElement>) => void;
  onSeek: (sec: number) => void;
}) {
  const playheadSec = useSyncExternalStore(
    playheadChannel.subscribe,
    playheadChannel.getSnapshot,
    playheadChannel.getSnapshot,
  );
  const clampedPlayhead = interactive ? Math.max(0, Math.min(playheadSec, durationSec)) : 0;

  if (interactive) {
    return (
      <canvas
        ref={canvasRef}
        role="slider"
        tabIndex={0}
        aria-label={t('实时扒谱钢琴卷帘预览')}
        aria-valuemin={0}
        aria-valuemax={Math.max(0.1, durationSec)}
        aria-valuenow={clampedPlayhead}
        aria-valuetext={`${fmtSec(clampedPlayhead)} / ${fmtSec(durationSec)}`}
        className="block h-[280px] w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        onKeyDown={onKeyDown}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
          onSeek(ratio * durationSec);
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={t('实时扒谱钢琴卷帘预览')}
      className="block h-[280px] w-full cursor-default focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    />
  );
});

function parseMidiToPlayable(bytes: Uint8Array<ArrayBuffer>): {
  notes: SimpleNote[];
  durationSec: number;
  isMultiInstrument: boolean;
} {
  const midi = new Midi(bytes);
  const isMultiInstrument = midi.tracks.some(
    (track) =>
      track.notes.length > 0 && (track.channel === 9 || (track.instrument?.number ?? 0) !== 0),
  );
  const notes = midi.tracks
    .filter((track) => track.notes.length > 0 && (isMultiInstrument || track.channel !== 9))
    .flatMap((track) => {
      const ch = track.channel;
      const prog = ch === 9 ? 0 : (track.instrument?.number ?? 0);
      const strikes = track.notes.map((n) => ({
        p: n.midi,
        s: n.time,
        d: n.duration,
        v: Math.round(n.velocity * 127),
        ...(isMultiInstrument ? { ch, prog } : {}),
      }));
      const pedal =
        ch === 9
          ? []
          : (track.controlChanges[64] ?? []).map((cc) => ({
              number: 64 as const,
              time: cc.time,
              value: Math.round(cc.value * 127),
            }));
      return withSustain(strikes, pedal);
    })
    .sort((a, b) => a.s - b.s);
  const durationSec = notes.reduce((mx, n) => Math.max(mx, n.s + n.d), 0);
  return { notes, durationSec, isMultiInstrument };
}

function computeWaveformPeaks(pcm: Float32Array, buckets = 120): Float32Array {
  const peaks = new Float32Array(buckets);
  const step = Math.max(1, Math.floor(pcm.length / buckets));
  let maxVal = 0.001;
  for (let b = 0; b < buckets; b++) {
    const s0 = b * step;
    const s1 = Math.min(pcm.length, s0 + step);
    let pk = 0;
    for (let i = s0; i < s1; i += 4) {
      const a = Math.abs(pcm[i]);
      if (a > pk) pk = a;
    }
    peaks[b] = pk;
    if (pk > maxVal) maxVal = pk;
  }
  for (let b = 0; b < buckets; b++) peaks[b] /= maxVal;
  return peaks;
}

export const LIVE_SHEET_MIN_COOLDOWN_MS = 1200;
export const LIVE_SHEET_MAX_COOLDOWN_MS = 6000;

export function computeLiveSheetCooldownMs(renderDurationMs: number): number {
  const scaled = Math.round(Math.max(0, renderDurationMs) * 1.5);
  return Math.min(LIVE_SHEET_MAX_COOLDOWN_MS, Math.max(LIVE_SHEET_MIN_COOLDOWN_MS, scaled));
}

export default function TranscribePanel({
  publishableKey,
  onOpenStudio,
  onImported,
}: {
  publishableKey: string | null;
  onOpenStudio: () => void;
  onImported: () => void;
}) {
  const importFile = useScoreStore((s) => s.importFile);
  const openPerformanceMidi = useStudioStore((s) => s.openPerformanceMidi);
  const switchTimbre = useStudioStore((s) => s.switchTimbre);
  const pianoReady = useStudioStore((s) => s.pianoReady);
  const pianoLoading = useStudioStore((s) => s.pianoLoading);
  const pianoStatus = useStudioStore((s) => s.pianoStatus);
  const activeTimbreId = useStudioStore((s) => s.activeTimbreId);

  const sessions = useTranscribeStore((s) => s.sessions);
  const activeSessionId = useTranscribeStore((s) => s.activeSessionId);
  const restoredFromDraft = useTranscribeStore((s) => s.restoredFromDraft);
  const unsavedProofread = useTranscribeStore((s) => s.unsavedProofread);
  const listenSource = useTranscribeStore((s) => s.listenSource);
  const previewTab = useTranscribeStore((s) => s.previewTab);
  const trackMode = useTranscribeStore((s) => s.trackMode);
  const variant = useTranscribeStore((s) => s.variant);
  const autoOpenStudio = useTranscribeStore((s) => s.autoOpenStudio);
  const bpmInput = useTranscribeStore((s) => s.bpmInput);
  const timeSig = useTranscribeStore((s) => s.timeSig);
  const metronome = useTranscribeStore((s) => s.metronome);
  const setListenSource = useTranscribeStore((s) => s.setListenSource);
  const setPreviewTab = useTranscribeStore((s) => s.setPreviewTab);
  const handleTrackModeChange = useTranscribeStore((s) => s.setTrackMode);
  const setVariant = useTranscribeStore((s) => s.setVariant);
  const setAutoOpenStudio = useTranscribeStore((s) => s.setAutoOpenStudio);
  const setBpmInput = useTranscribeStore((s) => s.setBpmInput);
  const setTimeSig = useTranscribeStore((s) => s.setTimeSig);
  const setMetronome = useTranscribeStore((s) => s.setMetronome);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  );

  const [mode, setMode] = useState<Mode>('upload');
  const [phase, setPhase] = useState<RunPhase>(() => (activeSession ? 'done' : 'idle'));
  const [modelStatus, setModelStatus] = useState<TranscriberModelStatus>(() =>
    getTranscriberModelStatus(variant),
  );

  // Upload & waveform state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileUrl, setSelectedFileUrl] = useState<string | null>(null);
  const [fileDurationSec, setFileDurationSec] = useState<number | null>(null);
  const [wavePeaks, setWavePeaks] = useState<Float32Array | null>(null);
  const [dragging, setDragging] = useState(false);
  const uploadDropRef = useRef<HTMLElement>(null);
  const selectUploadFileRef = useRef<(f: File) => void>(() => {});
  useEffect(() => {
    if (mode !== 'upload') return;
    const el = uploadDropRef.current;
    if (!el) return;
    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      setDragging(true);
    };
    const onDragLeave = () => setDragging(false);
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const f = e.dataTransfer?.files?.[0];
      if (f) selectUploadFileRef.current(f);
    };
    el.addEventListener('dragover', onDragOver);
    el.addEventListener('dragleave', onDragLeave);
    el.addEventListener('drop', onDrop);
    return () => {
      el.removeEventListener('dragover', onDragOver);
      el.removeEventListener('dragleave', onDragLeave);
      el.removeEventListener('drop', onDrop);
    };
  }, [mode]);
  const [chunkProgress, setChunkProgress] = useState<{ completed: number; total: number } | null>(
    null,
  );

  // Live mic / system audio state (high-frequency meter/timer isolated in ref-backed channels)
  const [micSegmentsChannel] = useState(() => createRefChannel(0));
  const [micElapsedChannel] = useState(() => createRefChannel(0));
  const [activeSource, setActiveSource] = useState<CaptureSource>('mic');
  const [liveStats, setLiveStats] = useState<{ processed: number; queued: number }>({
    processed: 0,
    queued: 0,
  });
  const liveCtrlRef = useRef<LiveSessionController | null>(null);
  const canSystemAudio = supportsSystemAudioCapture();

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorRetry, setErrorRetry] = useState<'musicxml' | 'print' | null>(null);
  const [noteCountLive, setNoteCountLive] = useState(() => activeSession?.result.noteCount ?? 0);
  const [exportingMusicXml, setExportingMusicXml] = useState(false);
  const [exportingWav, setExportingWav] = useState(false);
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);

  // Screen-reader live region transition tracking (pre-mounted, empty when idle)
  const runSeqRef = useRef(0);
  const [completedSessionId, setCompletedSessionId] = useState<string | null>(null);
  const prevModelRef = useRef<{
    variant: TranscriberVariant;
    phase: TranscriberModelStatus['phase'];
  }>({
    variant: modelStatus.variant,
    phase: modelStatus.phase,
  });
  const [modelReadyAnnouncedVariant, setModelReadyAnnouncedVariant] =
    useState<TranscriberVariant | null>(null);
  const prevTimbreRef = useRef({
    loading: pianoLoading,
    ready: pianoReady,
    timbreId: activeTimbreId,
  });
  const timbreSeqRef = useRef(0);
  const [timbreLive, setTimbreLive] = useState<{ milestone: string; message: string }>({
    milestone: 'idle',
    message: '',
  });
  const prevSheetRenderingRef = useRef(false);
  const sheetCycleRef = useRef(0);
  const [sheetLive, setSheetLive] = useState<{ milestone: string; message: string }>({
    milestone: 'idle',
    message: '',
  });

  // Built-in playback state (Synth / Original / Mix)
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadChannel] = useState(() => createRefChannel(0));
  const origAudioRef = useRef<HTMLAudioElement | null>(null);
  const playheadRef = useRef(0);
  const reviewRef = useRef<{ start: number; end: number } | null>(null);
  const auditionId = useRef(0);
  const isPlayingRef = useRef(false);
  isPlayingRef.current = isPlaying;

  const publishPlayhead = useCallback(
    (sec: number) => {
      playheadRef.current = sec;
      playheadChannel.set(sec);
    },
    [playheadChannel],
  );

  const publishMicLevel = useCallback(
    (level: number) => {
      const segments = Math.max(0, Math.min(24, Math.round(level * 24)));
      micSegmentsChannel.set(segments);
    },
    [micSegmentsChannel],
  );

  const publishMicElapsed = useCallback(
    (sec: number) => {
      const wholeSec = Math.max(0, Math.floor(sec || 0));
      micElapsedChannel.set(wholeSec);
    },
    [micElapsedChannel],
  );

  // Canvases & live staff engraving refs
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetScrollRef = useRef<HTMLElement | null>(null);
  const notesRef = useRef<PreviewNote[]>(activeSession ? [...activeSession.notes] : []);
  const openMapRef = useRef<Map<number, PreviewNote>>(new Map());
  const frontierRef = useRef(activeSession?.durationSec ?? 0);
  const [liveSheetPages, setLiveSheetPages] = useState<string[]>(
    () => activeSession?.sheetPages ?? [],
  );
  const [sheetRendering, setSheetRendering] = useState(() =>
    Boolean(activeSession && engravingInFlight.has(activeSession.id)),
  );
  const sheetBusyRef = useRef(false);
  const sheetDirtyRef = useRef(false);
  const sheetTimerRef = useRef<number | null>(null);
  const previewRafRef = useRef<number | null>(null);
  const sheetCooldownUntilRef = useRef(0);
  const sheetGenRef = useRef(0);
  const lastRenderedCountRef = useRef(
    activeSession?.sheetPages.length ? activeSession.notes.length : 0,
  );
  const mountedRef = useRef(true);
  const settingsRef = useRef({ trackMode, bpmInput, timeSig, previewTab, phase });
  settingsRef.current = { trackMode, bpmInput, timeSig, previewTab, phase };

  const stopLocalPlayback = useCallback(
    (resetZero = false) => {
      auditionId.current++;
      reviewRef.current = null;
      pianoPlayer.stop(resetZero);
      const el = origAudioRef.current;
      if (el) {
        el.pause();
        if (resetZero) el.currentTime = 0;
      }
      setIsPlaying(false);
      if (resetZero) {
        publishPlayhead(0);
      }
    },
    [publishPlayhead],
  );

  useEffect(() => {
    setModelStatus(getTranscriberModelStatus(variant));
  }, [variant]);

  useEffect(() => {
    const prev = prevModelRef.current;
    if (
      modelStatus.variant === variant &&
      modelStatus.phase === 'ready' &&
      prev.variant === modelStatus.variant &&
      prev.phase !== 'ready'
    ) {
      setModelReadyAnnouncedVariant(modelStatus.variant);
    } else if (modelStatus.variant !== variant || modelStatus.phase !== 'ready') {
      setModelReadyAnnouncedVariant(null);
    }
    prevModelRef.current = { variant: modelStatus.variant, phase: modelStatus.phase };
  }, [modelStatus.phase, modelStatus.variant, variant]);

  useEffect(() => {
    const prev = prevTimbreRef.current;
    if (!prev.loading && pianoLoading) {
      timbreSeqRef.current += 1;
      setTimbreLive({
        milestone: `loading-${timbreSeqRef.current}`,
        message: display(pianoStatus) || t('加载音色中...'),
      });
    } else if (pianoReady && (!prev.ready || prev.loading || prev.timbreId !== activeTimbreId)) {
      timbreSeqRef.current += 1;
      setTimbreLive({
        milestone: `ready-${activeTimbreId}-${timbreSeqRef.current}`,
        message: display(pianoStatus) || t('{0} 就绪', t('钢琴音色')),
      });
    } else if (prev.loading && !pianoLoading && !pianoReady) {
      setTimbreLive({ milestone: 'idle', message: '' });
    }
    prevTimbreRef.current = { loading: pianoLoading, ready: pianoReady, timbreId: activeTimbreId };
  }, [pianoLoading, pianoReady, pianoStatus, activeTimbreId]);

  useEffect(() => {
    const prev = prevSheetRenderingRef.current;
    prevSheetRenderingRef.current = sheetRendering;
    if (!prev && sheetRendering) {
      sheetCycleRef.current += 1;
      setSheetLive({
        milestone: `engraving-${sheetCycleRef.current}`,
        message: t('排谱中…'),
      });
    } else if (prev && !sheetRendering) {
      if (liveSheetPages.length > 0) {
        setSheetLive({
          milestone: `engraved-${sheetCycleRef.current}`,
          message: t('{0} 就绪', t('五线谱')),
        });
      } else {
        setSheetLive({ milestone: 'idle', message: '' });
      }
    }
  }, [sheetRendering, liveSheetPages.length]);

  useEffect(() => {
    mountedRef.current = true;
    void useTranscribeStore.getState().hydrateDrafts();
    const unsub = subscribeTranscriberStatus((next) => {
      setModelStatus((cur) =>
        next.variant === cur.variant || next.phase === 'loading' ? next : cur,
      );
    });
    return () => {
      mountedRef.current = false;
      auditionId.current++;
      if (sheetTimerRef.current !== null) {
        window.clearTimeout(sheetTimerRef.current);
        sheetTimerRef.current = null;
      }
      if (previewRafRef.current !== null) {
        cancelAnimationFrame(previewRafRef.current);
        previewRafRef.current = null;
      }
      if (printFrameRef.current) {
        printFrameRef.current.remove();
        printFrameRef.current = null;
      }
      if (liveCtrlRef.current) {
        void liveCtrlRef.current.cancel();
        liveCtrlRef.current = null;
      }
      abortTranscription();
      pianoPlayer.stop(false);
      const studio = useStudioStore.getState();
      if (studio.scoreMidi) {
        const track = studio.getActiveTrackData();
        pianoPlayer.setTrack(track.notes, track.duration, track.pedals);
      }
      origAudioRef.current?.pause();
      useTranscribeStore.getState().setPendingUploadUrl(null);
      unsub();
    };
  }, []);

  // Warn before unloading when transcription is running or unsaved proofreading edits exist
  useEffect(() => {
    const shouldWarn =
      phase === 'running' || phase === 'finishing' || sheetRendering || unsavedProofread;
    if (!shouldWarn) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [phase, sheetRendering, unsavedProofread]);

  // Draw decoded upload waveform preview
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas || !wavePeaks) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const n = wavePeaks.length;
    const gap = 2;
    const barW = Math.max(1.5, (w - gap * (n - 1)) / n);
    const mid = h / 2;
    ctx.fillStyle = '#141311';
    for (let i = 0; i < n; i++) {
      const amp = Math.max(3, wavePeaks[i] * (h - 8));
      const x = i * (barW + gap);
      ctx.globalAlpha = 0.25 + wavePeaks[i] * 0.65;
      ctx.fillRect(x, mid - amp / 2, barW, amp);
    }
    ctx.globalAlpha = 1;
  }, [wavePeaks]);

  // Draw piano roll canvas (live during transcription, scrubbable with red playhead when done)
  const drawPreview = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#faf9f5';
    ctx.fillRect(0, 0, w, h);

    const minPitch = 28;
    const maxPitch = 100;
    const pitchSpan = maxPitch - minPitch;
    const notes = notesRef.current;
    const totalDur = Math.max(10, frontierRef.current + 1.0);
    const isRunningNow = settingsRef.current.phase === 'running';
    const viewSpan = isRunningNow ? Math.min(totalDur, 30) : totalDur;
    const viewStart = isRunningNow ? Math.max(0, totalDur - viewSpan) : 0;

    // Subtle C-octave lines
    ctx.strokeStyle = '#ebe7de';
    ctx.lineWidth = 1;
    for (let p = 36; p <= 96; p += 12) {
      const y = h - ((p - minPitch) / pitchSpan) * h;
      ctx.beginPath();
      ctx.moveTo(0, Math.round(y) + 0.5);
      ctx.lineTo(w, Math.round(y) + 0.5);
      ctx.stroke();
    }

    // Vertical time ticks (every 5s)
    const tickStep = viewSpan > 60 ? 15 : viewSpan > 30 ? 10 : 5;
    const firstTick = Math.ceil(viewStart / tickStep) * tickStep;
    ctx.fillStyle = '#78746c';
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    for (let sec = firstTick; sec < viewStart + viewSpan; sec += tickStep) {
      const x = ((sec - viewStart) / viewSpan) * w;
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, h);
      ctx.stroke();
      ctx.fillText(`${sec}s`, x + 4, 12);
    }

    // Notes
    const noteH = Math.max(2.5, (h / pitchSpan) * 0.86);
    for (const n of notes) {
      if (n.end < viewStart || n.start > viewStart + viewSpan) continue;
      const x0 = ((Math.max(n.start, viewStart) - viewStart) / viewSpan) * w;
      const x1 =
        ((Math.min(Math.max(n.end, n.start + 0.06), viewStart + viewSpan) - viewStart) / viewSpan) *
        w;
      const clampedPitch = Math.max(minPitch, Math.min(maxPitch - 1, n.pitch));
      const y = h - ((clampedPitch - minPitch + 0.5) / pitchSpan) * h - noteH / 2;
      const active =
        !isRunningNow && playheadRef.current >= n.start && playheadRef.current <= n.end;
      ctx.fillStyle = active
        ? '#c8361f'
        : n.instrument === 'acoustic_piano'
          ? '#141311'
          : '#78746c';
      ctx.fillRect(x0, y, Math.max(2, x1 - x0), noteH);
    }

    // Red pencil frontier (running) or playback cursor (done)
    const cursorT = isRunningNow ? frontierRef.current : playheadRef.current;
    if (cursorT > 0) {
      const fx = ((cursorT - viewStart) / viewSpan) * w;
      ctx.strokeStyle = '#c8361f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx, 0);
      ctx.lineTo(fx, h);
      ctx.stroke();
    }
  }, []);

  const cancelScheduledPreviewDraw = useCallback(() => {
    if (previewRafRef.current !== null) {
      cancelAnimationFrame(previewRafRef.current);
      previewRafRef.current = null;
    }
  }, []);

  const schedulePreviewDraw = useCallback(() => {
    if (settingsRef.current.previewTab !== 'roll') return;
    if (previewRafRef.current !== null) return;
    previewRafRef.current = requestAnimationFrame(() => {
      previewRafRef.current = null;
      if (!mountedRef.current || settingsRef.current.previewTab !== 'roll') return;
      drawPreview();
    });
  }, [drawPreview]);

  useEffect(() => {
    drawPreview();
    const onResize = () => drawPreview();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [drawPreview]);

  // Sync local preview state when IndexedDB drafts hydrate asynchronously on mount
  useEffect(() => {
    if (!activeSession || phase !== 'idle') return;
    notesRef.current = [...activeSession.notes];
    frontierRef.current = activeSession.durationSec;
    lastRenderedCountRef.current = activeSession.sheetPages.length ? activeSession.notes.length : 0;
    setNoteCountLive(activeSession.result.noteCount);
    setLiveSheetPages(activeSession.sheetPages);
    setPhase('done');
    drawPreview();
  }, [activeSession, phase, drawPreview]);

  // Sync playhead timer when playing inside Transcribe Studio
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    const tick = () => {
      if (!isPlayingRef.current) return;
      const dur = activeSession?.durationSec ?? 0;
      let cur = playheadRef.current;
      if (listenSource === 'original' && origAudioRef.current) {
        cur = origAudioRef.current.currentTime;
        if (origAudioRef.current.ended || (dur > 0 && cur >= dur + 0.5)) {
          stopLocalPlayback(true);
          return;
        }
      } else {
        cur = pianoPlayer.getCurrentTime();
        if (!pianoPlayer.isPlaying) {
          stopLocalPlayback(false);
          return;
        }
      }
      const review = reviewRef.current;
      if (review && cur >= review.end) {
        stopLocalPlayback(false);
        publishPlayhead(review.start);
        return;
      }
      publishPlayhead(cur);
      if (settingsRef.current.previewTab === 'roll') drawPreview();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, listenSource, activeSession, drawPreview, publishPlayhead, stopLocalPlayback]);

  const engraveMidiToPages = useCallback(async (midiBytes: Uint8Array<ArrayBuffer>, title = '') => {
    const xml = convertMidiToMusicXml(midiBytes, {
      title,
      creator: '',
      muteChannels: [9],
    });
    const pages = await renderMusicXmlToSvgPages(xml);
    return { xml, pages };
  }, []);

  const runLiveSheetRender = useCallback(async () => {
    if (sheetBusyRef.current) {
      sheetDirtyRef.current = true;
      return;
    }
    const snapshot = notesRef.current.map((n) => ({
      instrument: n.instrument,
      pitch: n.pitch,
      start: n.start,
      end: n.end,
    }));
    if (snapshot.length < 2) return;
    if (snapshot.length === lastRenderedCountRef.current && liveSheetPages.length > 0) return;

    const gen = sheetGenRef.current;
    const renderStart = performance.now();
    sheetBusyRef.current = true;
    sheetDirtyRef.current = false;
    setSheetRendering(true);
    try {
      const { trackMode: tm, bpmInput: bi, timeSig: ts } = settingsRef.current;
      const { bpm, timeSigNum, timeSigDen } = parseSettingsFrom(bi, ts);
      const { bytes } = buildMidiBytes(snapshot, {
        bpm,
        timeSigNum,
        timeSigDen,
        pianoOnly: tm !== 'multi_instrument',
      });
      const { pages } = await engraveMidiToPages(bytes, '');
      if (!mountedRef.current || gen !== sheetGenRef.current) return;
      lastRenderedCountRef.current = snapshot.length;
      setLiveSheetPages(pages);
      requestAnimationFrame(() => {
        const el = sheetScrollRef.current;
        if (el && settingsRef.current.phase === 'running') {
          el.scrollTop = el.scrollHeight;
        }
      });
    } catch {
      // Ignore transient engraving errors on incomplete live fragments
    } finally {
      const finishedAt = performance.now();
      const cooldownMs = computeLiveSheetCooldownMs(finishedAt - renderStart);
      sheetCooldownUntilRef.current = finishedAt + cooldownMs;
      sheetBusyRef.current = false;
      if (mountedRef.current) setSheetRendering(false);
      if (
        mountedRef.current &&
        sheetDirtyRef.current &&
        gen === sheetGenRef.current &&
        settingsRef.current.previewTab === 'sheet'
      ) {
        sheetDirtyRef.current = false;
        if (sheetTimerRef.current !== null) {
          window.clearTimeout(sheetTimerRef.current);
        }
        sheetTimerRef.current = window.setTimeout(() => {
          sheetTimerRef.current = null;
          void runLiveSheetRender();
        }, cooldownMs);
      }
    }
  }, [engraveMidiToPages, liveSheetPages.length]);

  const scheduleLiveSheetRender = useCallback(
    (immediate = false) => {
      if (settingsRef.current.previewTab !== 'sheet') return;
      if (notesRef.current.length < 2) return;
      if (immediate) {
        if (sheetTimerRef.current !== null) {
          window.clearTimeout(sheetTimerRef.current);
          sheetTimerRef.current = null;
        }
        void runLiveSheetRender();
        return;
      }
      if (sheetBusyRef.current) {
        sheetDirtyRef.current = true;
        return;
      }
      if (sheetTimerRef.current !== null) return;
      const delayMs = Math.max(
        LIVE_SHEET_MIN_COOLDOWN_MS,
        Math.ceil(sheetCooldownUntilRef.current - performance.now()),
      );
      sheetTimerRef.current = window.setTimeout(() => {
        sheetTimerRef.current = null;
        void runLiveSheetRender();
      }, delayMs);
    },
    [runLiveSheetRender],
  );

  useEffect(() => {
    cancelScheduledPreviewDraw();
    if (previewTab === 'roll') {
      drawPreview();
    } else if (notesRef.current.length >= 2 && liveSheetPages.length === 0) {
      scheduleLiveSheetRender(true);
    }
  }, [
    previewTab,
    cancelScheduledPreviewDraw,
    drawPreview,
    liveSheetPages.length,
    scheduleLiveSheetRender,
  ]);

  const selectUploadFile = useCallback(
    (f: File) => {
      stopLocalPlayback(true);
      setSelectedFile(f);
      setFileDurationSec(null);
      setWavePeaks(null);
      setErrorMsg(null);
      const url = URL.createObjectURL(f);
      useTranscribeStore.getState().setPendingUploadUrl(url);
      setSelectedFileUrl(url);
      // Lightweight background waveform decode for visual feedback
      void decodeAudioFileTo16k(f)
        .then(({ pcm16k, durationSec }) => {
          if (!mountedRef.current) return;
          setFileDurationSec(durationSec);
          setWavePeaks(computeWaveformPeaks(pcm16k));
        })
        .catch(() => {
          // Format error will surface cleanly when user starts transcription
        });
    },
    [stopLocalPlayback],
  );
  selectUploadFileRef.current = selectUploadFile;

  const resetPreview = () => {
    stopLocalPlayback(true);
    cancelScheduledPreviewDraw();
    sheetGenRef.current++;
    sheetDirtyRef.current = false;
    sheetCooldownUntilRef.current = 0;
    lastRenderedCountRef.current = 0;
    if (sheetTimerRef.current !== null) {
      window.clearTimeout(sheetTimerRef.current);
      sheetTimerRef.current = null;
    }
    notesRef.current = [];
    openMapRef.current.clear();
    frontierRef.current = 0;
    setLiveSheetPages([]);
    setSheetRendering(false);
    setSheetLive({ milestone: 'idle', message: '' });
    setCompletedSessionId(null);
    setNoteCountLive(0);
    setErrorMsg(null);
    drawPreview();
  };

  const handleNoteBatch = useCallback(
    (events: LiveNoteEvent[]) => {
      let added = 0;
      for (const ev of events) {
        if (ev.type === 'start' && ev.pitch !== undefined && ev.start !== undefined) {
          const note: PreviewNote = {
            index: ev.index,
            pitch: ev.pitch,
            start: ev.start,
            end: ev.start + 0.08,
            instrument: ev.instrument ?? 'acoustic_piano',
          };
          notesRef.current.push(note);
          openMapRef.current.set(ev.index, note);
          if (ev.start > frontierRef.current) frontierRef.current = ev.start;
          added++;
        } else if (ev.type === 'end' && ev.end !== undefined) {
          const open = openMapRef.current.get(ev.index);
          if (open) {
            open.end = Math.max(open.start + 0.04, ev.end);
            openMapRef.current.delete(ev.index);
          }
          if (ev.end > frontierRef.current) frontierRef.current = ev.end;
        }
      }
      if (added > 0) {
        setNoteCountLive(notesRef.current.length);
        scheduleLiveSheetRender(false);
      }
      schedulePreviewDraw();
    },
    [schedulePreviewDraw, scheduleLiveSheetRender],
  );

  const parseSettings = () => parseSettingsFrom(bpmInput, timeSig);

  const ensureSynthForSession = useCallback(
    async (sess: SessionItem) => {
      const targetTimbre = sess.isMultiInstrument
        ? GM_TIMBRE_ID
        : activeTimbreId === GM_TIMBRE_ID
          ? DEFAULT_TIMBRE_ID
          : activeTimbreId;
      if (!pianoPlayer.ready || pianoPlayer.activePresetId !== targetTimbre) {
        await switchTimbre(targetTimbre, false);
      }
      pianoPlayer.setTrack(sess.playableNotes, sess.durationSec);
    },
    [activeTimbreId, switchTimbre],
  );

  const openResultInStudio = useCallback(
    (res: TranscriptionDoneResult, musicXml?: string | null, openStand = false) => {
      stopLocalPlayback(true);
      if (res.noteCount <= 0) {
        setErrorMsg(t('未识别到有效音符，请尝试切换「任意曲子转纯钢琴谱」模式或检查音频音量。'));
        return;
      }
      const cleanTitle =
        res.midiFile.name
          .replace(/\.mid$/i, '')
          .replace(/[_-]+/g, ' ')
          .trim() || t('听音扒谱');
      const takeLabel = t('{0} 扒谱', TRANSCRIBER_MODELS[res.variant].shortLabel);
      openPerformanceMidi(res.midiBytes, cleanTitle, takeLabel, undefined, {
        autoShowSheet: true,
        returnOrigin: 'transcribe',
        suppressMissingOriginal: true,
        musicXmlText: musicXml ?? res.musicXml,
      });
      if (openStand) {
        navigate(standHref('', 'track'));
      } else {
        onOpenStudio();
      }
    },
    [openPerformanceMidi, onOpenStudio, stopLocalPlayback],
  );

  const engraveFinalSession = useCallback(
    async (id: string, res: TranscriptionDoneResult, cleanTitle: string) => {
      if (engravingInFlight.has(id)) return;
      engravingInFlight.add(id);
      if (mountedRef.current && useTranscribeStore.getState().activeSessionId === id) {
        setSheetRendering(true);
      }
      try {
        let xml: string;
        let pages: string[];
        if (res.musicXml) {
          try {
            xml = res.musicXml;
            pages = await renderMusicXmlToSvgPages(xml);
          } catch {
            const fallback = await engraveMidiToPages(res.midiBytes, cleanTitle);
            xml = fallback.xml;
            pages = fallback.pages;
          }
        } else {
          const engraved = await engraveMidiToPages(res.midiBytes, cleanTitle);
          xml = engraved.xml;
          pages = engraved.pages;
        }
        useTranscribeStore
          .getState()
          .updateSession(id, (item) => ({ ...item, sheetPages: pages, musicXml: xml }));
        if (mountedRef.current && useTranscribeStore.getState().activeSessionId === id) {
          setLiveSheetPages(pages);
          if (sheetScrollRef.current) sheetScrollRef.current.scrollTop = 0;
        }
      } catch {
        // Keep last live-engraved pages
      } finally {
        engravingInFlight.delete(id);
        if (mountedRef.current && useTranscribeStore.getState().activeSessionId === id) {
          setSheetRendering(false);
        }
      }
    },
    [engraveMidiToPages],
  );

  useEffect(() => {
    if (phase !== 'done' || !activeSession) return;
    if (activeSession.sheetPages.length > 0) {
      setLiveSheetPages(activeSession.sheetPages);
      setSheetRendering(false);
      return;
    }
    if (activeSession.result.noteCount > 0) {
      if (engravingInFlight.has(activeSession.id)) {
        setSheetRendering(true);
      } else {
        void engraveFinalSession(activeSession.id, activeSession.result, activeSession.title);
      }
    }
  }, [activeSession, engraveFinalSession, phase]);

  const finishTranscription = useCallback(
    async (res: TranscriptionDoneResult, originalUrl: string | null) => {
      if (res.noteCount <= 0) {
        setPhase('idle');
        setErrorMsg(t('未识别到有效音符，请尝试切换「任意曲子转纯钢琴谱」模式或检查音频音量。'));
        return;
      }

      const cleanTitle =
        res.midiFile.name
          .replace(/\.mid$/i, '')
          .replace(/[_-]+/g, ' ')
          .trim() || t('听音扒谱');
      const {
        notes: playableNotes,
        durationSec,
        isMultiInstrument,
      } = parseMidiToPlayable(res.midiBytes);
      const id = `tx_${Date.now()}`;
      const newSession: SessionItem = {
        id,
        title: cleanTitle,
        result: res,
        trackMode,
        notes: [...notesRef.current],
        playableNotes,
        durationSec,
        isMultiInstrument,
        originalUrl,
        sheetPages: liveSheetPages,
        musicXml: res.musicXml ?? null,
      };

      useTranscribeStore.getState().addSession(newSession);
      setCompletedSessionId(id);
      setPhase('done');

      if (autoOpenStudio) {
        void engraveFinalSession(id, res, cleanTitle);
        openResultInStudio(res, res.musicXml);
        return;
      }

      // Warm matching synth soundfont & produce final MusicXML + engraved SVG pages in parallel
      void ensureSynthForSession(newSession).catch(() => {});
      await engraveFinalSession(id, res, cleanTitle);
    },
    [
      autoOpenStudio,
      engraveFinalSession,
      ensureSynthForSession,
      liveSheetPages,
      openResultInStudio,
      trackMode,
    ],
  );

  const trial = useGuestAllowance('transcribe', publishableKey);
  const handleStartUploadTranscribe = async () => {
    if (!selectedFile || !trial.allow()) return;
    trackTranscription('started', { tool: 'transcribe', inputType: 'file', model: variant });
    runSeqRef.current += 1;
    resetPreview();
    setPhase('running');
    setChunkProgress({ completed: 0, total: 1 });
    const { bpm, timeSigNum, timeSigDen } = parseSettings();

    try {
      const res = await transcribeAudioFile(selectedFile, {
        variant,
        trackMode,
        bpm,
        timeSigNum,
        timeSigDen,
        onNotes: handleNoteBatch,
        onProgress: (completed, total) => {
          setChunkProgress({ completed, total });
          if (completed > 0) scheduleLiveSheetRender(true);
        },
      });
      await finishTranscription(res, selectedFileUrl);
      trackTranscription('completed', {
        tool: 'transcribe',
        inputType: 'file',
        model: variant,
        outcome: 'success',
      });
    } catch (err) {
      trackTranscription('completed', {
        tool: 'transcribe',
        inputType: 'file',
        model: variant,
        outcome: 'error',
      });
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t('音频扒谱失败，请检查音频格式后重试，或换用较短的录音片段。'),
      );
      setPhase('idle');
    }
  };

  const handleStartCapture = async (source: CaptureSource) => {
    if (!trial.allow()) return;
    trackTranscription('started', { tool: 'transcribe', inputType: 'mic', model: variant });
    runSeqRef.current += 1;
    resetPreview();
    setActiveSource(source);
    publishMicLevel(0);
    publishMicElapsed(0);
    setLiveStats({ processed: 0, queued: 0 });
    setPhase('running');
    const { bpm, timeSigNum, timeSigDen } = parseSettings();

    try {
      const ctrl = await startLiveRecordingTranscription({
        variant,
        source,
        trackMode,
        bpm,
        timeSigNum,
        timeSigDen,
        metronomeEnabled: source === 'mic' && metronome,
        onLevel: publishMicLevel,
        onElapsed: publishMicElapsed,
        onExternalStop: () => {
          void handleStopMic();
        },
        onNotes: handleNoteBatch,
        onLiveProgress: (processed, queued) => {
          setLiveStats({ processed, queued });
          if (processed > 0) scheduleLiveSheetRender(true);
        },
      });
      liveCtrlRef.current = ctrl;
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : source === 'system'
            ? t('无法内录标签页/系统声音，请确认已勾选「共享音频」。')
            : t('无法启动麦克风录音，请确认已授予麦克风权限。'),
      );
      setPhase('idle');
    }
  };

  const handleStopMic = async () => {
    const ctrl = liveCtrlRef.current;
    if (!ctrl) return;
    liveCtrlRef.current = null;
    setPhase('finishing');
    publishMicLevel(0);
    try {
      const res = await ctrl.stopAndFinish();
      await finishTranscription(res, null);
      trackTranscription('completed', {
        tool: 'transcribe',
        inputType: 'mic',
        model: variant,
        outcome: 'success',
      });
    } catch (err) {
      trackTranscription('completed', {
        tool: 'transcribe',
        inputType: 'mic',
        model: variant,
        outcome: 'error',
      });
      setErrorMsg(err instanceof Error ? err.message : t('实时录音扒谱失败。'));
      setPhase('idle');
    } finally {
      publishMicElapsed(0);
    }
  };

  const handleCancel = async () => {
    if (liveCtrlRef.current) {
      await liveCtrlRef.current.cancel();
      liveCtrlRef.current = null;
    } else {
      abortTranscription();
    }
    setPhase('idle');
    publishMicLevel(0);
    publishMicElapsed(0);
    setChunkProgress(null);
    setCompletedSessionId(null);
    setSheetLive({ milestone: 'idle', message: '' });
  };

  const handleClearDrafts = async () => {
    if (phase === 'running' || phase === 'finishing' || sheetRendering) return;
    resetPreview();
    setPhase('idle');
    setErrorRetry(null);
    await useTranscribeStore.getState().clearDrafts();
  };

  // Switch between session history items
  const handleSelectSession = (sess: SessionItem) => {
    if (phase === 'running' || phase === 'finishing' || sheetRendering) return;
    stopLocalPlayback(true);
    setErrorMsg(null);
    setErrorRetry(null);
    setCompletedSessionId(null);
    useTranscribeStore.getState().selectSession(sess.id);
    setPhase('done');
    notesRef.current = [...sess.notes];
    frontierRef.current = sess.durationSec;
    setNoteCountLive(sess.result.noteCount);
    setLiveSheetPages(sess.sheetPages);
    drawPreview();
    void ensureSynthForSession(sess).catch(() => {});
  };

  // Built-in A/B playback controls
  const startPlaybackAt = useCallback(
    async (sec: number, srcMode: ListenSource, end?: number) => {
      if (!activeSession) return;
      const request = ++auditionId.current;
      reviewRef.current = end === undefined ? null : { start: sec, end };
      pianoPlayer.stop(false);
      origAudioRef.current?.pause();
      setIsPlaying(false);
      const clamped = Math.max(0, Math.min(sec, activeSession.durationSec));
      publishPlayhead(clamped);

      const useSynth = srcMode === 'synth' || srcMode === 'mix';
      const useOrig =
        (srcMode === 'original' || srcMode === 'mix') && Boolean(activeSession.originalUrl);

      if (useSynth) {
        await ensureSynthForSession(activeSession);
        if (request !== auditionId.current) return;
      } else {
        pianoPlayer.stop(false);
      }

      if (useOrig && origAudioRef.current) {
        origAudioRef.current.volume = srcMode === 'mix' ? 0.42 : 1.0;
        origAudioRef.current.currentTime = clamped;
        await origAudioRef.current.play().catch(() => {});
        if (request !== auditionId.current) return;
      } else if (origAudioRef.current) {
        origAudioRef.current.pause();
      }

      if (useSynth) {
        await pianoPlayer.play(clamped, () => {
          stopLocalPlayback(true);
        });
      }
      if (request === auditionId.current) setIsPlaying(true);
    },
    [activeSession, ensureSynthForSession, publishPlayhead, stopLocalPlayback],
  );

  const handleTogglePlay = async () => {
    if (!activeSession) return;
    if (isPlaying) {
      stopLocalPlayback(false);
      return;
    }
    const startAt =
      playheadRef.current >= activeSession.durationSec - 0.1 ? 0 : playheadRef.current;
    await startPlaybackAt(startAt, listenSource);
  };

  const handleSwitchListenSource = async (next: ListenSource) => {
    if (next !== 'synth' && !activeSession?.originalUrl) return;
    setListenSource(next);
    if (isPlaying) {
      await startPlaybackAt(playheadRef.current, next);
    }
  };

  const handleSeek = useCallback(
    (sec: number) => {
      if (!activeSession) return;
      publishPlayhead(sec);
      drawPreview();
      if (isPlayingRef.current) {
        void startPlaybackAt(sec, listenSource);
      } else if (origAudioRef.current) {
        origAudioRef.current.currentTime = sec;
      }
    },
    [activeSession, drawPreview, listenSource, publishPlayhead, startPlaybackAt],
  );

  const handleCanvasKeyDown = useCallback(
    (e: KeyboardEvent<HTMLCanvasElement>) => {
      if (
        !activeSession ||
        phase === 'running' ||
        phase === 'finishing' ||
        activeSession.durationSec <= 0
      )
        return;
      const step = e.shiftKey ? 5 : 1;
      let nextSec: number | null = null;
      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
          nextSec = playheadRef.current - step;
          break;
        case 'ArrowRight':
        case 'ArrowUp':
          nextSec = playheadRef.current + step;
          break;
        case 'PageDown':
          nextSec = playheadRef.current - 10;
          break;
        case 'PageUp':
          nextSec = playheadRef.current + 10;
          break;
        case 'Home':
          nextSec = 0;
          break;
        case 'End':
          nextSec = activeSession.durationSec;
          break;
        default:
          return;
      }
      e.preventDefault();
      handleSeek(Math.max(0, Math.min(activeSession.durationSec, nextSec)));
    },
    [activeSession, handleSeek, phase],
  );

  const auditionBar = useCallback(
    (start: number, end: number, source: 'synth' | 'original') => {
      setListenSource(source);
      void startPlaybackAt(start, source, end);
    },
    [setListenSource, startPlaybackAt],
  );

  const applyCorrection = useCallback(
    async (bytes: Uint8Array<ArrayBuffer>) => {
      if (!activeSession || sheetRendering) return false;
      stopLocalPlayback(false);
      setSheetRendering(true);
      setErrorMsg(null);
      const session = activeSession;
      const generation = sheetGenRef.current;
      try {
        const { notes: playableNotes, durationSec, isMultiInstrument } = parseMidiToPlayable(bytes);
        const notes = playableNotes.map((n, index) => ({
          index,
          pitch: n.p,
          start: n.s,
          end: n.s + n.d,
          instrument: n.ch === 9 ? 'drums' : 'piano',
        }));
        const { xml, pages } = await engraveMidiToPages(bytes, session.title);
        if (!mountedRef.current || sheetGenRef.current !== generation) return false;
        const result = {
          ...session.result,
          midiBytes: bytes,
          noteCount: notes.length,
          midiFile: new File([bytes], session.result.midiFile.name, { type: 'audio/midi' }),
        };
        const next = {
          ...session,
          result,
          notes,
          playableNotes,
          isMultiInstrument,
          durationSec,
          musicXml: xml,
          sheetPages: pages,
        };
        useTranscribeStore.getState().updateSession(session.id, () => next);
        notesRef.current = notes;
        frontierRef.current = durationSec;
        setNoteCountLive(notes.length);
        setLiveSheetPages(pages);
        publishPlayhead(Math.min(playheadRef.current, durationSec));
        drawPreview();
        return true;
      } catch {
        setErrorMsg(t('重新排版失败，请重试。'));
        return false;
      } finally {
        if (mountedRef.current) setSheetRendering(false);
      }
    },
    [
      activeSession,
      sheetRendering,
      stopLocalPlayback,
      engraveMidiToPages,
      drawPreview,
      publishPlayhead,
    ],
  );

  // Exports right inside standalone Transcribe Studio
  const handleDownloadMidi = () => {
    if (!activeSession) return;
    const blob = new Blob([activeSession.result.midiBytes], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeSession.result.midiFile.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const handleDownloadMusicXml = async () => {
    if (!activeSession || exportingMusicXml) return;
    setExportingMusicXml(true);
    setErrorMsg(null);
    setErrorRetry(null);
    try {
      let xml = activeSession.musicXml;
      if (!xml) {
        const res = await engraveMidiToPages(activeSession.result.midiBytes, activeSession.title);
        xml = res.xml;
        useTranscribeStore.getState().updateSession(activeSession.id, (item) => ({
          ...item,
          musicXml: xml,
          sheetPages: item.sheetPages.length > 0 ? item.sheetPages : res.pages,
        }));
      }
      const blob = new Blob([xml], { type: 'application/vnd.recordare.musicxml+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeSession.title}.musicxml`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message ? err.message : t('MusicXML 导出失败，请重试。'),
      );
      setErrorRetry('musicxml');
    } finally {
      if (mountedRef.current) setExportingMusicXml(false);
    }
  };

  const handleExportWav = async () => {
    if (!activeSession || exportingWav) return;
    setExportingWav(true);
    setErrorMsg(null);
    setErrorRetry(null);
    try {
      await ensureSynthForSession(activeSession);
      const blob = await pianoPlayer.renderOfflineWav(
        activeSession.playableNotes,
        activeSession.durationSec,
        0.24,
        activeSession.isMultiInstrument ? 0.15 : 0.45,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeSession.title}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('WAV 导出失败'));
    } finally {
      if (mountedRef.current) setExportingWav(false);
    }
  };

  const handlePrintSheet = () => {
    if (!liveSheetPages.length) return;
    setErrorMsg(null);
    setErrorRetry(null);
    const title = activeSession?.title ?? t('听音扒谱');
    const win = window.open('', '_blank', 'width=960,height=1100');
    if (win) {
      try {
        populatePrintDocument(win.document, title, liveSheetPages);
        win.focus();
        setTimeout(() => {
          try {
            win.print();
          } catch {
            if (mountedRef.current) {
              setErrorMsg(t('无法打开打印窗口，请允许浏览器弹出窗口后重试。'));
              setErrorRetry('print');
            }
          }
        }, 250);
        return;
      } catch {
        // Fall through to hidden iframe fallback
      }
    }

    // Fallback: hidden printable iframe when browser blocks popups
    if (printFrameRef.current) {
      printFrameRef.current.remove();
      printFrameRef.current = null;
    }
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.tabIndex = -1;
    iframe.style.cssText =
      'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;pointer-events:none;';
    try {
      document.body.append(iframe);
      printFrameRef.current = iframe;
      const iframeDoc = iframe.contentDocument;
      const iframeWin = iframe.contentWindow;
      if (!iframeDoc || !iframeWin || typeof iframeWin.print !== 'function') {
        throw new Error('Printable frame unavailable');
      }
      populatePrintDocument(iframeDoc, title, liveSheetPages);
      const cleanup = () => {
        if (printFrameRef.current === iframe) {
          printFrameRef.current = null;
        }
        iframe.remove();
      };
      iframeWin.addEventListener?.('afterprint', cleanup, { once: true });
      window.setTimeout(cleanup, 60_000);
      iframeWin.focus();
      iframeWin.print();
    } catch {
      iframe.remove();
      if (printFrameRef.current === iframe) printFrameRef.current = null;
      setErrorMsg(t('无法打开打印窗口，请允许浏览器弹出窗口后重试。'));
      setErrorRetry('print');
    }
  };

  const handleImportToEditor = async () => {
    if (!activeSession) return;
    stopLocalPlayback(true);
    const fileToImport = activeSession.musicXml
      ? new File([activeSession.musicXml], `${activeSession.title}.musicxml`, {
          type: 'application/vnd.recordare.musicxml+xml',
        })
      : activeSession.result.midiFile;
    const ok = await importFile(fileToImport);
    if (ok) onImported();
  };

  const busy = phase === 'running' || phase === 'finishing';
  const selectedModel = TRANSCRIBER_MODELS[variant];
  const selectedModelReady = modelStatus.phase === 'ready' && modelStatus.variant === variant;
  const selectedModelError = modelStatus.phase === 'error' && modelStatus.variant === variant;
  const progressPct =
    modelStatus.phase === 'loading'
      ? Math.round(modelStatus.progress * 100)
      : chunkProgress && chunkProgress.total > 0
        ? Math.round((chunkProgress.completed / chunkProgress.total) * 100)
        : 0;

  const modelPctBucket =
    Math.floor(Math.max(0, Math.min(100, Math.round(modelStatus.progress * 100))) / 25) * 25;
  const modelMilestone = selectedModelError
    ? `error-${variant}-${modelStatus.message}`
    : modelStatus.phase === 'loading'
      ? `loading-${modelStatus.variant}-${modelPctBucket}`
      : selectedModelReady && modelReadyAnnouncedVariant === variant
        ? `ready-${variant}`
        : 'idle';
  const modelAnnouncement = selectedModelError
    ? modelStatus.message && modelStatus.message !== t('模型加载异常')
      ? `${t('模型加载异常')}：${modelStatus.message}`
      : t('模型加载异常')
    : modelStatus.phase === 'loading'
      ? `${modelStatus.message} ${modelPctBucket}%`
      : selectedModelReady && modelReadyAnnouncedVariant === variant
        ? t('{0} 已就绪', selectedModel.shortLabel)
        : '';

  let runMilestone = 'idle';
  let runAnnouncement = '';
  if (phase === 'done' && activeSession && activeSession.id === completedSessionId) {
    runMilestone = `done-${activeSession.id}`;
    runAnnouncement = t(
      '扒谱完成：{0} 个音符 · 估算速度 {1} BPM',
      activeSession.result.noteCount,
      activeSession.result.bpm,
    );
  } else if (mode === 'upload' && phase === 'running') {
    if (chunkProgress && chunkProgress.completed > 0 && chunkProgress.total > 0) {
      const uploadPct = Math.round((chunkProgress.completed / chunkProgress.total) * 100);
      const uploadBucket = Math.floor(Math.max(0, Math.min(100, uploadPct)) / 25) * 25;
      if (uploadBucket >= 25) {
        runMilestone = `upload-${runSeqRef.current}-${uploadBucket}`;
        runAnnouncement = `${t('音频扒谱进度')} ${uploadBucket}%`;
      } else {
        runMilestone = `upload-${runSeqRef.current}-start`;
        runAnnouncement = t('正在解码音轨…');
      }
    } else {
      runMilestone = `upload-${runSeqRef.current}-start`;
      runAnnouncement = t('正在解码音轨…');
    }
  } else if (mode === 'mic' && phase === 'running') {
    runMilestone = `mic-${runSeqRef.current}-running-${activeSource}`;
    runAnnouncement = activeSource === 'system' ? t('内录桌面 / 标签页声音') : t('实时录音');
  } else if (mode === 'mic' && phase === 'finishing') {
    runMilestone = `mic-${runSeqRef.current}-finishing`;
    runAnnouncement = t('正在完成尾音识别并排版五线谱…');
  }

  return (
    <div className="tx-studio">
      {/* Hidden original audio element for synchronized A/B comparison */}
      <audio
        ref={origAudioRef}
        src={activeSession?.originalUrl ?? undefined}
        preload="auto"
        className="hidden"
      >
        <track kind="captions" />
      </audio>

      {/* Editorial Studio Header */}
      <header className="tx-header work-title">
        <Jacket id={1} title="Opuslin" subtitle="Transcription" />
        <div>
          <div className="eyebrow">{t('独立离线扒谱工作室 · 音频仅在本机处理')}</div>
          <h1>{t('听音扒谱')}</h1>
          {trial.hint && <p className="trial-note">{trial.hint}</p>}
          {trial.gate}
          <p>
            {t(
              '上传录音或手机录屏、现场弹奏或桌面内录，实时生成五线谱，并支持原声对比回放与多格式导出。',
            )}
          </p>
        </div>

        <div className="tx-engine-pill" title={selectedModel.label}>
          <span
            className="tx-engine-dot"
            style={{
              backgroundColor: selectedModelReady
                ? '#141311'
                : selectedModelError
                  ? '#c8361f'
                  : '#9a958b',
            }}
          />
          <span>
            {selectedModelReady
              ? t('{0} 已就绪', selectedModel.shortLabel)
              : modelStatus.phase === 'loading'
                ? modelStatus.message
                : selectedModelError
                  ? t('模型加载异常')
                  : t('{0} · 本地按需缓存', selectedModel.shortLabel)}
          </span>
          {modelStatus.phase === 'loading' ? (
            <span className="font-mono text-xs text-foreground">
              {Math.round(modelStatus.progress * 100)}%
            </span>
          ) : !selectedModelReady ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-auto min-h-11 md:min-h-8 rounded-full px-3 text-xs"
              disabled={busy}
              onClick={() => preloadTranscriberModel(variant)}
            >
              <Sparkles size={12} />
              {t('预载')}
            </Button>
          ) : (
            <Badge variant="secondary" className="text-[11px]">
              {t('离线就绪')}
            </Badge>
          )}
        </div>
        <LiveStatus
          srOnly
          data-tx-live="model"
          politeness={selectedModelError ? 'assertive' : 'polite'}
          milestone={modelMilestone}
        >
          {modelAnnouncement}
        </LiveStatus>
      </header>

      {errorMsg && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{errorMsg}</span>
            <div className="flex flex-wrap items-center gap-2">
              {errorRetry === 'musicxml' && !busy && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={exportingMusicXml}
                  onClick={() => void handleDownloadMusicXml()}
                >
                  {t('重试')}
                </Button>
              )}
              {errorRetry === 'print' && !busy && (
                <Button type="button" size="sm" variant="outline" onClick={handlePrintSheet}>
                  {t('重试')}
                </Button>
              )}
              {!errorRetry && (variant === 'medium' || variant === 'piano') && !busy && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setVariant('small');
                    setErrorMsg(null);
                  }}
                >
                  {t('改用快速标准 (Small)')}
                </Button>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      <div className="tx-workspace">
        {/* Main Left Stage: Capture + Live Score + Built-in A/B Playback */}
        <div className="tx-main">
          {/* 1. Source Capture Deck */}
          <Card className="tx-card flex flex-col gap-4">
            <Tabs
              value={mode}
              onValueChange={(next) => setMode(next as Mode)}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <TabsList className="seg seg-sm" aria-label={t('扒谱方式')}>
                  <TabsTrigger value="upload" disabled={busy}>
                    <Upload size={13} />
                    {t('音频 / 录屏文件')}
                  </TabsTrigger>
                  <TabsTrigger value="mic" disabled={busy}>
                    <Mic size={13} />
                    {t('现场录音 / 内录')}
                  </TabsTrigger>
                </TabsList>
                {selectedFile && mode === 'upload' && (
                  <span className="tn whitespace-nowrap text-xs text-muted-foreground">
                    {fileDurationSec !== null ? `${fmtSec(fileDurationSec)} · ` : ''}
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </span>
                )}
              </div>

              <TabsContent value="upload">
                <section ref={uploadDropRef} className="tx-dropzone" data-dragging={dragging}>
                  {selectedFile ? (
                    <div className="flex w-full max-w-xl flex-col items-center gap-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <FileAudio size={16} className="shrink-0 text-ink-2" />
                        <span className="truncate">{selectedFile.name}</span>
                      </div>
                      {wavePeaks && <canvas ref={waveCanvasRef} className="tx-wave-canvas" />}
                    </div>
                  ) : (
                    <>
                      <div className="tx-drop-icon" aria-hidden="true">
                        <FileAudio size={20} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <p className="m-0 text-sm font-semibold text-foreground">
                          {t('拖入音乐文件或手机录屏视频')}
                        </p>
                        <p className="m-0 text-xs text-muted-foreground">
                          {t(
                            '支持 MP3、WAV、OGG、M4A、FLAC 与 MP4 / MOV 录屏（自动提取音轨，零上传）',
                          )}
                        </p>
                      </div>
                    </>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <FileUploadButton
                      variant={selectedFile ? 'outline' : 'default'}
                      accept="audio/*,video/*,.mp3,.wav,.ogg,.oga,.m4a,.aac,.flac,.opus,.mp4,.mov,.webm,.mkv"
                      disabled={busy}
                      onFileSelect={(files) => selectUploadFile(files[0])}
                    >
                      <Upload size={15} />
                      {selectedFile ? t('更换文件') : t('选择文件')}
                    </FileUploadButton>

                    {selectedFile && !busy && (
                      <Button type="button" onClick={handleStartUploadTranscribe}>
                        <AudioLines size={15} />
                        {t('开始扒谱')}
                      </Button>
                    )}

                    {busy && (
                      <Button type="button" variant="outline" onClick={handleCancel}>
                        <X size={15} />
                        {t('取消')}
                      </Button>
                    )}
                  </div>
                </section>
              </TabsContent>

              <TabsContent value="mic">
                <div className="tx-dropzone">
                  <LiveMicMeter
                    isRecording={phase === 'running'}
                    elapsedChannel={micElapsedChannel}
                    segmentsChannel={micSegmentsChannel}
                  />

                  <p className="m-0 max-w-md text-xs text-muted-foreground">
                    {phase === 'running'
                      ? activeSource === 'system'
                        ? t(
                            '正在无损内录桌面音频 · 已完成 {0} 段 / 队列 {1} 段',
                            liveStats.processed,
                            liveStats.queued,
                          )
                        : t(
                            '正在采集现场声音（已关闭人声降噪）· 已完成 {0} 段 / 队列 {1} 段',
                            liveStats.processed,
                            liveStats.queued,
                          )
                      : phase === 'finishing'
                        ? t('正在完成尾音识别并排版五线谱…')
                        : canSystemAudio
                          ? t('麦克风直录真钢/电钢，或直接内录电脑标签页与系统播放的音乐')
                          : t(
                              '点击开始现场录音；如需无损内录手机播放的音乐，可先用系统录屏再从「音频 / 录屏文件」导入。',
                            )}
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {phase !== 'running' && phase !== 'finishing' ? (
                      <>
                        <Button type="button" onClick={() => handleStartCapture('mic')}>
                          <Mic size={15} />
                          {t('开始麦克风录音')}
                        </Button>
                        {canSystemAudio && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleStartCapture('system')}
                          >
                            <MonitorSpeaker size={15} />
                            {t('内录桌面 / 标签页声音')}
                          </Button>
                        )}
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          disabled={phase === 'finishing'}
                          onClick={handleStopMic}
                          style={{ backgroundColor: '#c8361f', color: '#ffffff' }}
                        >
                          {phase === 'finishing' ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <Square size={14} />
                          )}
                          {phase === 'finishing' ? t('正在收尾…') : t('停止并完成扒谱')}
                        </Button>
                        <Button type="button" variant="outline" onClick={handleCancel}>
                          <X size={15} />
                          {t('放弃')}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            {/* Pre-mounted polite status region for upload & live recording milestones */}
            <LiveStatus srOnly data-tx-live="transcription" milestone={runMilestone}>
              {runAnnouncement}
            </LiveStatus>

            {/* Progress bar during file transcription */}
            {mode === 'upload' && busy && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {modelStatus.phase === 'loading'
                      ? modelStatus.message
                      : chunkProgress
                        ? t(
                            '本地识别中：{0} / {1} 段 · 已检出 {2} 个音符',
                            chunkProgress.completed,
                            chunkProgress.total,
                            noteCountLive,
                          )
                        : t('正在解码音轨…')}
                  </span>
                  <span className="tn font-mono">{progressPct}%</span>
                </div>
                <Progress value={progressPct} aria-label={t('音频扒谱进度')} />
              </div>
            )}
          </Card>

          {/* Pre-mounted polite status region for playback timbre loading/ready */}
          <LiveStatus srOnly data-tx-live="timbre" milestone={timbreLive.milestone}>
            {timbreLive.message}
          </LiveStatus>

          {/* 2. Built-in Satin-Graphite Playback & A/B Comparison Dock */}
          {activeSession && phase === 'done' && (
            <section className="tx-playback-dock" aria-label={t('扒谱试听与对照')}>
              {restoredFromDraft && (
                <div className="tx-draft-strip" role="status">
                  <span className="tx-draft-indicator">
                    <span className="tx-draft-dot" aria-hidden="true" />
                    <span>
                      {(activeSession.proofreadUndo?.length ?? 0) > 0
                        ? t(
                            '已从本地恢复草稿 · 保留 {0} 处校对修改',
                            activeSession.proofreadUndo!.length,
                          )
                        : t('已从本地恢复草稿')}
                    </span>
                  </span>
                  <span className="tx-draft-time whitespace-nowrap">
                    {t('自动保存于 {0}', fmtSavedAgo(activeSession.savedAt))}
                  </span>
                </div>
              )}
              <div className="tx-playback-top">
                <div className="tx-playback-controls">
                  <button
                    type="button"
                    className="tx-play-btn"
                    onClick={() => void handleTogglePlay()}
                    aria-label={isPlaying ? t('暂停') : t('播放')}
                  >
                    {isPlaying ? <Pause size={17} /> : <Play size={17} style={{ marginLeft: 2 }} />}
                  </button>
                  <button
                    type="button"
                    className="tx-stop-btn"
                    onClick={() => stopLocalPlayback(true)}
                    aria-label={t('停止')}
                  >
                    <Square size={13} />
                  </button>
                  <div className="ml-1 min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">
                      {activeSession.title}
                    </div>
                    <div className="tn text-xs text-muted-foreground">
                      {t(
                        '{0} 个音符 · {1} BPM',
                        activeSession.result.noteCount,
                        activeSession.result.bpm,
                      )}
                      {activeSession.isMultiInstrument
                        ? ` · ${t('多乐器合奏')}`
                        : ` · ${t('纯钢琴')}`}
                    </div>
                  </div>
                </div>

                {/* Instant A/B Comparison Switcher */}
                <fieldset className="tx-ab-seg seg seg-sm" aria-label={t('试听音源切换')}>
                  <button
                    type="button"
                    aria-pressed={listenSource === 'synth'}
                    onClick={() => void handleSwitchListenSource('synth')}
                  >
                    {t('扒谱回放')}
                  </button>
                  <button
                    type="button"
                    disabled={!activeSession.originalUrl}
                    aria-pressed={listenSource === 'original'}
                    onClick={() => void handleSwitchListenSource('original')}
                  >
                    {t('原声对照')}
                  </button>
                  <button
                    type="button"
                    disabled={!activeSession.originalUrl}
                    aria-pressed={listenSource === 'mix'}
                    onClick={() => void handleSwitchListenSource('mix')}
                  >
                    {t('混合试听')}
                  </button>
                </fieldset>
              </div>

              <PlaybackTimeline
                durationSec={activeSession.durationSec}
                playheadChannel={playheadChannel}
                onSeek={handleSeek}
              />

              <div className="tx-playback-meta">
                <span>
                  {pianoLoading
                    ? display(pianoStatus)
                    : pianoReady
                      ? display(pianoStatus)
                      : t('点击播放即可自动载入真钢 / 全乐器音色')}
                </span>
                <div className="tx-playback-actions">
                  <SaveRecord
                    key={activeSession.id}
                    title={activeSession.title}
                    disabled={sheetRendering}
                    midi={() => activeSession.result.midiBytes}
                  />
                  <button
                    type="button"
                    className="tx-dock-btn"
                    data-primary="true"
                    onClick={() => openResultInStudio(activeSession.result, activeSession.musicXml)}
                  >
                    <ArrowUpRight size={14} />
                    {t('在演奏室打开')}
                  </button>
                  <button
                    type="button"
                    className="tx-dock-btn"
                    onClick={() =>
                      openResultInStudio(activeSession.result, activeSession.musicXml, true)
                    }
                  >
                    <BookOpenText size={13} />
                    {t('在谱架练琴')}
                  </button>
                  <button
                    type="button"
                    className="tx-dock-btn"
                    onClick={() => void handleImportToEditor()}
                  >
                    <Wand2 size={13} />
                    {t('AI 润色演奏')}
                  </button>
                </div>
              </div>
            </section>
          )}

          {activeSession && activeSession.result.noteCount > 0 && phase === 'done' && (
            <Proofread
              key={activeSession.id}
              bytes={activeSession.result.midiBytes}
              original={!!activeSession.originalUrl}
              busy={sheetRendering || exportingWav || exportingMusicXml}
              undoHistory={activeSession.proofreadUndo ?? []}
              onUndoHistoryChange={(next) =>
                useTranscribeStore.getState().setProofreadUndo(activeSession.id, next)
              }
              audition={auditionBar}
              apply={applyCorrection}
            />
          )}
          {/* 3. Live Engraved Score & Piano Roll Stage */}
          <Card className="tx-card flex flex-col gap-3">
            <LiveStatus srOnly data-tx-live="sheet" milestone={sheetLive.milestone}>
              {sheetLive.message}
            </LiveStatus>
            <Tabs
              value={previewTab}
              onValueChange={(next) => setPreviewTab(next as PreviewTab)}
              className="flex flex-col gap-3"
            >
              <div className="tx-stage-head">
                <div className="flex items-center gap-3">
                  <TabsList className="seg seg-sm" aria-label={t('实时预览视图')}>
                    <TabsTrigger value="sheet">
                      <FileMusic size={13} />
                      {t('五线谱')}
                    </TabsTrigger>
                    <TabsTrigger value="roll">
                      <AudioLines size={13} />
                      {t('钢琴卷帘')}
                    </TabsTrigger>
                  </TabsList>
                  <span className="tn whitespace-nowrap text-xs text-muted-foreground">
                    {sheetRendering && previewTab === 'sheet' ? `${t('排谱中…')} · ` : ''}
                    {t('{0} 个音符', noteCountLive)}
                  </span>
                </div>

                {activeSession && phase === 'done' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      disabled={sheetRendering}
                      variant="outline"
                      onClick={handleDownloadMidi}
                    >
                      <Download size={13} />
                      MIDI
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={sheetRendering || exportingMusicXml}
                      onClick={() => void handleDownloadMusicXml()}
                    >
                      {exportingMusicXml ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <FileCode2 size={13} />
                      )}
                      {exportingMusicXml ? t('MusicXML · 排谱中…') : 'MusicXML'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={sheetRendering || exportingWav}
                      onClick={() => void handleExportWav()}
                    >
                      {exportingWav ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Download size={13} />
                      )}
                      WAV
                    </Button>
                    {liveSheetPages.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={sheetRendering}
                        onClick={handlePrintSheet}
                      >
                        <Printer size={13} />
                        {t('打印')}
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <TabsContent value="sheet">
                <section
                  ref={sheetScrollRef}
                  // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard-scrollable score viewport region (WCAG scrollable-region-focusable)
                  tabIndex={0}
                  aria-label={t('实时扒谱五线谱预览')}
                  data-empty={
                    !activeSession && !busy && liveSheetPages.length === 0 ? 'true' : undefined
                  }
                  className="tx-sheet-viewport"
                >
                  {liveSheetPages.length > 0 ? (
                    <div className="flex flex-col gap-4">
                      {liveSheetPages
                        .map((svg, idx) => ({ id: `tx-page-${idx + 1}`, svg, page: idx + 1 }))
                        .map(({ id, svg, page }) => (
                          <div key={id} className="overflow-hidden rounded bg-white">
                            <LiveSvgPage
                              svg={svg}
                              alt={t('第 {0} 页钢琴谱，共 {1} 页', page, liveSheetPages.length)}
                            />
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="tx-sheet-empty flex flex-col items-center justify-center gap-2 text-center text-xs text-muted-foreground">
                      {sheetRendering || busy ? (
                        <>
                          <Loader2 size={18} className="animate-spin text-ink-3" />
                          <span>{t('正在识别音符并实时排印五线谱…')}</span>
                        </>
                      ) : (
                        <>
                          <FileMusic size={24} className="text-ink-3" />
                          <span>{t('上传音频或开始录音后，五线谱将在这里实时呈现')}</span>
                        </>
                      )}
                    </div>
                  )}
                </section>
              </TabsContent>

              <TabsContent value="roll">
                <div className="overflow-hidden rounded-lg border border-border">
                  <PianoRollCanvas
                    canvasRef={canvasRef}
                    interactive={Boolean(activeSession && !busy)}
                    durationSec={activeSession?.durationSec ?? 0}
                    playheadChannel={playheadChannel}
                    onKeyDown={handleCanvasKeyDown}
                    onSeek={handleSeek}
                  />
                </div>
              </TabsContent>
            </Tabs>
          </Card>
        </div>

        {/* Right Configuration & Session History Rail */}
        <aside className="tx-sidebar">
          <Card className="tx-card flex flex-col gap-4">
            <span className="tx-section-label">{t('听音与打谱设置')}</span>

            <div className="field">
              <Label htmlFor="transcribeTrackMode">{t('声部与编配')}</Label>
              <Select
                id="transcribeTrackMode"
                wrapperClassName="w-full"
                disabled={busy}
                value={trackMode}
                onValueChange={(next) => handleTrackModeChange(next as TranscriptionTrackMode)}
              >
                <SelectOption value="piano_only">{t('仅识别钢琴（钢琴录音推荐）')}</SelectOption>
                <SelectOption value="all_to_piano">
                  {t('任意曲子转纯钢琴谱（全乐器缩谱）')}
                </SelectOption>
                <SelectOption value="multi_instrument">
                  {t('保留多乐器分轨（全乐器合奏）')}
                </SelectOption>
              </Select>
              <span className="text-xs leading-relaxed text-muted-foreground">
                {trackMode === 'all_to_piano'
                  ? t('将人声、弦乐、吉他、贝斯等全部声部自动合并为纯钢琴大谱表。')
                  : trackMode === 'multi_instrument'
                    ? t('完整保留各乐器分轨，支持多乐器与打击乐原声回放。')
                    : t('默认使用纯钢琴专用识别，还原触键力度与延音踏板，并自动分左右手排谱。')}
              </span>
            </div>

            <div className="field">
              <Label htmlFor="transcribeModel">{t('识别精度')}</Label>
              <Select
                id="transcribeModel"
                wrapperClassName="w-full"
                disabled={busy || modelStatus.phase === 'loading'}
                value={variant}
                onValueChange={(next) => setVariant(next as TranscriberVariant)}
              >
                {trackMode === 'piano_only' && (
                  <SelectOption value="piano">{t('纯钢琴专用（推荐）')}</SelectOption>
                )}
                <SelectOption value="small">{t('快速标准（推荐）')}</SelectOption>
                <SelectOption value="medium">{t('高精度合奏（复杂多乐器）')}</SelectOption>
              </Select>
              <span className="text-xs leading-relaxed text-muted-foreground">
                {variant === 'piano'
                  ? t(
                      '专攻纯钢琴录音：还原真实触键力度与延音踏板，AI 自动识别调号、拍号与左右手大谱表，首次下载约 54 MB。',
                    )
                  : variant === 'medium'
                    ? t('更擅长复杂和声与多乐器分离，首次下载约 145 MB。')
                    : t('通用快速模型，适合手机端或多乐器快速初扒，首次下载约 52 MB。')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="field">
                <Label htmlFor="transcribeBpm">{t('速度 BPM')}</Label>
                <Input
                  id="transcribeBpm"
                  type="number"
                  min={30}
                  max={260}
                  disabled={busy}
                  placeholder={t('自动估算')}
                  value={bpmInput}
                  onChange={(e) => setBpmInput(e.target.value)}
                />
              </div>
              <div className="field">
                <Label htmlFor="transcribeTimeSig">{t('拍号')}</Label>
                <Select
                  id="transcribeTimeSig"
                  wrapperClassName="w-full"
                  disabled={busy}
                  value={timeSig}
                  onValueChange={setTimeSig}
                >
                  <SelectOption value="4/4">4/4</SelectOption>
                  <SelectOption value="3/4">3/4</SelectOption>
                  <SelectOption value="6/8">6/8</SelectOption>
                  <SelectOption value="2/4">2/4</SelectOption>
                </Select>
              </div>
            </div>

            {mode === 'mic' && (
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <div className="flex flex-col gap-0.5">
                  <Label htmlFor="transcribeMetronome">{t('录音节拍器')}</Label>
                  <span id="transcribeMetronomeDesc" className="text-xs text-muted-foreground">
                    {t('按上方 BPM 打拍')}
                  </span>
                </div>
                <Checkbox
                  id="transcribeMetronome"
                  aria-describedby="transcribeMetronomeDesc"
                  disabled={busy}
                  checked={metronome}
                  onChange={(next) => !busy && setMetronome(next)}
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="transcribeAutoOpenStudio">{t('完成后自动进入演奏室')}</Label>
                <span id="transcribeAutoOpenStudioDesc" className="text-xs text-muted-foreground">
                  {t('关闭时留在当前页对比试听与导出')}
                </span>
              </div>
              <Checkbox
                id="transcribeAutoOpenStudio"
                aria-describedby="transcribeAutoOpenStudioDesc"
                disabled={busy}
                checked={autoOpenStudio}
                onChange={(next) => !busy && setAutoOpenStudio(next)}
              />
            </div>
          </Card>

          {sessions.length > 0 && (
            <Card className="tx-card flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="tx-section-label">{t('本地草稿')}</span>
                  <span className="tn whitespace-nowrap text-xs text-muted-foreground">
                    {sessions.length}
                  </span>
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  disabled={busy || sheetRendering}
                  onClick={() => void handleClearDrafts()}
                >
                  {t('清空草稿')}
                </Button>
              </div>
              <div className="tx-history-list">
                {sessions.map((item) => {
                  const isActive = item.id === activeSessionId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="tx-history-item"
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => handleSelectSession(item)}
                    >
                      <div className="min-w-0 flex-1">
                        <b>{item.title}</b>
                        <small className="tn">
                          {item.result.noteCount} {t('音')} · {item.result.bpm} BPM
                          {isActive
                            ? ` · ${fmtSec(item.durationSec)}`
                            : item.savedAt
                              ? ` · ${fmtSavedAgo(item.savedAt)}`
                              : ''}
                        </small>
                      </div>
                      {isActive ? (
                        <Badge className="shrink-0 text-[11px]">{t('当前')}</Badge>
                      ) : (
                        <Badge variant="secondary" className="shrink-0 text-[11px]">
                          {item.isMultiInstrument ? t('合奏') : t('钢琴')}
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
