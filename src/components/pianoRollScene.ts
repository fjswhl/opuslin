import { pianoKeys as allKeys, whiteKeyCount as totalWhites } from './pianoKeys';
import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '../engine/arpeggio';
import { scoreToPerformanceTime } from '../engine/performanceClock';
import { handsFor } from '../engine/scoreStructure';

export type RollHand = 'left' | 'right';
export type RollRangeMode = 'fit' | 'full';

export interface RollRange {
  left: number;
  right: number;
  whiteCount: number;
  keys: readonly (typeof allKeys)[number][];
}

export interface DrawRollOptions {
  rangeMode?: RollRangeMode;
  seekPreviewY?: number | null;
  seekPreviewLabel?: string | null;
}

export interface RollMetrics {
  compact: boolean;
  cheekW: number;
  sillH: number;
  feltH: number;
  keyAreaW: number;
  kbH: number;
  railY: number;
}

interface HandPalette {
  edge: readonly [number, number, number];
  core: readonly [number, number, number];
  hi: readonly [number, number, number];
  rim: string;
  keyTop: string;
  keyMid: string;
  keyBot: string;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hand: RollHand;
  twinkle: number;
  wobble: number;
}

interface AmbientDust {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
}

interface BaseLayerCache {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  dpr: number;
  left: number;
  whiteCount: number;
  compact: boolean;
  rhWhiteGrad: CanvasGradient;
  lhWhiteGrad: CanvasGradient;
  rhBlackGrad: CanvasGradient;
  lhBlackGrad: CanvasGradient;
}

interface VisibleNoteDraw {
  cx: number;
  rx: number;
  top: number;
  nw: number;
  nh: number;
  force: number;
  isStriking: boolean;
  hand: RollHand;
  barIdx: number;
}

interface RollFxState {
  particles: EmberParticle[];
  triggered: Set<number>;
  lastNow: number;
  stallSec: number;
  lastFrameMs: number;
  lastScene: RollScene | undefined;
  baseLayer: BaseLayerCache | null;
  lastPressedKey: string;
  keyboardDirty: boolean;
}

interface ActiveKey {
  strength: number;
  hand: RollHand;
}

export interface RollBar {
  n: SimpleNote;
  start: number;
  end: number;
  hold: number;
  latest: number;
  hand: RollHand;
}

export interface RollScene {
  beat: (sec: number) => number;
  timeAtBeat: (beat: number) => number;
  duration: number;
  bars: RollBar[];
  left: number;
  right: number;
  whiteCount: number;
  keys: readonly (typeof allKeys)[number][];
  fit: RollRange;
  beatsPerBar: number;
}

// Match PlaybackKeyboard.tsx sharp placement so falling capsules align 1:1 with ebony keys.
const SHARP_WIDTH = 0.6;
const SHARP_OFFSET = [0, -1 / 6, 0, 1 / 6, 0, 0, -1 / 4, 0, 0, 0, 1 / 4, 0];

// Scheme A · Ebony Lacquer & Sheer Glass (黑檀漆韵 · 轻盈透光版):
// Airy, backlit vermilion-coral glass (RH) & warm honey-amber glass (LH) over dark walnut lacquer.
const RH_PALETTE: HandPalette = {
  edge: [198, 56, 30],
  core: [252, 128, 82],
  hi: [255, 244, 232],
  rim: 'rgba(255, 228, 204, 0.86)',
  keyTop: 'rgba(248, 114, 68, 0.92)',
  keyMid: 'rgba(212, 68, 36, 0.58)',
  keyBot: 'rgba(180, 48, 22, 0.76)',
};

const LH_PALETTE: HandPalette = {
  edge: [176, 102, 26],
  core: [248, 186, 88],
  hi: [255, 249, 228],
  rim: 'rgba(255, 242, 204, 0.84)',
  keyTop: 'rgba(246, 178, 76, 0.90)',
  keyMid: 'rgba(202, 128, 40, 0.54)',
  keyBot: 'rgba(160, 88, 20, 0.72)',
};

const VISIBLE_BEATS = 7.4;
const RELEASE_SEC = 0.22;
const MAX_PARTICLES = 64;
const FULL_LEFT = 0; // A0 (MIDI 21)
const FULL_RIGHT = totalWhites; // C8 (MIDI 108, 52 white keys / 88 total)
const FIT_CORE_LEFT = 11; // Match PlaybackKeyboard four-octave core
const FIT_CORE_RIGHT = 41;

export function rollMetrics(w: number, h: number): RollMetrics {
  const compact = w < 520;
  const cheekW = compact ? 6 : 11;
  const sillH = compact ? 5 : 7;
  const feltH = compact ? 2.5 : 3.5;
  const keyAreaW = Math.max(1, w - cheekW * 2);
  const kbH = Math.max(compact ? 48 : 66, Math.min(compact ? 64 : 96, Math.round(h * 0.22)));
  const railY = Math.max(32, h - kbH - sillH);
  return { compact, cheekW, sillH, feltH, keyAreaW, kbH, railY };
}

export function seekTimeForY(
  scene: RollScene,
  now: number,
  y: number,
  w: number,
  h: number,
): { time: number; railY: number; beat: number } {
  const { railY } = rollMetrics(w, h);
  const pos = scene.beat(now);
  const beatsDelta = ((railY - y) / railY) * VISIBLE_BEATS;
  const targetBeat = Math.max(0, pos + beatsDelta);
  const rawTime = scene.timeAtBeat(targetBeat);
  const time = scene.duration > 0 ? Math.max(0, Math.min(scene.duration, rawTime)) : Math.max(0, rawTime);
  return { time, railY, beat: targetBeat };
}

const AMBIENT_DUST: readonly AmbientDust[] = Array.from({ length: 18 }, (_, i) => ({
  x: ((i * 73.13) % 100) / 100,
  y: ((i * 41.77) % 100) / 100,
  size: 4 + (i % 3) * 2.2,
  phase: i * 1.37,
  speed: 0.3 + (i % 5) * 0.16,
}));

