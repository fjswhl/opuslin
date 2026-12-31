/**
 * Cross-platform OS system media controls (`navigator.mediaSession`) controller.
 *
 * Unifies both backing audio transports under one single-owner media session:
 * - `'media-element'`: pre-generated cached `<audio>` playback (no keepalive needed).
 * - `'webaudio'`: Web Audio API (`AudioContext` + `AudioBufferSourceNode`) playback,
 *   anchored by a lazily synthesized, looping 15s pure-zero PCM WAV `<audio>` element
 *   so iOS Lock Screen / Control Center, macOS Now Playing, Android Media Notification,
 *   and Windows SMTC reliably display metadata, progress, and interactive controls.
 *
 * Uses closure encapsulation and minimal internal surface so Rollup/esbuild mangles
 * internal state cleanly and preserves the offline PWA entry bundle budget.
 */

export type MediaSessionTransport = 'media-element' | 'webaudio';
export type MediaSessionPlaybackState = 'none' | 'paused' | 'playing';
export type MediaSessionOwner = string;
export type MediaArtworkInput = string | MediaImage;

export interface MediaSessionMetadataInput {
  title: string;
  artist?: string;
  album?: string;
  artwork?: readonly MediaArtworkInput[];
}

export interface MediaSessionPositionInput {
  duration: number;
  position: number;
  playbackRate?: number;
}

export interface MediaSessionActionHandlers {
  onPlay?: () => void | Promise<void>;
  onPause?: () => void | Promise<void>;
  onStop?: () => void | Promise<void>;
  onSeekTo?: (timeSec: number, fastSeek?: boolean) => void;
  onSeekBackward?: (offsetSec: number) => void;
  onSeekForward?: (offsetSec: number) => void;
  onPreviousTrack?: () => void;
  onNextTrack?: () => void;
}

export interface ActivateMediaSessionOptions {
  owner: MediaSessionOwner;
  transport: MediaSessionTransport;
  metadata: MediaSessionMetadataInput;
  playbackState?: MediaSessionPlaybackState;
  position?: MediaSessionPositionInput | null;
  handlers?: MediaSessionActionHandlers;
}

export interface MediaSessionSnapshot {
  owner: MediaSessionOwner | null;
  transport: MediaSessionTransport | null;
  playbackState: MediaSessionPlaybackState;
  keepaliveActive: boolean;
  keepalivePrimed: boolean;
}

export interface MediaSessionPositionOptions {
  force?: boolean;
}

export interface MediaSessionController {
  /** Synchronously unlock/prime the silent keepalive `<audio>` inside a user gesture. */
  prime(): void;
  /**
   * Activate or seamlessly update the active session without dropping OS Now Playing.
   * Returns a generation-safe release function (no-op if superseded by a later activation).
   */
  activate(options: ActivateMediaSessionOptions): () => void;
  /** Switch backing transport (`'media-element'` <-> `'webaudio'`) in-place. */
  setTransport(owner: MediaSessionOwner, transport: MediaSessionTransport): void;
  updateMetadata(owner: MediaSessionOwner, metadata: MediaSessionMetadataInput): void;
  setHandlers(owner: MediaSessionOwner, handlers: MediaSessionActionHandlers): void;
  setPlaybackState(owner: MediaSessionOwner, state: MediaSessionPlaybackState): void;
  setPositionState(
    owner: MediaSessionOwner,
    position: MediaSessionPositionInput,
    options?: MediaSessionPositionOptions,
  ): void;
  clearPositionState(owner: MediaSessionOwner): void;
  /**
   * Release session if owned by `owner`, or force-release any owner when omitted
   * (e.g. entering Stand, Identify, or Transcribe).
   */
  release(owner?: MediaSessionOwner): void;
  getState(): Readonly<MediaSessionSnapshot>;
  dispose(): void;
}

export type KeepaliveAudioEvent = 'play' | 'pause' | 'playing' | 'seeked';

export interface KeepaliveAudioLike {
  src: string;
  loop: boolean;
  muted: boolean;
  volume: number;
  preload: string;
  currentTime: number;
  readonly paused: boolean;
  playsInline?: boolean;
  controls?: boolean;
  tabIndex?: number;
  parentNode?: unknown;
  play(): Promise<void> | void;
  pause(): void;
  load?: () => void;
  setAttribute?: (name: string, value: string) => void;
  removeAttribute?: (name: string) => void;
  addEventListener: (type: KeepaliveAudioEvent, listener: () => void) => void;
  removeEventListener: (type: KeepaliveAudioEvent, listener: () => void) => void;
  remove?: () => void;
}

