import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  AudioLines,
  BookOpenText,
  Clock,
  Disc3,
  Mic,
  MonitorSpeaker,
  Music2,
  Pause,
  Piano,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { composerName } from '../engine/presets';
import type { ScoreIdentifySession } from '../engine/scoreIdentify/client';
import type {
  IdentifyCandidate,
  IdentifyInputSource,
  IdentifySnapshot,
} from '../engine/scoreIdentify/types';
import { isChineseLocale, showsLocalizedComposer, t, useLocale, type MessageKey } from '../i18n';
import { localizeCatalogText } from '../../catalog/composerLocales';
import { isPublicScoreId, navigate, standHref } from '../navigation';
import type { PausedAudioNotice } from '../routeAudioPolicy';
import { recordHref } from '../store/listeningHistory';
import { albums } from '../store/recordPlayer';
import type { PlaybackHandoff } from '../store/useScoreStore';
import { positionKey } from './music/standBook';
import { Jacket } from './records/Artwork';
import { Button } from './ui/button';
import { LiveStatus } from './ui/live-status';
import { trackTranscription } from '../lib/analytics';
import { useSpaceShortcut } from '../lib/spaceShortcut';
import './identify.css';

const HISTORY_KEY = 'opuslin_identify_history_v1';
const MAX_HISTORY = 6;
const PITCH_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'] as const;
const ROMAN = ['I.', 'II.', 'III.'] as const;

// Map chromatic pitch class (0..11) to diatonic letter index (0=C..6=B) for real staff positioning
const PC_TO_DIATONIC = [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6] as const;

interface StaffNote {
  seq: number;
  midi: number;
  y: number;
  ledger: 'below' | 'above' | null;
}

interface HistoryItem {
  id: string;
  titleZh: string;
  titleEn: string;
  composer: string;
  bars: number;
  measureNumber: number;
  confidence: number;
  identifiedAt: number;
}

function ti(key: MessageKey, ...values: (string | number)[]): string {
  return t(key, ...values);
}

function resolveIdentifyError(source: IdentifyInputSource, err: unknown): string {
  const errObj =
    typeof err === 'object' && err !== null ? (err as { name?: unknown; message?: unknown }) : null;
  const name = typeof errObj?.name === 'string' ? errObj.name : '';
  const message =
    typeof errObj?.message === 'string' ? errObj.message : typeof err === 'string' ? err : '';
  const detail = `${name} ${message}`;

  const isNotAllowed =
    name === 'NotAllowedError' ||
    name === 'SecurityError' ||
    /NotAllowedError|SecurityError|Permission|denied/i.test(detail);
  const isNotSupported =
    name === 'NotSupportedError' ||
    /NotSupportedError|not supported|unsupported|不支持/i.test(detail);
  const isNotFound = name === 'NotFoundError' || /NotFoundError|not found|device/i.test(detail);
  const isSystemNoAudio = source === 'system' && /共享音频|no audio|audio track/i.test(detail);

  if (source === 'midi') {
    if (isNotAllowed) return ti('请在浏览器中允许 Web MIDI 访问并连接 MIDI 电钢后重试。');
    if (isNotSupported) return ti('当前浏览器不支持 Web MIDI，请改用麦克风继续听音识曲。');
    if (isNotFound) return ti('未检测到已连接的 MIDI 电钢，请检查线缆或接口后重试。');
    return ti('无法连接 MIDI 电钢，请检查设备与浏览器权限后重试，或改用麦克风。');
  }

  if (source === 'system') {
    if (isSystemNoAudio) return ti('无法内录标签页/系统声音，请确认已勾选「共享音频」。');
    if (isNotAllowed) return ti('请在浏览器共享弹窗中选择标签页或屏幕并勾选「共享音频」后重试。');
    if (isNotSupported) return ti('当前浏览器或设备不支持采集系统声音，请改用麦克风继续听音识曲。');
    if (isNotFound)
      return ti('未检测到可共享的系统声音来源，请打开播放页面并勾选「共享音频」后重试。');
    return ti('无法采集电脑声音，请确认浏览器支持共享音频后重试，或改用麦克风。');
  }

  if (isNotAllowed) return ti('请允许浏览器使用麦克风后重试。');
  if (isNotSupported) return ti('当前浏览器不支持麦克风采集，请在 HTTPS 环境下重试。');
  if (isNotFound) return ti('未检测到可用的麦克风设备。');
  return ti('无法启动麦克风听音，请检查设备连接与浏览器权限后重试。');
}