// Interpolate the performed beat from the score tempo map and this take's onsets.
// Sample rubato at quarter-note boundaries so a rolled chord cannot shake the camera.
function performedBeat(midi: Midi, notes: SimpleNote[]) {
  const { header } = midi;
  const ticks = new Set([0, ...header.tempos.map((t) => t.ticks)]);
  for (const n of notes) {
    if (n.scoreTime !== undefined)
      ticks.add(Math.floor(header.secondsToTicks(n.scoreTime) / header.ppq) * header.ppq);
  }
  const ordered = [...ticks].sort((a, b) => a - b);
  ordered.push(ordered[ordered.length - 1] + header.ppq);
  const playbackTime = scoreToPerformanceTime(notes);
  const anchors: { sec: number; beat: number }[] = [];
  for (const tick of ordered) {
    const sec = playbackTime(header.ticksToSeconds(tick));
    if (!anchors.length || sec > anchors[anchors.length - 1].sec)
      anchors.push({ sec, beat: tick / header.ppq });
  }
  const beat = (sec: number) => {
    let lo = 0,
      hi = anchors.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (anchors[mid].sec <= sec) lo = mid;
      else hi = mid;
    }
    const a = anchors[lo],
      b = anchors[hi];
    return a === b ? a.beat : a.beat + ((sec - a.sec) * (b.beat - a.beat)) / (b.sec - a.sec);
  };
  const timeAtBeat = (targetBeat: number) => {
    let lo = 0,
      hi = anchors.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (anchors[mid].beat <= targetBeat) lo = mid;
      else hi = mid;
    }
    const a = anchors[lo],
      b = anchors[hi];
    if (a === b || b.beat === a.beat) return Math.max(0, a.sec);
    return Math.max(0, a.sec + ((targetBeat - a.beat) * (b.sec - a.sec)) / (b.beat - a.beat));
  };
  return { beat, timeAtBeat };
}

export function prepareRoll(midi: Midi, notes: SimpleNote[]): RollScene {
  const { beat, timeAtBeat } = performedBeat(midi, notes);
  const sorted = notes
    .filter((n) => n.p >= 21 && n.p <= 108 && n.ch !== 9)
    .sort((a, b) => a.s - b.s);
  const { hand } = handsFor(midi, sorted);

  // Keep a stable four-octave core and expand once for the piece (matching PlaybackKeyboard),
  // while preserving the full 88-key concert keyboard span for full-range mode.
  let fitLeft = FIT_CORE_LEFT;
  let fitRight = FIT_CORE_RIGHT;
  let latest = -Infinity;

  const bars: RollBar[] = sorted.map((n) => {
    const { center } = allKeys[n.p - 21];
    fitLeft = Math.max(0, Math.min(fitLeft, Math.floor(center - 1)));
    fitRight = Math.min(totalWhites, Math.max(fitRight, Math.ceil(center + 1)));
    const hold = Math.max(0.05, Math.min(n.keyDuration ?? n.d, n.d));
    latest = Math.max(latest, n.s + hold);
    return {
      n,
      start: beat(n.s),
      end: beat(n.s + hold),
      hold,
      latest,
      hand: hand.get(n) ?? (n.p < 60 ? 'left' : 'right'),
    };
  });

  const fitKeys = allKeys.filter((k) => k.center > fitLeft && k.center < fitRight);
  const duration = Math.max(midi.duration || 0, latest > 0 ? latest : 0);

  const firstSig = midi.header.timeSignatures[0]?.timeSignature;
  const beatsPerBar = firstSig ? Math.max(2, Math.round((firstSig[0] * 4) / (firstSig[1] || 4))) : 4;

  return {
    beat,
    timeAtBeat,
    duration,
    bars,
    left: FULL_LEFT,
    right: FULL_RIGHT,
    whiteCount: totalWhites,
    keys: allKeys,
    fit: {
      left: fitLeft,
      right: fitRight,
      whiteCount: Math.max(1, fitRight - fitLeft),
      keys: fitKeys,
    },
    beatsPerBar,
  };
}

// =========================================================================
// Pre-Baked Offscreen Optical Sprites (Baked ONCE -> Zero shadowBlur / clip)
// =========================================================================
interface HandSprites {
  /** 3-slice translucent backlit glass capsule (w=48, h=96, cap=18) */
  capsule: HTMLCanvasElement;
  /** Soft feathered outer halo (w=64, h=64) replacing expensive shadowBlur */
  halo: HTMLCanvasElement;
  /** Gossamer upward comet wake (w=24, h=64) */
  wake: HTMLCanvasElement;
  /** Rising strike-line volumetric plume + hotspot (w=96, h=112) */
  plume: HTMLCanvasElement;
  /** Optical point-spread star-dust ember sprite (w=24, h=24) */
  spark: HTMLCanvasElement;
  /** Whisper-light misty refraction shimmer (w=64, h=128) */
  shimmer: HTMLCanvasElement;
}

interface SpriteBank {
  rh: HandSprites;
  lh: HandSprites;
  dust: HTMLCanvasElement;
  grain: HTMLCanvasElement;
}