export interface MediaSessionLike {
  metadata: MediaMetadata | null;
  playbackState: MediaSessionPlaybackState;
  setActionHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null): void;
  setPositionState?: (state?: MediaPositionState) => void;
}

export interface MediaSessionDeps {
  navigator?: {
    mediaSession?: MediaSessionLike;
    audioSession?: { type: string };
  };
  document?: {
    createElement?: (tag: string) => unknown;
    body?: { appendChild: (node: unknown) => unknown } | null;
  };
  MediaMetadata?: new (init?: MediaMetadataInit) => MediaMetadata;
  createAudioElement?: () => KeepaliveAudioLike | null;
  createObjectURL?: (blob: Blob) => string;
  revokeObjectURL?: (url: string) => void;
  now?: () => number;
  baseUrl?: () => string | undefined;
  positionThrottleMs?: number;
  keepaliveDurationSec?: number;
  keepaliveSampleRate?: number;
}

export const DEFAULT_MEDIA_ARTWORK_URLS = [
  { src: '/icons/opuslin-192.png', sizes: '192x192', type: 'image/png' },
  { src: '/icons/opuslin-512.png', sizes: '512x512', type: 'image/png' },
] as const;

const ACTIONS: readonly MediaSessionAction[] = [
  'play',
  'pause',
  'stop',
  'seekto',
  'seekbackward',
  'seekforward',
  'previoustrack',
  'nexttrack',
];
const KEEPALIVE_ATTRS = [
  ['playsinline', ''],
  ['webkit-playsinline', ''],
  ['aria-hidden', 'true'],
  ['tabindex', '-1'],
  ['data-media-session-keepalive', 'true'],
] as const;
const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  svg: 'image/svg+xml',
};

const isFin = Number.isFinite;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const tryRun = (fn: () => void) => {
  try {
    fn();
  } catch {
    /* ignore */
  }
};

function writeAscii(v: DataView, off: number, s: string) {
  for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
}

/**
 * Build a valid RIFF/WAVE mono 16-bit signed PCM silent buffer.
 * Defaults to 15s at 22050 Hz (>5s Chromium/Android heuristic, bit-exact zero PCM).
 */
