import { Midi } from '@tonejs/midi';
import { describe, expect, it, vi } from 'vitest';
import {
  drawRoll,
  hasActiveRollFx,
  prepareRoll,
  resetRollFx,
  rollMetrics,
  seekTimeForY,
} from '@/components/pianoRollScene';
import type { SimpleNote } from '@/engine/arpeggio';

function createMockCtx() {
  const grad = { addColorStop: vi.fn() };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'start' as CanvasTextAlign,
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    arcTo: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 6 })),
    drawImage: vi.fn(),
    createPattern: vi.fn(() => null),
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn(() => grad),
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

describe('pianoRollScene (Concert Lacquer & Ember)', () => {
  it('assigns left/right hands, filters percussion, clamps keyDuration, and frames both full 88-key and adaptive fit ranges', () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    midi.header.timeSignatures.push({ ticks: 0, timeSignature: [3, 4] });
    const rh = midi.addTrack();
    const lh = midi.addTrack();
    rh.addNote({ midi: 76, ticks: 0, durationTicks: 480, velocity: 0.85 });
    lh.addNote({ midi: 48, ticks: 0, durationTicks: 960, velocity: 0.65 });

    const notes: SimpleNote[] = [
      { p: 76, s: 0, d: 2.0, keyDuration: 0.5, v: 105, scoreTime: 0 },
      { p: 48, s: 0, d: 1.0, v: 75, scoreTime: 0 },
      { p: 36, s: 0.25, d: 0.2, v: 90, ch: 9 }, // GM percussion excluded
      { p: 108, s: 1.0, d: 0.4, v: 96, scoreTime: 1.0 }, // High C8 extends right edge
    ];

    const scene = prepareRoll(midi, notes);
    expect(scene.bars).toHaveLength(3);
    expect(scene.beatsPerBar).toBe(3);
    expect(scene.bars[0].hand).toBe('right');
    expect(scene.bars[0].hold).toBe(0.5);
    expect(scene.bars[1].hand).toBe('left');
    expect(scene.left).toBe(0);
    expect(scene.right).toBe(52);
    expect(scene.whiteCount).toBe(52);
    expect(scene.keys).toHaveLength(88);
    expect(scene.keys[0].pitch).toBe(21);
    expect(scene.keys[87].pitch).toBe(108);
    expect(scene.fit.left).toBe(11);
    expect(scene.fit.right).toBe(52);
    expect(scene.fit.whiteCount).toBe(41);
    expect(scene.beat(0.5)).toBeGreaterThan(scene.beat(0));
    expect(scene.timeAtBeat(scene.beat(0.75))).toBeCloseTo(0.75, 2);
  });

  it('keeps a 30-white-key adaptive four-octave core for mid-range pieces and maps pointer Y to seek seconds', () => {
    const midi = new Midi();
    midi.header.setTempo(120); // 2 beats/sec
    const tr = midi.addTrack();
    tr.addNote({ midi: 60, ticks: 0, durationTicks: 1920, velocity: 0.8 });
    const notes: SimpleNote[] = [
      { p: 48, s: 0, d: 1.0, v: 80, scoreTime: 0 },
      { p: 72, s: 1.0, d: 3.0, v: 90, scoreTime: 1.0 },
    ];
    const scene = prepareRoll(midi, notes);
    expect(scene.fit.left).toBe(11);
    expect(scene.fit.right).toBe(41);
    expect(scene.fit.whiteCount).toBe(30);

    const { railY } = rollMetrics(358, 260);
    const atRail = seekTimeForY(scene, 1.0, railY, 358, 260);
    expect(atRail.time).toBeCloseTo(1.0, 2);

    const aboveRail = seekTimeForY(scene, 1.0, railY * 0.5, 358, 260);
    expect(aboveRail.time).toBeGreaterThan(1.0);
    expect(aboveRail.time).toBeLessThanOrEqual(scene.duration);

    const belowRail = seekTimeForY(scene, 2.0, railY + 40, 358, 260);
    expect(belowRail.time).toBeLessThan(2.0);
    expect(belowRail.time).toBeGreaterThanOrEqual(0);
  });

  it('draws octave markers on compact mobile canvases in Fit mode when keyW >= 9.5 and renders seek preview hairline', () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    const tr = midi.addTrack();
    tr.addNote({ midi: 60, ticks: 0, durationTicks: 480, velocity: 0.8 });
    const notes: SimpleNote[] = [{ p: 60, s: 0.2, d: 0.5, v: 90, scoreTime: 0.2 }];
    const scene = prepareRoll(midi, notes);

    // 358px canvas with 6px cheeks => 346px / 30 white keys = 11.53px >= 9.5px
    const fitCtx = createMockCtx();
    drawRoll(fitCtx, 358, 260, scene, 0, true, {
      rangeMode: 'fit',
      seekPreviewY: 120,
      seekPreviewLabel: '00:05',
    });
    const drawnTexts = (fitCtx.fillText as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => String(call[0]),
    );
    expect(drawnTexts).toContain('C4');
    expect(drawnTexts).toContain('00:05');

    // Same 358px canvas in 88-key mode => 346px / 52 = 6.65px < 9.5px (no octave labels)
    const fullCtx = createMockCtx();
    drawRoll(fullCtx, 358, 260, scene, 0, true, { rangeMode: 'full' });
    const fullTexts = (fullCtx.fillText as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => String(call[0]),
    );
    expect(fullTexts).not.toContain('C4');
  });

  it('decays active release glows cleanly over 0.22s when playback is paused at a stationary timestamp', () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    const tr = midi.addTrack();
    tr.addNote({ midi: 60, ticks: 0, durationTicks: 480, velocity: 0.9 });
    const notes: SimpleNote[] = [{ p: 60, s: 0.5, d: 0.5, v: 110, scoreTime: 0.5 }];
    const scene = prepareRoll(midi, notes);
    const ctx = createMockCtx();

    let perfMs = 1000;
    const perfSpy = vi.spyOn(performance, 'now').mockImplementation(() => perfMs);
    try {
      // Note ends at 1.0s; pause at 1.05s (in release tail, reduced=true so only release glow is active)
      expect(drawRoll(ctx, 840, 380, scene, 1.05, true)).toBe(true);
      // Advance 6 frames of 40ms (0.24s > 0.22s RELEASE_SEC) with stationary audio clock
      let active = true;
      for (let i = 0; i < 6; i++) {
        perfMs += 40;
        active = drawRoll(ctx, 840, 380, scene, 1.05, true);
      }
      expect(active).toBe(false);
    } finally {
      perfSpy.mockRestore();
    }
  });

  it('draws empty and active scenes cleanly, spawns embers on attacks, respects reduced motion, and clears on reset/seek', () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    const tr = midi.addTrack();
    tr.addNote({ midi: 64, ticks: 0, durationTicks: 480, velocity: 0.9 });
    tr.addNote({ midi: 48, ticks: 0, durationTicks: 480, velocity: 0.7 });
    const notes: SimpleNote[] = [
      { p: 64, s: 0.5, d: 0.5, v: 112, scoreTime: 0.5 },
      { p: 48, s: 0.5, d: 0.5, v: 82, scoreTime: 0.5 },
    ];
    const scene = prepareRoll(midi, notes);
    const ctx = createMockCtx();

    // Empty scene draws fallback ebony lacquer + walnut keyboard safely
    expect(drawRoll(ctx, 840, 380, undefined, 0, false)).toBe(false);

    // Attack frame spawns ember sparks
    drawRoll(ctx, 840, 380, scene, 0.45, false);
    const activeAfterHit = drawRoll(ctx, 840, 380, scene, 0.52, false);
    expect(activeAfterHit).toBe(true);
    expect(hasActiveRollFx(ctx)).toBe(true);

    // Seeking far clears stale particles
    drawRoll(ctx, 840, 380, scene, 5.0, false);
    expect(hasActiveRollFx(ctx)).toBe(false);

    // Reduced motion suppresses ember particle bursts
    drawRoll(ctx, 840, 380, scene, 0.48, true);
    expect(drawRoll(ctx, 840, 380, scene, 0.52, true)).toBe(false);
    expect(hasActiveRollFx(ctx)).toBe(false);

    // Explicit reset clears any lingering fx
    drawRoll(ctx, 360, 260, scene, 0.48, false);
    drawRoll(ctx, 360, 260, scene, 0.52, false);
    expect(hasActiveRollFx(ctx)).toBe(true);
    resetRollFx(ctx);
    expect(hasActiveRollFx(ctx)).toBe(false);
  });
});