let cachedBank: SpriteBank | null | undefined;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  return [c, ctx];
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radii: number | readonly [number, number, number, number],
) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radii as number | number[]);
    return;
  }
  const r = typeof radii === 'number' ? Math.min(radii, w / 2, h / 2) : Math.min(radii[2], w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bakeCapsuleSprite(pal: HandPalette): HTMLCanvasElement | null {
  // 3-slice sheer backlit crystal pill (48x96, rounded cap radius 14px, slice cap height 18px)
  const pair = makeCanvas(48, 96);
  if (!pair) return null;
  const [c, ctx] = pair;
  const [er, eg, eb] = pal.edge;
  const [cr, cg, cb] = pal.core;
  const [hr, hg, hb] = pal.hi;

  ctx.save();
  roundedRect(ctx, 2, 2, 44, 92, 14);
  ctx.clip();

  // Translucent jewel shell -> radiant backlit core -> sheer rim
  const body = ctx.createLinearGradient(2, 0, 46, 0);
  body.addColorStop(0, `rgba(${er},${eg},${eb},0.84)`);
  body.addColorStop(0.22, `rgba(${cr},${cg},${cb},0.68)`);
  body.addColorStop(0.46, `rgba(${hr},${hg},${hb},0.62)`);
  body.addColorStop(0.7, `rgba(${cr},${cg},${cb},0.64)`);
  body.addColorStop(1, `rgba(${er},${eg},${eb},0.80)`);
  ctx.fillStyle = body;
  ctx.fillRect(2, 2, 44, 92);

  // Soft vertical warmth intensifying toward the leading bottom edge
  const vert = ctx.createLinearGradient(0, 2, 0, 94);
  vert.addColorStop(0, `rgba(${er},${eg},${eb},0.20)`);
  vert.addColorStop(0.66, 'rgba(0,0,0,0)');
  vert.addColorStop(0.92, `rgba(${hr},${hg},${hb},0.46)`);
  vert.addColorStop(1, `rgba(${hr},${hg},${hb},0.72)`);
  ctx.fillStyle = vert;
  ctx.fillRect(2, 2, 44, 92);

  // Delicate thin left glass specular filament
  const spec = ctx.createLinearGradient(5, 0, 14, 0);
  spec.addColorStop(0, 'rgba(255,252,246,0.0)');
  spec.addColorStop(0.45, 'rgba(255,252,246,0.44)');
  spec.addColorStop(1, 'rgba(255,252,246,0.0)');
  ctx.fillStyle = spec;
  ctx.fillRect(5, 6, 9, 84);

  ctx.restore();

  // Crisp hairline crystal rim stroke
  roundedRect(ctx, 2.5, 2.5, 43, 91, 13.5);
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  return c;
}

function bakeHaloSprite(pal: HandPalette): HTMLCanvasElement | null {
  const pair = makeCanvas(64, 64);
  if (!pair) return null;
  const [c, ctx] = pair;
  const [cr, cg, cb] = pal.core;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, `rgba(${cr},${cg},${cb},0.46)`);
  g.addColorStop(0.45, `rgba(${cr},${cg},${cb},0.16)`);
  g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

function bakeWakeSprite(pal: HandPalette): HTMLCanvasElement | null {
  const pair = makeCanvas(24, 64);
  if (!pair) return null;
  const [c, ctx] = pair;
  const [cr, cg, cb] = pal.core;
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
  g.addColorStop(0.6, `rgba(${cr},${cg},${cb},0.09)`);
  g.addColorStop(1, `rgba(${cr},${cg},${cb},0.26)`);
  ctx.fillStyle = g;
  ctx.fillRect(2, 0, 20, 64);
  return c;
}

function bakePlumeSprite(pal: HandPalette): HTMLCanvasElement | null {
  // Centered horizontally at x=48, grounded at y=112 (strike horizon)
  const pair = makeCanvas(96, 112);
  if (!pair) return null;
  const [c, ctx] = pair;
  const [cr, cg, cb] = pal.core;
  const [hr, hg, hb] = pal.hi;

  // Wide soft radial glow hugging the felt horizon
  const rad = ctx.createRadialGradient(48, 112, 2, 48, 112, 46);
  rad.addColorStop(0, `rgba(${hr},${hg},${hb},0.78)`);
  rad.addColorStop(0.28, `rgba(${cr},${cg},${cb},0.38)`);
  rad.addColorStop(0.65, `rgba(${cr},${cg},${cb},0.10)`);
  rad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 60, 96, 52);

  // Delicate rising vertical light column
  const col = ctx.createLinearGradient(48, 4, 48, 112);
  col.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
  col.addColorStop(0.65, `rgba(${cr},${cg},${cb},0.12)`);
  col.addColorStop(1, `rgba(${hr},${hg},${hb},0.46)`);
  const horizMask = ctx.createRadialGradient(48, 86, 4, 48, 86, 28);
  horizMask.addColorStop(0, 'rgba(255,255,255,1)');
  horizMask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.fillStyle = col;
  ctx.fillRect(26, 4, 44, 108);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = horizMask;
  ctx.fillRect(18, 4, 60, 108);
  ctx.restore();

  return c;
}

function bakeSparkSprite(pal: HandPalette): HTMLCanvasElement | null {
  // Optical star-dust point-spread glow (soft, ethereal, never chunky circles!)
  const pair = makeCanvas(24, 24);
  if (!pair) return null;
  const [c, ctx] = pair;
  const [cr, cg, cb] = pal.core;
  const [hr, hg, hb] = pal.hi;
  const g = ctx.createRadialGradient(12, 12, 0.5, 12, 12, 11);
  g.addColorStop(0, `rgba(${hr},${hg},${hb},0.98)`);
  g.addColorStop(0.24, `rgba(${hr},${hg},${hb},0.52)`);
  g.addColorStop(0.55, `rgba(${cr},${cg},${cb},0.18)`);
  g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 24, 24);
  return c;
}

