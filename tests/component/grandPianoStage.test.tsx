import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expectNoA11yViolations } from '../helpers/a11y';

const rendererState = vi.hoisted(() => ({
  shouldThrow: false,
  lastCameraPos: null as { x: number; y: number; z: number } | null,
  renderCount: 0,
  rafCallbacks: [] as Array<(now: number) => void>,
}));

const soundState = vi.hoisted(() => ({
  stopFns: [] as Array<ReturnType<typeof vi.fn>>,
  strikeSound: vi.fn((_pitch: number, _delay?: number) => {
    const stop = vi.fn();
    soundState.stopFns.push(stop);
    return stop;
  }),
}));

vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>();

  class MockWebGLRenderer {
    shadowMap = { enabled: false, type: actual.PCFShadowMap, autoUpdate: true, needsUpdate: false };
    outputColorSpace = actual.SRGBColorSpace;
    toneMapping = actual.ACESFilmicToneMapping;
    toneMappingExposure = 1;

    constructor() {
      if (rendererState.shouldThrow) {
        throw new Error('WebGL context unavailable');
      }
    }

    setPixelRatio = vi.fn();
    setSize = vi.fn();
    render = vi.fn((_scene: THREE.Scene, camera: THREE.Camera) => {
      rendererState.renderCount += 1;
      rendererState.lastCameraPos = {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      };
    });
    dispose = vi.fn();
  }

  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
  };
});

vi.mock('@/components/grandPiano/textures', () => ({
  createContactShadowTexture: () => new THREE.DataTexture(new Uint8Array(4), 1, 1),
  createConcertSalonEnvironment: () => new THREE.DataTexture(new Uint8Array(4), 1, 1),
}));

vi.mock('@/components/grandPiano/steinwayGlbModel', () => ({
  STAGE_LAYER_LID_REFLECTION: 1,
  STAGE_LAYER_FALLBOARD_REFLECTION: 2,
  loadSteinwayGlbModel: vi.fn(async () => ({
    root: new THREE.Group(),
    keyHitTargets: [],
    stringHitTargets: [],
    update: vi.fn(),
    dispose: vi.fn(),
  })),
}));

vi.mock('@/engine/keyboardSound', () => ({
  createKeyboardSound: () => soundState.strikeSound,
}));

import { GrandPianoStage } from '@/components/GrandPianoStage';

function flushFrames(count = 1, stepMs = 16) {
  let now = 1000;
  for (let i = 0; i < count; i++) {
    now += stepMs;
    const batch = rendererState.rafCallbacks.splice(0, rendererState.rafCallbacks.length);
    for (const cb of batch) cb(now);
  }
}

