import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Headphones,
  LoaderCircle,
  Maximize,
  Mic,
  MicOff,
  Minimize,
  Music,
  Music2,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { atTime, followTimeline } from '../../engine/followScore';
import { pianoPlayer } from '../../engine/instances';
import {
  buildMetronomeGrid,
  buildPracticePlayback,
  clampTempoPct,
  extractPracticeTrack,
  meterAtScoreTime,
  PracticeMetronome,
  resolveLoopSpan,
  type CountInBars,
  type CountInTick,
  type LoopSpan,
  type PracticePlayback,
} from '../../engine/standPractice';
import { LoadingStatus } from '../ui/loading-status';
import { compactScore, watchScoreWidth } from '../../engine/sheetLayout';
import type {
  AudioStreamState,
  MidiInputStatus,
  ScoreFollowSession,
  ScoreFollowSessionOptions,
} from '../../engine/scoreFollow/client';
import type {
  FollowEstimate,
  FollowInputSource,
  HandPracticeMode,
  PageTurnDecision,
  StandLayoutSnapshot,
} from '../../engine/scoreFollow/types';
import { getCachedIndex } from '../../engine/audioCache';
import { usePlaybackStore } from '../../store/playbackStore';
import { albums } from '../../store/recordPlayer';
import { standHref } from '../../navigation';
import { isChineseLocale, t, useLocale } from '../../i18n';
import { tf } from './standFollowCopy';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Slider } from '../ui/slider';
import { SystemImages } from '../FollowScorePanel';
import {
  clampMeasureNumber,
  fitBook,
  loadStandBookmarks,
  measureProgressX,
  openBook,
  positionKey,
  resolvePlaybackPageAction,
  saveStandBookmarks,
  type Book,
  type StandBookmark,
  type StandPlaybackSnapshot,
  type StandRequest,
} from './standBook';
import { StandPracticeBar } from './StandPracticeBar';
import { useSpaceShortcut } from '../../lib/spaceShortcut';
import { useReaderFullscreen } from './useReaderFullscreen';
import './stand.css';

const StandFollowSettings = lazy(() => import('./StandFollowSettings'));

type Props = {
  request: StandRequest;
  direct: boolean;
  close: () => void;
  listenFrom?: (id: string, time: number) => void;
};

type FollowPhase = 'off' | 'starting' | 'active' | 'interrupted' | 'error';
type FollowEstimateView = FollowEstimate & { barProgress?: number };
type FollowSessionInitOptions = ScoreFollowSessionOptions & {
  ornaments?: Book['ornaments'];
  arpeggios?: Book['rawAnnotations'];
  composer?: string;
  performanceNotes?: Array<{ p: number; s: number; d: number; v?: number; scoreTime?: number }>;
};

const BAR_PROGRESS_STEP = 0.045;
const EMPTY_PLAYBACK: StandPlaybackSnapshot = {
  playing: false,
  loading: false,
  time: 0,
  duration: 0,
};

function useWakeLock() {
  useEffect(() => {
    if (!navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let canceled = false;
    async function acquire() {
      if (document.hidden || (lock && !lock.released)) return;
      try {
        const acquired = await navigator.wakeLock.request('screen');
        if (canceled) void acquired.release();
        else lock = acquired;
      } catch { /* Battery, permissions and the platform can deny a screen lock. */ }
    }
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      canceled = true;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release();
    };
  }, []);
}

export default function Stand(props: Props) {
  const { request, direct, close } = props;
  const root = useRef<HTMLDivElement>(null);
  const narrow = useSyncExternalStore(watchScoreWidth, compactScore);
  const [large, zoom] = useState(() => initialFlag('opuslin.stand.large', false));
  const compact = narrow || large;
  const [book, setBook] = useState<Book>();
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  const isEmptyStand = !request.id && direct;
  const recent = usePlaybackStore((s) => s.recent);
  const locale = useLocale();
  const zh = isChineseLocale(locale);
  const suggestions = useMemo(() => {
    const picked: (typeof albums)[number][] = [];
    const seen = new Set<string>();
    for (const item of recent) {
      const idx = getCachedIndex(item.scoreId);
      const album = idx >= 0 ? albums[idx] : undefined;
      if (album && !seen.has(album.score)) {
        seen.add(album.score);
        picked.push(album);
        if (picked.length === 4) return picked;
      }
    }
    const preferredOrder = [2, 3, 0, 4, 1, 5];
    for (const idx of preferredOrder) {
      const album = albums[idx];
      if (album && !seen.has(album.score)) {
        seen.add(album.score);
        picked.push(album);
        if (picked.length === 4) break;
      }
    }
    return picked;
  }, [recent]);
  useWakeLock();
  useLayoutEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (isEmptyStand) {
      setFailed(false);
      return;
    }
    const controller = new AbortController();
    const {signal} = controller;
    setFailed(false);
    openBook(request, direct, compact, signal).then(result => {
      if (!signal.aborted) setBook(result);
    }).catch(() => { if (!signal.aborted) fail(); });
    return () => controller.abort();
  }, [request, direct, compact, attempt, fail, isEmptyStand]);
  return <div ref={root} className="stand" role="dialog" aria-modal="true" aria-label={t('谱架')} tabIndex={-1}
    onKeyDown={event => {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        event.target instanceof Node &&
        root.current?.contains(event.target) &&
        !root.current?.querySelector('[data-quiet=true]')
      ) {
        close();
      }
    }}>
    <a className="skip-link" href="#stand-main">{t('跳至主内容')}</a>
    {book && !failed ? <Reader {...props} book={book} fail={fail} large={large} zoom={zoom}/> :
      <div className="stand-page stand-status-page">
        <header>
          <Button variant="ghost" size="icon" onClick={close} aria-label={t('退出谱架')} title={t('退出谱架')}>
            <ArrowLeft aria-hidden/>
          </Button>
          <a className="stand-home-link" href="/" aria-label="Opuslin">
            <img className="stand-signature" src="/icons/opuslin-signature.svg" alt=""/>
          </a>
          <div className="stand-title">
            <h1>{t('谱架')}</h1>
          </div>
        </header>
        <main id="stand-main" tabIndex={-1} className="stand-status">
          {isEmptyStand ? (
            <section className="stand-recovery-card" role="alert" aria-labelledby="stand-recovery-heading">
              <div className="stand-recovery-head">
                <div className="stand-recovery-badge" aria-hidden="true">
                  <Music />
                </div>
                <h2 id="stand-recovery-heading">{t('谱架上还没有乐谱')}</h2>
                <p>{t('从下方挑一首作品开始看谱，或返回曲库浏览全部乐谱。')}</p>
              </div>
              <div className="stand-picker-list" role="list" aria-label={t('推荐乐谱')}>
                {suggestions.map((album) => {
                  const pieceTitle = zh
                    ? album.title
                    : album.opus && !album.titleEn.includes(album.opus)
                      ? `${album.titleEn}, ${album.opus}`
                      : album.titleEn;
                  const pieceComposer = zh ? album.composer : album.artist;
                  return (
                    <a
                      key={album.score}
                      className="stand-picker-row"
                      href={standHref(album.score, 'score')}
                      role="listitem"
                    >
                      <div className="stand-picker-meta">
                        <span className="stand-picker-title">{pieceTitle}</span>
                        <span className="stand-picker-composer">{pieceComposer}</span>
                      </div>
                      <span className="stand-picker-action">
                        {t('打开')}
                        <ArrowRight aria-hidden="true" />
                      </span>
                    </a>
                  );
                })}
              </div>
              <div className="stand-recovery-actions">
                <Button asChild className="rounded-full">
                  <a href="/browse">{t('浏览曲库')}</a>
                </Button>
                <Button variant="outline" className="rounded-full" onClick={close}>
                  {t('返回')}
                </Button>
              </div>
            </section>
          ) : failed ? (
            <section className="stand-recovery-card" role="alert" aria-labelledby="stand-recovery-heading">
              <div className="stand-recovery-head">
                <div className="stand-recovery-badge" aria-hidden="true">
                  <AlertCircle />
                </div>
                <h2 id="stand-recovery-heading">
                  {navigator.onLine ? t('这份谱暂时无法打开。') : t('本机尚未缓存这份乐谱，请联网打开一次。')}
                </h2>
                <p>{t('请检查网络连接后重试。')}</p>
              </div>
              <div className="stand-recovery-actions">
                <Button className="rounded-full" onClick={() => retry(n => n + 1)}>
                  {t('重试')}
                </Button>
                <Button asChild variant="outline" className="rounded-full">
                  <a href="/browse">{t('浏览曲库')}</a>
                </Button>
              </div>
            </section>
          ) : (
            <div className="stand-loading-box">
              <LoadingStatus>{t('正在打开谱架…')}</LoadingStatus>
              <Button variant="outline" className="rounded-full" onClick={close}>
                <ArrowLeft aria-hidden/>
                {t('返回')}
              </Button>
            </div>
          )}
        </main>
      </div>}
  </div>;
}

function initialFlag(key: string, defaultValue: boolean) {
  try { return (localStorage.getItem(key) ?? String(defaultValue)) === 'true'; }
  catch { return defaultValue; }
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
}

type Measure = Book['score']['measures'][number];

type ReaderProps = Props & {
  book: Book;
  fail: () => void;
  large: boolean;
  zoom: (large: boolean) => void;
};