function bakeShimmerSprite(pal: HandPalette): HTMLCanvasElement | null {
  // Whisper-soft airy silk/caustic mist (gentle low-frequency light, NOT chunky zebra marble!)
  const pair = makeCanvas(64, 128);
  if (!pair) return null;
  const [c, ctx] = pair;
  if (typeof ctx.createImageData !== 'function') return c;
  const [hr, hg, hb] = pal.hi;
  const img = ctx.createImageData(64, 128);
  const d = img.data;
  const tau = Math.PI * 2;

  for (let y = 0; y < 128; y++) {
    const ny = (y / 128) * tau;
    for (let x = 0; x < 64; x++) {
      const nx = (x / 64) * tau;
      // Soft radial fade near left/right edges so no clip() is ever needed!
      const edgeFade = Math.sin((x / 63) * Math.PI);
      const drift = Math.sin(ny * 2 + Math.cos(nx) * 1.1) * 0.5 + 0.5;
      const silk = Math.sin(nx + ny * 3 + drift * 1.4) * 0.5 + 0.5;
      const mist = Math.pow(drift * silk, 1.8) * edgeFade;
      const idx = (y * 64 + x) * 4;
      d[idx] = hr;
      d[idx + 1] = hg;
      d[idx + 2] = hb;
      d[idx + 3] = Math.round(mist * 120);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function bakeDustSprite(): HTMLCanvasElement | null {
  const pair = makeCanvas(16, 16);
  if (!pair) return null;
  const [c, ctx] = pair;
  const g = ctx.createRadialGradient(8, 8, 0.4, 8, 8, 7.5);
  g.addColorStop(0, 'rgba(255, 236, 204, 0.72)');
  g.addColorStop(0.45, 'rgba(255, 220, 174, 0.18)');
  g.addColorStop(1, 'rgba(255, 220, 174, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 16);
  return c;
}

function bakeLacquerGrain(): HTMLCanvasElement | null {
  const pair = makeCanvas(128, 128);
  if (!pair) return null;
  const [c, ctx] = pair;
  if (typeof ctx.createImageData !== 'function') return c;
  const img = ctx.createImageData(128, 128);
  let seed = 1337;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = 110 + (seed % 32);
    img.data[i] = v;
    img.data[i + 1] = v - 4;
    img.data[i + 2] = v - 10;
    img.data[i + 3] = 14;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function bakeHandSprites(pal: HandPalette): HandSprites | null {
  const capsule = bakeCapsuleSprite(pal);
  const halo = bakeHaloSprite(pal);
  const wake = bakeWakeSprite(pal);
  const plume = bakePlumeSprite(pal);
  const spark = bakeSparkSprite(pal);
  const shimmer = bakeShimmerSprite(pal);
  return capsule && halo && wake && plume && spark && shimmer
    ? { capsule, halo, wake, plume, spark, shimmer }
    : null;
}

function getSpriteBank(): SpriteBank | null {
  if (cachedBank !== undefined) return cachedBank;
  const rh = bakeHandSprites(RH_PALETTE);
  const lh = bakeHandSprites(LH_PALETTE);
  const dust = bakeDustSprite();
  const grain = bakeLacquerGrain();
  cachedBank = rh && lh && dust && grain ? { rh, lh, dust, grain } : null;
  return cachedBank;
}

// =========================================================================
// Cached Static Layer (Backdrop + Octave Grid + Walnut Frame + Unpressed Keys)
// Baked ONLY on resize / range change -> 1 single drawImage per frame!
// =========================================================================
function paintStaticLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  railY: number,
  kbH: number,
  cheekW: number,
  sillH: number,
  feltH: number,
  keyAreaW: number,
  keyW: number,
  left: number,
  keys: readonly (typeof allKeys)[number][],
  compact: boolean,
  bank: SpriteBank | null,
) {
  // 1. Ebony piano lacquer stage backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, railY);
  bgGrad.addColorStop(0, '#0d0907');
  bgGrad.addColorStop(0.65, '#150f0c');
  bgGrad.addColorStop(1, '#201510');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, railY);

  if (bank && typeof ctx.createPattern === 'function') {
    ctx.save();
    ctx.globalAlpha = 0.22;
    const pat = ctx.createPattern(bank.grain, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, railY);
    }
    ctx.restore();
  }

  // Soft warm candlelight radial spotlight above strike horizon
  const spot = ctx.createRadialGradient(w * 0.52, railY * 0.92, 12, w * 0.52, railY * 0.72, Math.max(40, w * 0.62));
  spot.addColorStop(0, 'rgba(232, 118, 56, 0.12)');
  spot.addColorStop(0.6, 'rgba(94, 44, 22, 0.035)');
  spot.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, railY);

  // Subtle ambient warm rim above the felt line
  const baseGlowH = compact ? 14 : 24;
  const horizonGrad = ctx.createLinearGradient(0, railY - baseGlowH, 0, railY);
  horizonGrad.addColorStop(0, 'rgba(218, 72, 42, 0)');
  horizonGrad.addColorStop(1, 'rgba(218, 72, 42, 0.24)');
  ctx.fillStyle = horizonGrad;
  ctx.fillRect(cheekW, railY - baseGlowH, keyAreaW, baseGlowH);

  // Octave vertical hairlines + quiet top octave markers
  for (const k of keys) {
    if (k.pitch % 12 !== 0) continue;
    const x = cheekW + (k.center - left - 0.5) * keyW;
    ctx.fillStyle = 'rgba(255, 224, 182, 0.075)';
    ctx.fillRect(x, 0, 1, railY);
    if (k.pitch >= 24 && k.pitch <= 96 && keyW >= 9.5) {
      ctx.fillStyle = 'rgba(255, 235, 210, 0.24)';
      ctx.font = compact
        ? '500 8.5px ui-monospace, SFMono-Regular, monospace'
        : '500 10px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText('C' + (k.pitch / 12 - 1), x + (compact ? 2.5 : 4), compact ? 13 : 16);
    }
  }

  // Walnut side cheeks framing the lacquer stage
  const leftWood = ctx.createLinearGradient(0, 0, cheekW, 0);
  leftWood.addColorStop(0, '#2a120a');
  leftWood.addColorStop(0.45, '#59301b');
  leftWood.addColorStop(1, '#1d0d07');
  ctx.fillStyle = leftWood;
  ctx.fillRect(0, 0, cheekW, railY);

  const rightWood = ctx.createLinearGradient(w - cheekW, 0, w, 0);
  rightWood.addColorStop(0, '#1d0d07');
  rightWood.addColorStop(0.55, '#59301b');
  rightWood.addColorStop(1, '#2a120a');
  ctx.fillStyle = rightWood;
  ctx.fillRect(w - cheekW, 0, cheekW, railY);

  // Subtle top bevel highlight
  ctx.fillStyle = 'rgba(255, 224, 182, 0.08)';
  ctx.fillRect(cheekW, 0, keyAreaW, 1);

  // 2. Walnut wood keyboard case & unpressed 3D ivory/ebony keybed
  const walnut = ctx.createLinearGradient(0, railY, w, h);
  walnut.addColorStop(0, '#432015');
  walnut.addColorStop(0.18, '#6e4026');
  walnut.addColorStop(0.45, '#3b1c12');
  walnut.addColorStop(0.75, '#59301b');
  walnut.addColorStop(1, '#3d1d12');
  ctx.fillStyle = walnut;
  ctx.fillRect(0, railY, w, h - railY);

  ctx.fillStyle = '#150e0a';
  ctx.fillRect(cheekW, railY, keyAreaW, kbH);

  const ivoryFront = compact ? 4 : 7;
  const ebonyFront = compact ? 5 : 8;
  const keyTopY = railY + feltH;
  const whiteH = Math.max(12, kbH - feltH);
  const faceH = Math.max(6, whiteH - ivoryFront);

  // Shared vertical gradients for all unpressed ivory keys (created ONCE during bake!)
  const lipGrad = ctx.createLinearGradient(0, keyTopY + faceH, 0, keyTopY + whiteH);
  lipGrad.addColorStop(0, '#bdb29d');
  lipGrad.addColorStop(1, '#9b8d77');

  const ivGrad = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + faceH);
  ivGrad.addColorStop(0, '#dbd0be');
  ivGrad.addColorStop(0.22, '#faf6ec');
  ivGrad.addColorStop(0.85, '#fffdf5');
  ivGrad.addColorStop(1, '#f0e7d6');

  for (const k of keys) {
    if (k.black) continue;
    const x = cheekW + (k.center - left - 0.5) * keyW;
    const kw = Math.max(1.5, keyW - 0.85);

    ctx.fillStyle = lipGrad;
    roundedRect(ctx, x, keyTopY, kw, whiteH, [0, 0, 2.5, 2.5]);
    ctx.fill();

    ctx.fillStyle = ivGrad;
    roundedRect(ctx, x, keyTopY, kw, faceH, [0, 0, 2, 2]);
    ctx.fill();

    ctx.fillStyle = 'rgba(72, 48, 28, 0.14)';
    ctx.fillRect(x, keyTopY, 1, faceH);

    if (k.pitch % 12 === 0 && k.pitch >= 24 && k.pitch <= 96 && keyW >= 9.5) {
      ctx.fillStyle = '#695c4e';
      ctx.font = compact
        ? '600 8px system-ui, -apple-system, sans-serif'
        : '600 8.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('C' + (k.pitch / 12 - 1), x + kw / 2, keyTopY + faceH - (compact ? 3 : 4));
    }
  }

  // Unpressed sculpted ebony keys
  const blackH = whiteH * 0.63;
  const blackW = Math.max(1.5, keyW * SHARP_WIDTH);
  const topW = Math.max(1.5, blackW * 0.78);
  const topH = Math.max(4, blackH - ebonyFront);

  const ebTop = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + topH);
  ebTop.addColorStop(0, '#2e2c2a');
  ebTop.addColorStop(0.75, '#191818');
  ebTop.addColorStop(1, '#36332f');

  const shadowShift = keyW >= 10 ? 1.4 : 0.7;
  for (const k of keys) {
    if (!k.black) continue;
    const shift = SHARP_OFFSET[k.pitch % 12];
    const x = cheekW + (k.center - left - SHARP_WIDTH * (0.5 - shift)) * keyW;
    const topX = x + (blackW - topW) / 2;

    ctx.fillStyle = 'rgba(24, 14, 8, 0.34)';
    ctx.fillRect(x + shadowShift, keyTopY + 1, blackW + shadowShift, blackH + 1.5);

    const ebBody = ctx.createLinearGradient(x, keyTopY, x + blackW, keyTopY);
    ebBody.addColorStop(0, '#120f0d');
    ebBody.addColorStop(0.2, '#3a3632');
    ebBody.addColorStop(0.8, '#171514');
    ebBody.addColorStop(1, '#090807');
    ctx.fillStyle = ebBody;
    roundedRect(ctx, x, keyTopY, blackW, blackH, [0, 0, 2.2, 2.2]);
    ctx.fill();

    ctx.fillStyle = ebTop;
    roundedRect(ctx, topX, keyTopY, topW, topH, [0, 0, 1.5, 1.5]);
    ctx.fill();
  }

  // Crimson felt strip & fallboard cast shadow
  drawFeltStrip(ctx, cheekW, railY, keyAreaW, feltH, whiteH);

  // Brass pinstripe gleam along front walnut sill
  if (sillH > 0) {
    ctx.fillStyle = 'rgba(245, 195, 140, 0.24)';
    ctx.fillRect(cheekW, h - sillH + 1, keyAreaW, 1);
  }
  ctx.textAlign = 'start';
}