export function createSilentWavBuffer(durationSec = 15, sampleRate = 22050): ArrayBuffer {
  const sec = isFin(durationSec) && durationSec > 0 ? durationSec : 15;
  const rate = isFin(sampleRate) && sampleRate >= 8000 ? Math.round(sampleRate) : 22050;
  const dataSize = Math.max(1, Math.round(sec * rate)) * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const v = new DataView(buf);
  writeAscii(v, 0, 'RIFF');
  v.setUint32(4, 36 + dataSize, true);
  writeAscii(v, 8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  writeAscii(v, 36, 'data');
  v.setUint32(40, dataSize, true);
  return buf;
}

function resolveUrl(raw: string, base?: string): string {
  const s = raw.trim();
  if (!s || /^(?:https?:|data:|blob:)/i.test(s) || !base) return s;
  try {
    return new URL(s, base).href;
  } catch {
    return s;
  }
}

function inferMime(url: string): string | undefined {
  const m = /^data:(image\/[^;,]+)/i.exec(url);
  if (m) return m[1].toLowerCase();
  const clean = url.split(/[?#]/, 1)[0];
  const dot = clean.lastIndexOf('.');
  return dot >= 0 ? MIME_BY_EXT[clean.slice(dot + 1).toLowerCase()] : undefined;
}

export function resolveMediaArtwork(
  artwork?: readonly MediaArtworkInput[],
  baseUrl?: string,
): MediaImage[] {
  const base =
    baseUrl ?? (typeof globalThis.location !== 'undefined' ? globalThis.location.href : undefined);
  const out: MediaImage[] = [];
  for (const item of artwork ?? []) {
    const raw = typeof item === 'string' ? item : item?.src;
    if (typeof raw !== 'string') continue;
    const src = resolveUrl(raw, base);
    if (!src) continue;
    const type = (typeof item !== 'string' ? item.type : undefined) ?? inferMime(src);
    // OS lock-screen / SMTC decoders fail or ignore SVG artwork; keep raster only.
    if (
      type?.toLowerCase().includes('svg') ||
      /^data:image\/svg\+xml/i.test(src) ||
      src.split(/[?#]/, 1)[0].toLowerCase().endsWith('.svg')
    ) {
      continue;
    }
    const img: MediaImage = { src };
    if (typeof item !== 'string' && item.sizes) img.sizes = item.sizes;
    if (type) img.type = type;
    out.push(img);
  }
  return out.length
    ? out
    : DEFAULT_MEDIA_ARTWORK_URLS.map((i) => ({
        src: resolveUrl(i.src, base),
        sizes: i.sizes,
        type: i.type,
      }));
}

function callSafely(fn?: () => void | Promise<void>): Promise<void> | void {
  if (!fn) return;
  try {
    const r = fn();
    if (r && typeof (r as Promise<void>).catch === 'function')
      return (r as Promise<void>).catch(() => {});
  } catch {
    /* ignore */
  }
}

interface PosRec {
  d: number;
  p: number;
  r: number;
  t: number;
}

export function createMediaSessionController(deps: MediaSessionDeps = {}): MediaSessionController {
  const throttleMs = deps.positionThrottleMs ?? 1000;
  const keepSec = deps.keepaliveDurationSec ?? 15;
  const keepRate = deps.keepaliveSampleRate ?? 22050;

  let owner: MediaSessionOwner | null = null;
  let transport: MediaSessionTransport | null = null;
  let state: MediaSessionPlaybackState = 'none';
  let handlers: MediaSessionActionHandlers = {};
  let metaKey: string | null = null;
  let lastPos: PosRec | null = null;
  let cachedPos: PosRec | null = null;
  let actSeq = 0;

  let el: KeepaliveAudioLike | null = null;
  let blobUrl: string | null = null;
  let wanted = false;
  let primed = false;
  let priming = false;
  let opSeq = 0;
  let disposed = false;

  const nav = () =>
    deps.navigator !== undefined
      ? deps.navigator
      : typeof navigator !== 'undefined'
        ? (navigator as unknown as MediaSessionDeps['navigator'])
        : undefined;
  const session = (): MediaSessionLike | undefined => {
    try {
      return nav()?.mediaSession;
    } catch {
      return undefined;
    }
  };
  const doc = () =>
    deps.document !== undefined
      ? deps.document
      : typeof document !== 'undefined'
        ? (document as unknown as MediaSessionDeps['document'])
        : undefined;
  const now = () =>
    deps.now
      ? deps.now()
      : typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
  const project = (rec: PosRec, t: number, advancing: boolean) =>
    advancing ? clamp(rec.p + Math.max(0, (t - rec.t) / 1000) * rec.r, 0, rec.d) : rec.p;

  const setAudioSession = () =>
    tryRun(() => {
      const as = nav()?.audioSession;
      if (as && as.type !== 'playback') as.type = 'playback';
    });

  const pauseEl = (reset: boolean) => {
    if (!el) return;
    tryRun(() => {
      if (!el!.paused) el!.pause();
    });
    if (reset)
      tryRun(() => {
        if (el!.currentTime !== 0) el!.currentTime = 0;
      });
  };

  const stopKeepalive = (reset: boolean) => {
    wanted = false;
    priming = false;
    opSeq++;
    pauseEl(reset);
  };

  const syncState = () => {
    const s = session();
    if (s)
      tryRun(() => {
        s.playbackState = state;
      });
  };

  const clearPos = () => {
    lastPos = null;
    cachedPos = null;
    const s = session();
    if (s && typeof s.setPositionState === 'function') tryRun(() => s.setPositionState!());
  };

  const freezePos = (next: MediaSessionPlaybackState) => {
    if (!cachedPos) return;
    const t = now();
    if (state === 'playing' && next !== 'playing') {
      cachedPos = { ...cachedPos, p: project(cachedPos, t, true), t };
    } else if (state !== 'playing' && next === 'playing') {
      cachedPos = { ...cachedPos, t };
    }
  };

  const onResync = () => {
    if (disposed || priming || owner === null || transport !== 'webaudio' || !wanted || !cachedPos)
      return;
    const s = session();
    if (!s || typeof s.setPositionState !== 'function') return;
    const t = now();
    const p = project(cachedPos, t, state === 'playing');
    tryRun(() => {
      s.setPositionState!({ duration: cachedPos!.d, position: p, playbackRate: cachedPos!.r });
      lastPos = cachedPos = { d: cachedPos!.d, p, r: cachedPos!.r, t };
    });
  };

  const onPauseEvt = () => {
    if (disposed || !el?.paused || priming || owner === null || transport !== 'webaudio' || !wanted)
      return;
    freezePos('paused');
    wanted = false;
    state = 'paused';
    lastPos = null;
    syncState();
    callSafely(handlers.onPause);
  };

  const onPlayEvt = () => {
    if (disposed || !el || el.paused || priming) return;
    if (owner === null || transport !== 'webaudio') {
      pauseEl(false);
      return;
    }
    if (wanted) return;
    if (state !== 'paused' || !handlers.onPlay) {
      pauseEl(false);
      return;
    }
    freezePos('playing');
    wanted = true;
    state = 'playing';
    lastPos = null;
    syncState();
    const rollback = () => {
      if (wanted && transport === 'webaudio') {
        freezePos('paused');
        state = 'paused';
        syncState();
        stopKeepalive(false);
      }
    };
    try {
      const r = handlers.onPlay();
      if (r && typeof r.catch === 'function') void r.catch(rollback);
    } catch {
      rollback();
    }
  };

  const events: readonly [KeepaliveAudioEvent, () => void][] = [
    ['pause', onPauseEvt],
    ['play', onPlayEvt],
    ['playing', onResync],
    ['seeked', onResync],
  ];

  const ensureEl = (): KeepaliveAudioLike | null => {
    if (disposed) return null;
    const d = doc();
    if (el) {
      if (!el.parentNode && d?.body)
        tryRun(() => {
          d.body!.appendChild(el);
        });
      return el;
    }
    let next: KeepaliveAudioLike | null = null;
    if (deps.createAudioElement) next = deps.createAudioElement();
    else if (d?.createElement)
      tryRun(() => {
        next = d.createElement!('audio') as KeepaliveAudioLike;
      });
    if (!next) return null;

    if (!blobUrl) {
      const mk =
        deps.createObjectURL ??
        (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
          ? (b: Blob) => URL.createObjectURL(b)
          : undefined);
      if (mk && typeof Blob !== 'undefined') {
        tryRun(() => {
          blobUrl = mk(new Blob([createSilentWavBuffer(keepSec, keepRate)], { type: 'audio/wav' }));
        });
      }
    }

    next.loop = true;
    next.muted = false;
    next.volume = 1;
    next.preload = 'auto';
    next.playsInline = true;
    next.controls = false;
    next.tabIndex = -1;
    tryRun(() => {
      for (const [k, v] of KEEPALIVE_ATTRS) next!.setAttribute?.(k, v);
    });
    if (blobUrl) next.src = blobUrl;
    for (const [ev, fn] of events) next.addEventListener(ev, fn);
    if (d?.body)
      tryRun(() => {
        d.body!.appendChild(next);
      });
    el = next;
    return el;
  };

  const startKeepalive = () => {
    if (disposed) return;
    setAudioSession();
    const audio = ensureEl();
    if (!audio) return;
    wanted = true;
    priming = false;
    audio.muted = false;
    if (audio.volume === 0) audio.volume = 1;
    const seq = ++opSeq;
    if (!audio.paused) {
      primed = true;
      return;
    }
    tryRun(() => {
      const r = audio.play();
      if (r && typeof r.then === 'function') {
        void r.then(
          () => {
            primed = true;
            if (!disposed && seq === opSeq && !wanted) pauseEl(false);
          },
          () => {},
        );
      } else {
        primed = true;
      }
    });
  };

  const syncKeepalive = () => {
    if (owner !== null && transport === 'webaudio' && state === 'playing') startKeepalive();
    else stopKeepalive(state === 'none' || transport !== 'webaudio');
  };

  const applyMeta = (meta: MediaSessionMetadataInput) => {
    const s = session();
    const Ctor =
      deps.MediaMetadata !== undefined
        ? deps.MediaMetadata
        : typeof MediaMetadata !== 'undefined'
          ? MediaMetadata
          : undefined;
    if (!s || !Ctor) return;
    const title = (meta.title ?? '').trim();
    const artist = (meta.artist ?? '').trim();
    const album = (meta.album ?? 'Opuslin').trim() || 'Opuslin';
    const base = deps.baseUrl
      ? deps.baseUrl()
      : typeof globalThis.location !== 'undefined'
        ? globalThis.location.href
        : undefined;
    const artwork = resolveMediaArtwork(meta.artwork, base);
    const key = JSON.stringify([title, artist, album, artwork]);
    if (key === metaKey) return;
    tryRun(() => {
      s.metadata = new Ctor({ title, artist, album, artwork });
      metaKey = key;
    });
  };

  const setAct = (
    s: MediaSessionLike,
    a: MediaSessionAction,
    fn: MediaSessionActionHandler | null,
  ) => tryRun(() => s.setActionHandler(a, fn));

  const onOsPlay = () => {
    if (!handlers.onPlay) return;
    if (transport !== 'webaudio') {
      callSafely(handlers.onPlay);
      return;
    }
    setAudioSession();
    const audio = ensureEl();
    let seq = opSeq;
    let playP: Promise<void> | undefined;
    if (audio?.paused) {
      priming = true;
      seq = ++opSeq;
      try {
        const r = audio.play();
        if (r && typeof r.then === 'function')
          playP = r.then(
            () => {
              primed = true;
            },
            () => {},
          );
        else primed = true;
      } catch {
        priming = false;
      }
    }
    const res = callSafely(handlers.onPlay);
    const done = () => {
      if (disposed || seq !== opSeq) return;
      if (!wanted) pauseEl(false);
      priming = false;
    };
    if (playP || res) void Promise.all([playP, res]).finally(done);
    else done();
  };

  const onOsStopLike = (
    next: 'paused' | 'none',
    reset: boolean,
    fn?: () => void | Promise<void>,
  ) => {
    if (!fn) return;
    if (transport === 'webaudio') {
      freezePos(next);
      state = next;
      lastPos = null;
      syncState();
      stopKeepalive(reset);
    }
    callSafely(fn);
  };

  const applyHandlers = (next: MediaSessionActionHandlers) => {
    handlers = { ...next };
    const s = session();
    if (!s) return;
    const step = (fn?: (offset: number) => void): MediaSessionActionHandler | null =>
      fn
        ? (d) =>
            tryRun(() =>
              fn(
                d?.seekOffset !== undefined && isFin(d.seekOffset) && d.seekOffset > 0
                  ? d.seekOffset
                  : 10,
              ),
            )
        : null;
    const map: Partial<Record<MediaSessionAction, MediaSessionActionHandler | null>> = {
      play: next.onPlay ? onOsPlay : null,
      pause: next.onPause ? () => onOsStopLike('paused', false, handlers.onPause) : null,
      stop: next.onStop ? () => onOsStopLike('none', true, handlers.onStop) : null,
      seekto: next.onSeekTo
        ? (d) => {
            if (d?.seekTime !== undefined && isFin(d.seekTime)) {
              tryRun(() => handlers.onSeekTo?.(Math.max(0, d.seekTime!), Boolean(d.fastSeek)));
            }
          }
        : null,
      seekbackward: step(next.onSeekBackward),
      seekforward: step(next.onSeekForward),
      previoustrack: next.onPreviousTrack ? () => tryRun(() => handlers.onPreviousTrack?.()) : null,
      nexttrack: next.onNextTrack ? () => tryRun(() => handlers.onNextTrack?.()) : null,
    };
    for (const a of ACTIONS) setAct(s, a, map[a] ?? null);
  };

  const ctrl: MediaSessionController = {
    prime() {
      if (disposed) return;
      setAudioSession();
      const audio = ensureEl();
      if (!audio) return;
      if (wanted) {
        if (audio.paused) startKeepalive();
        return;
      }
      if (primed || priming || !audio.paused) return;
      priming = true;
      const seq = ++opSeq;
      try {
        const r = audio.play();
        if (r && typeof r.then === 'function') {
          void r
            .then(
              () => {
                primed = true;
                if (!disposed && !wanted && seq === opSeq) pauseEl(true);
              },
              () => {},
            )
            .finally(() => {
              if (seq === opSeq) priming = false;
            });
        } else {
          primed = true;
          if (!wanted) pauseEl(true);
          priming = false;
        }
      } catch {
        priming = false;
      }
    },

    activate(opts) {
      if (disposed) return () => {};
      const prev = owner;
      const token = ++actSeq;
      owner = opts.owner;
      transport = opts.transport;
      if (opts.playbackState !== undefined) {
        if (opts.playbackState !== state) {
          freezePos(opts.playbackState);
          lastPos = null;
        }
        state = opts.playbackState;
      } else if (prev === null) {
        state = 'paused';
      }
      applyMeta(opts.metadata);
      if (opts.handlers !== undefined) applyHandlers(opts.handlers);
      else if (prev !== opts.owner) applyHandlers({});
      syncState();
      if (opts.position === null) clearPos();
      else if (opts.position !== undefined)
        ctrl.setPositionState(opts.owner, opts.position, { force: true });
      else if (prev !== opts.owner) clearPos();
      syncKeepalive();
      return () => {
        if (actSeq === token && owner === opts.owner) ctrl.release(opts.owner);
      };
    },

    setTransport(who, next) {
      if (disposed || owner !== who || transport === next) return;
      transport = next;
      syncKeepalive();
    },

    updateMetadata(who, meta) {
      if (!disposed && owner === who) applyMeta(meta);
    },

    setHandlers(who, next) {
      if (!disposed && owner === who) applyHandlers(next);
    },

    setPlaybackState(who, next) {
      if (disposed || owner !== who) return;
      if (state !== next) {
        freezePos(next);
        state = next;
        lastPos = null;
      }
      syncState();
      syncKeepalive();
    },

    setPositionState(who, pos, opts) {
      if (disposed || owner !== who) return;
      const s = session();
      if (!s || typeof s.setPositionState !== 'function') return;
      const d = pos.duration;
      if (!isFin(d) || d <= 0) {
        if (lastPos || cachedPos || opts?.force) clearPos();
        return;
      }
      const p = clamp(isFin(pos.position) ? pos.position : 0, 0, d);
      const r =
        pos.playbackRate !== undefined && isFin(pos.playbackRate) && pos.playbackRate > 0
          ? pos.playbackRate
          : 1;
      const t = now();
      cachedPos = { d, p, r, t };
      if (!opts?.force && lastPos) {
        const dt = t - lastPos.t;
        const expected = project(lastPos, t, state === 'playing');
        if (
          Math.abs(d - lastPos.d) <= 0.05 &&
          Math.abs(r - lastPos.r) <= 0.001 &&
          Math.abs(p - expected) <= 0.75 &&
          dt < throttleMs
        ) {
          return;
        }
      }
      tryRun(() => {
        s.setPositionState!({ duration: d, position: p, playbackRate: r });
        lastPos = { d, p, r, t };
      });
    },

    clearPositionState(who) {
      if (!disposed && owner === who) clearPos();
    },

    release(who) {
      if (who !== undefined && owner !== who) return;
      owner = null;
      transport = null;
      actSeq++;
      handlers = {};
      state = 'none';
      metaKey = null;
      stopKeepalive(true);
      const s = session();
      if (s) {
        for (const a of ACTIONS) setAct(s, a, null);
        clearPos();
        tryRun(() => {
          s.playbackState = 'none';
        });
        tryRun(() => {
          s.metadata = null;
        });
      } else {
        lastPos = null;
        cachedPos = null;
      }
    },

    getState() {
      return {
        owner,
        transport,
        playbackState: state,
        keepaliveActive: Boolean(el && !el.paused && wanted),
        keepalivePrimed: primed,
      };
    },

    dispose() {
      if (disposed) return;
      ctrl.release();
      disposed = true;
      const audio = el;
      el = null;
      if (audio) {
        for (const [ev, fn] of events) audio.removeEventListener(ev, fn);
        tryRun(() => {
          if (!audio.paused) audio.pause();
        });
        tryRun(() => {
          audio.removeAttribute?.('src');
          audio.src = '';
          audio.load?.();
        });
        tryRun(() => {
          audio.remove?.();
        });
      }
      const url = blobUrl;
      blobUrl = null;
      if (url) {
        const revoke =
          deps.revokeObjectURL ??
          (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function'
            ? (u: string) => URL.revokeObjectURL(u)
            : undefined);
        tryRun(() => revoke?.(url));
      }
      primed = false;
      priming = false;
    },
  };

  return ctrl;
}

export const mediaSession: MediaSessionController = createMediaSessionController();

export function primeMediaSessionAudio(): void {
  mediaSession.prime();
}