describe('GrandPianoStage keyboard and single-pointer accessibility', () => {
  const originalMatchMedia = window.matchMedia;
  const originalRaf = window.requestAnimationFrame;
  const originalCancelRaf = window.cancelAnimationFrame;

  beforeEach(() => {
    rendererState.shouldThrow = false;
    rendererState.lastCameraPos = null;
    rendererState.renderCount = 0;
    rendererState.rafCallbacks = [];
    soundState.stopFns = [];
    soundState.strikeSound.mockClear();

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    window.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      rendererState.rafCallbacks.push(cb);
      return rendererState.rafCallbacks.length;
    });
    window.cancelAnimationFrame = vi.fn();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    window.requestAnimationFrame = originalRaf;
    window.cancelAnimationFrame = originalCancelRaf;
  });

  it('exposes a focusable named region with sr-only instructions, keyshortcuts, and passes axe-core', async () => {
    const { container } = render(<GrandPianoStage notes={[]} playing={false} />);

    const stage = screen.getByRole('region', { name: '3D 施坦威三角钢琴演奏视图' });
    expect(stage).toHaveClass('grand-canvas-wrap');
    expect(stage).toHaveAttribute('tabindex', '0');
    expect(stage).not.toHaveAttribute('role', 'application');
    expect(stage).toHaveAttribute(
      'aria-keyshortcuts',
      'ArrowLeft ArrowRight ArrowUp ArrowDown + - 0 Home 1 2 3 Enter Space',
    );

    const describedById = stage.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();
    const helpText = container.querySelector(`#${CSS.escape(describedById!)}`);
    expect(helpText).not.toBeNull();
    expect(helpText).toHaveClass('sr-only');
    expect(helpText?.textContent).toContain('方向键');
    expect(helpText?.textContent).toContain('平面键盘');

    await waitFor(() => {
      expect(stage).toHaveAttribute('data-ready', 'true');
    });

    await expectNoA11yViolations(container);
  });

  it('provides single-pointer Button controls in named groups for orbit, zoom, and reset', () => {
    render(<GrandPianoStage notes={[]} playing={false} />);
    flushFrames(10);
    const initialPos = { ...rendererState.lastCameraPos! };

    const orbitGroup = screen.getByRole('group', { name: '旋转视角' });
    const zoomGroup = screen.getByRole('group', { name: '缩放视角' });
    expect(orbitGroup.querySelectorAll('button[data-slot="button"]')).toHaveLength(4);
    expect(zoomGroup.querySelectorAll('button[data-slot="button"]')).toHaveLength(2);

    const resetBtn = screen.getByRole('button', { name: '重置视角' });
    expect(resetBtn).toHaveAttribute('data-slot', 'button');
    expect(resetBtn).toHaveAttribute('data-variant', 'ghost');
    expect(resetBtn).toHaveAttribute('data-size', 'icon-sm');

    // Orbit right moves camera X positively
    fireEvent.click(screen.getByRole('button', { name: '向右旋转视角' }));
    flushFrames(20);
    expect(rendererState.lastCameraPos!.x).toBeGreaterThan(initialPos.x + 0.05);

    // Zoom in reduces camera distance from target
    const beforeZoom = { ...rendererState.lastCameraPos! };
    fireEvent.click(screen.getByRole('button', { name: '放大视角' }));
    flushFrames(20);
    expect(rendererState.lastCameraPos!.z).toBeLessThan(beforeZoom.z);

    // Reset restores initial pianist camera position
    fireEvent.click(resetBtn);
    flushFrames(60);
    expect(rendererState.lastCameraPos!.x).toBeCloseTo(initialPos.x, 2);
    expect(rendererState.lastCameraPos!.z).toBeCloseTo(initialPos.z, 2);
  });

  it('handles Arrow orbit, +/- zoom, 1-3 presets, 0/Home reset, and Enter/Space note audition without sticking', () => {
    render(<GrandPianoStage notes={[]} playing={false} />);
    flushFrames(10);
    const initialPos = { ...rendererState.lastCameraPos! };

    const stage = screen.getByRole('region', { name: '3D 施坦威三角钢琴演奏视图' });
    stage.focus();

    // ArrowLeft orbits negatively along X and prevents default scroll
    const leftEvent = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      stage.dispatchEvent(leftEvent);
    });
    expect(leftEvent.defaultPrevented).toBe(true);
    flushFrames(20);
    expect(rendererState.lastCameraPos!.x).toBeLessThan(initialPos.x - 0.05);

    // Number keys 2 / 3 / 1 switch camera presets
    fireEvent.keyDown(stage, { key: '2' });
    expect(screen.getByRole('button', { name: '全景' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(stage, { key: '3' });
    expect(screen.getByRole('button', { name: '琴弦' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(stage, { key: '1' });
    expect(screen.getByRole('button', { name: '琴手' })).toHaveAttribute('aria-pressed', 'true');

    // Zoom out (+) and (-) then reset with Home
    fireEvent.keyDown(stage, { key: '-' });
    flushFrames(20);
    expect(rendererState.lastCameraPos!.z).toBeGreaterThan(initialPos.z + 0.05);
    fireEvent.keyDown(stage, { key: 'Home' });
    flushFrames(60);
    expect(rendererState.lastCameraPos!.z).toBeCloseTo(initialPos.z, 2);

    // Space auditions middle C once (ignoring repeat) and releases on keyup
    const spaceDown = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      stage.dispatchEvent(spaceDown);
    });
    expect(spaceDown.defaultPrevented).toBe(true);
    expect(soundState.strikeSound).toHaveBeenCalledTimes(1);
    expect(soundState.strikeSound).toHaveBeenCalledWith(60, 0);

    fireEvent.keyDown(stage, { key: ' ', code: 'Space', repeat: true });
    expect(soundState.strikeSound).toHaveBeenCalledTimes(1);

    fireEvent.keyUp(stage, { key: ' ', code: 'Space' });
    expect(soundState.stopFns[0]).toHaveBeenCalledTimes(1);

    // Enter auditions middle C and releases cleanly on blur
    fireEvent.keyDown(stage, { key: 'Enter' });
    expect(soundState.strikeSound).toHaveBeenCalledTimes(2);
    fireEvent.blur(stage);
    expect(soundState.stopFns[1]).toHaveBeenCalledTimes(1);

    // Keys dispatched on child controls are not intercepted by the stage
    const resetBtn = screen.getByRole('button', { name: '重置视角' });
    const childSpace = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      resetBtn.dispatchEvent(childSpace);
    });
    expect(childSpace.defaultPrevented).toBe(false);
    expect(soundState.strikeSound).toHaveBeenCalledTimes(2);
  });

  it('announces WebGL fallback with role="status" and aria-live="polite" and passes axe-core', async () => {
    rendererState.shouldThrow = true;
    const onFallbackView = vi.fn();
    const { container } = render(
      <GrandPianoStage notes={[]} playing={false} onFallbackView={onFallbackView} />,
    );

    const statusCard = screen.getByRole('status');
    expect(statusCard).toHaveClass('grand-fallback');
    expect(statusCard).toHaveAttribute('aria-live', 'polite');
    expect(statusCard.textContent).toContain('WebGL');

    fireEvent.click(screen.getByRole('button', { name: '返回曲谱视图' }));
    expect(onFallbackView).toHaveBeenCalledTimes(1);

    await expectNoA11yViolations(container);
  });

  it('snaps camera directly without smooth interpolation when prefers-reduced-motion is enabled', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    render(<GrandPianoStage notes={[]} playing={false} />);
    flushFrames(1);

    // Switch to Overview preset (yaw=0.44, pitch=0.36, dist=3.68, target=[-0.05, 0.76, -0.06])
    fireEvent.click(screen.getByRole('button', { name: '全景' }));
    flushFrames(1);

    const cosP = Math.cos(0.36);
    const expectedX = -0.05 + Math.sin(0.44) * cosP * 3.68;
    const expectedY = 0.76 + Math.sin(0.36) * 3.68;
    const expectedZ = -0.06 + Math.cos(0.44) * cosP * 3.68;

    expect(rendererState.lastCameraPos!.x).toBeCloseTo(expectedX, 4);
    expect(rendererState.lastCameraPos!.y).toBeCloseTo(expectedY, 4);
    expect(rendererState.lastCameraPos!.z).toBeCloseTo(expectedZ, 4);
  });
});