function drawFeltStrip(
  ctx: CanvasRenderingContext2D,
  cheekW: number,
  railY: number,
  keyAreaW: number,
  feltH: number,
  whiteH: number,
) {
  const keyTopY = railY + feltH;
  const feltG = ctx.createLinearGradient(cheekW, railY, cheekW + keyAreaW, railY);
  feltG.addColorStop(0, '#8c1d17');
  feltG.addColorStop(0.35, '#cc382a');
  feltG.addColorStop(0.75, '#9b2519');
  feltG.addColorStop(1, '#8c1d17');
  ctx.fillStyle = feltG;
  ctx.fillRect(cheekW, railY, keyAreaW, feltH);

  const topShadow = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + 13);
  topShadow.addColorStop(0, 'rgba(20, 9, 4, 0.38)');
  topShadow.addColorStop(1, 'transparent');
  ctx.fillStyle = topShadow;
  ctx.fillRect(cheekW, keyTopY, keyAreaW, Math.min(13, whiteH));
}

function getBaseLayer(
  fx: RollFxState,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  railY: number,
  kbH: number,
  cheekW: number,
  sillH: number,
  feltH: number,
  keyAreaW: number,
  keyW: number,
  left: number,
  whiteCount: number,
  keys: readonly (typeof allKeys)[number][],
  compact: boolean,
  bank: SpriteBank | null,
): BaseLayerCache | null {
  const rawDpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
  const dpr = Math.min(rawDpr, w > 640 ? 1.25 : 2);
  const cur = fx.baseLayer;
  if (
    cur &&
    cur.w === w &&
    cur.h === h &&
    cur.dpr === dpr &&
    cur.left === left &&
    cur.whiteCount === whiteCount &&
    cur.compact === compact
  ) {
    return cur;
  }
  const pair = makeCanvas(Math.max(1, Math.round(w * dpr)), Math.max(1, Math.round(h * dpr)));
  if (!pair) return null;
  const [canvas, bctx] = pair;
  bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paintStaticLayer(bctx, w, h, railY, kbH, cheekW, sillH, feltH, keyAreaW, keyW, left, keys, compact, bank);

  const keyTopY = railY + feltH;
  const whiteH = Math.max(12, kbH - feltH);
  const blackH = whiteH * 0.63;
  const makeGrad = (pal: HandPalette, endY: number, midStop: number) => {
    const g = ctx.createLinearGradient(0, keyTopY, 0, endY);
    g.addColorStop(0, pal.keyTop);
    g.addColorStop(midStop, pal.keyMid);
    g.addColorStop(1, pal.keyBot);
    return g;
  };
  fx.baseLayer = {
    canvas,
    w,
    h,
    dpr,
    left,
    whiteCount,
    compact,
    rhWhiteGrad: makeGrad(RH_PALETTE, keyTopY + whiteH, 0.58),
    lhWhiteGrad: makeGrad(LH_PALETTE, keyTopY + whiteH, 0.58),
    rhBlackGrad: makeGrad(RH_PALETTE, keyTopY + blackH, 0.68),
    lhBlackGrad: makeGrad(LH_PALETTE, keyTopY + blackH, 0.68),
  };
  fx.keyboardDirty = true;
  return fx.baseLayer;
}

// =========================================================================
// Per-Context Particle & Cache State (Auto-GC via WeakMap)
// =========================================================================
const fxByCtx = new WeakMap<CanvasRenderingContext2D, RollFxState>();

function getFxState(ctx: CanvasRenderingContext2D): RollFxState {
  let fx = fxByCtx.get(ctx);
  if (!fx) {
    fx = {
      particles: [],
      triggered: new Set<number>(),
      lastNow: -1,
      stallSec: 0,
      lastFrameMs: 0,
      lastScene: undefined,
      baseLayer: null,
      lastPressedKey: '',
      keyboardDirty: true,
    };
    fxByCtx.set(ctx, fx);
  }
  return fx;
}

export function resetRollFx(ctx: CanvasRenderingContext2D) {
  const fx = fxByCtx.get(ctx);
  if (!fx) return;
  fx.particles.length = 0;
  fx.triggered.clear();
  fx.lastNow = -1;
  fx.stallSec = 0;
  fx.lastPressedKey = '';
  fx.keyboardDirty = true;
}

export function hasActiveRollFx(ctx: CanvasRenderingContext2D): boolean {
  const fx = fxByCtx.get(ctx);
  return Boolean(fx && fx.particles.length > 0);
}

function spawnEmbers(
  fx: RollFxState,
  x: number,
  railY: number,
  force: number,
  hand: RollHand,
  compact: boolean,
) {
  const count = Math.round((compact ? 2 : 3) * (0.48 + force * 0.85));
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
    const speed = (28 + Math.random() * 76) * (0.65 + force * 0.72);
    fx.particles.push({
      x: x + (Math.random() - 0.5) * (compact ? 9 : 13),
      y: railY - Math.random() * 4,
      vx: Math.cos(angle) * speed * 0.56,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: 0.7 + Math.random() * 1.1,
      size: 5 + Math.random() * 7.5,
      hand,
      twinkle: Math.random() * Math.PI * 2,
      wobble: (Math.random() - 0.5) * 26,
    });
  }
  if (fx.particles.length > MAX_PARTICLES) {
    fx.particles.splice(0, fx.particles.length - MAX_PARTICLES);
  }
}

