import './grandPiano.css';
import * as THREE from 'three';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '../engine/arpeggio';
import { pianoPlayer } from '../engine/instances';
import { createKeyboardSound } from '../engine/keyboardSound';
import { t } from '../i18n';
import { useStudioStore } from '../store/useStudioStore';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { GrandPianoPhysics, prepareGrandTimeline } from './grandPiano/stringPhysics';
import { createSteinwayModelD, type SteinwayModelController } from './grandPiano/steinwayModelD';
import {
  loadSteinwayGlbModel,
  STAGE_LAYER_FALLBOARD_REFLECTION,
  STAGE_LAYER_LID_REFLECTION,
} from './grandPiano/steinwayGlbModel';
import { createConcertSalonEnvironment } from './grandPiano/textures';

export interface StaticShadowMapController {
  requestShadowRefresh: () => void;
}

/**
 * Configures the WebGLRenderer shadow map for static one-shot baking rather than
 * re-rendering the 2048x2048 directional shadow map on every animation frame.
 */
export function configureStaticShadowMap(
  renderer: Pick<THREE.WebGLRenderer, 'shadowMap'>,
  onRefresh?: () => void,
): StaticShadowMapController {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  return {
    requestShadowRefresh: () => {
      renderer.shadowMap.needsUpdate = true;
      onRefresh?.();
    },
  };
}

export interface GrandPianoStageProps {
  /** Optional external MIDI source (defaults to active Studio score). */
  midi?: Midi | null;
  /** Optional external performed note stream (defaults to active Studio track). */
  notes?: SimpleNote[];
  /** Optional playback clock in seconds (defaults to pianoPlayer). */
  clock?: () => number;
  /** Optional playing flag for external audio sources (e.g. Listening recordings). */
  playing?: boolean;
  /** Optional clock subscription for immediate redraws on seek/pause. */
  subscribe?: (listener: () => void) => () => void;
  /** Optional fallback callback if WebGL is unavailable. */
  onFallbackView?: () => void;
  className?: string;
}

type CameraPresetId = 'pianist' | 'overview' | 'strings';

