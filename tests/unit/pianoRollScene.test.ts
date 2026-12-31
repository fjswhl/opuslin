import { Midi } from '@tonejs/midi';
import { describe, expect, it, vi } from 'vitest';
import { drawRoll, hasActiveRollFx, prepareRoll, resetRollFx } from '@/components/pianoRollScene';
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
    drawImage: vi.fn(),
    createPattern: vi.fn(() => null),
    createLinearGradient: vi.fn(() => grad),
    createRadialGradient: vi.fn(() => grad),
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

describe('pianoRollScene (Concert Lacquer & Ember)', () => {
  it('assigns left/right hands, filters percussion, clamps keyDuration, and always frames the full 88-key keyboard', () => {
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
    expect(scene.beat(0.5)).toBeGreaterThan(scene.beat(0));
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

  it('renders live MIDI user presses, pulsing waiting targets, and wrong notes without breaking reduced motion', () => {
    const midi = new Midi();
    midi.header.setTempo(120);
    const tr = midi.addTrack();
    tr.addNote({ midi: 67, ticks: 0, durationTicks: 480, velocity: 0.9 });
    const notes: SimpleNote[] = [
      { p: 67, s: 1.0, d: 0.5, v: 100, scoreTime: 1.0 },
      { p: 61, s: 1.0, d: 0.5, v: 90, scoreTime: 1.0 },
    ];
    const scene = prepareRoll(midi, notes);
    const ctx = createMockCtx();

    // Waiting targets trigger gentle pulse animation (returns true when not reduced)
    const pulsing = drawRoll(ctx, 840, 380, scene, 1.0, false, {
      userPressed: new Map([[60, 100], [66, 90]]),
      waitingTargets: new Map([[67, 'right'], [61, 'left']]),
      wrongPressed: new Set([66]),
      handFilter: 'right',
      pulseMs: 420,
    });
    expect(pulsing).toBe(true);
    expect((ctx.stroke as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(0);

    // Under reduced motion, waiting pulse does not keep rAF looping unnecessarily
    const reducedResult = drawRoll(ctx, 840, 380, scene, 1.0, true, {
      userPressed: new Map([[60, 100]]),
      waitingTargets: new Map([[67, 'right']]),
      pulseMs: 420,
    });
    expect(reducedResult).toBe(false);
  });
});
