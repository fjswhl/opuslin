import { act, fireEvent, render, screen } from '@testing-library/react';
import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SimpleNote } from '@/engine/arpeggio';
import * as sceneMod from '@/components/pianoRollScene';
import { PianoRollCanvas } from '@/components/PianoRollCanvas';

function makeFixture() {
  const midi = new Midi();
  midi.header.setTempo(120);
  const tr = midi.addTrack();
  tr.addNote({ midi: 60, ticks: 0, durationTicks: 1920, velocity: 0.85 });
  const notes: SimpleNote[] = [
    { p: 48, s: 0, d: 1.0, v: 80, scoreTime: 0 },
    { p: 60, s: 1.0, d: 1.0, v: 95, scoreTime: 1.0 },
    { p: 72, s: 2.0, d: 2.0, v: 100, scoreTime: 2.0 },
  ];
  return { midi, notes };
}

function createMockCanvasContext() {
  const grad = { addColorStop: vi.fn() };
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'start' as CanvasTextAlign,
    setTransform: vi.fn(),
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
  } as unknown as CanvasRenderingContext2D;
}

describe('PianoRollCanvas', () => {
  let resizeCbs: ResizeObserverCallback[] = [];
  let disconnectSpy: ReturnType<typeof vi.fn<() => void>>;
  let originalRO: typeof ResizeObserver;
  let originalGetContext: typeof HTMLCanvasElement.prototype.getContext;
  let mockCtx: CanvasRenderingContext2D;

  beforeEach(() => {
    resizeCbs = [];
    disconnectSpy = vi.fn();
    originalRO = globalThis.ResizeObserver;
    originalGetContext = HTMLCanvasElement.prototype.getContext;
    mockCtx = createMockCanvasContext();

    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        resizeCbs.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {
        disconnectSpy();
      }
    }
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    HTMLCanvasElement.prototype.getContext = vi.fn(() => mockCtx) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalRO;
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    vi.restoreAllMocks();
  });

  it('preserves ResizeObserver, scene, and active FX across play/pause transitions', () => {
    const { midi, notes } = makeFixture();
    const prepareSpy = vi.spyOn(sceneMod, 'prepareRoll');
    const resetFxSpy = vi.spyOn(sceneMod, 'resetRollFx');

    const { rerender } = render(
      <PianoRollCanvas midi={midi} notes={notes} clock={() => 0.5} playing={true} showCues={false} />,
    );

    expect(prepareSpy).toHaveBeenCalledTimes(1);
    expect(resetFxSpy).toHaveBeenCalledTimes(1);
    expect(disconnectSpy).not.toHaveBeenCalled();

    // Pause playback
    rerender(
      <PianoRollCanvas midi={midi} notes={notes} clock={() => 0.5} playing={false} showCues={false} />,
    );
    // Resume playback
    rerender(
      <PianoRollCanvas midi={midi} notes={notes} clock={() => 0.5} playing={true} showCues={false} />,
    );

    expect(disconnectSpy).not.toHaveBeenCalled();
    expect(prepareSpy).toHaveBeenCalledTimes(1);
    expect(resetFxSpy).toHaveBeenCalledTimes(1);
  });

  it('defaults narrow canvases to Fit mode, wide canvases to 88-key mode, and toggles cleanly in the footer', () => {
    const { midi, notes } = makeFixture();
    const { container } = render(
      <PianoRollCanvas midi={midi} notes={notes} clock={() => 0} playing={false} showCues={false} />,
    );
    const canvas = container.querySelector('#pianoCanvas') as HTMLCanvasElement;
    const fitBtn = screen.getByRole('button', { name: '自适应' });
    const fullBtn = screen.getByRole('button', { name: '88 键' });

    // Simulate narrow mobile canvas (358x260)
    act(() => {
      for (const cb of resizeCbs) {
        cb([{ contentRect: { width: 358, height: 260 } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    });
    expect(canvas).toHaveAttribute('data-range', 'fit');
    expect(fitBtn).toHaveAttribute('aria-pressed', 'true');
    expect(fullBtn).toHaveAttribute('aria-pressed', 'false');

    // Switch to wide desktop canvas (840x380) without user override -> defaults to 88-key
    act(() => {
      for (const cb of resizeCbs) {
        cb([{ contentRect: { width: 840, height: 380 } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    });
    expect(canvas).toHaveAttribute('data-range', 'full');
    expect(fullBtn).toHaveAttribute('aria-pressed', 'true');

    // Explicit click overrides to Fit without disconnecting ResizeObserver
    fireEvent.click(fitBtn);
    expect(canvas).toHaveAttribute('data-range', 'fit');
    expect(fitBtn).toHaveAttribute('aria-pressed', 'true');
    expect(disconnectSpy).not.toHaveBeenCalled();
  });

  it('seeks via pointer click/drag and ArrowLeft/ArrowRight keys and exposes updated backlit-glass aria-label', () => {
    const { midi, notes } = makeFixture();
    const onSeek = vi.fn();
    let currentTime = 1.0;

    const { container } = render(
      <PianoRollCanvas
        midi={midi}
        notes={notes}
        clock={() => currentTime}
        playing={false}
        onSeek={onSeek}
        showCues={false}
      />,
    );

    const canvas = container.querySelector('#pianoCanvas') as HTMLCanvasElement;
    expect(canvas.getAttribute('aria-label')).toContain('光泽越亮');
    expect(canvas.getAttribute('aria-label')).not.toContain('音符越宽');
    expect(canvas).toHaveAttribute('tabindex', '0');

    canvas.getBoundingClientRect = () =>
      ({
        top: 0,
        left: 0,
        right: 358,
        bottom: 260,
        width: 358,
        height: 260,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;

    act(() => {
      for (const cb of resizeCbs) {
        cb([{ contentRect: { width: 358, height: 260 } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    });

    // Pointer click/drag inside falling note stage seeks forward
    fireEvent.pointerDown(canvas, { button: 0, pointerId: 1, clientY: 100, pointerType: 'mouse' });
    fireEvent.pointerMove(canvas, { button: 0, pointerId: 1, clientY: 80, pointerType: 'mouse' });
    fireEvent.pointerUp(canvas, { button: 0, pointerId: 1, clientY: 80, pointerType: 'mouse' });
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek.mock.calls[0][0]).toBeGreaterThan(1.0);

    // Keyboard ArrowRight seeks forward by 1 beat (0.5s at 120 BPM)
    onSeek.mockClear();
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek.mock.calls[0][0]).toBeCloseTo(1.5, 1);

    // Keyboard ArrowLeft seeks backward by 1 beat
    onSeek.mockClear();
    fireEvent.keyDown(canvas, { key: 'ArrowLeft' });
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek.mock.calls[0][0]).toBeCloseTo(0.5, 1);

    // Keyboard Home seeks to 0
    onSeek.mockClear();
    fireEvent.keyDown(canvas, { key: 'Home' });
    expect(onSeek).toHaveBeenCalledWith(0);
  });
});