interface CameraSpec {
  yaw: number;
  pitch: number;
  dist: number;
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<CameraPresetId, CameraSpec> = {
  // User-approved low seated concert Pianist POV:
  // edge-to-edge 88 sculpted keys & brass keyhole at bottom, gilded Steinway & Sons fallboard
  // with live key reflections, full rounded concert tail + soaring open black lid & prop stick above.
  pianist: {
    yaw: 0.0,
    pitch: 0.4,
    dist: 1.8,
    target: [0.0, 0.77, 0.48],
  },
  // Classic 3/4 Steinway concert showroom perspective showing soaring mirror lid, prop stick, legs & 3 pedals.
  overview: {
    yaw: 0.44,
    pitch: 0.36,
    dist: 3.68,
    target: [-0.05, 0.76, -0.06],
  },
  // Intimate close-up gliding under the open lid across the copper bass fan, gold struts & resonance.
  strings: {
    yaw: 0.34,
    pitch: 0.38,
    dist: 1.46,
    target: [-0.08, 0.86, -0.14],
  },
};

const MIN_CAMERA_PITCH = 0.14;
const MAX_CAMERA_PITCH = 1.4;
const MIN_CAMERA_DIST = 1.05;
const MAX_CAMERA_DIST = 4.2;
const ORBIT_STEP_YAW = 0.18;
const ORBIT_STEP_PITCH = 0.12;
const ZOOM_STEP_DIST = 0.28;
const KEYBOARD_AUDITION_PITCH = 60;
const STAGE_KEYSHORTCUTS = 'ArrowLeft ArrowRight ArrowUp ArrowDown + - 0 Home 1 2 3 Enter Space';

const performanceTime = () => pianoPlayer.getCurrentTime();

export function GrandPianoStage({
  midi: externalMidi,
  notes: externalNotes,
  clock = performanceTime,
  playing: externalPlaying,
  subscribe: externalSubscribe,
  onFallbackView,
  className,
}: GrandPianoStageProps = {}) {
  const wrapRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageHelpId = useId();

  const studioPlaying = useStudioStore((s) => s.isPlaying);
  const studioMidi = useStudioStore((s) => s.scoreMidi);
  const studioTakes = useStudioStore((s) => s.takes);
  const studioTakeId = useStudioStore((s) => s.activeTakeId);
  const studioTrack = useStudioStore((s) => s.activeTrack);

  const usesExternalSource = externalMidi !== undefined || externalNotes !== undefined;
  const usesPianoClock = clock === performanceTime;
  const isPlaying = externalPlaying !== undefined ? externalPlaying : studioPlaying;

  const resolvedSource = useMemo(() => {
    void studioMidi;
    void studioTakes;
    void studioTakeId;
    void studioTrack;
    if (usesExternalSource) {
      return { midi: externalMidi ?? null, notes: externalNotes ?? [] };
    }
    const state = useStudioStore.getState();
    return { midi: state.scoreMidi, notes: state.getActiveTrackData().notes };
  }, [
    usesExternalSource,
    externalMidi,
    externalNotes,
    studioMidi,
    studioTakes,
    studioTakeId,
    studioTrack,
  ]);

  const timeline = useMemo(
    () => prepareGrandTimeline(resolvedSource.midi, resolvedSource.notes),
    [resolvedSource.midi, resolvedSource.notes],
  );

  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('pianist');
  const [dragging, setDragging] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [modelReady, setModelReady] = useState(false);

  const clockRef = useRef(clock);
  clockRef.current = clock;
  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;

  const physicsRef = useRef<GrandPianoPhysics | null>(null);
  if (!physicsRef.current) physicsRef.current = new GrandPianoPhysics();

  const wakeRef = useRef<(() => void) | null>(null);
  const refreshShadowMapRef = useRef<(() => void) | null>(null);
  const strikeSoundRef = useRef<((pitch: number, delay: number) => () => void) | null>(null);
  const keyboardAuditionStopRef = useRef<(() => void) | null>(null);
  const keyboardAuditionHeldRef = useRef(false);

  const camTargetRef = useRef({
    yaw: CAMERA_PRESETS.pianist.yaw,
    pitch: CAMERA_PRESETS.pianist.pitch,
    dist: CAMERA_PRESETS.pianist.dist,
    tx: CAMERA_PRESETS.pianist.target[0],
    ty: CAMERA_PRESETS.pianist.target[1],
    tz: CAMERA_PRESETS.pianist.target[2],
  });
  const camCurRef = useRef({ ...camTargetRef.current });

  const applyCameraPreset = useCallback((id: CameraPresetId) => {
    const spec = CAMERA_PRESETS[id];
    setCameraPreset(id);
    camTargetRef.current = {
      yaw: spec.yaw,
      pitch: spec.pitch,
      dist: spec.dist,
      tx: spec.target[0],
      ty: spec.target[1],
      tz: spec.target[2],
    };
    wakeRef.current?.();
  }, []);

  const stepOrbit = useCallback((dYaw: number, dPitch: number) => {
    camTargetRef.current.yaw += dYaw;
    camTargetRef.current.pitch = Math.max(
      MIN_CAMERA_PITCH,
      Math.min(MAX_CAMERA_PITCH, camTargetRef.current.pitch + dPitch),
    );
    wakeRef.current?.();
  }, []);

  const stepZoom = useCallback((dDist: number) => {
    camTargetRef.current.dist = Math.max(
      MIN_CAMERA_DIST,
      Math.min(MAX_CAMERA_DIST, camTargetRef.current.dist + dDist),
    );
    wakeRef.current?.();
  }, []);

  const releaseKeyboardAudition = useCallback(() => {
    if (!keyboardAuditionHeldRef.current && !keyboardAuditionStopRef.current) return;
    keyboardAuditionHeldRef.current = false;
    physicsRef.current?.releaseManualNote(KEYBOARD_AUDITION_PITCH);
    const stop = keyboardAuditionStopRef.current;
    keyboardAuditionStopRef.current = null;
    if (stop && !physicsRef.current?.isSustainDown()) {
      stop();
    }
    wakeRef.current?.();
  }, []);

  const triggerKeyboardAudition = useCallback(() => {
    if (keyboardAuditionHeldRef.current) return;
    keyboardAuditionHeldRef.current = true;
    physicsRef.current?.triggerManualNote(KEYBOARD_AUDITION_PITCH, 0.82, 'key', true);
    keyboardAuditionStopRef.current?.();
    keyboardAuditionStopRef.current = strikeSoundRef.current
      ? strikeSoundRef.current(KEYBOARD_AUDITION_PITCH, 0)
      : null;
    wakeRef.current?.();
  }, []);

  const handleStageKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.target !== wrapRef.current) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          stepOrbit(-ORBIT_STEP_YAW, 0);
          return;
        case 'ArrowRight':
          event.preventDefault();
          stepOrbit(ORBIT_STEP_YAW, 0);
          return;
        case 'ArrowUp':
          event.preventDefault();
          stepOrbit(0, ORBIT_STEP_PITCH);
          return;
        case 'ArrowDown':
          event.preventDefault();
          stepOrbit(0, -ORBIT_STEP_PITCH);
          return;
        case '+':
        case '=':
          event.preventDefault();
          stepZoom(-ZOOM_STEP_DIST);
          return;
        case '-':
        case '_':
          event.preventDefault();
          stepZoom(ZOOM_STEP_DIST);
          return;
        case '0':
        case 'Home':
          event.preventDefault();
          applyCameraPreset(cameraPreset);
          return;
        case '1':
          event.preventDefault();
          applyCameraPreset('pianist');
          return;
        case '2':
          event.preventDefault();
          applyCameraPreset('overview');
          return;
        case '3':
          event.preventDefault();
          applyCameraPreset('strings');
          return;
        case 'Enter':
        case ' ':
          event.preventDefault();
          if (!event.repeat) {
            triggerKeyboardAudition();
          }
          return;
        default:
          return;
      }
    },
    [applyCameraPreset, cameraPreset, stepOrbit, stepZoom, triggerKeyboardAudition],
  );

  const handleStageKeyUp = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.target !== wrapRef.current) return;
      if (event.key === 'Enter' || event.key === ' ') {
        releaseKeyboardAudition();
      }
    },
    [releaseKeyboardAudition],
  );

  useEffect(() => {
    physicsRef.current?.setTimeline(timeline);
    wakeRef.current?.();
  }, [timeline]);

  useEffect(() => {
    void isPlaying;
    wakeRef.current?.();
  }, [isPlaying]);

  // Main Three.js WebGL2 / Metal-backed photorealistic pipeline:
  // Blender Cycles-AO Steinway D-274 GLB + 32-bit dark-surround indoor concert-salon HDRI
  // + live Fresnel obsidian mirrors + native Retina MSAA (zero outdoor glare / bloom blobs!)
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);
    setModelReady(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    const shadowController = configureStaticShadowMap(renderer, () => wakeRef.current?.());
    refreshShadowMapRef.current = shadowController.requestShadowRefresh;

    const scene = new THREE.Scene();

    // True 32-bit Float dark-surround recital-salon HDRI:
    // keeps black piano lacquer rich ink-black from ALL 360° angles while sculpting
    // soft overhead warm gallery light ribbons and burnished gold harp depth!
    const envTex = createConcertSalonEnvironment(renderer);
    scene.environment = envTex;
    scene.environmentIntensity = 1.05;

    const camera = new THREE.PerspectiveCamera(36, 16 / 10, 0.08, 25);

    const enableReflectionLayers = (light: THREE.Light) => {
      light.layers.enable(STAGE_LAYER_LID_REFLECTION);
      light.layers.enable(STAGE_LAYER_FALLBOARD_REFLECTION);
    };

    // Warm indoor recital-hall lighting rig (soft overhead gallery key + gentle ambient bounce)
    const hemi = new THREE.HemisphereLight('#f8efe0', '#382a1c', 0.24);
    enableReflectionLayers(hemi);
    scene.add(hemi);

    const recitalKey = new THREE.DirectionalLight('#fff2dd', 1.18);
    recitalKey.position.set(-1.3, 5.1, 1.1);
    recitalKey.castShadow = true;
    recitalKey.shadow.mapSize.width = 2048;
    recitalKey.shadow.mapSize.height = 2048;
    recitalKey.shadow.camera.near = 1.0;
    recitalKey.shadow.camera.far = 11.5;
    recitalKey.shadow.camera.left = -2.2;
    recitalKey.shadow.camera.right = 2.2;
    recitalKey.shadow.camera.top = 2.4;
    recitalKey.shadow.camera.bottom = -2.0;
    recitalKey.shadow.bias = -0.0003;
    recitalKey.shadow.normalBias = 0.015;
    recitalKey.shadow.radius = 4.5;
    enableReflectionLayers(recitalKey);
    scene.add(recitalKey);

    const galleryFill = new THREE.DirectionalLight('#e4edfa', 0.22);
    galleryFill.position.set(2.8, 3.2, -1.6);
    enableReflectionLayers(galleryFill);
    scene.add(galleryFill);

    const initW = Math.max(1, wrap.clientWidth);
    const isMobile = initW < 640;

    let disposed = false;
    const assetAbort = new AbortController();
    let model: SteinwayModelController | null = null;
    let hitTargets: THREE.Object3D[] = [];

    // Load Blender Cycles-AO Steinway Model D-274 GLB (with graceful procedural fallback if offline/test)
    loadSteinwayGlbModel({ mobile: isMobile, signal: assetAbort.signal })
      .catch((err) => {
        if (disposed || (err instanceof DOMException && err.name === 'AbortError')) return null;
        return createSteinwayModelD();
      })
      .then((loaded) => {
        if (!loaded) return;
        if (disposed) {
          loaded.dispose();
          return;
        }
        model = loaded;
        scene.add(model.root);
        model.root.updateMatrixWorld(true);
        model.update(physicsRef.current!, elapsedSec, {
          reducedMotion: motionMq.matches,
          camMoving: true,
        });
        shadowController.requestShadowRefresh();
        hitTargets = [...model.keyHitTargets, ...model.stringHitTargets];
        setModelReady(true);
        wake();
      });

    const soundController = new AbortController();
    const strikeSound = createKeyboardSound(soundController.signal);
    strikeSoundRef.current = strikeSound;
    const activeVoices = new Map<number, () => void>();
    const pointerPitches = new Map<number, { pitch: number; kind: 'key' | 'string' }>();

    const motionMq =
      typeof matchMedia === 'function'
        ? matchMedia('(prefers-reduced-motion: reduce)')
        : ({ matches: false } as MediaQueryList);

    let cameraResized = false;

    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w <= 0 || h <= 0) return;
      const maxDpr = w < 640 ? 1.5 : 2.0;
      const dpr = Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, maxDpr);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = aspect < 1.15 ? Math.min(54, 36 / Math.max(0.68, aspect / 1.15)) : 36;
      camera.updateProjectionMatrix();
      cameraResized = true;
      wakeRef.current?.();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(wrap);
    resize();

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    function hitPiano(
      clientX: number,
      clientY: number,
    ): { pitch: number; kind: 'key' | 'string' } | null {
      if (hitTargets.length === 0) return null;
      const rect = canvas!.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      for (const h of hits) {
        const pitch = h.object.userData?.pitch;
        const kind = h.object.userData?.kind;
        if (typeof pitch === 'number' && (kind === 'key' || kind === 'string')) {
          return { pitch, kind };
        }
      }
      return null;
    }

    function releaseManualPitch(pitch: number, kind: 'key' | 'string') {
      if (kind === 'key') {
        physicsRef.current?.releaseManualNote(pitch);
      }
      if (!physicsRef.current?.isSustainDown()) {
        activeVoices.get(pitch)?.();
        activeVoices.delete(pitch);
      }
    }

    function playManualHit(
      pointerId: number,
      hit: { pitch: number; kind: 'key' | 'string' } | null,
    ) {
      const prev = pointerPitches.get(pointerId);
      if (prev && (!hit || prev.pitch !== hit.pitch)) {
        pointerPitches.delete(pointerId);
        const stillHeld = [...pointerPitches.values()].some((p) => p.pitch === prev.pitch);
        if (!stillHeld) releaseManualPitch(prev.pitch, prev.kind);
      }
      if (!hit || (prev && prev.pitch === hit.pitch)) return;
      pointerPitches.set(pointerId, hit);
      physicsRef.current?.triggerManualNote(
        hit.pitch,
        hit.kind === 'string' ? 0.88 : 0.82,
        hit.kind === 'string' ? 'pluck' : 'key',
        true,
      );
      activeVoices.get(hit.pitch)?.();
      const releaseFn = strikeSound(hit.pitch, 0);
      if (hit.kind === 'string') {
        window.setTimeout(() => {
          if (!physicsRef.current?.isSustainDown() && activeVoices.get(hit.pitch) === releaseFn) {
            releaseFn();
            activeVoices.delete(hit.pitch);
          }
        }, 1600);
      }
      activeVoices.set(hit.pitch, releaseFn);
      wake();
    }

    let orbitPointerId: number | null = null;
    let lastPtrX = 0;
    let lastPtrY = 0;
    const activeTouches = new Map<number, { x: number; y: number }>();
    let lastPinchDist = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activeTouches.size === 2) {
        const pts = [...activeTouches.values()];
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        orbitPointerId = null;
        setDragging(false);
        return;
      }

      const hit = hitPiano(e.clientX, e.clientY);
      if (hit) {
        e.preventDefault();
        try {
          wrap.setPointerCapture(e.pointerId);
        } catch {}
        playManualHit(e.pointerId, hit);
        return;
      }

      orbitPointerId = e.pointerId;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      setDragging(true);
      try {
        wrap.setPointerCapture(e.pointerId);
      } catch {}
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activeTouches.size === 2) {
        const pts = [...activeTouches.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0) {
          const delta = (lastPinchDist - dist) * 0.0055;
          stepZoom(delta);
        }
        lastPinchDist = dist;
        return;
      }

      if (orbitPointerId === e.pointerId) {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        stepOrbit(-dx * 0.0065, dy * 0.0062);
        return;
      }

      if (pointerPitches.has(e.pointerId)) {
        const hit = hitPiano(e.clientX, e.clientY);
        playManualHit(e.pointerId, hit);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activeTouches.delete(e.pointerId);
      if (activeTouches.size < 2) lastPinchDist = 0;

      if (orbitPointerId === e.pointerId) {
        orbitPointerId = null;
        setDragging(false);
      }
      if (pointerPitches.has(e.pointerId)) {
        playManualHit(e.pointerId, null);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stepZoom(e.deltaY * 0.0014);
    };

    const onDoubleClick = () => {
      const spec = CAMERA_PRESETS.pianist;
      setCameraPreset('pianist');
      camTargetRef.current = {
        yaw: spec.yaw,
        pitch: spec.pitch,
        dist: spec.dist,
        tx: spec.target[0],
        ty: spec.target[1],
        tz: spec.target[2],
      };
      wake();
    };

    wrap.addEventListener('pointerdown', onPointerDown);
    wrap.addEventListener('pointermove', onPointerMove);
    wrap.addEventListener('pointerup', onPointerUp);
    wrap.addEventListener('pointercancel', onPointerUp);
    wrap.addEventListener('wheel', onWheel, { passive: false });
    wrap.addEventListener('dblclick', onDoubleClick);

    let raf = 0;
    let visible = true;
    let lastFrameMs = performance.now();
    let elapsedSec = 0;

    const updateCamera = (dt: number): boolean => {
      const c = camCurRef.current;
      const g = camTargetRef.current;
      const alpha = motionMq.matches ? 1 : 1 - Math.exp(-dt * 11);
      c.yaw += (g.yaw - c.yaw) * alpha;
      c.pitch += (g.pitch - c.pitch) * alpha;
      c.dist += (g.dist - c.dist) * alpha;
      c.tx += (g.tx - c.tx) * alpha;
      c.ty += (g.ty - c.ty) * alpha;
      c.tz += (g.tz - c.tz) * alpha;

      const cosP = Math.cos(c.pitch);
      camera.position.set(
        c.tx + Math.sin(c.yaw) * cosP * c.dist,
        c.ty + Math.sin(c.pitch) * c.dist,
        c.tz + Math.cos(c.yaw) * cosP * c.dist,
      );
      camera.lookAt(c.tx, c.ty, c.tz);

      return (
        Math.abs(g.yaw - c.yaw) +
          Math.abs(g.pitch - c.pitch) +
          Math.abs(g.dist - c.dist) +
          Math.abs(g.tx - c.tx) +
          Math.abs(g.ty - c.ty) +
          Math.abs(g.tz - c.tz) >
        0.0008
      );
    };

    const renderFrame = (nowMs: number) => {
      raf = 0;
      if (disposed || !visible || (typeof document !== 'undefined' && document.hidden)) return;

      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;
      elapsedSec += dt;

      const physics = physicsRef.current!;
      const songTime = clockRef.current();
      physics.step(songTime, dt, playingRef.current, true);

      const camMoving = updateCamera(dt) || cameraResized;
      cameraResized = false;
      model?.update(physics, elapsedSec, { reducedMotion: motionMq.matches, camMoving });

      renderer.render(scene, camera);

      const active =
        playingRef.current ||
        camMoving ||
        physics.totalEnergy > 0.002 ||
        (physics.sustainDepth > 0.01 && physics.sustainDepth < 0.99) ||
        pointerPitches.size > 0 ||
        keyboardAuditionHeldRef.current;
      if (active) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    const wake = () => {
      if (disposed || !visible || (typeof document !== 'undefined' && document.hidden)) return;
      if (!raf) {
        lastFrameMs = performance.now();
        raf = requestAnimationFrame(renderFrame);
      }
    };
    wakeRef.current = wake;

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting);
              if (visible) wake();
              else if (raf) {
                cancelAnimationFrame(raf);
                raf = 0;
              }
            },
            { threshold: 0.02 },
          )
        : null;
    io?.observe(wrap);

    const onVis = () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else {
        wake();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    const unsubClock = usesPianoClock
      ? pianoPlayer.subscribeClock(wake)
      : (externalSubscribe?.(wake) ?? null);

    wake();

    return () => {
      disposed = true;
      assetAbort.abort();
      if (raf) cancelAnimationFrame(raf);
      soundController.abort();
      releaseKeyboardAudition();
      strikeSoundRef.current = null;
      for (const stop of activeVoices.values()) stop();
      activeVoices.clear();
      ro?.disconnect();
      io?.disconnect();
      unsubClock?.();
      document.removeEventListener('visibilitychange', onVis);
      wrap.removeEventListener('pointerdown', onPointerDown);
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerup', onPointerUp);
      wrap.removeEventListener('pointercancel', onPointerUp);
      wrap.removeEventListener('wheel', onWheel);
      wrap.removeEventListener('dblclick', onDoubleClick);
      wakeRef.current = null;
      refreshShadowMapRef.current = null;
      model?.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [usesPianoClock, externalSubscribe, stepOrbit, stepZoom, releaseKeyboardAudition]);

  if (webglFailed) {
    return (
      <Card
        role="status"
        aria-live="polite"
        className={
          'grand-fallback grid items-center text-center' + (className ? ' ' + className : '')
        }
      >
        <p>{t('当前浏览器环境暂不支持 WebGL 3D 演奏视图。')}</p>
        {onFallbackView && (
          <div className="grand-fallback-actions">
            <Button size="sm" variant="outline" onClick={onFallbackView}>
              {t('返回曲谱视图')}
            </Button>
          </div>
        )}
      </Card>
    );
  }

  return (
    <div className={'grand-surface' + (className ? ' ' + className : '')}>
      <p id={stageHelpId} className="sr-only">
        {t(
          '使用方向键旋转视角，加号和减号缩放，0 或 Home 重置视角，1 至 3 切换视角预设，Enter 或空格试听中央 C；如需完整 88 键键盘演奏，请使用曲谱视图中的平面键盘。',
        )}
      </p>
      <div className="grand-stage">
        <section
          ref={wrapRef}
          className="grand-canvas-wrap"
          data-dragging={dragging}
          data-ready={modelReady}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard-operable 3D stage viewport region (WCAG 2.1.1)
          tabIndex={0}
          aria-label={t('3D 施坦威三角钢琴演奏视图')}
          aria-describedby={stageHelpId}
          aria-keyshortcuts={STAGE_KEYSHORTCUTS}
          onKeyDown={handleStageKeyDown}
          onKeyUp={handleStageKeyUp}
          onBlur={releaseKeyboardAudition}
        >
          <canvas ref={canvasRef} className="grand-canvas" />
          {!modelReady && (
            <div className="grand-loading" aria-live="polite">
              <div className="grand-loading-card">
                <span className="grand-loading-bar" aria-hidden="true" />
                <span>{t('正在准备 3D 施坦威钢琴…')}</span>
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="grand-bar">
        <fieldset className="seg seg-sm grand-cam-seg" aria-label={t('视角预设')}>
          <button
            type="button"
            aria-pressed={cameraPreset === 'pianist'}
            onClick={() => applyCameraPreset('pianist')}
          >
            {t('琴手')}
          </button>
          <button
            type="button"
            aria-pressed={cameraPreset === 'overview'}
            onClick={() => applyCameraPreset('overview')}
          >
            {t('全景')}
          </button>
          <button
            type="button"
            aria-pressed={cameraPreset === 'strings'}
            onClick={() => applyCameraPreset('strings')}
          >
            {t('琴弦')}
          </button>
        </fieldset>

        <div className="grand-bar-actions">
          <fieldset className="grand-bar-group" aria-label={t('旋转视角')}>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('向左旋转视角')}
              title={t('向左旋转视角')}
              onClick={() => stepOrbit(-ORBIT_STEP_YAW, 0)}
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('向右旋转视角')}
              title={t('向右旋转视角')}
              onClick={() => stepOrbit(ORBIT_STEP_YAW, 0)}
            >
              <ChevronRight size={14} aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('向上旋转视角')}
              title={t('向上旋转视角')}
              onClick={() => stepOrbit(0, ORBIT_STEP_PITCH)}
            >
              <ChevronUp size={14} aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('向下旋转视角')}
              title={t('向下旋转视角')}
              onClick={() => stepOrbit(0, -ORBIT_STEP_PITCH)}
            >
              <ChevronDown size={14} aria-hidden="true" />
            </Button>
          </fieldset>

          <fieldset className="grand-bar-group" aria-label={t('缩放视角')}>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('缩小视角')}
              title={t('缩小视角')}
              onClick={() => stepZoom(ZOOM_STEP_DIST)}
            >
              <ZoomOut size={14} aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('放大视角')}
              title={t('放大视角')}
              onClick={() => stepZoom(-ZOOM_STEP_DIST)}
            >
              <ZoomIn size={14} aria-hidden="true" />
            </Button>
          </fieldset>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('重置视角')}
            title={t('重置视角')}
            onClick={() => applyCameraPreset(cameraPreset)}
          >
            <RotateCcw size={14} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
