import { pianoKeys as allKeys, whiteKeyCount as totalWhites } from './pianoKeys';
import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '../engine/arpeggio';
import { scoreToPerformanceTime } from '../engine/performanceClock';
import { handsFor } from '../engine/scoreStructure';

export type RollHand = 'left' | 'right';

interface HandPalette {
  base: readonly [number, number, number];
  mid: readonly [number, number, number];
  vein: readonly [number, number, number];
  rim: string;
  glow: string;
  spark: readonly string[];
  keyTop: string;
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
  color: string;
  twinkle: number;
  wobble: number;
}

interface AmbientDust {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

interface RollFxState {
  particles: EmberParticle[];
  triggered: Set<number>;
  lastNow: number;
  lastFrameMs: number;
  lastScene: RollScene | undefined;
}

interface ActiveKey {
  strength: number;
  pal: HandPalette;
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
  bars: RollBar[];
  left: number;
  right: number;
  whiteCount: number;
  keys: readonly (typeof allKeys)[number][];
  beatsPerBar: number;
}

// Match PlaybackKeyboard.tsx sharp placement so falling capsules align 1:1 with ebony keys.
const SHARP_WIDTH = 0.6;
const SHARP_OFFSET = [0, -1 / 6, 0, 1 / 6, 0, 0, -1 / 4, 0, 0, 0, 1 / 4, 0];

// Scheme A · Ebony Lacquer & Ember (黑檀漆韵):
// Warm concert-piano lacquer with Opuslin vermilion (right hand) & burnished amber (left hand).
const RH_PALETTE: HandPalette = {
  base: [168, 42, 20],
  mid: [236, 94, 54],
  vein: [255, 238, 218],
  rim: 'rgba(255, 218, 188, 0.84)',
  glow: 'rgba(235, 88, 48, 0.92)',
  spark: ['#fff4e8', '#ffb385', '#e85938'],
  keyTop: 'rgba(244, 102, 58, 0.95)',
  keyBot: 'rgba(168, 38, 18, 0.56)',
};

const LH_PALETTE: HandPalette = {
  base: [148, 84, 20],
  mid: [228, 154, 62],
  vein: [255, 246, 218],
  rim: 'rgba(255, 236, 190, 0.82)',
  glow: 'rgba(234, 162, 68, 0.88)',
  spark: ['#fff8e0', '#ffd07d', '#d98829'],
  keyTop: 'rgba(236, 158, 62, 0.94)',
  keyBot: 'rgba(148, 78, 18, 0.54)',
};

const VISIBLE_BEATS = 7.2;
const RELEASE_SEC = 0.24;
const MAX_PARTICLES = 320;
const DEFAULT_LEFT = 9; // C2
const DEFAULT_RIGHT = 44; // C7
const DEFAULT_KEYS = allKeys.filter((k) => k.center > DEFAULT_LEFT && k.center < DEFAULT_RIGHT);

const AMBIENT_DUST: readonly AmbientDust[] = Array.from({ length: 56 }, (_, i) => ({
  x: ((i * 73.13) % 100) / 100,
  y: ((i * 41.77) % 100) / 100,
  r: 0.5 + (i % 4) * 0.32,
  phase: i * 1.13,
  speed: 0.35 + (i % 5) * 0.18,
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
  return (sec: number) => {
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
}

export function prepareRoll(midi: Midi, notes: SimpleNote[]): RollScene {
  const beat = performedBeat(midi, notes);
  const sorted = notes
    .filter((n) => n.p >= 21 && n.p <= 108 && n.ch !== 9)
    .sort((a, b) => a.s - b.s);
  const { hand } = handsFor(midi, sorted);

  // Mirror PlaybackKeyboard's ergonomic framing: keep a stable core window and
  // extend once for the whole piece so notes stay rich and readable.
  let left = 11;
  let right = 41;
  let latest = -Infinity;

  const bars: RollBar[] = sorted.map((n) => {
    const { center } = allKeys[n.p - 21];
    left = Math.max(0, Math.min(left, Math.floor(center - 1)));
    right = Math.min(totalWhites, Math.max(right, Math.ceil(center + 1)));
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

  const keys = allKeys.filter((k) => k.center > left && k.center < right);
  const firstSig = midi.header.timeSignatures[0]?.timeSignature;
  const beatsPerBar = firstSig ? Math.max(2, Math.round((firstSig[0] * 4) / (firstSig[1] || 4))) : 4;

  return {
    beat,
    bars,
    left,
    right,
    whiteCount: Math.max(1, right - left),
    keys,
    beatsPerBar,
  };
}

// =========================================================================
// Offscreen Procedural Marble Glass & Lacquer Grain Cache (Baked Once)
// =========================================================================
interface BakedAssets {
  rh: HTMLCanvasElement;
  lh: HTMLCanvasElement;
  grain: HTMLCanvasElement;
}

let cachedAssets: BakedAssets | null | undefined;

function bakeMarbleTile(pal: HandPalette): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const size = 160;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx || typeof ctx.createImageData !== 'function') return null;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const [br, bg, bb] = pal.base;
  const [mr, mg, mb] = pal.mid;
  const [vr, vg, vb] = pal.vein;
  const tau = Math.PI * 2;

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * tau;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * tau;
      const w1 = Math.sin(nx * 3 + Math.cos(ny * 3)) * 1.45 + Math.cos(ny * 4 - nx * 2) * 0.85;
      const w2 = Math.cos(nx * 5 + ny * 3 + w1) * 0.95 + Math.sin(ny * 6 - nx * 3) * 0.6;
      const field = Math.sin(nx * 4 + ny * 4 + w1 * 1.2 + w2 * 0.9);
      const ridge = 1 - Math.abs(field);
      const filament = Math.pow(Math.max(0, ridge), 1.7);
      const cloud = 0.5 + 0.5 * Math.sin(nx * 2 - ny * 3 + w2);

      let r = br + (mr - br) * cloud;
      let g = bg + (mg - bg) * cloud;
      let b = bb + (mb - bb) * cloud;

      const vMix = Math.min(1, filament * 0.96);
      r = r + (vr - r) * vMix;
      g = g + (vg - g) * vMix;
      b = b + (vb - b) * vMix;

      const knot = Math.pow(Math.max(0, Math.sin(nx * 6 + w2) * Math.cos(ny * 6 - w1)), 4);
      const idx = (y * size + x) * 4;
      d[idx] = Math.min(255, r + knot * 78);
      d[idx + 1] = Math.min(255, g + knot * 74);
      d[idx + 2] = Math.min(255, b + knot * 82);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function bakeLacquerGrain(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx || typeof ctx.createImageData !== 'function') return null;
  const img = ctx.createImageData(size, size);
  let seed = 1337;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = 110 + (seed % 36);
    img.data[i] = v;
    img.data[i + 1] = v - 4;
    img.data[i + 2] = v - 10;
    img.data[i + 3] = 16;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function getAssets(): BakedAssets | null {
  if (cachedAssets !== undefined) return cachedAssets;
  const rh = bakeMarbleTile(RH_PALETTE);
  const lh = bakeMarbleTile(LH_PALETTE);
  const grain = bakeLacquerGrain();
  cachedAssets = rh && lh && grain ? { rh, lh, grain } : null;
  return cachedAssets;
}

// =========================================================================
// Per-Context Particle & Transition State (Auto-GC via WeakMap)
// =========================================================================
const fxByCtx = new WeakMap<CanvasRenderingContext2D, RollFxState>();

function getFxState(ctx: CanvasRenderingContext2D): RollFxState {
  let fx = fxByCtx.get(ctx);
  if (!fx) {
    fx = {
      particles: [],
      triggered: new Set<number>(),
      lastNow: -1,
      lastFrameMs: 0,
      lastScene: undefined,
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
}

export function hasActiveRollFx(ctx: CanvasRenderingContext2D): boolean {
  const fx = fxByCtx.get(ctx);
  return Boolean(fx && fx.particles.length > 0);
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

function spawnEmbers(
  fx: RollFxState,
  x: number,
  railY: number,
  force: number,
  pal: HandPalette,
  compact: boolean,
) {
  const count = Math.round((compact ? 6 : 12) * (0.45 + force * 0.85));
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
    const speed = (20 + Math.random() * 64) * (0.62 + force * 0.72);
    fx.particles.push({
      x: x + (Math.random() - 0.5) * (compact ? 9 : 13),
      y: railY - Math.random() * 5,
      vx: Math.cos(angle) * speed * 0.6,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: 0.6 + Math.random() * 0.95,
      size: 0.75 + Math.random() * 1.75,
      color: pal.spark[Math.floor(Math.random() * pal.spark.length)],
      twinkle: Math.random() * Math.PI * 2,
      wobble: (Math.random() - 0.5) * 26,
    });
  }
  if (fx.particles.length > MAX_PARTICLES) {
    fx.particles.splice(0, fx.particles.length - MAX_PARTICLES);
  }
}

function drawWalnutKeyboard(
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
  pressed: Map<number, ActiveKey>,
  compact: boolean,
) {
  // Walnut wood case (side cheeks + bottom sill)
  const walnut = ctx.createLinearGradient(0, railY, w, h);
  walnut.addColorStop(0, '#432015');
  walnut.addColorStop(0.18, '#6e4026');
  walnut.addColorStop(0.45, '#3b1c12');
  walnut.addColorStop(0.75, '#59301b');
  walnut.addColorStop(1, '#3d1d12');
  ctx.fillStyle = walnut;
  ctx.fillRect(0, railY, w, h - railY);

  // Dark keybed well
  ctx.fillStyle = '#150e0a';
  ctx.fillRect(cheekW, railY, keyAreaW, kbH);

  const ivoryFront = compact ? 4 : 7;
  const ebonyFront = compact ? 5 : 8;
  const keyTopY = railY + feltH;
  const whiteH = Math.max(12, kbH - feltH);

  // 1. Aged Ivory White Keys
  for (const k of keys) {
    if (k.black) continue;
    const st = pressed.get(k.pitch);
    const x = cheekW + (k.center - left - 0.5) * keyW;
    const kw = Math.max(1.5, keyW - 0.85);
    const pressDip = st ? (compact ? 1.8 : 2.8) * st.strength : 0;

    // Darker ivory front lip
    const lipGrad = ctx.createLinearGradient(0, keyTopY + whiteH - ivoryFront, 0, keyTopY + whiteH);
    lipGrad.addColorStop(0, '#bdb29d');
    lipGrad.addColorStop(1, '#9b8d77');
    ctx.fillStyle = lipGrad;
    roundedRect(ctx, x, keyTopY, kw, whiteH, [0, 0, 2.5, 2.5]);
    ctx.fill();

    // Playing surface
    const faceH = Math.max(6, whiteH - ivoryFront + pressDip * 0.55);
    const ivGrad = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + faceH);
    ivGrad.addColorStop(0, '#dbd0be');
    ivGrad.addColorStop(0.22, '#faf6ec');
    ivGrad.addColorStop(0.85, '#fffdf5');
    ivGrad.addColorStop(1, '#f0e7d6');
    ctx.fillStyle = ivGrad;
    roundedRect(ctx, x, keyTopY, kw, faceH, [0, 0, 2, 2]);
    ctx.fill();

    // Translucent luminous wash streaming down from the strike horizon
    if (st) {
      const wash = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + whiteH);
      wash.addColorStop(0, st.pal.keyTop);
      wash.addColorStop(0.62, st.pal.keyBot);
      wash.addColorStop(1, st.pal.keyTop);
      ctx.save();
      ctx.globalAlpha = Math.min(0.95, 0.48 + st.strength * 0.52);
      ctx.fillStyle = wash;
      roundedRect(ctx, x, keyTopY, kw, whiteH, [0, 0, 2.5, 2.5]);
      ctx.fill();

      const cap = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + 18);
      cap.addColorStop(0, `rgba(255,252,245,${(0.72 * st.strength).toFixed(2)})`);
      cap.addColorStop(1, 'transparent');
      ctx.fillStyle = cap;
      ctx.fillRect(x, keyTopY, kw, Math.min(18, whiteH));
      ctx.restore();
    }

    // Subtle side bevel shadow
    ctx.fillStyle = 'rgba(72, 48, 28, 0.14)';
    ctx.fillRect(x, keyTopY, 1, faceH);

    // Centered octave labels on comfortable desktop widths
    if (!compact && k.pitch % 12 === 0 && k.pitch < 108 && keyW >= 11) {
      ctx.fillStyle = st ? 'rgba(255,253,245,0.94)' : '#695c4e';
      ctx.font = '600 8.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('C' + (k.pitch / 12 - 1), x + kw / 2, keyTopY + faceH - 4);
    }
  }

  // 2. Sculpted Ebony Black Keys
  const blackH = whiteH * 0.63;
  const blackW = Math.max(1.5, keyW * SHARP_WIDTH);
  for (const k of keys) {
    if (!k.black) continue;
    const st = pressed.get(k.pitch);
    const shift = SHARP_OFFSET[k.pitch % 12];
    const x = cheekW + (k.center - left - SHARP_WIDTH * (0.5 - shift)) * keyW;
    const pressDip = st ? (compact ? 1.5 : 2.2) * st.strength : 0;

    // Cast shadow onto white keys
    ctx.fillStyle = 'rgba(24, 14, 8, 0.34)';
    ctx.fillRect(x + 1.5, keyTopY + 1, blackW + 1.5, blackH + 2);

    // Ebony base body
    const ebBody = ctx.createLinearGradient(x, keyTopY, x + blackW, keyTopY);
    ebBody.addColorStop(0, '#120f0d');
    ebBody.addColorStop(0.2, '#3a3632');
    ebBody.addColorStop(0.8, '#171514');
    ebBody.addColorStop(1, '#090807');
    ctx.fillStyle = ebBody;
    roundedRect(ctx, x, keyTopY, blackW, blackH, [0, 0, 2.2, 2.2]);
    ctx.fill();

    // Raised beveled top face
    const topW = Math.max(1.5, blackW * 0.78);
    const topX = x + (blackW - topW) / 2;
    const topH = Math.max(4, blackH - ebonyFront + pressDip * 0.65);
    const ebTop = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + topH);
    ebTop.addColorStop(0, '#2e2c2a');
    ebTop.addColorStop(0.75, '#191818');
    ebTop.addColorStop(1, '#36332f');
    ctx.fillStyle = ebTop;
    roundedRect(ctx, topX, keyTopY, topW, topH, [0, 0, 1.5, 1.5]);
    ctx.fill();

    if (st) {
      ctx.save();
      const bGlow = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + blackH);
      bGlow.addColorStop(0, st.pal.keyTop);
      bGlow.addColorStop(0.7, st.pal.keyBot);
      bGlow.addColorStop(1, st.pal.keyTop);
      ctx.globalAlpha = Math.min(0.96, 0.58 + st.strength * 0.42);
      ctx.fillStyle = bGlow;
      roundedRect(ctx, x + 0.5, keyTopY, Math.max(1, blackW - 1), Math.max(1, blackH - 0.5), [0, 0, 2, 2]);
      ctx.fill();

      ctx.fillStyle = `rgba(255,252,245,${(0.75 * st.strength).toFixed(2)})`;
      ctx.fillRect(topX, keyTopY, topW, Math.min(4, topH));
      ctx.restore();
    }
  }

  // 3. Opuslin Crimson Felt Strip & Fallboard Cast Shadow
  const feltG = ctx.createLinearGradient(cheekW, railY, cheekW + keyAreaW, railY);
  feltG.addColorStop(0, '#8c1d17');
  feltG.addColorStop(0.35, '#cc382a');
  feltG.addColorStop(0.75, '#9b2519');
  feltG.addColorStop(1, '#8c1d17');
  ctx.fillStyle = feltG;
  ctx.fillRect(cheekW, railY, keyAreaW, feltH);

  const topShadow = ctx.createLinearGradient(0, keyTopY, 0, keyTopY + 14);
  topShadow.addColorStop(0, 'rgba(20, 9, 4, 0.42)');
  topShadow.addColorStop(1, 'transparent');
  ctx.fillStyle = topShadow;
  ctx.fillRect(cheekW, keyTopY, keyAreaW, Math.min(14, whiteH));

  // Brass pinstripe gleam along front walnut sill
  if (sillH > 0) {
    ctx.fillStyle = 'rgba(245, 195, 140, 0.25)';
    ctx.fillRect(cheekW, h - sillH + 1, keyAreaW, 1);
  }
  ctx.textAlign = 'start';
}

export function drawRoll(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: RollScene | undefined,
  now: number,
  reduced: boolean,
): boolean {
  const fx = getFxState(ctx);
  const perfNow = typeof performance !== 'undefined' ? performance.now() : 0;
  const rawDt = fx.lastFrameMs ? (perfNow - fx.lastFrameMs) / 1000 : 1 / 60;
  const dt = Math.max(0.001, Math.min(0.05, rawDt));
  fx.lastFrameMs = perfNow;

  // Clear particle/trigger state on scene swap, seek jump, or loop restart.
  if (fx.lastScene !== scene) {
    fx.lastScene = scene;
    fx.particles.length = 0;
    fx.triggered.clear();
    fx.lastNow = now;
  } else if (fx.lastNow >= 0 && Math.abs(now - fx.lastNow) > 0.35) {
    fx.particles.length = 0;
    fx.triggered.clear();
  }
  const advancing = fx.lastNow < 0 || now > fx.lastNow + 0.0005;
  fx.lastNow = now;

  const compact = w < 520;
  const cheekW = compact ? 6 : 11;
  const sillH = compact ? 5 : 7;
  const feltH = compact ? 2.5 : 3.5;
  const keyAreaW = Math.max(1, w - cheekW * 2);
  const kbH = Math.max(compact ? 48 : 66, Math.min(compact ? 64 : 96, Math.round(h * 0.22)));
  const railY = Math.max(32, h - kbH - sillH);

  const left = scene?.left ?? DEFAULT_LEFT;
  const whiteCount = scene?.whiteCount ?? DEFAULT_RIGHT - DEFAULT_LEFT;
  const keys = scene?.keys ?? DEFAULT_KEYS;
  const keyW = keyAreaW / whiteCount;
  const pos = scene?.beat(now) ?? 0;
  const pxPerBeat = railY / VISIBLE_BEATS;
  const beatsPerBar = scene?.beatsPerBar ?? 4;

  // =========================================================================
  // 1. Ebony Piano Lacquer Backdrop, Grain, Candlelight Spotlight & Dust
  // =========================================================================
  const bgGrad = ctx.createLinearGradient(0, 0, 0, railY);
  bgGrad.addColorStop(0, '#0d0907');
  bgGrad.addColorStop(0.65, '#150f0c');
  bgGrad.addColorStop(1, '#21150f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, railY);

  const assets = getAssets();
  if (assets && typeof ctx.createPattern === 'function') {
    ctx.save();
    ctx.globalAlpha = 0.24;
    const pat = ctx.createPattern(assets.grain, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, railY);
    }
    ctx.restore();
  }

  // Subtle warm candlelight ambient glow rising from the strike horizon
  const spot = ctx.createRadialGradient(w * 0.52, railY * 0.9, 12, w * 0.52, railY * 0.72, Math.max(40, w * 0.62));
  spot.addColorStop(0, 'rgba(235, 122, 58, 0.14)');
  spot.addColorStop(0.6, 'rgba(94, 44, 22, 0.04)');
  spot.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, railY);

  // Subtle drifting ambient rosin dust motes (omitted under reduced motion)
  if (!reduced) {
    ctx.save();
    for (const s of AMBIENT_DUST) {
      const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(now * s.speed * 2.2 + s.phase));
      const sx = cheekW + s.x * keyAreaW;
      const sy = (s.y * railY + now * 6.5 * s.speed) % railY;
      ctx.fillStyle = 'rgba(255, 226, 180, 0.34)';
      ctx.globalAlpha = tw * 0.75;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // 2. Refined Octave Vertical Hairlines & Flowing Beat/Measure Lines
  // =========================================================================
  for (const k of keys) {
    if (k.pitch % 12 !== 0) continue;
    const x = cheekW + (k.center - left - 0.5) * keyW;
    ctx.fillStyle = 'rgba(255, 224, 182, 0.085)';
    ctx.fillRect(x, 0, 1, railY);
    if (!compact && k.pitch >= 36 && k.pitch <= 96 && keyW >= 11) {
      ctx.fillStyle = 'rgba(255, 235, 210, 0.24)';
      ctx.font = '500 10px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText('C' + (k.pitch / 12 - 1), x + 4, 16);
    }
  }
  for (let b = Math.ceil(pos); b < pos + VISIBLE_BEATS; b++) {
    const y = railY - (b - pos) * pxPerBeat;
    const isDownbeat = b % beatsPerBar === 0;
    ctx.fillStyle = isDownbeat ? 'rgba(255, 224, 182, 0.09)' : 'rgba(255, 218, 174, 0.042)';
    ctx.fillRect(cheekW, y, keyAreaW, 1);
  }

  // Walnut side rails framing the lacquer stage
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

  // Subtle upper fallboard bevel highlight
  ctx.fillStyle = 'rgba(255, 224, 182, 0.09)';
  ctx.fillRect(cheekW, 0, keyAreaW, 1);

  // =========================================================================
  // 3. Falling Marbled Glass Capsules (Vermilion RH / Burnished Amber LH)
  // =========================================================================
  const pressed = new Map<number, ActiveKey>();
  let hasReleasingKey = false;

  ctx.save();
  ctx.beginPath();
  ctx.rect(cheekW, 0, keyAreaW, railY);
  ctx.clip();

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

      const pal = hand === 'right' ? RH_PALETTE : LH_PALETTE;
      const tex = assets ? (hand === 'right' ? assets.rh : assets.lh) : null;
      const force = Math.max(0.22, Math.min(1, n.v / 127));
      const isStriking = age >= 0 && age <= hold;

      const sharpShift = key.black ? SHARP_OFFSET[key.pitch % 12] * SHARP_WIDTH : 0;
      const cx = cheekW + (key.center - left + sharpShift) * keyW;
      const nw = Math.max(compact ? 3.5 : 6, keyW * (key.black ? 0.62 : 0.84));
      const rawBottom = railY - (start - pos) * pxPerBeat;
      const bottom = Math.min(railY + 2, rawBottom);
      const minH = compact ? 6 : 9;
      const top = Math.min(bottom - minH, railY - (end - pos) * pxPerBeat);
      const nh = Math.max(minH, bottom - top);
      const rx = cx - nw / 2;
      const radius = Math.min(nw * 0.44, nh * 0.42, compact ? 4 : 6.5);

      if (age <= hold) {
        // 3a. Soft upward luminous motion wake
        if (!reduced) {
          const trailH = Math.min(railY * 0.34, (compact ? 18 : 36) * (0.55 + force * 0.72));
          if (top > -trailH) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const trailGrad = ctx.createLinearGradient(cx, top - trailH, cx, top + 6);
            const [mr, mg, mb] = pal.mid;
            trailGrad.addColorStop(0, `rgba(${mr},${mg},${mb},0)`);
            trailGrad.addColorStop(1, `rgba(${mr},${mg},${mb},0.25)`);
            ctx.fillStyle = trailGrad;
            ctx.fillRect(rx + nw * 0.12, top - trailH, nw * 0.76, trailH + 6);
            ctx.restore();
          }
        }

        // 3b. Outer warm ambient glow
        ctx.save();
        ctx.shadowColor = pal.glow;
        ctx.shadowBlur = (isStriking ? 19 : 10) * (0.65 + force * 0.5);
        roundedRect(ctx, rx, top, nw, nh, radius);
        ctx.fillStyle = `rgb(${pal.base[0]},${pal.base[1]},${pal.base[2]})`;
        ctx.fill();
        ctx.restore();

        // 3c. Clipped procedural marbled glass texture + 3D bevel sheen
        ctx.save();
        roundedRect(ctx, rx, top, nw, nh, radius);
        ctx.clip();

        if (tex) {
          const uOff = (i * 29 + n.p * 17) % 80;
          const vOff = (i * 43 + (reduced ? 0 : Math.floor(now * 14))) % 80;
          const drawTileSize = compact ? 74 : 96;
          ctx.globalAlpha = 0.84 + force * 0.16;
          for (let ty = top - vOff; ty < bottom; ty += drawTileSize) {
            ctx.drawImage(tex, rx - uOff * 0.55, ty, drawTileSize, drawTileSize);
          }
          ctx.globalAlpha = 1;
        }

        // Cylindrical glass bevel shading
        const gloss = ctx.createLinearGradient(rx, top, rx + nw, top);
        gloss.addColorStop(0, 'rgba(255,255,255,0.34)');
        gloss.addColorStop(0.24, 'rgba(255,255,255,0.08)');
        gloss.addColorStop(0.76, 'rgba(0,0,0,0.05)');
        gloss.addColorStop(1, 'rgba(0,0,0,0.24)');
        ctx.fillStyle = gloss;
        ctx.fillRect(rx, top, nw, nh);

        // Incandescent leading tip at strike edge
        const tipH = Math.min(nh, compact ? 14 : 24);
        const tipGrad = ctx.createLinearGradient(0, bottom - tipH, 0, bottom);
        tipGrad.addColorStop(0, 'rgba(255,255,255,0)');
        tipGrad.addColorStop(1, isStriking ? 'rgba(255,252,244,0.62)' : 'rgba(255,248,236,0.3)');
        ctx.fillStyle = tipGrad;
        ctx.fillRect(rx, bottom - tipH, nw, tipH);
        ctx.restore();

        // 3d. Crisp luminous capsule rim
        ctx.save();
        roundedRect(ctx, rx + 0.5, top + 0.5, Math.max(1, nw - 1), Math.max(1, nh - 1), Math.max(1, radius - 0.5));
        ctx.strokeStyle = pal.rim;
        ctx.lineWidth = isStriking ? 1.35 : 0.9;
        ctx.globalAlpha = isStriking ? 0.96 : 0.58 + force * 0.36;
        ctx.stroke();
        ctx.restore();
      }

      if (age < 0) continue;

      const fade = age <= hold ? 1 : Math.max(0, 1 - (age - hold) / RELEASE_SEC);
      if (age > hold && fade > 0) hasReleasingKey = true;
      const strength = (0.22 + force * 0.78) * fade;
      const prev = pressed.get(n.p);
      if (!prev || strength >= prev.strength) {
        pressed.set(n.p, { strength, pal });
      }

      if (!reduced && advancing && age < 0.12 && !fx.triggered.has(i)) {
        fx.triggered.add(i);
        spawnEmbers(fx, cx, railY, force, pal, compact);
      }
    }
  }

  // =========================================================================
  // 4. Luminous Candlelight Strike Horizon & Volumetric Plumes
  // =========================================================================
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const baseGlowH = compact ? 16 : 26;
  const horizonGrad = ctx.createLinearGradient(0, railY - baseGlowH, 0, railY);
  horizonGrad.addColorStop(0, 'transparent');
  horizonGrad.addColorStop(1, 'rgba(218, 72, 42, 0.58)');
  ctx.globalAlpha = 0.44;
  ctx.fillStyle = horizonGrad;
  ctx.fillRect(cheekW, railY - baseGlowH, keyAreaW, baseGlowH);

  for (const [pitch, st] of pressed.entries()) {
    const k = allKeys[pitch - 21];
    if (!k) continue;
    const sharpShift = k.black ? SHARP_OFFSET[k.pitch % 12] * SHARP_WIDTH : 0;
    const x = cheekW + (k.center - left + sharpShift) * keyW;
    const plumeR = Math.max(12, keyW * (compact ? 2.6 : 3.6) * (0.78 + st.strength * 0.55));
    const [vr, vg, vb] = st.pal.vein;
    const [mr, mg, mb] = st.pal.mid;

    const rad = ctx.createRadialGradient(x, railY, 1, x, railY, plumeR);
    rad.addColorStop(0, `rgba(${vr},${vg},${vb},${Math.min(0.96, 0.75 * st.strength).toFixed(3)})`);
    rad.addColorStop(0.32, `rgba(${mr},${mg},${mb},${Math.min(0.78, 0.44 * st.strength).toFixed(3)})`);
    rad.addColorStop(1, 'transparent');
    ctx.globalAlpha = reduced ? 0.55 : 0.94;
    ctx.fillStyle = rad;
    ctx.fillRect(x - plumeR, railY - plumeR, plumeR * 2, plumeR);

    if (!reduced) {
      const plumeH = (compact ? 44 : 84) * (0.68 + st.strength * 0.62);
      const col = ctx.createLinearGradient(x, railY - plumeH, x, railY);
      col.addColorStop(0, 'transparent');
      col.addColorStop(0.68, `rgba(${mr},${mg},${mb},${(0.15 * st.strength).toFixed(3)})`);
      col.addColorStop(1, `rgba(${vr},${vg},${vb},${(0.48 * st.strength).toFixed(3)})`);
      ctx.globalAlpha = 0.84;
      ctx.fillStyle = col;
      ctx.fillRect(x - keyW * 0.7, railY - plumeH, keyW * 1.4, plumeH);
    }
  }

  // Crisp incandescent horizon thread along the crimson felt lip
  ctx.globalAlpha = 0.76;
  ctx.fillStyle = 'rgba(255, 234, 202, 0.95)';
  ctx.fillRect(cheekW, railY - 1.5, keyAreaW, 1.5);
  ctx.restore();

  // =========================================================================
  // 5. Physics-Driven Rising Ember Sparks
  // =========================================================================
  if (reduced) {
    fx.particles.length = 0;
  } else if (fx.particles.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const pt = fx.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        fx.particles.splice(i, 1);
        continue;
      }
      const progress = pt.life / pt.maxLife;
      pt.vx *= Math.pow(0.24, dt);
      pt.vy *= Math.pow(0.5, dt);
      pt.vy -= 18 * dt;
      pt.x += (pt.vx + Math.sin(pt.life * 6.5 + pt.twinkle) * pt.wobble * 0.38) * dt;
      pt.y += pt.vy * dt;

      const alpha = (1 - progress) * (1 - progress) * (0.6 + 0.4 * Math.sin(pt.life * 20 + pt.twinkle));
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (1 - progress * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore(); // end stage clip

  // =========================================================================
  // 6. Seamless Integrated Opuslin Walnut-Cased 3D Keyboard
  // =========================================================================
  drawWalnutKeyboard(ctx, w, h, railY, kbH, cheekW, sillH, feltH, keyAreaW, keyW, left, keys, pressed, compact);

  return fx.particles.length > 0 || hasReleasingKey;
}