// Draw the 3-slice sheer crystal glass capsule via pure drawImage (0 clip, 0 shadowBlur!)
function drawSheerCapsule(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  // Fast 1-call path for short/medium droplets (covers ~80% of rapid passages!)
  if (h <= w * 2.4) {
    ctx.drawImage(sprite, x, y, w, h);
    return;
  }
  const capSrc = 18;
  const capDst = Math.min(h * 0.48, w * 0.42, 7.5);
  const midDst = h - capDst * 2;
  ctx.drawImage(sprite, 0, 0, 48, capSrc, x, y, w, capDst);
  ctx.drawImage(sprite, 0, capSrc, 48, 96 - capSrc * 2, x, y + capDst - 0.4, w, midDst + 0.8);
  ctx.drawImage(sprite, 0, 96 - capSrc, 48, capSrc, x, y + h - capDst, w, capDst);
}

// Overdraw ONLY currently pressed keys on top of the cached walnut keyboard (typically 1-8 keys!)
function drawPressedKeys(
  ctx: CanvasRenderingContext2D,
  railY: number,
  kbH: number,
  cheekW: number,
  feltH: number,
  keyAreaW: number,
  keyW: number,
  left: number,
  keys: readonly (typeof allKeys)[number][],
  pressed: Map<number, ActiveKey>,
  compact: boolean,
  base: BaseLayerCache | null,
) {
  if (pressed.size === 0) return;

  const ivoryFront = compact ? 4 : 7;
  const ebonyFront = compact ? 5 : 8;
  const keyTopY = railY + feltH;
  const whiteH = Math.max(12, kbH - feltH);
  const faceH = Math.max(6, whiteH - ivoryFront);
  const blackH = whiteH * 0.63;
  const blackW = Math.max(1.5, keyW * SHARP_WIDTH);
  const topW = Math.max(1.5, blackW * 0.78);

  let touchedWhite = false;

  for (const [pitch, st] of pressed.entries()) {
    const k = allKeys[pitch - 21];
    if (!k || k.black || k.center <= left || (keys.length > 0 && k.center > keys[keys.length - 1].center)) continue;
    touchedWhite = true;
    const x = cheekW + (k.center - left - 0.5) * keyW;
    const kw = Math.max(1.5, keyW - 0.85);

    const wash = base
      ? st.hand === 'right' ? base.rhWhiteGrad : base.lhWhiteGrad
      : (() => {
          const pal = st.hand === 'right' ? RH_PALETTE : LH_PALETTE;
          const g = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + whiteH);
          g.addColorStop(0, pal.keyTop);
          g.addColorStop(0.58, pal.keyMid);
          g.addColorStop(1, pal.keyBot);
          return g;
        })();
    ctx.globalAlpha = Math.min(0.92, 0.42 + st.strength * 0.5);
    ctx.fillStyle = wash;
    roundedRect(ctx, x, keyTopY, kw, whiteH, [0, 0, 2.5, 2.5]);
    ctx.fill();

    ctx.fillStyle = `rgba(255,250,240,${(0.55 * st.strength).toFixed(2)})`;
    ctx.fillRect(x, keyTopY, kw, Math.min(6, whiteH));
    ctx.globalAlpha = 1;

    if (k.pitch % 12 === 0 && k.pitch >= 24 && k.pitch <= 96 && keyW >= 9.5) {
      ctx.fillStyle = 'rgba(255,253,245,0.94)';
      ctx.font = compact
        ? '600 8px system-ui, -apple-system, sans-serif'
        : '600 8.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('C' + (k.pitch / 12 - 1), x + kw / 2, keyTopY + faceH - (compact ? 3 : 4));
    }
  }

  for (const k of keys) {
    if (!k.black) continue;
    const st = pressed.get(k.pitch);
    const neighborLit = touchedWhite && (pressed.has(k.pitch - 1) || pressed.has(k.pitch + 1));
    if (!st && !neighborLit) continue;

    const shift = SHARP_OFFSET[k.pitch % 12];
    const x = cheekW + (k.center - left - SHARP_WIDTH * (0.5 - shift)) * keyW;
    const topX = x + (blackW - topW) / 2;
    const pressDip = st ? (compact ? 1.4 : 2.0) * st.strength : 0;
    const topH = Math.max(4, blackH - ebonyFront + pressDip * 0.65);

    const shadowShift = keyW >= 10 ? 1.4 : 0.7;
    ctx.fillStyle = 'rgba(24, 14, 8, 0.34)';
    ctx.fillRect(x + shadowShift, keyTopY + 1, blackW + shadowShift, blackH + 1.5);

    ctx.fillStyle = '#181513';
    roundedRect(ctx, x, keyTopY, blackW, blackH, [0, 0, 2.2, 2.2]);
    ctx.fill();

    ctx.fillStyle = '#252321';
    roundedRect(ctx, topX, keyTopY, topW, topH, [0, 0, 1.5, 1.5]);
    ctx.fill();

    if (st) {
      const bGlow = base
        ? st.hand === 'right' ? base.rhBlackGrad : base.lhBlackGrad
        : (() => {
            const pal = st.hand === 'right' ? RH_PALETTE : LH_PALETTE;
            const g = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + blackH);
            g.addColorStop(0, pal.keyTop);
            g.addColorStop(0.68, pal.keyMid);
            g.addColorStop(1, pal.keyBot);
            return g;
          })();
      ctx.globalAlpha = Math.min(0.94, 0.52 + st.strength * 0.42);
      ctx.fillStyle = bGlow;
      roundedRect(ctx, x + 0.5, keyTopY, Math.max(1, blackW - 1), Math.max(1, blackH - 0.5), [0, 0, 2, 2]);
      ctx.fill();
      ctx.fillStyle = `rgba(255,250,240,${(0.62 * st.strength).toFixed(2)})`;
      ctx.fillRect(topX, keyTopY, topW, Math.min(4, topH));
      ctx.globalAlpha = 1;
    }
  }

  ctx.fillStyle = '#b42c20';
  ctx.fillRect(cheekW, railY, keyAreaW, feltH);
  ctx.textAlign = 'start';
}