function Reader({ request, book, close, fail, large, zoom }: ReaderProps) {
  const { title, credit, rows, score, pausedBar } = book;
  const [half, split] = useState(() => initialFlag('opuslin.stand.half', true));
  const [practiceOpen, setPracticeOpen] = useState(() => initialFlag('opuslin.stand.practice', true));
  const [picking, pick] = useState(false);
  const [reanchoring, setReanchoring] = useState(false);
  const [marker, mark] = useState({ bar: book.anchor, preview: false });
  const { expanded, toggle, trigger } = useReaderFullscreen();
  const rack = useRef<HTMLElement>(null);
  const [size, resize] = useState({ width: 0, height: 0 });
  const spread = !large && size.width > size.height * 1.42 && size.height >= 395;

  // Inline practice state: in-place audition, tempo, A-B loop, metronome, count-in, and hands-separate
  const practiceTimeline = useMemo(() => book.timeline ?? [], [book.timeline]);
  const practiceTrack = useMemo(() => extractPracticeTrack(book.midi), [book.midi]);
  const metronomeGrid = useMemo(() => buildMetronomeGrid(book.midi, practiceTimeline), [book.midi, practiceTimeline]);
  const { minBar, maxBar } = useMemo(() => {
    let min = score.measures[0]?.number ?? 1;
    let max = min;
    for (let i = 1; i < score.measures.length; i++) {
      const n = score.measures[i].number;
      if (n < min) min = n;
      if (n > max) max = n;
    }
    return { minBar: min, maxBar: max };
  }, [score.measures]);

  const [tempoPct, setTempoPct] = useState(100);
  const [handMode, setHandMode] = useState<HandPracticeMode>('both');
  const [loopRange, setLoopRange] = useState<{ a: number; b: number } | null>(null);
  const [loopPicking, setLoopPicking] = useState<'idle' | 'a' | 'b'>('idle');
  const [loopPendingA, setLoopPendingA] = useState<number | null>(null);
  const [loopBreath, setLoopBreath] = useState(false);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [metronomePulse, setMetronomePulse] = useState(false);
  const [countInBars, setCountInBars] = useState<CountInBars>(0);
  const [countInTick, setCountInTick] = useState<CountInTick | null>(null);
  const [practicePlaying, setPracticePlaying] = useState(false);
  const [audioBusy, setAudioBusy] = useState(false);
  const [activePlayBar, setActivePlayBar] = useState<number | null>(null);
  const [activePlayProgress, setActivePlayProgress] = useState(0);

  const playback = useMemo(
    () => buildPracticePlayback(practiceTrack, tempoPct, handMode),
    [practiceTrack, tempoPct, handMode],
  );
  const loopSpan = useMemo(
    () => (loopRange ? resolveLoopSpan(practiceTimeline, loopRange.a, loopRange.b, marker.bar) : null),
    [practiceTimeline, loopRange, marker.bar],
  );

  const playbackRef = useRef<PracticePlayback>(playback);
  playbackRef.current = playback;
  const loopSpanRef = useRef<LoopSpan | null>(loopSpan);
  loopSpanRef.current = loopSpan;
  const loopBreathRef = useRef(loopBreath);
  loopBreathRef.current = loopBreath;
  const metronomeOnRef = useRef(metronomeOn);
  metronomeOnRef.current = metronomeOn;
  const countInBarsRef = useRef<CountInBars>(countInBars);
  countInBarsRef.current = countInBars;
  const practicePlayingRef = useRef(practicePlaying);
  practicePlayingRef.current = practicePlaying;
  const standOwnsAudioRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const breathTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const metronomeRef = useRef<PracticeMetronome | null>(null);
  if (!metronomeRef.current) {
    metronomeRef.current = new PracticeMetronome(() => {
      try {
        return pianoPlayer.audioContext();
      } catch {
        return null;
      }
    });
  }

  // Inline playback state synchronized with book.playback and book.timeline
  const [playbackState, setPlaybackState] = useState<StandPlaybackSnapshot>(() =>
    book.playback?.getSnapshot() ?? EMPTY_PLAYBACK,
  );
  const [playbackSync, setPlaybackSync] = useState<{
    bar: Measure;
    rowIndex: number;
    timelineIndex: number;
    barProgress: number;
  } | null>(null);
  const manualTurnUntilRef = useRef(0);

  // Real-time audio / MIDI automatic page-turning state
  const [followPhase, setFollowPhase] = useState<FollowPhase>('off');
  const [followError, setFollowError] = useState<string | null>(null);
  const [followEst, setFollowEst] = useState<FollowEstimateView | null>(null);
  const [followBackend, setFollowBackend] = useState<'dsp' | 'neural'>('dsp');
  const [followSettingsOpen, setFollowSettingsOpen] = useState(false);
  const [followSettingsLoaded, setFollowSettingsLoaded] = useState(false);
  const followSettingsOpenRef = useRef(false);
  followSettingsOpenRef.current = followSettingsOpen;
  const [navOpen, setNavOpen] = useState(false);
  const [navFocusMeasure, setNavFocusMeasure] = useState(false);
  const [bookmarks, setBookmarks] = useState<StandBookmark[]>(() => loadStandBookmarks(request.id));
  useEffect(() => {
    setBookmarks(loadStandBookmarks(request.id));
  }, [request.id]);
  const [followSource, setFollowSource] = useState<FollowInputSource>('mic');
  const [midiSupported] = useState(() =>
    typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function',
  );
  const [systemAudioSupported] = useState(() =>
    typeof navigator !== 'undefined' &&
    !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) &&
    typeof navigator.mediaDevices?.getDisplayMedia === 'function',
  );
  const [midiInfo, setMidiInfo] = useState<MidiInputStatus | null>(null);
  const sessionRef = useRef<ScoreFollowSession | null>(null);
  const followTimelineRef = useRef<ReturnType<typeof followTimeline> | null>(null);
  const pendingBackBarRef = useRef<{ measure: number; since: number } | null>(null);
  const followOn = followPhase === 'starting' || followPhase === 'active' || followPhase === 'interrupted';

  useLayoutEffect(() => {
    const el = rack.current!;
    const observer = new ResizeObserver(([entry]) => {
      const {width, height} = entry.contentRect;
      resize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { count, groups } = useMemo(
    () => fitBook(rows, size.width, size.height, spread, large),
    [rows, size, spread, large],
  );
  const row = score.measures.find(m => m.number === marker.bar)?.row ?? 0;
  const block = Math.floor(row / count);
  const base = block - block % 2;
  const preview = half && marker.preview && block % 2 === 1 && base + 2 < groups.length;
  const first = preview ? base + 2 : base;
  const second = base + 1;
  const page = base / 2 + 1;
  const total = Math.ceil(groups.length / 2);
  const atStart = !preview && base === 0;
  const atEnd = page === total;

  const layoutSnapshot = useMemo<StandLayoutSnapshot>(() => ({
    systemsPerGroup: count,
    groupCount: groups.length,
    groupFirstBar: groups.map(g => g.first),
    groupLastBar: groups.map(g => g.last),
    groupFirstRow: groups.map(g => g.lines[0]?.index ?? 0),
    groupLastRow: groups.map(g => g.lines.at(-1)?.index ?? 0),
    half,
    first,
    second,
    base,
    preview,
  }), [count, groups, half, first, second, base, preview]);
  const layoutRef = useRef(layoutSnapshot);
  layoutRef.current = layoutSnapshot;

  // Keep just the outgoing paper mounted. The new position takes effect
  // immediately, even when a pedal sends a second turn before the first lands.
  const [outgoing, leave] = useState<{
    first: number; second: number; preview: boolean; direction: number;
    groups: typeof groups; half: boolean; picking: boolean;
  }>();
  const flip = outgoing?.groups === groups && outgoing.half === half && outgoing.picking === picking ? outgoing : undefined;
  useLayoutEffect(() => {
    if (!outgoing) return;
    if (!flip) { leave(undefined); return; }
    const animations = rack.current!.getAnimations({subtree:true}).filter(a =>
      a instanceof CSSAnimation && a.animationName === 'stand-fold');
    let active = true;
    void Promise.allSettled(animations.map(a => a.finished)).then(() => {
      if (active) leave(undefined);
    });
    return () => { active = false; };
  }, [flip, outgoing]);

  useEffect(() => {
    try {
      localStorage.setItem('opuslin.stand.half', String(half));
      localStorage.setItem('opuslin.stand.large', String(large));
      localStorage.setItem('opuslin.stand.practice', String(practiceOpen));
      if (request.id) localStorage.setItem(positionKey(request.id), String(marker.bar));
    } catch { /* Reading also works when storage is disabled. */ }
  }, [marker.bar, request.id, large, half, practiceOpen]);

  // Keep running worker synced with Stand layout & hand-mode changes
  useEffect(() => {
    sessionRef.current?.updateLayout(layoutSnapshot);
  }, [layoutSnapshot]);

  useEffect(() => {
    sessionRef.current?.setHandMode(handMode);
  }, [handMode]);

  const flashMetronomePulse = useCallback(() => {
    setMetronomePulse(true);
    if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => {
      setMetronomePulse(false);
      pulseTimerRef.current = null;
    }, 110);
  }, []);

  const stopPracticePlayback = useCallback((keepStandaloneMetronome = false) => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (breathTimerRef.current !== null) {
      window.clearTimeout(breathTimerRef.current);
      breathTimerRef.current = null;
    }
    setCountInTick(null);
    setPracticePlaying(false);
    practicePlayingRef.current = false;
    setActivePlayBar(null);
    setActivePlayProgress(0);
    if (standOwnsAudioRef.current) {
      pianoPlayer.stop(false);
      pianoPlayer.setPlaybackRate?.(usePlaybackStore.getState().playbackRate);
      standOwnsAudioRef.current = false;
    }
    if (!keepStandaloneMetronome) {
      metronomeRef.current?.stop();
    }
  }, []);

  // Clean up audio/MIDI session and practice playback on unmount or book switch
  const stopFollow = useCallback(async () => {
    const sess = sessionRef.current;
    sessionRef.current = null;
    followTimelineRef.current = null;
    pendingBackBarRef.current = null;
    setFollowPhase('off');
    setFollowEst(null);
    setFollowBackend('dsp');
    setFollowError(null);
    setFollowSettingsOpen(false);
    setReanchoring(false);
    if (sess) await sess.stop();
  }, []);

  useEffect(() => {
    return () => {
      stopPracticePlayback(false);
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
      const sess = sessionRef.current;
      sessionRef.current = null;
      followTimelineRef.current = null;
      if (sess) void sess.stop();
    };
  }, [book, stopPracticePlayback]);

  // Subscribe to inline playback controller and dispose cleanly on unmount / book switch
  useEffect(() => {
    const controller = book.playback;
    if (!controller) {
      setPlaybackState(EMPTY_PLAYBACK);
      setPlaybackSync(null);
      return;
    }
    const syncState = () => {
      const next = controller.getSnapshot();
      setPlaybackState(prev =>
        prev.playing === next.playing &&
        prev.loading === next.loading &&
        prev.error === next.error &&
        prev.duration === next.duration &&
        Math.abs(prev.time - next.time) < 0.05
          ? prev
          : next,
      );
    };
    syncState();
    const unsub = controller.subscribe(syncState);
    return () => {
      unsub();
      controller.dispose();
    };
  }, [book]);

  // Pause acoustic/MIDI score following whenever inline audio is playing
  useEffect(() => {
    if (playbackState.playing && followOn) {
      void stopFollow();
    }
  }, [playbackState.playing, followOn, stopFollow]);

  // Synchronize inline playback clock with the score measure timeline and turn pages automatically
  useEffect(() => {
    const controller = book.playback;
    const timeline = book.timeline;
    if (!controller || !timeline?.length) return;

    let rafId = 0;
    let active = true;

    const syncNow = (allowPageTurn: boolean) => {
      if (!active) return;
      const nowSec = controller.getCurrentTime();
      const idx = atTime(timeline, nowSec);
      const clampedIdx = Math.max(0, Math.min(timeline.length - 1, idx));
      const entry = timeline[clampedIdx];
      if (!entry) return;
      const span = entry.end - entry.start;
      const barProgress = span > 1e-4 ? Math.max(0, Math.min(1, (nowSec - entry.start) / span)) : 0;

      setPlaybackSync(prev => {
        if (
          prev &&
          prev.timelineIndex === clampedIdx &&
          prev.bar === entry.bar &&
          Math.abs(prev.barProgress - barProgress) < BAR_PROGRESS_STEP
        ) {
          return prev;
        }
        return {
          bar: entry.bar,
          rowIndex: entry.bar.row,
          timelineIndex: clampedIdx,
          barProgress,
        };
      });

      if (allowPageTurn && performance.now() >= manualTurnUntilRef.current) {
        const decision = resolvePlaybackPageAction(layoutRef.current, timeline, clampedIdx, nowSec);
        if (decision.action === 'turn_next') {
          turnRef.current(1, true);
        } else if (decision.action === 'jump') {
          leave(undefined);
          mark({ bar: decision.bar, preview: decision.preview });
        }
      }
    };

    if (!playbackState.playing) {
      if (playbackState.time > 0) syncNow(false);
      return;
    }

    const tick = () => {
      syncNow(true);
      if (active) rafId = requestAnimationFrame(tick);
    };
    syncNow(true);
    rafId = requestAnimationFrame(tick);

    return () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [book, playbackState.playing, playbackState.time]);

  const turnRef = useRef<(direction: number, automated?: boolean) => void>(() => {});
  function turn(direction: number, automated = false) {
    const step = base + Number(preview) + direction * (half ? 1 : 2);
    if (step < 0 || step > (total - 1) * 2) return;
    const bar = groups[step]?.first;
    if (bar === undefined) return;
    leave(!flip && rack.current?.getAnimations && matchMedia('(prefers-reduced-motion: no-preference)').matches
      ? { first, second, preview, direction, groups, half, picking } : undefined);
    mark({ bar, preview: step % 2 === 1 });
    if (!automated) {
      manualTurnUntilRef.current = performance.now() + 1500;
      if (sessionRef.current) {
        sessionRef.current.reanchor(bar, { manual: true });
      }
    }
  }
  turnRef.current = turn;

  function jump(last: boolean) {
    leave(undefined);
    const bar = groups[last ? (total - 1) * 2 : 0]?.first;
    if (bar !== undefined) {
      manualTurnUntilRef.current = performance.now() + 1500;
      mark({ bar, preview: false });
      sessionRef.current?.reanchor(bar, { manual: true });
    }
  }

  function jumpToPage(targetPage: number) {
    if (!Number.isFinite(targetPage) || total <= 0) return;
    const clampedPage = Math.max(1, Math.min(total, Math.round(targetPage)));
    const bar = groups[(clampedPage - 1) * 2]?.first;
    if (bar !== undefined) {
      leave(undefined);
      manualTurnUntilRef.current = performance.now() + 1500;
      mark({ bar, preview: false });
      sessionRef.current?.reanchor(bar, { manual: true });
    }
  }

  function jumpToMeasure(targetBar: number) {
    const resolved = clampMeasureNumber(score.measures, targetBar);
    if (resolved !== undefined) {
      leave(undefined);
      manualTurnUntilRef.current = performance.now() + 1500;
      mark({ bar: resolved, preview: false });
      sessionRef.current?.reanchor(resolved, { manual: true });
    }
  }

  function addBookmark(targetBar: number, label = '') {
    const resolved = clampMeasureNumber(score.measures, targetBar);
    if (resolved === undefined) return;
    setBookmarks(prev => {
      if (prev.some(item => item.bar === resolved && item.label === label)) return prev;
      const next = [
        ...prev,
        { id: `${resolved}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, bar: resolved, label },
      ].sort((a, b) => a.bar - b.bar);
      saveStandBookmarks(request.id, next);
      return next;
    });
  }

  function removeBookmark(bookmarkId: string) {
    setBookmarks(prev => {
      const next = prev.filter(item => item.id !== bookmarkId);
      saveStandBookmarks(request.id, next);
      return next;
    });
  }

  function handleFollowDecision(est: FollowEstimateView, decision: PageTurnDecision) {
    setFollowEst(prev => {
      const showMeter = followSettingsOpenRef.current;
      // Barline anti-flicker hysteresis: forward moves, explicit repeats, and local practice retries
      // update immediately; a transient 1-bar backward wobble waits 150 ms before shifting display.
      let displayEst: FollowEstimateView = est;
      if (
        prev &&
        est.timelineIndex === prev.timelineIndex - 1 &&
        est.jumpKind !== 'repeat' &&
        est.jumpKind !== 'local_retry' &&
        !est.relocalized
      ) {
        const pend = pendingBackBarRef.current;
        if (!pend || pend.measure !== est.measureNumber) {
          pendingBackBarRef.current = { measure: est.measureNumber, since: est.timeSec };
          displayEst = {
            ...est,
            measureNumber: prev.measureNumber,
            rowIndex: prev.rowIndex,
            timelineIndex: prev.timelineIndex,
            cueIndex: prev.cueIndex,
            barProgress: prev.barProgress,
          };
        } else if (est.timeSec - pend.since < 0.15) {
          displayEst = {
            ...est,
            measureNumber: prev.measureNumber,
            rowIndex: prev.rowIndex,
            timelineIndex: prev.timelineIndex,
            cueIndex: prev.cueIndex,
            barProgress: prev.barProgress,
          };
        } else {
          pendingBackBarRef.current = null;
        }
      } else {
        pendingBackBarRef.current = null;
      }

      if (prev) {
        const prevProg = Number.isFinite(prev.barProgress) ? prev.barProgress : undefined;
        const nextProg = Number.isFinite(displayEst.barProgress) ? displayEst.barProgress : undefined;
        const progressUnchanged =
          prevProg !== undefined && nextProg !== undefined
            ? Math.abs(nextProg - prevProg) < BAR_PROGRESS_STEP
            : prevProg === nextProg && prev.cueIndex === displayEst.cueIndex;

        const prevRawTuning = Number.isFinite(prev.tuningCents) ? prev.tuningCents : 0;
        const nextRawTuning = Number.isFinite(displayEst.tuningCents) ? displayEst.tuningCents : 0;
        const prevShowsTuning = Math.abs(prevRawTuning) >= 6;
        const nextShowsTuning = Math.abs(nextRawTuning) >= 6;
        const tuningUnchanged =
          prevShowsTuning === nextShowsTuning &&
          (!nextShowsTuning || Math.abs(Math.round(nextRawTuning) - Math.round(prevRawTuning)) < 2);

        if (
          prev.timelineIndex === displayEst.timelineIndex &&
          prev.measureNumber === displayEst.measureNumber &&
          prev.rowIndex === displayEst.rowIndex &&
          prev.listeningActive === displayEst.listeningActive &&
          (prev.confidence >= 0.22) === (displayEst.confidence >= 0.22) &&
          (prev.confidence >= 0.25) === (displayEst.confidence >= 0.25) &&
          Math.abs(prev.confidence - displayEst.confidence) < (showMeter ? 0.06 : 0.22) &&
          progressUnchanged &&
          tuningUnchanged &&
          (!showMeter || Math.abs(prev.level - displayEst.level) < 0.08)
        ) {
          return prev;
        }
      }
      return displayEst;
    });
    if (decision.action === 'turn_next') {
      turnRef.current(1, true);
    } else if (decision.action === 'jump_bar' && decision.targetBar !== undefined) {
      leave(undefined);
      mark({ bar: decision.targetBar, preview: Boolean(decision.targetPreview) });
    }
  }

  async function startFollow(sourceOverride?: FollowInputSource) {
    const chosenSource = sourceOverride ?? followSource;
    book.playback?.pause();
    await stopFollow();
    pick(false);
    setFollowPhase('starting');
    setFollowError(null);

    try {
      // Automatically engage alternating single-side pre-turn (left-first on spread, top-first on single page)
      // so auto-turn can pre-load the next page 2-3s early without ever erasing the bars still being played.
      if (!half) split(true);
      const { ScoreFollowSession } = await import('../../engine/scoreFollow/client');
      const tl = followTimeline(score, book.midi, [], book.midi.duration, true);
      followTimelineRef.current = tl;
      const startBar = groups[preview ? second : first]?.first ?? marker.bar;
      const initialLayout = half ? layoutRef.current : { ...layoutRef.current, half: true };
      const sessionOptions: FollowSessionInitOptions = {
        midi: book.midi,
        timeline: tl,
        layout: initialLayout,
        source: chosenSource,
        handMode,
        turnTiming: 'smart',
        startMeasure: startBar,
        ornaments: book.ornaments.length ? book.ornaments : undefined,
        arpeggios: book.rawAnnotations.length ? book.rawAnnotations : undefined,
        composer: book.composer,
        performanceNotes: book.notes.length ? book.notes : undefined,
        onUpdate: (est, decision) => {
          handleFollowDecision(est, decision);
        },
        onBackendChange: (backend) => {
          if (sessionRef.current === sess) setFollowBackend(backend);
        },
        onAudioState: (st: AudioStreamState) => {
          if (sessionRef.current !== sess) return;
          if (st === 'interrupted') setFollowPhase('interrupted');
          else if (st === 'running') setFollowPhase('active');
        },
        onMidiStatus: (st: MidiInputStatus) => {
          if (sessionRef.current !== sess) return;
          setMidiInfo(st);
        },
        onExternalStop: () => {
          if (sessionRef.current === sess) void stopFollow();
        },
        onError: (msg) => {
          if (sessionRef.current !== sess) return;
          setFollowError(msg);
          setFollowPhase('error');
        },
      };
      const sess = new ScoreFollowSession(sessionOptions);
      sessionRef.current = sess;
      const beginFollow = async () => {
        await sess.start();
        if (sessionRef.current === sess) {
          setFollowPhase('active');
        }
      };
      if (countInBarsRef.current > 0 && !practicePlayingRef.current) {
        const startEntry = practiceTimeline.find(entry => entry.bar.number === startBar) ?? practiceTimeline[0];
        const meter = meterAtScoreTime(book.midi, metronomeGrid, startEntry?.scoreStart ?? 0);
        metronomeRef.current?.playCountIn(
          countInBarsRef.current as 1 | 2,
          meter.beatsPerBar,
          meter.beatDurationSec,
          playbackRef.current.tempoScale,
          (tick) => {
            setCountInTick(tick);
            flashMetronomePulse();
          },
          () => {
            setCountInTick(null);
            if (sessionRef.current === sess) {
              void beginFollow().catch((err) => {
                if (sessionRef.current !== sess) return;
                setFollowError(err instanceof Error ? err.message : tf('无法启动听音翻谱。'));
                setFollowPhase('error');
                sessionRef.current = null;
              });
            }
          },
        );
      } else {
        await beginFollow();
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const friendly = /NotAllowedError|Permission|denied/i.test(raw)
        ? tf('请允许麦克风权限后重试。')
        : /NotFoundError|device/i.test(raw)
          ? tf('未检测到麦克风。')
          : raw || tf('无法启动听音翻谱。');
      setFollowError(friendly);
      setFollowPhase('error');
      sessionRef.current = null;
    }
  }

  async function toggleFollow() {
    if (followPhase === 'interrupted') {
      book.playback?.pause();
      const ok = await sessionRef.current?.resumeAudio();
      if (ok) {
        setFollowPhase('active');
        return;
      }
    }
    if (followOn) {
      await stopFollow();
    } else {
      await startFollow();
    }
  }

  const ensurePracticeAudio = useCallback(async () => {
    if (pianoPlayer.ready) return true;
    setAudioBusy(true);
    try {
      await pianoPlayer.loadPreset('preview');
      return pianoPlayer.ready;
    } catch {
      return false;
    } finally {
      setAudioBusy(false);
    }
  }, []);

  const syncStandaloneMetronome = useCallback((enabled: boolean, scale: number, barNumber: number) => {
    if (!enabled || practicePlayingRef.current) {
      if (!practicePlayingRef.current) metronomeRef.current?.stop();
      return;
    }
    const entry = practiceTimeline.find(item => item.bar.number === barNumber) ?? practiceTimeline[0];
    const meter = meterAtScoreTime(book.midi, metronomeGrid, entry?.scoreStart ?? 0);
    metronomeRef.current?.startStandalone(
      meter.beatsPerBar,
      meter.beatDurationSec,
      scale,
      () => flashMetronomePulse(),
    );
  }, [book.midi, practiceTimeline, metronomeGrid, flashMetronomePulse]);

  const startPlaybackLoopMonitor = useCallback(() => {
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);

    const step = () => {
      if (!practicePlayingRef.current) return;
      const pb = playbackRef.current;
      const playSec = pianoPlayer.getCurrentTime();
      const scoreSec = pb.toScoreTime(playSec);
      const activeLoop = loopSpanRef.current;

      if (activeLoop && scoreSec >= activeLoop.endSec - 0.015) {
        if (loopBreathRef.current) {
          if (rafRef.current !== null) {
            window.cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          pianoPlayer.pause();
          metronomeRef.current?.stop();
          const meter = meterAtScoreTime(book.midi, metronomeGrid, activeLoop.startSec);
          const breathMs = Math.max(350, Math.min(900, Math.round(meter.beatDurationSec * pb.tempoScale * 1000)));
          breathTimerRef.current = window.setTimeout(() => {
            breathTimerRef.current = null;
            if (!practicePlayingRef.current) return;
            const curPb = playbackRef.current;
            const target = loopSpanRef.current ?? activeLoop;
            void pianoPlayer.play(curPb.toPlaybackTime(target.startSec), () => {
              if (!loopSpanRef.current) stopPracticePlayback(false);
            });
            if (metronomeOnRef.current) {
              metronomeRef.current?.startFollowingClock(
                metronomeGrid,
                () => pianoPlayer.getCurrentTime(),
                () => playbackRef.current.tempoScale,
                () => flashMetronomePulse(),
              );
            }
            startPlaybackLoopMonitor();
          }, breathMs);
          return;
        }
        pianoPlayer.seek(pb.toPlaybackTime(activeLoop.startSec));
        metronomeRef.current?.resetFollowCursor();
      }

      // Locate active bar in timeline for live highlight & auto-turn
      const tl = practiceTimeline;
      if (tl.length > 0) {
        let lo = 0;
        let hi = tl.length - 1;
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1;
          if (tl[mid].scoreStart <= scoreSec + 0.01) lo = mid;
          else hi = mid - 1;
        }
        const entry = tl[lo];
        if (entry) {
          const barNum = entry.bar.number;
          const span = Math.max(0.05, entry.scoreEnd - entry.scoreStart);
          const frac = Math.max(0, Math.min(1, (scoreSec - entry.scoreStart) / span));
          setActivePlayBar(prev => (prev === barNum ? prev : barNum));
          setActivePlayProgress(frac);

          // Auto-turn page if playback advances onto a bar outside the visible spread
          const snap = layoutRef.current;
          const groupIdx = Math.floor(entry.bar.row / Math.max(1, snap.systemsPerGroup));
          if (groupIdx !== snap.first && groupIdx !== snap.second) {
            mark({ bar: barNum, preview: false });
          }
        }
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [book.midi, practiceTimeline, metronomeGrid, flashMetronomePulse, stopPracticePlayback]);

  const launchPracticeAudio = useCallback((scoreSec: number) => {
    const pb = playbackRef.current;
    if (!pb.notes.length) {
      stopPracticePlayback(false);
      return;
    }
    book.playback?.pause();
    pianoPlayer.setPlaybackRate?.(1);
    pianoPlayer.setTrack(pb.notes, pb.duration, pb.pedals);
    standOwnsAudioRef.current = true;
    practicePlayingRef.current = true;
    setPracticePlaying(true);
    setCountInTick(null);
    void pianoPlayer.play(pb.toPlaybackTime(scoreSec), () => {
      if (loopSpanRef.current && practicePlayingRef.current) {
        const curPb = playbackRef.current;
        pianoPlayer.seek(curPb.toPlaybackTime(loopSpanRef.current.startSec));
        void pianoPlayer.play(curPb.toPlaybackTime(loopSpanRef.current.startSec));
        return;
      }
      stopPracticePlayback(false);
    });
    if (metronomeOnRef.current) {
      metronomeRef.current?.startFollowingClock(
        metronomeGrid,
        () => pianoPlayer.getCurrentTime(),
        () => playbackRef.current.tempoScale,
        () => flashMetronomePulse(),
      );
    }
    startPlaybackLoopMonitor();
  }, [book.playback, metronomeGrid, flashMetronomePulse, startPlaybackLoopMonitor, stopPracticePlayback]);

  const startPracticeAtScoreSec = useCallback(async (scoreSec: number, allowCountIn = true) => {
    stopPracticePlayback(false);
    book.playback?.pause();
    const ok = await ensurePracticeAudio();
    if (!ok) return;
    if (allowCountIn && countInBarsRef.current > 0) {
      const meter = meterAtScoreTime(book.midi, metronomeGrid, scoreSec);
      metronomeRef.current?.playCountIn(
        countInBarsRef.current as 1 | 2,
        meter.beatsPerBar,
        meter.beatDurationSec,
        playbackRef.current.tempoScale,
        (tick) => {
          setCountInTick(tick);
          flashMetronomePulse();
        },
        () => {
          setCountInTick(null);
          launchPracticeAudio(scoreSec);
        },
      );
      return;
    }
    launchPracticeAudio(scoreSec);
  }, [book.midi, book.playback, metronomeGrid, ensurePracticeAudio, flashMetronomePulse, launchPracticeAudio, stopPracticePlayback]);

  const togglePracticePlay = useCallback(() => {
    if (practicePlayingRef.current || countInTick !== null) {
      stopPracticePlayback(false);
      return;
    }
    const targetSec = loopSpanRef.current
      ? loopSpanRef.current.startSec
      : (practiceTimeline.find(item => item.bar.number === marker.bar)?.scoreStart ?? 0);
    if (loopSpanRef.current) {
      mark({ bar: loopSpanRef.current.startBar, preview: false });
    }
    void startPracticeAtScoreSec(targetSec, true);
  }, [practiceTimeline, countInTick, marker.bar, startPracticeAtScoreSec, stopPracticePlayback]);

  const handleTempoChange = useCallback((nextRaw: number) => {
    const nextPct = clampTempoPct(nextRaw);
    const prevPb = playbackRef.current;
    setTempoPct(nextPct);
    const nextPb = buildPracticePlayback(practiceTrack, nextPct, handMode);
    playbackRef.current = nextPb;
    metronomeRef.current?.setTempoScale(nextPb.tempoScale);
    if (practicePlayingRef.current && standOwnsAudioRef.current) {
      const ratio = nextPb.tempoScale / prevPb.tempoScale;
      pianoPlayer.hotReplaceNotes(
        nextPb.notes,
        nextPb.duration,
        (sec) => sec * ratio,
        undefined,
        nextPb.pedals,
      );
    }
  }, [practiceTrack, handMode]);

  const handleHandModeChange = useCallback((nextMode: HandPracticeMode) => {
    setHandMode(nextMode);
    const nextPb = buildPracticePlayback(practiceTrack, tempoPct, nextMode);
    playbackRef.current = nextPb;
    if (practicePlayingRef.current && standOwnsAudioRef.current) {
      pianoPlayer.hotReplaceNotes(
        nextPb.notes,
        nextPb.duration,
        undefined,
        undefined,
        nextPb.pedals,
      );
    }
  }, [practiceTrack, tempoPct]);

  const handleToggleMetronome = useCallback(() => {
    const next = !metronomeOnRef.current;
    setMetronomeOn(next);
    metronomeOnRef.current = next;
    if (!next) {
      metronomeRef.current?.stop();
      return;
    }
    if (practicePlayingRef.current) {
      metronomeRef.current?.startFollowingClock(
        metronomeGrid,
        () => pianoPlayer.getCurrentTime(),
        () => playbackRef.current.tempoScale,
        () => flashMetronomePulse(),
      );
    } else {
      syncStandaloneMetronome(true, playbackRef.current.tempoScale, activePlayBar ?? marker.bar);
    }
  }, [activePlayBar, flashMetronomePulse, marker.bar, metronomeGrid, syncStandaloneMetronome]);

  const handleCycleCountIn = useCallback(() => {
    setCountInBars(prev => (prev === 0 ? 1 : prev === 1 ? 2 : 0));
  }, []);

  const handleSetLoopBars = useCallback((a: number, b: number) => {
    const lo = Math.max(minBar, Math.min(maxBar, Math.min(a, b)));
    const hi = Math.max(minBar, Math.min(maxBar, Math.max(a, b)));
    setLoopRange({ a: lo, b: hi });
    setLoopPicking('idle');
    setLoopPendingA(null);
  }, [minBar, maxBar]);

  const handleClearLoop = useCallback(() => {
    setLoopRange(null);
    setLoopPicking('idle');
    setLoopPendingA(null);
  }, []);

  const handleToggleLoopPick = useCallback(() => {
    setFollowSettingsOpen(false);
    setReanchoring(false);
    pick(false);
    if (loopPicking !== 'idle') {
      setLoopPicking('idle');
      setLoopPendingA(null);
      return;
    }
    setLoopPendingA(null);
    setLoopPicking('a');
  }, [loopPicking]);

  async function togglePlayback() {
    if (!book.playback) return;
    if (playbackState.playing || playbackState.loading) {
      book.playback.pause();
      return;
    }
    stopPracticePlayback(false);
    pick(false);
    setFollowSettingsOpen(false);
    if (followOn) await stopFollow();
    manualTurnUntilRef.current = 0;
    await book.playback.play();
  }

  function play(measure: Measure) {
    if (reanchoring) {
      sessionRef.current?.reanchor(measure.number, { manual: true });
      setReanchoring(false);
      return;
    }
    if (loopPicking === 'a') {
      setLoopPendingA(measure.number);
      setLoopPicking('b');
      return;
    }
    if (loopPicking === 'b') {
      const startA = loopPendingA ?? measure.number;
      handleSetLoopBars(startA, measure.number);
      setPracticeOpen(true);
      return;
    }
    const time = book.times.get(measure);
    if (!time) return;
    const usePracticeEngine =
      practiceTrack.notes.length > 0 &&
      (!book.playback ||
        tempoPct !== 100 ||
        handMode !== 'both' ||
        loopRange !== null ||
        countInBarsRef.current > 0 ||
        metronomeOnRef.current);
    if (!usePracticeEngine && !book.playback) return;
    pick(false);
    setFollowSettingsOpen(false);
    if (followOn) void stopFollow();
    manualTurnUntilRef.current = 0;
    leave(undefined);
    mark({ bar: measure.number, preview: false });
    if (usePracticeEngine) {
      setPracticeOpen(true);
      void startPracticeAtScoreSec(time.scoreStart, countInBarsRef.current > 0);
    } else if (book.playback) {
      stopPracticePlayback(false);
      void book.playback.play(time.start);
    }
  }

  useSpaceShortcut(
    () => {
      if (practicePlayingRef.current || countInTick !== null) {
        stopPracticePlayback(false);
        return;
      }
      turn(1);
    },
    { enabled: !followSettingsOpen && !navOpen },
  );

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented) return;
      if (followSettingsOpen) return;
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyF') {
        if (navOpen || picking || reanchoring || loopPicking !== 'idle') return;
        e.preventDefault();
        if (!e.repeat) toggle();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') {
        if (document.querySelector('[role="listbox"], [data-slot="speed-popover"]')) return;
        if (navOpen) {
          e.preventDefault();
          setNavOpen(false);
          return;
        }
        if (reanchoring) {
          e.preventDefault();
          setReanchoring(false);
          return;
        }
        if (loopPicking !== 'idle') {
          e.preventDefault();
          setLoopPicking('idle');
          setLoopPendingA(null);
          return;
        }
        if (picking) {
          e.preventDefault();
          pick(false);
          return;
        }
      }
      if (navOpen || isEditableTarget(e.target)) return;
      if ((e.key === 'g' || e.key === 'G') && !expanded) {
        e.preventDefault();
        if (e.repeat) return;
        setFollowSettingsOpen(false);
        pick(false);
        setLoopPicking('idle');
        setLoopPendingA(null);
        setReanchoring(false);
        setNavFocusMeasure(true);
        setNavOpen(true);
        return;
      }
      const next = ['PageDown', 'ArrowRight', 'ArrowDown'].includes(e.key);
      const prev = ['PageUp', 'ArrowLeft', 'ArrowUp'].includes(e.key);
      if (!next && !prev && !['Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (next || prev) turn(next ? 1 : -1);
      else jump(e.key === 'End');
    }
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });

  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    t: number;
    pointerType: string;
    multiTouch: boolean;
  } | null>(null);
  const activePointers = useRef(new Set<number>());
  const nextLabel = atEnd ? t('最后一页') : !half ? t('下一页') :
    spread ? preview ? t('再翻右页') : t('先翻左页') : preview ? t('再翻下半页') : t('先翻上半页');

  const playbackBar = playbackSync?.bar.number ?? null;
  const currentPausedBar = (playbackState.time > 0 ? playbackSync?.bar : undefined) ?? pausedBar;
  const canInlinePlay = Boolean(book.playback && book.times.size > 0);
  const progressHasError = followPhase === 'error' || Boolean(playbackState.error);

  const followHint = (() => {
    if (reanchoring) return tf('点选当前小节以纠偏');
    if (loopPicking === 'a') return t('点选循环起点 A');
    if (loopPicking === 'b' && loopPendingA !== null) return t('点选循环终点 B（起点第 {0} 小节）', loopPendingA);
    if (picking) return t('点选想听的小节');
    if (playbackState.error) return playbackState.error;
    if (playbackState.loading) return t('准备音色…');
    if (playbackState.playing) {
      if (playbackBar !== null) return t('第 {0} 小节', playbackBar);
      return t('播放');
    }
    if (followPhase === 'error' && followError) return followError;
    if (followPhase === 'starting') return tf('正在启动听音…');
    if (followPhase === 'interrupted') return tf('听音已暂停，轻点恢复');
    if (followPhase === 'active') {
      if (followSource === 'midi' && midiInfo && !midiInfo.connected) {
        return tf('等待 MIDI 电钢…');
      }
      if (followEst && followEst.confidence >= 0.25) {
        return t('第 {0} 小节', followEst.measureNumber);
      }
      return tf('开弹即自动跟随');
    }
    if (playbackBar !== null && playbackState.time > 0) {
      return t('暂停在第 {0} 小节', playbackBar);
    }
    return preview ? (spread ? t('右页弹完，接左页') : t('下半页弹完，接上半页')) : t('点两侧翻谱，点中间全屏');
  })();

  const barPickingActive = picking || reanchoring || loopPicking !== 'idle';
  const followActiveGroup =
    followPhase === 'active' && followEst && followEst.confidence >= 0.22
      ? Math.floor(followEst.rowIndex / Math.max(1, count))
      : playbackState.playing && playbackSync
        ? Math.floor(playbackSync.rowIndex / Math.max(1, count))
        : -1;
  // Once the pianist crosses from Right/Bottom onto the pre-turned Left/Top page, clear the
  // "下一段" badge on Left/Top and softly dim the already-finished Right/Bottom page until it refreshes.
  const crossedToLeading = preview && followActiveGroup === first;

  function panel(index: number, future: boolean, played = false) {
    const group = groups[index];
    if (!group) return <section key="end" className="stand-end">{t('曲终')}</section>;
    const { first: start, last, lines, lineWidth } = group;
    return <section key={index} className="stand-part" data-next={future} data-played={played || undefined} data-first={start}
      aria-label={t('第 {0}–{1} 小节', start, last)}>
      <div className="stand-index score-book-heading">
        {future && <strong>{t('下一段')}</strong>}
        {played && <em>{tf('已弹完')}</em>}
        <span className="score-book-title">{start}{last !== start && '–'+last}</span>
      </div>
      <div className="stand-lines">
        {lines.map(line => {
          const { row, measures } = line;
          const width = row.right - row.left + 4;
          const height = row.bottom - row.top + 1.4;
          const isAcousticRow = followPhase === 'active' && followEst !== null &&
            followEst.rowIndex === line.index && followEst.confidence >= 0.22;
          const isPlaybackRow = !isAcousticRow && playbackState.playing && playbackSync !== null &&
            playbackSync.rowIndex === line.index;
          const isFollowedRow = isAcousticRow || isPlaybackRow;
          const tlBar = isAcousticRow ? followTimelineRef.current?.[followEst!.timelineIndex]?.bar : undefined;
          const activeMeasure = isAcousticRow
            ? (tlBar && tlBar.row === line.index && measures.includes(tlBar)
                ? tlBar
                : measures.find(m => m.number === followEst!.measureNumber))
            : isPlaybackRow
              ? (playbackSync!.bar.row === line.index && measures.includes(playbackSync!.bar)
                  ? playbackSync!.bar
                  : measures.find(m => m.number === playbackSync!.bar.number))
              : undefined;
          const highlightOpacity = isAcousticRow && followEst
            ? Math.max(0.24, Math.min(1, 0.20 + followEst.confidence * 0.85))
            : isPlaybackRow
              ? 0.9
              : 0;
          const beatX = activeMeasure
            ? isAcousticRow && followEst
              ? measureProgressX(activeMeasure, followEst.barProgress, followEst.cueIndex)
              : isPlaybackRow && playbackSync
                ? measureProgressX(activeMeasure, playbackSync.barProgress, undefined)
                : null
            : null;
          const beatPct = beatX !== null
            ? Math.max(0, Math.min(100, ((beatX - row.left + 3) / width) * 100))
            : null;
          const beatOpacity = isAcousticRow && followEst
            ? Math.max(0.18, Math.min(0.85, (followEst.confidence - 0.16) * 1.05))
            : isPlaybackRow
              ? 0.72
              : 0;

          const playMeasure = practicePlaying && activePlayBar !== null
            ? measures.find(m => m.number === activePlayBar)
            : undefined;
          const loopMeasures = loopRange
            ? measures.filter(m => m.number >= loopRange.a && m.number <= loopRange.b)
            : [];

          return <div className="stand-system" key={line.index} data-row={line.index}
            data-following={isFollowedRow ? 'true' : undefined}
            style={{ width: lineWidth, height: lineWidth * line.ratio }}>
            {loopMeasures.map(m => (
              <span
                key={`loop-${m.number}`}
                className="stand-loop-bar"
                data-bar={m.number}
                data-start={m.number === loopRange!.a ? 'true' : undefined}
                data-end={m.number === loopRange!.b ? 'true' : undefined}
                aria-hidden="true"
                style={{
                  left: (m.left - row.left + 3) / width * 100 + '%',
                  width: Math.max(0, (m.right - m.left) / width * 100) + '%',
                }}
              >
                {m.number === loopRange!.a && <em className="stand-loop-tag stand-loop-tag-a">A</em>}
                {m.number === loopRange!.b && <em className="stand-loop-tag stand-loop-tag-b">B</em>}
              </span>
            ))}
            {playMeasure && (
              <>
                <span
                  className="stand-play-bar"
                  data-bar={playMeasure.number}
                  aria-hidden="true"
                  style={{
                    left: (playMeasure.left - row.left + 3) / width * 100 + '%',
                    width: Math.max(0, (playMeasure.right - playMeasure.left) / width * 100) + '%',
                  }}
                />
                <span
                  className="stand-playhead"
                  aria-hidden="true"
                  style={{
                    left: ((playMeasure.left - row.left + 3) + activePlayProgress * (playMeasure.right - playMeasure.left)) / width * 100 + '%',
                  }}
                />
              </>
            )}
            {activeMeasure && <span
              className="stand-follow-bar"
              data-bar={activeMeasure.number}
              aria-hidden="true"
              style={{
                transform: `translate3d(${(activeMeasure.left - row.left + 3) / width * 100}%, 0, 0) scaleX(${Math.max(0, (activeMeasure.right - activeMeasure.left) / width)})`,
                opacity: highlightOpacity,
              }} />}
            {activeMeasure && beatPct !== null && (
              <span className="stand-follow-progress" aria-hidden="true">
                <span
                  className="stand-follow-beat"
                  data-bar={activeMeasure.number}
                  style={{
                    transform: `translate3d(${beatPct.toFixed(3)}%, 0, 0)`,
                    opacity: beatOpacity,
                  }}
                />
              </span>
            )}
            <svg viewBox={[row.left-3, row.top-.7, width, height].join(' ')}
              role="img" aria-label={t('第 {0} 行钢琴谱',line.index+1)}>
              <SystemImages row={row} page={book.pages[row.page]} pageBox={score.pages[row.page].box}
                book fail={fail}/>
            </svg>
            {!barPickingActive && !followOn && !practicePlaying && !playbackState.playing && currentPausedBar?.row === line.index && <span className="stand-cue" role="img"
              data-bar={currentPausedBar.number} aria-label={t('暂停在第 {0} 小节', currentPausedBar.number)}
              title={t('暂停在第 {0} 小节', currentPausedBar.number)}
              style={{left: (currentPausedBar.left - row.left + 3) / width * 100 + '%'}}/>}
            {barPickingActive && measures.map((measure,i) => <Button variant="ghost" className="stand-pick" key={i}
              data-loop-pending={loopPendingA === measure.number ? 'true' : undefined}
              style={{left: (measure.left-row.left+3)/width*100+'%', width:(measure.right-measure.left)/width*100+'%'}}
              aria-label={
                reanchoring
                  ? tf('定位到第 {0} 小节', measure.number)
                  : loopPicking === 'a'
                    ? t('设为循环起点 A：第 {0} 小节', measure.number)
                    : loopPicking === 'b'
                      ? t('设为循环终点 B：第 {0} 小节', measure.number)
                      : t('从第 {0} 小节试听', measure.number)
              }
              disabled={!reanchoring && loopPicking === 'idle' && !book.times.has(measure)} onClick={() => play(measure)}>
              <span>{measure.number}</span>
            </Button>)}
          </div>;
        })}
      </div>
    </section>;
  }

  function leaf(index: number, side: 'left' | 'right' | 'top' | 'bottom' | 'whole', old = false) {
    const leading = side !== 'right' && side !== 'bottom';
    const changed = flip && (side === 'whole' || (leading ? flip.first !== first : flip.second !== second));
    if (old && !changed) return null;
    // A right-hand leaf lifts on advance and lands on rewind. On the other
    // side of the rings its reverse face follows the complementary path.
    const lifts = flip && (flip.direction > 0) !== (side === 'left');
    const phase = !changed ? undefined : lifts ? old ? 'lift' : 'reveal' : old ? 'cover' : 'land';
    const isPreview = old ? flip!.preview : preview;
    const isFuture = leading && isPreview && (old || !crossedToLeading);
    const isPlayed = !old && !leading && crossedToLeading;
    return <div className="stand-leaf" key={index} data-side={side} data-phase={phase} inert={old}>
      {panel(index, isFuture, isPlayed)}
      {side === 'whole' && panel(index + 1, false, false)}
    </div>;
  }
  function leaves(position: {first:number; second:number}, old = false) {
    if (!spread && !half) return [leaf(position.first, 'whole', old)];
    return [leaf(position.first, spread ? 'left' : 'top', old), leaf(position.second, spread ? 'right' : 'bottom', old)];
  }

  const pageFirstBar = groups[base]?.first ?? marker.bar;
  const pageLastBar = (groups[base + 1] ?? groups[base])?.last ?? pageFirstBar;

  return <div className="stand-page" data-quiet={expanded} data-practice={practiceOpen && !expanded ? 'true' : undefined} data-picking={barPickingActive} data-following={followPhase}>
    <header>
      <Button variant="ghost" size="icon" onClick={close} aria-label={t('退出谱架')} title={t('退出谱架')}>
        <ArrowLeft aria-hidden/>
      </Button>
      <img className="stand-signature" src="/icons/opuslin-signature.svg" alt="Opuslin"/>
      <div className="stand-title">
        <h1 title={title}>{title}</h1>
        <p title={credit}>{credit}</p>
      </div>
      <div className="stand-controls">
        <div role="group" className="stand-switch" aria-label={t('翻谱方式')}>
          <Button variant="toggle" aria-pressed={!half} title={spread ? tf('一次翻两页') : undefined}
            onClick={() => {split(false); mark({bar:marker.bar, preview:false});}}>{spread ? tf('双页') : t('整页')}</Button>
          <Button variant="toggle" aria-pressed={half} title={spread ? tf('交替单页预翻（先翻左页，再翻右页）') : undefined}
            onClick={() => split(true)}>{spread ? tf('单页') : t('半页')}</Button>
        </div>
        <Button size="icon" variant="ghost" aria-label={t('放大谱面')} aria-pressed={large}
          title={large ? t('恢复标准谱面') : t('放大谱面')} onClick={() => zoom(!large)}>
          {large ? <ZoomOut aria-hidden/> : <ZoomIn aria-hidden/>}
        </Button>
        <Button ref={trigger} size="icon" variant="ghost" className="stand-expand"
          aria-label={expanded ? t('退出全屏') : t('全屏看谱')} title={expanded ? t('退出全屏') : t('全屏看谱')}
          onClick={() => { pick(false); setLoopPicking('idle'); setLoopPendingA(null); setReanchoring(false); setFollowSettingsOpen(false); setNavOpen(false); toggle(); }}>
          {expanded ? <Minimize aria-hidden/> : <Maximize aria-hidden/>}
        </Button>
      </div>
    </header>
    <main id="stand-main" tabIndex={-1} ref={rack} className="stand-rack score-book" data-spread={spread} data-paired={spread && !half}
      onPointerDown={e => {
        if (e.isPrimary) activePointers.current.clear();
        activePointers.current.add(e.pointerId);
        if (activePointers.current.size > 1) {
          if (gesture.current) gesture.current.multiTouch = true;
          return;
        }
        gesture.current = e.isPrimary && !barPickingActive && !followSettingsOpen && !navOpen
          ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, pointerType: e.pointerType, multiTouch: false }
          : null;
      }}
      onPointerMove={e => {
        const g = gesture.current;
        if (!g || g.id !== e.pointerId || g.multiTouch) return;
        if (g.pointerType !== 'touch' && g.pointerType !== 'pen') return;
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          try {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.setPointerCapture(e.pointerId);
            }
          } catch { /* Synthetic or already-released pointer */ }
        }
      }}
      onPointerCancel={e => {
        activePointers.current.delete(e.pointerId);
        if (gesture.current?.id === e.pointerId) gesture.current = null;
      }}
      onPointerUp={e => {
        activePointers.current.delete(e.pointerId);
        if (navOpen) {
          gesture.current = null;
          setNavOpen(false);
          return;
        }
        const g = gesture.current;
        if (g?.id === e.pointerId) gesture.current = null;
        if (!g || g.id !== e.pointerId || g.multiTouch || (window.visualViewport?.scale ?? 1) > 1.02) return;

        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);

        // Touchscreen / stylus horizontal swipe page turn (left -> next, right -> previous)
        if (g.pointerType === 'touch' || g.pointerType === 'pen') {
          const dt = Math.max(1, e.timeStamp - g.t);
          const velocity = absX / dt;
          const isSwipe =
            absX > absY * 1.35 &&
            (absX >= 48 || (absX >= 28 && velocity >= 0.35));
          if (isSwipe) {
            turn(dx < 0 ? 1 : -1);
            return;
          }
        }

        if (e.button !== 0 || Math.hypot(dx, dy) > 14) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = (g.x - rect.left) / rect.width;
        if (x < .29) turn(-1);
        else if (x > .71) turn(1);
        else toggle();
      }}>
      <div className="score-binding" aria-hidden="true" />
      <div className="score-ribbon" aria-hidden="true" />
      {size.width > 0 && [...leaves({first,second}), ...flip ? leaves(flip, true) : []]}
      {preview && !crossedToLeading && (
        <div className="stand-bridge" data-spread={spread || undefined} aria-hidden>
          {spread ? <ArrowLeft/> : <ArrowUp/>}
        </div>
      )}
    </main>

    {navOpen && !expanded && (
      <StandNavigationSheet
        page={page}
        total={total}
        pageFirstBar={pageFirstBar}
        pageLastBar={pageLastBar}
        currentBar={marker.bar}
        minBar={minBar}
        maxBar={maxBar}
        bookmarks={bookmarks}
        focusMeasureOnOpen={navFocusMeasure}
        onJumpPage={jumpToPage}
        onJumpMeasure={jumpToMeasure}
        onAddBookmark={addBookmark}
        onRemoveBookmark={removeBookmark}
        onClose={() => setNavOpen(false)}
      />
    )}

    {(followSettingsLoaded || (followSettingsOpen && !expanded)) && (
      <Suspense fallback={null}>
        <StandFollowSettings
          open={followSettingsOpen && !expanded}
          onOpenChange={setFollowSettingsOpen}
          midiSupported={midiSupported}
          systemAudioSupported={systemAudioSupported}
          followOn={followOn}
          followPhase={followPhase}
          followSource={followSource}
          followEst={followEst}
          onSourceChange={(next) => {
            setFollowSource(next);
            if (followOn) void startFollow(next);
          }}
          onStartReanchor={() => {
            setFollowSettingsOpen(false);
            pick(false);
            setReanchoring(true);
          }}
        />
      </Suspense>
    )}

    {expanded && (followOn || canInlinePlay) && (
      <div className="stand-quiet-pills">
        {canInlinePlay && (
          <Button
            variant="ghost"
            className="stand-play-quiet"
            data-playing={playbackState.playing ? 'true' : 'false'}
            disabled={playbackState.loading}
            aria-label={playbackState.loading ? t('准备音色…') : playbackState.playing ? t('暂停') : t('播放')}
            onClick={(e) => {
              e.stopPropagation();
              void togglePlayback();
            }}
          >
            {playbackState.loading ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : playbackState.playing ? (
              <Pause aria-hidden="true" />
            ) : (
              <Play aria-hidden="true" />
            )}
            <span>
              {playbackState.loading
                ? t('准备音色…')
                : playbackState.playing && playbackBar !== null
                  ? t('第 {0} 小节', playbackBar)
                  : playbackState.playing
                    ? t('暂停')
                    : t('播放')}
            </span>
          </Button>
        )}
        {followOn && (
          <Button
            variant="ghost"
            className="stand-follow-quiet"
            data-active={followEst?.listeningActive ? 'true' : 'false'}
            data-interrupted={followPhase === 'interrupted' ? 'true' : 'false'}
            onClick={(e) => {
              e.stopPropagation();
              void toggleFollow();
            }}
          >
            <span className="stand-follow-dot" aria-hidden="true" />
            <span>
              {followPhase === 'interrupted'
                ? tf('轻点恢复听音')
                : tf('跟谱中')}
            </span>
            <span className="sr-only">
              {' '}
              {followPhase === 'interrupted' ? tf('恢复听音翻谱') : tf('停止自动翻谱')}
            </span>
          </Button>
        )}
      </div>
    )}

    {!expanded && practiceOpen && (
      <StandPracticeBar
        isPlaying={practicePlaying}
        audioBusy={audioBusy}
        disabled={!practiceTrack.notes.length}
        currentBar={activePlayBar ?? marker.bar}
        minBar={minBar}
        maxBar={maxBar}
        countInTick={countInTick}
        tempoPct={tempoPct}
        loopRange={loopRange}
        loopPicking={loopPicking}
        loopPendingA={loopPendingA}
        loopBreath={loopBreath}
        metronomeOn={metronomeOn}
        metronomePulse={metronomePulse}
        countInBars={countInBars}
        handMode={handMode}
        handsEstimated={practiceTrack.handsEstimated}
        onTogglePlay={togglePracticePlay}
        onTempoChange={handleTempoChange}
        onToggleLoopPick={handleToggleLoopPick}
        onSetLoopBars={handleSetLoopBars}
        onClearLoop={handleClearLoop}
        onToggleLoopBreath={() => setLoopBreath(v => !v)}
        onToggleMetronome={handleToggleMetronome}
        onCycleCountIn={handleCycleCountIn}
        onHandModeChange={handleHandModeChange}
      />
    )}

    <footer>
      <Button variant="ghost" className="stand-back" disabled={atStart} onClick={() => turn(-1)}>
        <ChevronLeft aria-hidden/><span>{t('往前')}</span><span className="sr-only"> {t('往前翻')}</span>
      </Button>
      <div className="stand-progress" data-error={progressHasError ? 'true' : undefined}>
        <Button
          variant="ghost"
          className="stand-page-trigger"
          aria-expanded={navOpen}
          aria-controls={navOpen ? 'stand-nav-sheet' : undefined}
          title={t('跳转页码或小节')}
          onClick={() => {
            if (expanded) return;
            setFollowSettingsOpen(false);
            pick(false);
            setReanchoring(false);
            setNavFocusMeasure(false);
            setNavOpen(v => !v);
          }}
        >
          <b>{page} / {total}</b>
          <span className="sr-only"> {t('跳转页码或小节')}</span>
          <ChevronUp className="stand-page-chevron" aria-hidden />
        </Button>
        <span className="stand-progress-hint" role="status" aria-live="polite">{followHint}</span>
      </div>
      <div className="stand-actions">
        {canInlinePlay && (
          <Button
            variant="ghost"
            className="stand-play"
            aria-pressed={playbackState.playing}
            disabled={playbackState.loading}
            aria-label={playbackState.loading ? t('准备音色…') : playbackState.playing ? t('暂停') : t('播放')}
            title={playbackState.loading ? t('准备音色…') : playbackState.playing ? t('暂停') : t('播放')}
            onClick={() => void togglePlayback()}
          >
            {playbackState.loading ? (
              <LoaderCircle className="animate-spin" aria-hidden/>
            ) : playbackState.playing ? (
              <Pause aria-hidden/>
            ) : (
              <Play aria-hidden/>
            )}
            <span>{playbackState.loading ? t('准备音色…') : playbackState.playing ? t('暂停') : t('播放')}</span>
          </Button>
        )}
        <Button
          variant="ghost"
          className="stand-follow"
          aria-pressed={followOn}
          data-live={followPhase === 'active' && followEst?.listeningActive ? 'true' : undefined}
          data-backend={followOn ? followBackend : undefined}
          title={followOn ? tf('停止自动翻谱') : tf('听音自动翻谱')}
          onClick={() => void toggleFollow()}
        >
          {followPhase === 'interrupted' ? <MicOff aria-hidden/> : <Mic aria-hidden/>}
          <span>{followPhase === 'interrupted' ? tf('恢复听音') : followOn ? tf('跟谱中') : tf('自动翻谱')}</span>
          <span className="sr-only">
            {' '}
            {followPhase === 'interrupted' ? tf('恢复听音翻谱') : followOn ? tf('停止自动翻谱') : tf('听音自动翻谱')}
          </span>
        </Button>
        {(followOn || followPhase === 'error' || systemAudioSupported) && (
          <Button
            size="icon"
            variant="ghost"
            className="stand-follow-gear"
            aria-pressed={followSettingsOpen}
            aria-label={tf('翻谱设置')}
            title={tf('翻谱设置')}
            onClick={() => {
              setNavOpen(false);
              setFollowSettingsLoaded(true);
              setFollowSettingsOpen(v => !v);
            }}
          >
            <SlidersHorizontal aria-hidden/>
          </Button>
        )}
        <Button
          variant="ghost"
          className="stand-practice-toggle"
          aria-pressed={practiceOpen}
          title={practiceOpen ? t('收起练习栏') : t('展开练习栏')}
          onClick={() => setPracticeOpen(v => !v)}
        >
          <Music2 aria-hidden />
          <span>{t('练习栏')}</span>
        </Button>
        <Button variant="ghost" className="stand-listen" aria-pressed={picking || reanchoring || loopPicking !== 'idle'}
          title={reanchoring ? tf('取消定位') : loopPicking !== 'idle' ? t('取消') : t('选小节试听')}
          disabled={!reanchoring && loopPicking === 'idle' && !book.times.size}
          onClick={() => {
            if (reanchoring) {
              setReanchoring(false);
            } else if (loopPicking !== 'idle') {
              setLoopPicking('idle');
              setLoopPendingA(null);
            } else {
              setNavOpen(false);
              setFollowSettingsOpen(false);
              pick(!picking);
            }
          }}>
          {barPickingActive ? <X aria-hidden/> : <Headphones aria-hidden/>}
          <span>{barPickingActive ? t('取消') : t('选小节试听')}</span>
          {barPickingActive && (
            <span className="sr-only"> {reanchoring ? tf('取消定位') : t('取消试听选择')}</span>
          )}
        </Button>
      </div>
      <Button variant="ghost" className="stand-next" disabled={atEnd} onClick={() => turn(1)}>
        <span>{nextLabel}</span><span className="sr-only"> {t('往后翻')}</span><ChevronRight aria-hidden/>
      </Button>
    </footer>
  </div>;
}

interface StandNavigationSheetProps {
  page: number;
  total: number;
  pageFirstBar: number;
  pageLastBar: number;
  currentBar: number;
  minBar: number;
  maxBar: number;
  bookmarks: readonly StandBookmark[];
  focusMeasureOnOpen: boolean;
  onJumpPage: (targetPage: number) => void;
  onJumpMeasure: (targetBar: number) => void;
  onAddBookmark: (bar: number) => void;
  onRemoveBookmark: (id: string) => void;
  onClose: () => void;
}

function StandNavigationSheet({
  page,
  total,
  pageFirstBar,
  pageLastBar,
  currentBar,
  minBar,
  maxBar,
  bookmarks,
  focusMeasureOnOpen,
  onJumpPage,
  onJumpMeasure,
  onAddBookmark,
  onRemoveBookmark,
  onClose,
}: StandNavigationSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const barInputRef = useRef<HTMLInputElement>(null);
  const [barDraft, setBarDraft] = useState(() => String(currentBar));

  useEffect(() => {
    if (document.activeElement !== barInputRef.current) {
      setBarDraft(String(currentBar));
    }
  }, [currentBar]);

  useEffect(() => {
    const previous = document.activeElement;
    if (focusMeasureOnOpen && barInputRef.current) {
      barInputRef.current.focus({ preventScroll: true });
      barInputRef.current.select();
    } else {
      sheetRef.current?.focus({ preventScroll: true });
    }
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [focusMeasureOnOpen]);

  function handleMeasureSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = Number.parseInt(barDraft.trim(), 10);
    if (!Number.isFinite(parsed)) return;
    onJumpMeasure(parsed);
    onClose();
  }

  const playedPct = total > 1 ? ((page - 1) / (total - 1)) * 100 : 100;
  const pageCaption =
    pageFirstBar === pageLastBar
      ? t('第 {0} / {1} 页 · 第 {2} 小节', page, total, pageFirstBar)
      : t('第 {0} / {1} 页 · 第 {2}–{3} 小节', page, total, pageFirstBar, pageLastBar);

  return (
    <div
      id="stand-nav-sheet"
      ref={sheetRef}
      className="stand-nav-sheet"
      role="dialog"
      aria-label={t('跳转页码或小节')}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="stand-nav-section">
        <div className="stand-nav-head">
          <strong>{t('跳转页码或小节')}</strong>
          <Button
            size="icon-sm"
            variant="ghost"
            className="stand-nav-close"
            aria-label={t('关闭')}
            onClick={onClose}
          >
            <X aria-hidden />
          </Button>
        </div>
        <div className="stand-nav-scrubber">
          <Slider
            className="stand-nav-slider"
            min={1}
            max={Math.max(1, total)}
            step={1}
            value={page}
            disabled={total <= 1}
            aria-label={t('页码滑块')}
            style={{ '--played': `${playedPct}%` } as CSSProperties}
            onChange={(e) => onJumpPage(Number(e.target.value))}
          />
          <div className="stand-nav-bounds" aria-hidden="true">
            <span>1</span>
            <span>{total}</span>
          </div>
          <p className="stand-nav-caption">{pageCaption}</p>
        </div>
      </div>

      <form className="stand-nav-section stand-nav-bar-form" noValidate onSubmit={handleMeasureSubmit}>
        <Label htmlFor="stand-nav-bar-input" className="stand-nav-bar-label">
          {t('跳至小节')}
        </Label>
        <Input
          id="stand-nav-bar-input"
          ref={barInputRef}
          className="stand-nav-bar-input"
          type="number"
          inputMode="numeric"
          min={minBar}
          max={maxBar}
          value={barDraft}
          onChange={(e) => setBarDraft(e.target.value)}
        />
        <Button type="submit" size="sm" className="stand-nav-jump-btn">
          {t('跳转')}
        </Button>
      </form>

      <div className="stand-nav-section stand-nav-bookmarks">
        <div className="stand-nav-bookmarks-head">
          <span className="stand-nav-section-title">{t('书签')}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="stand-nav-add-bookmark"
            onClick={() => onAddBookmark(currentBar)}
          >
            <Plus aria-hidden />
            <span>{t('收藏第 {0} 小节', currentBar)}</span>
          </Button>
        </div>
        {bookmarks.length === 0 ? (
          <p className="stand-nav-empty">{t('暂无书签')}</p>
        ) : (
          <ul className="stand-nav-bookmark-list" role="list">
            {bookmarks.map((bm) => (
              <li key={bm.id} className="stand-nav-bookmark-item">
                <Button
                  type="button"
                  variant="ghost"
                  className="stand-nav-bookmark-jump"
                  onClick={() => {
                    onJumpMeasure(bm.bar);
                    onClose();
                  }}
                >
                  <Bookmark aria-hidden />
                  <span>
                    {bm.label ? `${t('第 {0} 小节', bm.bar)} · ${bm.label}` : t('第 {0} 小节', bm.bar)}
                  </span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="stand-nav-bookmark-delete"
                  aria-label={t('删除第 {0} 小节书签', bm.bar)}
                  onClick={() => onRemoveBookmark(bm.id)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
