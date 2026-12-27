import type { pianoKeys } from '../pianoKeys';

export type KeyPaintState = 'left' | 'right' | 'left-muted' | 'right-muted' | 'manual';
export type KeyboardKey = (typeof pianoKeys)[number];

export const SHARP_WIDTH = 0.6;
export const SHARP_OFFSET = [0, -1 / 6, 0, 1 / 6, 0, 0, -1 / 4, 0, 0, 0, 1 / 4, 0];

type PaletteGrad = [CanvasGradient, CanvasGradient, CanvasGradient, CanvasGradient];

export interface KeyGeom {
  pitch: number;
  black: boolean;
  x: number;
  w: number;
  label: string;
}

export interface KeyboardSurface {
  w: number;
  h: number;
  dpr: number;
  feltH: number;
  ivoryFront: number;
  ebonyFront: number;
  blackH: number;
  dotR: number;
  fontSize: number;
  base: HTMLCanvasElement;
  geoms: KeyGeom[];
  byPitch: Map<number, KeyGeom>;
  pal: Record<KeyPaintState, PaletteGrad>;
  bkBody: CanvasGradient;
  bkTop: CanvasGradient;
  felt: CanvasGradient;
  shadow: CanvasGradient;
}

const COLORS: Record<KeyPaintState, readonly [string, string, string, string, string]> = {
  left: ['#8c480d', '#ab5d14', '#cf7d2b', '#7d410b', '#562a06'],
  right: ['#912b11', '#b83b1b', '#dc5d39', '#85260e', '#5c1707'],
  'left-muted': ['#c5a17d', '#d2b292', '#dfc4a8', '#b08b66', '#8d6c4c'],
  'right-muted': ['#c69184', '#d4a397', '#e2b9af', '#b07b6e', '#8b5c51'],
  manual: ['#115652', '#176e69', '#28918b', '#10504c', '#093431'],
};

function isMutedState(st?: KeyPaintState): boolean {
  return st === 'left-muted' || st === 'right-muted';
}