export function drawRoll(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: RollScene | undefined,
  now: number,
  reduced: boolean,
  options?: DrawRollOptions,
): boolean {
  const fx = getFxState(ctx);
  const perfNow = typeof performance !== 'undefined' ? performance.now() : 0;
  const rawDt = fx.lastFrameMs ? (perfNow - fx.lastFrameMs) / 1000 : 1 / 60;
  const dt = Math.max(0.001, Math.min(0.05, rawDt));
  fx.lastFrameMs = perfNow;

  if (fx.lastScene !== scene) {
    fx.lastScene = scene;
    fx.particles.length = 0;
    fx.triggered.clear();
    fx.lastNow = now;
    fx.stallSec = 0;
    fx.keyboardDirty = true;
  } else if (fx.lastNow >= 0 && Math.abs(now - fx.lastNow) > 0.35) {
    fx.particles.length = 0;
    fx.triggered.clear();
    fx.stallSec = 0;
    fx.keyboardDirty = true;
  } else if (fx.lastNow >= 0 && now === fx.lastNow) {
    fx.stallSec = Math.min(RELEASE_SEC + 0.1, fx.stallSec + dt);
  } else {
    fx.stallSec = 0;
  }
  const advancing = fx.lastNow < 0 || now > fx.lastNow + 0.0005;
  fx.lastNow = now;

  const { compact, cheekW, sillH, feltH, keyAreaW, kbH, railY } = rollMetrics(w, h);
  const rangeMode: RollRangeMode = options?.rangeMode ?? (compact ? 'fit' : 'full');
  const activeRange = scene ? (rangeMode === 'fit' ? scene.fit : scene) : undefined;

  const left = activeRange?.left ?? FULL_LEFT;
  const whiteCount = activeRange?.whiteCount ?? totalWhites;
  const keys = activeRange?.keys ?? allKeys;
  const keyW = keyAreaW / whiteCount;
  const pos = scene?.beat(now) ?? 0;
  const pxPerBeat = railY / VISIBLE_BEATS;
  const beatsPerBar = scene?.beatsPerBar ?? 4;
  const bank = getSpriteBank();

  // =========================================================================
  // 1. Collect Visible Notes & Pressed-Key States (Single Pass)
  // =========================================================================
  const pressed = new Map<number, ActiveKey>();
  const visibleNotes: VisibleNoteDraw[] = [];
  let hasReleasingKey = false;

  if (scene) {
    const { bars } = scene;
    let lo = 0,
      hi = bars.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (bars[mid].latest < now - RELEASE_SEC) lo = mid + 1;
      else hi = mid;
    }

    for (let i = lo; i < bars.length; i++) {
      const bar = bars[i];
      if (bar.start > pos + VISIBLE_BEATS + 0.25) break;
      const { n, start, end, hold, hand } = bar;
      const age = now - n.s;
      if (age > hold + RELEASE_SEC) continue;

      const key = allKeys[n.p - 21];
      if (!key || key.center <= left || key.center >= left + whiteCount) continue;

      const force = Math.max(0.22, Math.min(1, n.v / 127));
      const isStriking = age >= 0 && age <= hold;
      const sharpShift = key.black ? SHARP_OFFSET[key.pitch % 12] * SHARP_WIDTH : 0;
      const cx = cheekW + (key.center - left + sharpShift) * keyW;

      if (age <= hold) {
        const nw = Math.max(compact ? 3.5 : 5.5, keyW * (key.black ? 0.54 : 0.72));
        const rawBottom = railY - (start - pos) * pxPerBeat;
        const bottom = Math.min(railY + 1, rawBottom);
        const minH = compact ? 6 : 9;
        const top = Math.min(bottom - minH, railY - (end - pos) * pxPerBeat);
        const nh = Math.max(minH, bottom - top);
        visibleNotes.push({ cx, rx: cx - nw * 0.5, top, nw, nh, force, isStriking, hand, barIdx: i });
      }

      if (age < 0) continue;

      const fade =
        age <= hold ? 1 : Math.max(0, 1 - (age - hold + fx.stallSec) / RELEASE_SEC);
      if (age > hold && fade > 0) hasReleasingKey = true;
      const strength = (0.22 + force * 0.78) * fade;
      const prev = pressed.get(n.p);
      if (!prev || strength >= prev.strength) {
        pressed.set(n.p, { strength, hand });
      }

      if (!reduced && advancing && age < 0.12 && !fx.triggered.has(i)) {
        fx.triggered.add(i);
        spawnEmbers(fx, cx, railY, force, hand, compact);
      }
    }
  }

  let pressedKey = '';
  for (const [p, st] of pressed) {
    pressedKey += `${p}:${st.hand[0]}${Math.round(st.strength * 20)},`;
  }

  // =========================================================================
  // 2. Single-Blit Cached Static Lacquer Backdrop (Upper Stage Only unless Keys Changed!)
  // =========================================================================
  const baseLayer = getBaseLayer(
    fx, ctx, w, h, railY, kbH, cheekW, sillH, feltH, keyAreaW, keyW, left, whiteCount, keys, compact, bank,
  );
  const needKeyboardPaint = fx.keyboardDirty || pressedKey !== fx.lastPressedKey;
  if (baseLayer) {
    if (needKeyboardPaint) {
      ctx.drawImage(baseLayer.canvas, 0, 0, w, h);
    } else {
      const srcStageH = Math.min(baseLayer.canvas.height, Math.ceil(railY * baseLayer.dpr));
      ctx.drawImage(baseLayer.canvas, 0, 0, baseLayer.canvas.width, srcStageH, 0, 0, w, srcStageH / baseLayer.dpr);
    }
  } else {
    paintStaticLayer(ctx, w, h, railY, kbH, cheekW, sillH, feltH, keyAreaW, keyW, left, keys, compact, bank);
  }

  // =========================================================================
  // 3. Stage Pass A (source-over): Beat Hairlines & Sheer Backlit Glass Capsules
  // =========================================================================
  ctx.save();
  ctx.beginPath();
  ctx.rect(cheekW, 0, keyAreaW, railY);
  ctx.clip();

  for (let b = Math.ceil(pos); b < pos + VISIBLE_BEATS; b++) {
    const y = railY - (b - pos) * pxPerBeat;
    ctx.fillStyle = b % beatsPerBar === 0 ? 'rgba(255, 224, 182, 0.08)' : 'rgba(255, 218, 174, 0.036)';
    ctx.fillRect(cheekW, y, keyAreaW, 1);
  }

  for (let i = 0; i < visibleNotes.length; i++) {
    const vn = visibleNotes[i];
    if (bank) {
      const sprites = vn.hand === 'right' ? bank.rh : bank.lh;
      ctx.globalAlpha = vn.isStriking ? 1 : 0.78 + vn.force * 0.22;
      drawSheerCapsule(ctx, sprites.capsule, vn.rx, vn.top, vn.nw, vn.nh);
    } else {
      const pal = vn.hand === 'right' ? RH_PALETTE : LH_PALETTE;
      ctx.globalAlpha = vn.isStriking ? 0.92 : 0.65 + vn.force * 0.25;
      ctx.fillStyle = `rgb(${pal.core[0]},${pal.core[1]},${pal.core[2]})`;
      roundedRect(ctx, vn.rx, vn.top, vn.nw, vn.nh, Math.min(vn.nw * 0.42, 4.5));
      ctx.fill();
    }
  }

  // =========================================================================
  // 4. Stage Pass B (ONE Single Batched 'lighter' Pass — ZERO per-note state switches!)
  // =========================================================================
  ctx.globalCompositeOperation = 'lighter';

  if (!reduced && bank) {
    for (const s of AMBIENT_DUST) {
      const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(now * s.speed * 2 + s.phase));
      const sx = cheekW + s.x * keyAreaW;
      const sy = (s.y * railY + now * 6 * s.speed) % railY;
      ctx.globalAlpha = tw * 0.45;
      ctx.drawImage(bank.dust, sx - s.size * 0.5, sy - s.size * 0.5, s.size, s.size);
    }

    for (let i = 0; i < visibleNotes.length; i++) {
      const vn = visibleNotes[i];
      const sprites = vn.hand === 'right' ? bank.rh : bank.lh;
      const trailH = Math.min(railY * 0.28, (compact ? 16 : 32) * (0.45 + vn.force * 0.65));
      if (vn.top > -trailH) {
        ctx.globalAlpha = 0.42 + vn.force * 0.45;
        ctx.drawImage(sprites.wake, vn.cx - vn.nw * 0.46, vn.top - trailH, vn.nw * 0.92, trailH + 5);
      }

      const padX = vn.nw * (vn.isStriking ? 0.9 : 0.45);
      const padY = vn.isStriking ? 11 : 5;
      ctx.globalAlpha = (vn.isStriking ? 0.68 : 0.34) * (0.5 + vn.force * 0.5);
      ctx.drawImage(sprites.halo, vn.rx - padX, vn.top - padY, vn.nw + padX * 2, vn.nh + padY * 2);

      if (vn.nh > 26) {
        const sy = ((vn.barIdx * 23 + Math.floor(now * 18)) % 64);
        const sh = Math.min(64, Math.max(16, vn.nh * 0.75));
        ctx.globalAlpha = vn.isStriking ? 0.36 : 0.18 + vn.force * 0.14;
        ctx.drawImage(sprites.shimmer, 0, sy, 64, sh, vn.rx + 1.2, vn.top + 2, Math.max(1, vn.nw - 2.4), Math.max(1, vn.nh - 4));
      }
    }
  }

  if (bank) {
    for (const [pitch, st] of pressed.entries()) {
      const k = allKeys[pitch - 21];
      if (!k || k.center <= left || k.center >= left + whiteCount) continue;
      const sharpShift = k.black ? SHARP_OFFSET[k.pitch % 12] * SHARP_WIDTH : 0;
      const x = cheekW + (k.center - left + sharpShift) * keyW;
      const sprites = st.hand === 'right' ? bank.rh : bank.lh;
      const pw = Math.max(44, keyW * (compact ? 4.4 : 5.6) * (0.8 + st.strength * 0.35));
      const ph = (reduced ? 34 : compact ? 52 : 92) * (0.72 + st.strength * 0.48);
      ctx.globalAlpha = (reduced ? 0.45 : 0.85) * st.strength;
      ctx.drawImage(sprites.plume, x - pw * 0.5, railY - ph, pw, ph);
    }
  }

  // Razor-crisp warm ivory horizon glint along the crimson felt seam
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = 'rgba(255, 236, 206, 0.92)';
  ctx.fillRect(cheekW, railY - 1.2, keyAreaW, 1.2);

  // Rising optical star-dust ember particles
  if (reduced) {
    fx.particles.length = 0;
  } else if (fx.particles.length > 0) {
    const vxDrag = Math.pow(0.24, dt);
    const vyDrag = Math.pow(0.5, dt);
    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const pt = fx.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        fx.particles.splice(i, 1);
        continue;
      }
      const progress = pt.life / pt.maxLife;
      pt.vx *= vxDrag;
      pt.vy = pt.vy * vyDrag - 18 * dt;
      pt.x += (pt.vx + Math.sin(pt.life * 6.5 + pt.twinkle) * pt.wobble * 0.36) * dt;
      pt.y += pt.vy * dt;

      const alpha = (1 - progress) * (1 - progress) * (0.58 + 0.42 * Math.sin(pt.life * 18 + pt.twinkle));
      const sz = pt.size * (1 - progress * 0.35);
      ctx.globalAlpha = Math.min(1, alpha);
      if (bank) {
        const spark = pt.hand === 'right' ? bank.rh.spark : bank.lh.spark;
        ctx.drawImage(spark, pt.x - sz * 0.5, pt.y - sz * 0.5, sz, sz);
      } else {
        ctx.fillStyle = '#fff4e8';
        ctx.fillRect(pt.x, pt.y, 1.5, 1.5);
      }
    }
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  // Subtle horizontal seek hairline + time pill preview during drag
  const seekY = options?.seekPreviewY;
  if (typeof seekY === 'number' && Number.isFinite(seekY)) {
    const lineY = Math.max(8, Math.min(railY - 1, seekY));
    ctx.fillStyle = 'rgba(250, 246, 238, 0.38)';
    ctx.fillRect(cheekW, Math.round(lineY) + 0.5, keyAreaW, 1);

    const pillText = options?.seekPreviewLabel;
    if (pillText) {
      ctx.font = '500 10px ui-monospace, SFMono-Regular, monospace';
      const padX = 6;
      const pillH = 17;
      const pillW = Math.max(36, Math.ceil((ctx.measureText?.(pillText)?.width ?? pillText.length * 6) + padX * 2));
      const pillX = cheekW + keyAreaW - pillW - 6;
      const pillY = Math.max(4, Math.min(railY - pillH - 4, lineY - pillH / 2));

      ctx.fillStyle = 'rgba(20, 12, 8, 0.84)';
      roundedRect(ctx, pillX, pillY, pillW, pillH, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = 'rgba(250, 246, 238, 0.94)';
      ctx.textAlign = 'center';
      ctx.fillText(pillText, pillX + pillW / 2, pillY + 12);
      ctx.textAlign = 'start';
    }
  }

  ctx.restore(); // end stage clip

  // =========================================================================
  // 5. Incremental Pressed-Key Illumination (Skipped Entirely When Unchanged!)
  // =========================================================================
  if (needKeyboardPaint || !baseLayer) {
    drawPressedKeys(ctx, railY, kbH, cheekW, feltH, keyAreaW, keyW, left, keys, pressed, compact, baseLayer);
    fx.lastPressedKey = pressedKey;
    fx.keyboardDirty = false;
  }

  return fx.particles.length > 0 || hasReleasingKey;
}