function formatPitch(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${PITCH_NAMES[pc]}${oct}`;
}

/** Map a MIDI pitch onto treble staff Y coordinates (E4 bottom line = 150, F5 top line = 86, 8px per diatonic step). */
function midiToStaffPosition(midi: number): { y: number; ledger: 'below' | 'above' | null } {
  // Fold extreme bass/treble into readable treble display range (C4=60 .. A5=81)
  let m = midi;
  while (m < 57) m += 12;
  while (m > 84) m -= 12;
  const oct = Math.floor(m / 12) - 1;
  const diatonic = oct * 7 + PC_TO_DIATONIC[m % 12];
  const e4Diatonic = 4 * 7 + 2; // E4 = 30 -> y = 150
  const stepsAboveE4 = diatonic - e4Diatonic;
  const y = Math.max(66, Math.min(174, 150 - stepsAboveE4 * 8));
  const ledger = y >= 164 ? 'below' : y <= 72 ? 'above' : null;
  return { y, ledger };
}

function extractCatalogLabel(c: { titleZh: string; titleEn: string; id: string }): string {
  const hay = `${c.titleEn} ${c.titleZh}`;
  const m = hay.match(
    /\b(BWV\s*\d+[a-z]?|K\.?\s*\d+[a-z]?|KV\.?\s*\d+[a-z]?|Op\.?\s*\d+(?:\s*(?:No\.?\s*\d+|-\d+))?|Hob\.?\s*[XVI]+:\d+|D\.?\s*\d+|S\.?\s*\d+|WoO\s*\d+|L\.?\s*\d+)\b/i,
  );
  if (m) return m[1].replace(/\s+/g, ' ').toUpperCase();
  return 'OPUSLIN';
}
function formatRelativeTime(ts: number): string {
  const diffMin = Math.floor(Math.max(0, Date.now() - ts) / 60_000);
  if (diffMin < 1) return ti('刚刚');
  if (diffMin < 60) return ti('{0} 分钟前', diffMin);
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return ti('{0} 小时前', diffHr);
  return ti('{0} 天前', Math.floor(diffHr / 24));
}

function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is HistoryItem =>
        Boolean(x && typeof x.id === 'string' && typeof x.titleZh === 'string'),
      )
      .slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

function saveHistory(items: HistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY)));
  } catch {
    /* Private browsing / quota */
  }
}

const EMPTY_SNAPSHOT: IdentifySnapshot = {
  phase: 'idle',
  activeSec: 0,
  detectedNotes: 0,
  level: 0,
  listeningActive: false,
  candidates: [],
  locked: false,
  matchSeq: 0,
  switching: false,
  activePitches: [],
};

// Idle artistic arpeggio motif on the 5-line staff (quiet archival ink before listening)
const IDLE_MOTIF = [
  { x: 140, y: 166, ledger: true },
  { x: 200, y: 150, ledger: false },
  { x: 296, y: 134, ledger: false },
  { x: 364, y: 110, ledger: false },
  { x: 432, y: 94, ledger: false },
  { x: 818, y: 150, ledger: false },
  { x: 884, y: 134, ledger: false },
  { x: 952, y: 110, ledger: false },
  { x: 1052, y: 94, ledger: false },
] as const;

// Horizontal slots along the left and right wings of the staff (keeping center clear for the seal disc)
const STAFF_SLOTS_X = [108, 178, 286, 356, 426, 816, 882, 948, 1044, 1126] as const;

// Precomputed 4-octave (C2..C6, MIDI 36..84) SVG keyboard geometry
const KEY_START = 36;
const KEY_END = 84;
const IS_BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];
interface KeyGeom {
  midi: number;
  x: number;
  black: boolean;
}
const { WHITE_KEYS, BLACK_KEYS, KEYBOARD_W } = (() => {
  const whites: KeyGeom[] = [];
  const blacks: KeyGeom[] = [];
  const whiteW = 20;
  let x = 0;
  for (let m = KEY_START; m <= KEY_END; m++) {
    const black = IS_BLACK[m % 12];
    if (!black) {
      whites.push({ midi: m, x, black: false });
      x += whiteW;
    } else {
      blacks.push({ midi: m, x: x - 6.5, black: true });
    }
  }
  return { WHITE_KEYS: whites, BLACK_KEYS: blacks, KEYBOARD_W: x };
})();

const PianoEarStrip = memo(function PianoEarStrip({
  pitches,
  listening,
}: {
  pitches: number[];
  listening: boolean;
}) {
  const activeSet = useMemo(() => {
    const set = new Set<number>();
    for (const p of pitches) {
      let mapped = p;
      while (mapped < KEY_START) mapped += 12;
      while (mapped > KEY_END) mapped -= 12;
      set.add(mapped);
    }
    return set;
  }, [pitches]);

  return (
    <div className="id-piano-bar" data-listening={listening ? 'true' : 'false'}>
      <svg
        className="id-piano-svg"
        viewBox={`0 0 ${KEYBOARD_W} 52`}
        role="img"
        aria-label={ti('实时听到的琴键')}
      >
        {WHITE_KEYS.map((k) => {
          const hit = listening && activeSet.has(k.midi);
          return (
            <rect
              key={k.midi}
              x={k.x + 0.5}
              y={0.5}
              width={19}
              height={51}
              rx={2.5}
              className={hit ? 'id-key-white is-hit' : 'id-key-white'}
            />
          );
        })}
        {BLACK_KEYS.map((k) => {
          const hit = listening && activeSet.has(k.midi);
          return (
            <rect
              key={k.midi}
              x={k.x}
              y={0.5}
              width={13}
              height={31}
              rx={2}
              className={hit ? 'id-key-black is-hit' : 'id-key-black'}
            />
          );
        })}
      </svg>
    </div>
  );
});

function formatNoticeTime(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface Props {
  openScore: (id: string, handoff?: boolean | PlaybackHandoff) => void;
  openInStudio?: (id: string, measureNumber?: number) => void;
  pausedAudio?: PausedAudioNotice | null;
  onDismissPausedAudio?: () => void;
  onReturnToPausedAudio?: () => void;
}

export default function IdentifyPanel({
  openScore,
  openInStudio: openInStudioProp,
  pausedAudio,
  onDismissPausedAudio,
  onReturnToPausedAudio,
}: Props) {
  const locale = useLocale();
  const [source, setSource] = useState<IdentifyInputSource>('mic');
  const [snapshot, setSnapshot] = useState<IdentifySnapshot>(EMPTY_SNAPSHOT);
  const [running, setRunning] = useState(false);
  const [interrupted, setInterrupted] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const [staffNotes, setStaffNotes] = useState<StaffNote[]>([]);
  const sessionRef = useRef<ScoreIdentifySession | null>(null);
  const lastRecordedSeqRef = useRef(0);
  const noteSeqRef = useRef(0);
  const prevPitchesRef = useRef<Set<number>>(new Set());

  const [systemAudioSupported] = useState(
    () =>
      typeof navigator !== 'undefined' &&
      !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) &&
      typeof navigator.mediaDevices?.getDisplayMedia === 'function',
  );
  const [midiSupported] = useState(
    () => typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function',
  );

  const recordHistory = useCallback(
    (
      cand: Pick<
        IdentifyCandidate,
        'id' | 'titleZh' | 'titleEn' | 'composer' | 'bars' | 'measureNumber' | 'confidence'
      >,
    ) => {
      setHistory((prev) => {
        const next: HistoryItem[] = [
          {
            id: cand.id,
            titleZh: cand.titleZh,
            titleEn: cand.titleEn,
            composer: cand.composer,
            bars: cand.bars,
            measureNumber: cand.measureNumber,
            confidence: cand.confidence,
            identifiedAt: Date.now(),
          },
          ...prev.filter((item) => item.id !== cand.id),
        ].slice(0, MAX_HISTORY);
        saveHistory(next);
        return next;
      });
    },
    [],
  );

  const stopListening = useCallback(async () => {
    const sess = sessionRef.current;
    sessionRef.current = null;
    setRunning(false);
    setInterrupted(false);
    prevPitchesRef.current = new Set();
    setSnapshot((prev) => ({
      ...prev,
      activePitches: [],
      listeningActive: false,
      level: 0,
      switching: false,
    }));
    if (sess) await sess.stop();
  }, []);

  const startListening = useCallback(
    async (overrideSource?: IdentifyInputSource) => {
      const chosen = overrideSource ?? source;
      onDismissPausedAudio?.();
      trackTranscription('started', {
        tool: 'identify',
        inputType: chosen === 'mic' ? 'mic' : 'file',
      });
      await stopListening();
      setRunning(true);
      setInterrupted(false);
      lastRecordedSeqRef.current = 0;
      prevPitchesRef.current = new Set();
      setStaffNotes([]);
      setSnapshot((prev) => ({
        ...EMPTY_SNAPSHOT,
        catalogCount: prev.catalogCount,
        phase: 'loading',
        loadProgress: 0.06,
      }));

      try {
        const { ScoreIdentifySession } = await import('../engine/scoreIdentify/client');
        const sess = new ScoreIdentifySession({
          source: chosen,
          onSnapshot: (snap) => {
            if (sessionRef.current !== sess) return;
            setSnapshot(snap);

            // Bloom newly heard piano pitches directly along the engraved 5-line staff!
            const curPitches = snap.activePitches ?? [];
            if (curPitches.length > 0) {
              const fresh: StaffNote[] = [];
              for (const p of curPitches) {
                if (!prevPitchesRef.current.has(p)) {
                  const pos = midiToStaffPosition(p);
                  noteSeqRef.current++;
                  fresh.push({ seq: noteSeqRef.current, midi: p, y: pos.y, ledger: pos.ledger });
                }
              }
              if (fresh.length > 0) {
                setStaffNotes((prev) =>
                  [...prev, ...fresh.slice(0, 2)].slice(-STAFF_SLOTS_X.length),
                );
              }
            }
            prevPitchesRef.current = new Set(curPitches);

            const seq = snap.matchSeq ?? 0;
            if (snap.locked && snap.candidates.length > 0 && seq > lastRecordedSeqRef.current) {
              lastRecordedSeqRef.current = seq;
              trackTranscription('completed', {
                tool: 'identify',
                inputType: chosen === 'mic' ? 'mic' : 'file',
                outcome: 'success',
              });
              recordHistory(snap.candidates[0]);
            }
          },
          onAudioState: (st) => {
            if (sessionRef.current !== sess) return;
            setInterrupted(st === 'interrupted');
          },
          onExternalStop: () => {
            if (sessionRef.current === sess) void stopListening();
          },
          onError: (msg) => {
            if (sessionRef.current !== sess) return;
            setSnapshot((prev) => ({
              ...prev,
              phase: 'error',
              error: resolveIdentifyError(chosen, msg),
            }));
            setRunning(false);
          },
        });
        sessionRef.current = sess;
        await sess.start();
      } catch (err) {
        trackTranscription('completed', {
          tool: 'identify',
          inputType: chosen === 'mic' ? 'mic' : 'file',
          outcome: 'error',
        });
        const friendly = resolveIdentifyError(chosen, err);
        setSnapshot((prev) => ({
          ...EMPTY_SNAPSHOT,
          catalogCount: prev.catalogCount,
          phase: 'error',
          error: friendly,
        }));
        setRunning(false);
        sessionRef.current = null;
      }
    },
    [onDismissPausedAudio, recordHistory, source, stopListening],
  );

  // Ergonomic Spacebar shortcut at the piano bench
  useSpaceShortcut(() => {
    if (running) void stopListening();
    else void startListening();
  });

  useEffect(() => {
    return () => {
      const sess = sessionRef.current;
      sessionRef.current = null;
      if (sess) void sess.stop();
    };
  }, []);

  const openOnStand = useCallback(
    (
      cand: Pick<
        IdentifyCandidate,
        'id' | 'titleZh' | 'titleEn' | 'composer' | 'bars' | 'measureNumber' | 'confidence'
      >,
    ) => {
      void stopListening();
      recordHistory(cand);
      try {
        if (cand.measureNumber > 1) {
          localStorage.setItem(positionKey(cand.id), String(cand.measureNumber));
        } else {
          localStorage.removeItem(positionKey(cand.id));
        }
      } catch {
        /* Private browsing */
      }
      navigate(standHref(cand.id, 'score'));
    },
    [recordHistory, stopListening],
  );

  const openInStudio = useCallback(
    (
      cand: Pick<
        IdentifyCandidate,
        'id' | 'titleZh' | 'titleEn' | 'composer' | 'bars' | 'measureNumber' | 'confidence'
      >,
    ) => {
      void stopListening();
      recordHistory(cand);
      if (openInStudioProp) {
        openInStudioProp(cand.id, cand.measureNumber);
      } else {
        openScore(cand.id, {
          play: true,
          startAtMeasure: cand.measureNumber > 0 ? cand.measureNumber : 1,
        });
      }
    },
    [openInStudioProp, openScore, recordHistory, stopListening],
  );

  const primary = snapshot.candidates[0] ?? null;
  const others = snapshot.candidates.slice(1, 4);
  const catalogTotal = (snapshot.catalogCount ?? 3118).toLocaleString(locale);
  const activePitches = snapshot.activePitches ?? [];
  const haloScale =
    running && snapshot.listeningActive ? 1 + Math.min(0.28, snapshot.level * 0.36) : 1;

  const chinese = isChineseLocale(locale);
  const primaryTitle = (c: { titleZh: string; titleEn: string }) =>
    !chinese && c.titleEn ? c.titleEn : localizeCatalogText(c.titleZh, locale);
  const secondaryTitle = (c: { titleZh: string; titleEn: string }) => {
    if (!chinese) return '';
    return c.titleEn && c.titleEn !== c.titleZh ? c.titleEn : '';
  };

  const progressPct =
    primary && primary.bars > 0
      ? Math.max(2, Math.min(100, Math.round((primary.measureNumber / primary.bars) * 100)))
      : 0;

  const staffStatusText = interrupted
    ? ti('暂停中')
    : snapshot.phase === 'loading'
      ? ti('正在唤醒本地听音引擎…')
      : running
        ? snapshot.switching
          ? ti('正在识别下一首…')
          : snapshot.locked
            ? ti('持续听音识曲中 · 实时跟踪旋律与和声')
            : snapshot.listeningActive || snapshot.detectedNotes > 0
              ? ti('正在捕捉旋律与和声…')
              : ti('正在等待钢琴声 · 人声与节拍器会自动忽略')
        : primary
          ? ti('已识别曲目 · 轻点印盘可继续连续听音')
          : ti('轻点中央印盘开始听音');

  const livePitchText =
    running && activePitches.length > 0
      ? activePitches.slice(0, 6).map(formatPitch).join(' · ')
      : running && snapshot.phase !== 'loading'
        ? `${ti('已听取 {0} 秒', snapshot.activeSec.toFixed(1))} · ${ti('{0} 个音符', snapshot.detectedNotes)}`
        : `${catalogTotal} SCORES · ON-DEVICE`;

  const catCode = primary ? extractCatalogLabel(primary) : 'OPUSLIN';
  const matchMilestone = primary && snapshot.locked ? primary.id : '';
  const matchAnnouncement =
    primary && snapshot.locked
      ? `${ti('已识别')}：${primaryTitle(primary)}${composerName(primary.composer) ? ` — ${composerName(primary.composer)}` : ''}`
      : '';

  const pausedNotice = useMemo(() => {
    if (!pausedAudio) return null;
    if (pausedAudio.recordIndex !== undefined && albums[pausedAudio.recordIndex]) {
      const album = albums[pausedAudio.recordIndex];
      const artist = showsLocalizedComposer(locale)
        ? t(album.composer)
        : (album.artist.split(' ').at(-1) ?? album.artist);
      return {
        ...pausedAudio,
        scoreId: pausedAudio.scoreId ?? album.score,
        title: pausedAudio.title || `${artist} · ${t(album.title)}`,
        href: pausedAudio.href || recordHref(pausedAudio.recordIndex),
      };
    }
    return {
      ...pausedAudio,
      title: pausedAudio.title || ti('演奏室'),
      href: pausedAudio.href || '/studio',
    };
  }, [locale, pausedAudio]);

  const handleReturnToPausedAudio = useCallback(() => {
    onDismissPausedAudio?.();
    if (onReturnToPausedAudio) {
      onReturnToPausedAudio();
      return;
    }
    if (!pausedNotice) return;
    if (pausedNotice.scoreId && isPublicScoreId(pausedNotice.scoreId) && !pausedNotice.isStudio) {
      openScore(pausedNotice.scoreId, { play: true, startAtPlaybackTime: pausedNotice.time });
      return;
    }
    if (pausedNotice.recordIndex !== undefined && albums[pausedNotice.recordIndex]) {
      openScore(albums[pausedNotice.recordIndex].score, {
        play: true,
        startAtPlaybackTime: pausedNotice.time,
      });
      return;
    }
    navigate(pausedNotice.href);
  }, [onDismissPausedAudio, onReturnToPausedAudio, openScore, pausedNotice]);

  return (
    <section className="id-page" aria-label={ti('听音识曲')}>
      {/* Minimal Urtext Gallery Header */}
      <header className="id-masthead">
        <div className="id-masthead-copy">
          <div className="kicker">
            <i className="press-dot" />
            {ti('古典钢琴听音识曲')} · {catalogTotal} SCORES
          </div>
          <h1>{ti('听音识曲')}</h1>
        </div>

        {(systemAudioSupported || midiSupported) && (
          <fieldset className="id-source-rail" aria-label={ti('声音来源')}>
            <Button
              type="button"
              size="sm"
              variant="toggle"
              aria-pressed={source === 'mic'}
              onClick={() => {
                setSource('mic');
                if (running) void startListening('mic');
              }}
            >
              <Mic aria-hidden />
              {ti('麦克风')}
            </Button>
            {systemAudioSupported && (
              <Button
                type="button"
                size="sm"
                variant="toggle"
                aria-pressed={source === 'system'}
                onClick={() => {
                  setSource('system');
                  if (running) void startListening('system');
                }}
              >
                <MonitorSpeaker aria-hidden />
                {ti('电脑声音')}
              </Button>
            )}
            {midiSupported && (
              <Button
                type="button"
                size="sm"
                variant="toggle"
                aria-pressed={source === 'midi'}
                onClick={() => {
                  setSource('midi');
                  if (running) void startListening('midi');
                }}
              >
                <Piano aria-hidden />
                {ti('MIDI 电钢')}
              </Button>
            )}
          </fieldset>
        )}
      </header>

      {pausedNotice && (
        <div className="id-paused-notice" role="status">
          <div className="id-paused-notice-copy">
            <Pause className="size-3.5 shrink-0" aria-hidden />
            <p>
              {pausedNotice.time !== undefined && pausedNotice.time > 0
                ? ti(
                    '已暂停 {0}（{1}）以便拾音',
                    pausedNotice.title,
                    formatNoticeTime(pausedNotice.time),
                  )
                : ti('已暂停 {0} 以便拾音', pausedNotice.title)}
            </p>
          </div>
          <div className="id-paused-notice-actions">
            <a
              className="id-paused-return"
              href={pausedNotice.href}
              onClick={(event) => {
                event.preventDefault();
                handleReturnToPausedAudio();
              }}
            >
              {ti('返回作品')}
            </a>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              className="id-paused-dismiss"
              aria-label={ti('关闭提示')}
              onClick={() => onDismissPausedAudio?.()}
            >
              <X className="size-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      )}

      {/* UPPER GALLERY: Full-Width Living Engraved 5-Line Musical Staff + Seal Orb + Live Piano Ear */}
      <div
        className="id-staff-gallery"
        data-phase={
          running ? (snapshot.phase === 'loading' ? 'loading' : 'listening') : snapshot.phase
        }
      >
        {snapshot.phase === 'loading' && (
          <div
            className="id-top-progress"
            role="progressbar"
            aria-label={ti('听音识曲加载进度')}
            aria-valuenow={Math.round((snapshot.loadProgress ?? 0.1) * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span
              style={{ width: `${Math.max(8, Math.round((snapshot.loadProgress ?? 0.1) * 100))}%` }}
            />
          </div>
        )}

        {/* Engraved 5-line musical staff + blooming live noteheads (preserveAspectRatio slice keeps true oval geometry on mobile!) */}
        <svg
          className="id-staff-svg"
          viewBox="0 0 1250 264"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <g stroke="#dfd3c2" strokeWidth="1">
            <line x1="0" y1="86" x2="1250" y2="86" />
            <line x1="0" y1="102" x2="1250" y2="102" />
            <line x1="0" y1="118" x2="1250" y2="118" />
            <line x1="0" y1="134" x2="1250" y2="134" />
            <line x1="0" y1="150" x2="1250" y2="150" />
          </g>
          <g stroke="#e7dccd" strokeWidth="1">
            <line x1="245" y1="86" x2="245" y2="150" />
            <line x1="490" y1="86" x2="490" y2="150" />
            <line x1="760" y1="86" x2="760" y2="150" />
            <line x1="1005" y1="86" x2="1005" y2="150" />
          </g>

          {staffNotes.length > 0 ? (
            <g>
              {staffNotes.map((n, idx) => {
                const slotIdx = STAFF_SLOTS_X.length - staffNotes.length + idx;
                const x = STAFF_SLOTS_X[Math.max(0, Math.min(STAFF_SLOTS_X.length - 1, slotIdx))];
                const ageFromNewest = staffNotes.length - 1 - idx;
                const isRecent = ageFromNewest <= 3;
                const fill = isRecent ? '#ab3018' : '#211f1c';
                const op =
                  ageFromNewest === 0
                    ? 0.96
                    : ageFromNewest === 1
                      ? 0.78
                      : ageFromNewest === 2
                        ? 0.56
                        : isRecent
                          ? 0.4
                          : 0.22;
                return (
                  <g key={n.seq} opacity={op}>
                    {n.ledger && (
                      <line
                        x1={x - 14}
                        y1={n.y}
                        x2={x + 14}
                        y2={n.y}
                        stroke={fill}
                        strokeWidth="1.1"
                        opacity="0.65"
                      />
                    )}
                    <ellipse
                      cx={x}
                      cy={n.y}
                      rx={ageFromNewest === 0 ? 9 : 8}
                      ry={ageFromNewest === 0 ? 6.2 : 5.5}
                      fill={fill}
                      transform={`rotate(-18 ${x} ${n.y})`}
                    />
                    {ageFromNewest === 0 && running && (
                      <circle
                        cx={x}
                        cy={n.y}
                        r="17"
                        fill="none"
                        stroke="#ab3018"
                        strokeWidth="1"
                        opacity="0.34"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          ) : (
            <g fill="#211f1c" opacity="0.14">
              {IDLE_MOTIF.map((m) => (
                <g key={`${m.x}-${m.y}`}>
                  {m.ledger && (
                    <line
                      x1={m.x - 13}
                      y1={m.y}
                      x2={m.x + 13}
                      y2={m.y}
                      stroke="#211f1c"
                      strokeWidth="1"
                    />
                  )}
                  <ellipse
                    cx={m.x}
                    cy={m.y}
                    rx="7.8"
                    ry="5.4"
                    transform={`rotate(-18 ${m.x} ${m.y})`}
                  />
                </g>
              ))}
            </g>
          )}
        </svg>

        {/* Quiet Archival Status Margin */}
        <div className="id-staff-bar">
          <div className="id-live-stats" role="status">
            <span
              className="id-stat-dot"
              data-active={
                running && (snapshot.listeningActive || snapshot.locked) ? 'true' : 'false'
              }
              aria-hidden="true"
            />
            <span>{staffStatusText}</span>
          </div>
          <div className="id-staff-pitches whitespace-nowrap" aria-hidden="true">
            {livePitchText}
          </div>
        </div>

        {/* Central Wax-Seal Listening Trigger */}
        <div className="id-seal-wrap">
          <span
            className="id-seal-halo"
            aria-hidden="true"
            style={{
              transform: `scale(${haloScale.toFixed(3)})`,
              opacity: running ? (snapshot.listeningActive ? 0.95 : 0.45) : 0.22,
            }}
          />
          <Button
            type="button"
            variant="default"
            className="id-orb-btn relative z-10 grid size-[96px] sm:size-[104px] place-items-center rounded-full p-0 aria-pressed:bg-[var(--red)] aria-pressed:text-white aria-pressed:hover:bg-[var(--red)]/92"
            aria-pressed={running}
            aria-label={running ? ti('停止听音') : ti('点击开始听音')}
            onClick={() => {
              if (running) void stopListening();
              else void startListening();
            }}
          >
            <span className="id-seal-ring" aria-hidden="true" />
            {running ? (
              <Square className="relative z-10 size-6" aria-hidden />
            ) : (
              <Mic className="relative z-10 size-8" aria-hidden />
            )}
          </Button>
        </div>

        {/* Live 4-Octave Piano Ear Ribbon */}
        <PianoEarStrip
          pitches={activePitches}
          listening={running && snapshot.phase !== 'loading'}
        />
      </div>

      {/* Dedicated match-transition live region: announces only initial lock & piece switches, silent on bar ticks */}
      <LiveStatus srOnly milestone={matchMilestone}>
        {matchAnnouncement}
      </LiveStatus>

      {/* LOWER 3-COLUMN ARCHIVAL MUSEUM LEDGER — Fixed min-height on desktop (0px height jump across all states!) */}
      <section
        className="id-ledger id-hero-card"
        data-locked={snapshot.locked ? 'true' : 'false'}
        data-has-match={primary ? 'true' : 'false'}
        aria-label={ti('已识别曲目')}
      >
        {/* Column 1: Framed Museum Edition Print */}
        <div className="id-col-art" data-idle={!primary ? 'true' : 'false'}>
          {primary ? (
            <>
              <div key={`art-${primary.id}`} className="id-print-frame is-entering">
                <div className="id-dock-cover" aria-hidden="true">
                  <Jacket
                    scoreId={primary.id}
                    albumId={primary.id}
                    title={composerName(primary.composer) || 'Opuslin'}
                    subtitle={primaryTitle(primary)}
                  />
                </div>
              </div>
              <div className="id-cat-meta">
                <span className="truncate">{catCode}</span>
                <span className="whitespace-nowrap">
                  {primary.bars > 0
                    ? `BAR ${String(primary.measureNumber).padStart(2, '0')} / ${primary.bars}`
                    : `BAR ${String(primary.measureNumber).padStart(2, '0')}`}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="id-print-frame id-print-empty" aria-hidden="true">
                <Music2 className="size-8" />
              </div>
              <div className="id-cat-meta">
                <span>ARCHIVE</span>
                <span>{catalogTotal}</span>
              </div>
            </>
          )}
        </div>

        {/* Column 2: Monumental Serif Work Entry / Status State */}
        <div className="id-col-main">
          {snapshot.phase === 'error' ? (
            <div className="id-ledger-state" role="alert">
              <div className="id-badge-line">
                <span className="id-stamp" data-tone="error">
                  <AlertCircle size={12} aria-hidden />
                  {ti('听音识曲暂时不可用')}
                </span>
              </div>
              <p className="id-ledger-copy">{snapshot.error}</p>
              <div className="id-match-actions">
                <Button type="button" onClick={() => void startListening()}>
                  <RotateCcw aria-hidden />
                  {ti('重新授权并重试')}
                </Button>
                {source !== 'mic' && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSource('mic');
                      void startListening('mic');
                    }}
                  >
                    <Mic aria-hidden />
                    {ti('改用麦克风')}
                  </Button>
                )}
                {systemAudioSupported && source === 'mic' && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSource('system');
                      void startListening('system');
                    }}
                  >
                    <MonitorSpeaker aria-hidden />
                    {ti('改用电脑声音')}
                  </Button>
                )}
              </div>
            </div>
          ) : snapshot.phase === 'no_match' && !primary ? (
            <div className="id-ledger-state" role="status">
              <div className="id-badge-line">
                <span className="id-stamp">{ti('未匹配到曲库作品')}</span>
              </div>
              <p className="id-ledger-copy">
                {ti('暂未在古典钢琴曲库中匹配到这段演奏，可以靠近琴声再弹一段 6–8 秒的清晰乐句。')}
              </p>
              <div className="id-match-actions">
                <Button type="button" onClick={() => void startListening()}>
                  <RotateCcw aria-hidden />
                  {ti('再试一次')}
                </Button>
                <Button asChild variant="outline">
                  <a href="/transcribe">
                    <AudioLines aria-hidden />
                    {ti('去听音扒谱直接扒成乐谱')}
                  </a>
                </Button>
              </div>
            </div>
          ) : primary ? (
            <div key={primary.id} className="id-dock-primary is-entering">
              <div>
                <div className="id-badge-line">
                  <span className="id-stamp" data-tone={snapshot.locked ? 'match' : 'soft'}>
                    {snapshot.locked ? ti('已识别') : ti('识别中')}
                  </span>
                  <span className="id-bar-meta whitespace-nowrap">
                    {primary.bars > 0
                      ? ti('第 {0} / {1} 小节', primary.measureNumber, primary.bars)
                      : ti('第 {0} 小节', primary.measureNumber)}
                    {running && snapshot.locked ? ` · ${ti('连续识曲中')}` : ''}
                  </span>
                </div>

                <h2 className="id-hero-title">{primaryTitle(primary)}</h2>
                {secondaryTitle(primary) && (
                  <p className="id-hero-orig">{secondaryTitle(primary)}</p>
                )}
                <div className="id-meta-line">{composerName(primary.composer)}</div>
              </div>

              <div className="id-col-main-bottom">
                {primary.bars > 0 && (
                  <div className="id-score-pos" aria-hidden="true">
                    <span className="id-score-pos-track">
                      <span className="id-score-pos-fill" style={{ width: `${progressPct}%` }} />
                      <span className="id-score-pos-dot" style={{ left: `${progressPct}%` }} />
                    </span>
                  </div>
                )}

                <div className="id-match-actions">
                  <Button type="button" onClick={() => openOnStand(primary)}>
                    <BookOpenText aria-hidden />
                    {ti('在谱架打开')}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => openInStudio(primary)}>
                    <Disc3 aria-hidden />
                    {openInStudioProp
                      ? primary.measureNumber > 1
                        ? ti('在演奏室试听 · 第 {0} 小节', primary.measureNumber)
                        : ti('在演奏室试听')
                      : primary.measureNumber > 0
                        ? ti('从第 {0} 小节播放', primary.measureNumber)
                        : ti('在演奏室试听')}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="id-ledger-state">
              <div>
                <h2 className="id-idle-title">
                  {running ? ti('正在全库比对旋律与和声…') : ti('等待钢琴声响起')}
                </h2>
                <p className="id-ledger-copy">
                  {ti(
                    '弹奏或播放 5–8 秒任意古典钢琴段落，识别结果、唱片版画与对应小节将实时呈现在此处。',
                  )}
                </p>
              </div>
              <p className="id-ledger-footnote">
                <span className="id-footnote-keyboard">
                  {ti('按空格键可快速开始或停止，切换弹奏下一首将自动更新。')}
                </span>
                <span className="id-footnote-touch">
                  {ti('轻点上方印盘即可开始或停止，切换弹奏下一首将自动更新。')}
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Column 3: Roman-Numeral Archival Index (Close Matches when matched / Capabilities when idle) */}
        <section className="id-col-alts" aria-label={primary ? ti('其他相近作品') : ti('曲目特点')}>
          <div className="id-col-alts-head">
            {primary ? `${ti('其他相近作品')} · ARCHIVE INDEX` : `${ti('曲目特点')} · ON-DEVICE`}
          </div>

          {primary ? (
            others.length > 0 ? (
              <div className="id-roman-list">
                {others.map((cand, idx) => (
                  <div key={cand.id} className="id-alt-row id-roman-row">
                    <div className="id-roman-left">
                      <span className="id-roman-num">{ROMAN[idx] ?? `${idx + 1}.`}</span>
                      <div className="id-alt-text">
                        <div className="id-alt-title">{primaryTitle(cand)}</div>
                        <div className="id-alt-sub">
                          <span>{composerName(cand.composer)}</span>
                          <span> · </span>
                          <span className="whitespace-nowrap">
                            {ti('第 {0} 小节', cand.measureNumber)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => openOnStand(cand)}
                    >
                      {ti('谱架')}
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="id-alt-empty">{ti('当前曲目区分度高，暂无其他相近候选')}</p>
            )
          ) : (
            <div className="id-roman-list">
              <div className="id-roman-row id-roman-fact">
                <span className="id-roman-num">I.</span>
                <span className="id-fact-text">{ti('全站 {0} 首古典钢琴谱', catalogTotal)}</span>
              </div>
              <div className="id-roman-row id-roman-fact">
                <span className="id-roman-num">II.</span>
                <span className="id-fact-text">{ti('任意中间小节与慢练均可认')}</span>
              </div>
              <div className="id-roman-row id-roman-fact">
                <span className="id-roman-num">III.</span>
                <span className="id-fact-text">{ti('连续多首识曲 · 纯端侧离线运行')}</span>
              </div>
            </div>
          )}
        </section>
      </section>

      {/* Persistent Recently Identified Archival Strip */}
      {history.length > 0 && (
        <section className="id-history" aria-label={ti('最近识别')}>
          <div className="id-history-head">
            <h3 className="id-section-label">
              <Clock size={14} aria-hidden />
              {ti('最近识别')}
            </h3>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() => {
                setHistory([]);
                saveHistory([]);
              }}
            >
              <Trash2 aria-hidden />
              {ti('清空')}
            </Button>
          </div>
          <div className="id-history-grid">
            {history.map((item) => {
              const isCurrent = Boolean(primary && primary.id === item.id && snapshot.locked);
              return (
                <div
                  key={item.id}
                  className="id-history-card"
                  data-current={isCurrent ? 'true' : 'false'}
                >
                  <div className="id-history-top">
                    <Jacket
                      scoreId={item.id}
                      albumId={item.id}
                      title={composerName(item.composer) || 'Opuslin'}
                      subtitle={primaryTitle(item)}
                    />
                    <div className="id-history-info">
                      <div className="id-history-title-row">
                        <div className="id-history-title">{primaryTitle(item)}</div>
                        {isCurrent && (
                          <span className="id-now-chip whitespace-nowrap">{ti('当前')}</span>
                        )}
                      </div>
                      <div className="id-history-meta">
                        <span>{composerName(item.composer)}</span>
                        <span>·</span>
                        <span className="whitespace-nowrap">
                          {ti('第 {0} 小节', item.measureNumber)}
                        </span>
                        <span>·</span>
                        <span className="whitespace-nowrap">
                          {formatRelativeTime(item.identifiedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="id-history-actions">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => openOnStand(item)}
                    >
                      <BookOpenText aria-hidden />
                      {ti('谱架')}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => openInStudio(item)}
                    >
                      {openInStudioProp
                        ? item.measureNumber > 1
                          ? ti('演奏室 · 第 {0} 小节', item.measureNumber)
                          : ti('演奏室')
                        : item.measureNumber > 0
                          ? ti('从第 {0} 小节播放', item.measureNumber)
                          : ti('演奏室')}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </section>
  );
}