function mkGrad(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y0: number,
  y1: number,
  stops: readonly [number, string][],
) {
  const g = ctx.createLinearGradient(0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function drawBlack(ctx: CanvasRenderingContext2D, g: KeyGeom, s: KeyboardSurface, st?: KeyPaintState) {
  const { feltH, ebonyFront, blackH, dotR } = s;
  const inset = Math.max(0.8, g.w * 0.08);
  const topW = Math.max(1.2, g.w - inset * 2);
  const topH = Math.max(4, blackH - ebonyFront + (st ? Math.min(2.2, ebonyFront * 0.32) : 0));
  ctx.fillStyle = 'rgba(22,12,6,.34)';
  ctx.fillRect(g.x + 1, feltH + 1, g.w + 1, blackH + 1.5);
  ctx.fillStyle = st ? s.pal[st][2] : s.bkBody;
  ctx.fillRect(g.x, feltH, g.w, blackH);
  ctx.fillStyle = st ? s.pal[st][3] : s.bkTop;
  ctx.fillRect(g.x + inset, feltH, topW, topH);
  ctx.fillStyle = st ? 'rgba(252,230,189,.48)' : 'rgba(229,222,206,.36)';
  ctx.fillRect(g.x + inset, feltH + topH - 1, topW, 1);
  if (st) {
    ctx.fillStyle = isMutedState(st) ? 'rgba(255,248,229,.52)' : '#fff8e5';
    ctx.beginPath();
    ctx.arc(g.x + g.w * 0.5, feltH + topH - Math.max(4, dotR + 2), dotR, 0, 6.2832);
    ctx.fill();
  }
}

function drawWhite(ctx: CanvasRenderingContext2D, g: KeyGeom, s: KeyboardSurface, st: KeyPaintState) {
  const { h, feltH, ivoryFront, dotR, fontSize } = s;
  const wh = Math.max(8, h - feltH);
  const fh = Math.max(4, wh - ivoryFront * 0.65);
  const kw = Math.max(1, g.w - 0.8);
  const p = s.pal[st];
  ctx.fillStyle = p[1];
  ctx.fillRect(g.x, feltH + fh, kw, wh - fh);
  ctx.fillStyle = p[0];
  ctx.fillRect(g.x, feltH, kw, fh);
  ctx.fillStyle = 'rgba(42,14,5,.28)';
  ctx.fillRect(g.x, feltH, 1, wh);
  ctx.fillRect(g.x + kw - 0.8, feltH, 0.8, wh);
  const muted = isMutedState(st);
  if (g.label) {
    ctx.fillStyle = muted ? 'rgba(66,44,30,.72)' : '#fffdf5';
    ctx.font = `500 ${fontSize}px system-ui,-apple-system,sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(g.label, g.x + kw * 0.5, feltH + fh - 3);
  } else {
    ctx.fillStyle = muted ? 'rgba(255,248,229,.55)' : '#fff8e5';
    ctx.beginPath();
    ctx.arc(g.x + kw * 0.5, feltH + fh - Math.max(4.5, dotR + 2.5), dotR, 0, 6.2832);
    ctx.fill();
  }
}

function drawRail(ctx: CanvasRenderingContext2D, x0: number, w: number, s: KeyboardSurface) {
  ctx.fillStyle = s.felt;
  ctx.fillRect(x0, 0, w, s.feltH);
  ctx.fillStyle = s.shadow;
  ctx.fillRect(x0, s.feltH, w, 12);
}

export function createKeyboardSurface(
  w: number,
  h: number,
  dpr: number,
  left: number,
  right: number,
  keys: readonly KeyboardKey[],
  labelOf: (pitch: number) => string,
): KeyboardSurface | null {
  if (typeof document === 'undefined' || w <= 0 || h <= 0) return null;
  const base = document.createElement('canvas');
  base.width = Math.max(1, Math.round(w * dpr));
  base.height = Math.max(1, Math.round(h * dpr));
  const ctx = base.getContext('2d', { alpha: false });
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const compact = w < 520;
  const feltH = compact ? 2 : 3;
  const ivoryFront = Math.max(2.5, Math.min(8, w * 0.0082));
  const ebonyFront = Math.max(4, Math.min(10, w * 0.01));
  const wh = Math.max(8, h - feltH);
  const fh = Math.max(4, wh - ivoryFront);
  const blackH = Math.max(6, wh * (compact ? 0.6 : 0.64));
  const blackTopH = Math.max(4, blackH - ebonyFront);
  const dotR = compact ? 1.5 : 2;
  const fontSize = Math.max(6, Math.min(10, Math.round(w * 0.0115)));
  const whiteW = w / Math.max(1, right - left);

  const geoms: KeyGeom[] = [];
  const byPitch = new Map<number, KeyGeom>();
  for (const k of keys) {
    const g: KeyGeom = {
      pitch: k.pitch,
      black: k.black,
      x: (k.center - left - (k.black ? SHARP_WIDTH * (0.5 - SHARP_OFFSET[k.pitch % 12]) : 0.5)) * whiteW,
      w: (k.black ? SHARP_WIDTH : 1) * whiteW,
      label: !k.black && k.pitch % 12 === 0 && k.pitch < 108 ? labelOf(k.pitch) : '',
    };
    geoms.push(g);
    byPitch.set(k.pitch, g);
  }

  const wFace = mkGrad(ctx, 0, feltH, feltH + fh, [
    [0, '#d7cbba'], [0.36, '#faf7ed'], [0.78, '#fffdf4'], [0.95, '#fffefb'], [1, '#efe7d8'],
  ]);
  const wLip = mkGrad(ctx, 0, feltH + fh, h, [[0, '#cfc5b4'], [0.55, '#c6baa7'], [1, '#a99980']]);
  const bkBody = mkGrad(ctx, 0, feltH, feltH + blackH, [[0, '#1c1815'], [0.84, '#0c0a09'], [1, '#1e1915']]);
  const bkTop = mkGrad(ctx, 0, feltH, feltH + blackTopH, [
    [0, '#363330'], [0.3, '#1e1f20'], [0.85, '#191a1b'], [1, '#2f2d2a'],
  ]);
  const felt = mkGrad(ctx, w, 0, 0, [[0, '#8c1d17'], [0.22, '#cc382a'], [0.62, '#b0291e'], [1, '#9b2519']]);
  const shadow = mkGrad(ctx, 0, feltH, feltH + 12, [
    [0, 'rgba(24,11,6,.52)'], [0.45, 'rgba(36,14,5,.16)'], [1, 'rgba(36,14,5,0)'],
  ]);

  const pal = {} as Record<KeyPaintState, PaletteGrad>;
  for (const key of ['left', 'right', 'left-muted', 'right-muted', 'manual'] as const) {
    const [top, mid, bot, lipT, lipB] = COLORS[key];
    pal[key] = [
      mkGrad(ctx, 0, feltH, feltH + fh, [[0, top], [0.42, mid], [0.92, bot], [1, mid]]),
      mkGrad(ctx, 0, feltH + fh, h, [[0, lipT], [1, lipB]]),
      mkGrad(ctx, 0, feltH, feltH + blackH, [[0, lipB], [0.82, lipT], [1, '#100805']]),
      mkGrad(ctx, 0, feltH, feltH + blackTopH, [[0, top], [0.45, mid], [1, bot]]),
    ];
  }

  const s: KeyboardSurface = {
    w, h, dpr, feltH, ivoryFront, ebonyFront, blackH, dotR, fontSize,
    base, geoms, byPitch, pal, bkBody, bkTop, felt, shadow,
  };

  ctx.fillStyle = '#18110c';
  ctx.fillRect(0, 0, w, h);
  ctx.font = `500 ${fontSize}px system-ui,-apple-system,sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const g of geoms) {
    if (g.black) continue;
    const kw = Math.max(1, g.w - 0.8);
    ctx.fillStyle = wLip;
    ctx.fillRect(g.x, feltH + fh, kw, wh - fh);
    ctx.fillStyle = wFace;
    ctx.fillRect(g.x, feltH, kw, fh);
    ctx.fillStyle = 'rgba(255,255,255,.82)';
    ctx.fillRect(g.x, feltH + fh - 1, kw, 1);
    ctx.fillStyle = '#524539';
    ctx.fillRect(g.x + kw, feltH, 0.85, wh);
    if (g.label) {
      ctx.fillStyle = '#584c40';
      ctx.fillText(g.label, g.x + kw * 0.5, feltH + fh - 3);
    }
  }
  for (const g of geoms) if (g.black) drawBlack(ctx, g, s);
  drawRail(ctx, 0, w, s);
  return s;
}

function paintStrip(
  ctx: CanvasRenderingContext2D,
  s: KeyboardSurface,
  rx0: number,
  rx1: number,
  active: ReadonlyMap<number, KeyPaintState>,
  clip: boolean,
) {
  const rw = rx1 - rx0;
  if (rw <= 0) return;
  const { dpr, h } = s;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (clip) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx0, 0, rw, h);
    ctx.clip();
  }
  const sx = Math.max(0, Math.floor(rx0 * dpr));
  const sw = Math.min(s.base.width - sx, Math.ceil(rw * dpr));
  if (sw > 0) ctx.drawImage(s.base, sx, 0, sw, s.base.height, sx / dpr, 0, sw / dpr, h);
  if (active.size > 0 || clip) {
    for (const [pitch, st] of active) {
      const g = s.byPitch.get(pitch);
      if (g && !g.black && g.x + g.w >= rx0 && g.x <= rx1) drawWhite(ctx, g, s, st);
    }
    for (const g of s.geoms) {
      if (!g.black || g.x + g.w + 2 < rx0 || g.x - 1 > rx1) continue;
      const st = active.get(g.pitch);
      if (clip || st || active.has(g.pitch - 1) || active.has(g.pitch + 1)) drawBlack(ctx, g, s, st);
    }
    drawRail(ctx, rx0, rw, s);
  }
  if (clip) ctx.restore();
}

export function paintKeyboardFull(
  ctx: CanvasRenderingContext2D,
  s: KeyboardSurface,
  active: ReadonlyMap<number, KeyPaintState>,
) {
  paintStrip(ctx, s, 0, s.w, active, false);
}

export function paintKeyboardDiff(
  ctx: CanvasRenderingContext2D,
  s: KeyboardSurface,
  changed: Iterable<number>,
  active: ReadonlyMap<number, KeyPaintState>,
) {
  let minX = Infinity, maxX = -Infinity;
  for (const pitch of changed) {
    const g = s.byPitch.get(pitch);
    if (!g) continue;
    let x0 = g.x - 1, x1 = g.x + g.w + 2.5;
    const prev = s.byPitch.get(pitch - 1);
    if (prev?.black) x0 = Math.min(x0, prev.x - 1);
    const next = s.byPitch.get(pitch + 1);
    if (next?.black) x1 = Math.max(x1, next.x + next.w + 2.5);
    if (x0 < minX) minX = x0;
    if (x1 > maxX) maxX = x1;
  }
  if (maxX > minX) paintStrip(ctx, s, Math.max(0, Math.floor(minX)), Math.min(s.w, Math.ceil(maxX)), active, true);
}
