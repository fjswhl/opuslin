import * as THREE from 'three';
import type { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/grandPiano/textures', () => ({
  createContactShadowTexture: () => new THREE.DataTexture(new Uint8Array(4), 1, 1),
  createConcertSalonEnvironment: () => new THREE.DataTexture(new Uint8Array(4), 1, 1),
}));

import { configureStaticShadowMap } from '@/components/GrandPianoStage';
import {
  buildSteinwayGlbController,
  STAGE_LAYER_FALLBOARD_REFLECTION,
  STAGE_LAYER_LID_REFLECTION,
  STAGE_LAYER_MAIN,
} from '@/components/grandPiano/steinwayGlbModel';
import { GrandPianoPhysics, MIN_MIDI, NOTE_COUNT } from '@/components/grandPiano/stringPhysics';
import { UNDAMPED_TREBLE_MIDI } from '@/engine/performance/playback';

const DAMPER_COUNT = UNDAMPED_TREBLE_MIDI - MIN_MIDI; // 68

function createMockSteinwayGlbScene() {
  const scene = new THREE.Group();
  const disposedGeometries: string[] = [];

  const trackDispose = (geo: THREE.BufferGeometry, label: string) => {
    const orig = geo.dispose.bind(geo);
    geo.dispose = () => {
      disposedGeometries.push(label);
      orig();
    };
    return geo;
  };

  const stdMat = (name: string) => new THREE.MeshPhysicalMaterial({ name });

  // Static upper interior meshes visible in Concert_Lid_Mirror
  const upperInteriorNames = [
    'Steinway_Gold_Harp',
    'Sitka_Spruce_Soundboard',
    'Inner_Maple_Rim',
    'Pinblock_Maple_Bays',
    'Front_Pinblock_Rail',
    'Bridge_Bass_Body',
    'Bridge_Bass_Cap',
    'Bridge_Treble_Body',
    'Bridge_Treble_Cap',
    'Brass_Agraffes',
    'Brass_Bridge_Pins',
    'Harp_Lag_Bolts',
    'Harp_Washers',
    'Tuning_Pins',
    'Tuning_Coils',
    'Felt_Bass_Hitch',
    'Felt_Front_Duplex',
    'Felt_Treble_Hitch',
    'Damper_Guide_Rail',
    'Cabinet_Rim',
    'Lid_Prop_Stick',
    'Lid_Prop_Cups',
    'Music_Desk_Tracks',
  ];
  for (const name of upperInteriorNames) {
    const mesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.1, 0.1, 0.1), name),
      stdMat(name),
    );
    mesh.name = name;
    scene.add(mesh);
  }

  // Exterior / lower / fallboard / occluder meshes excluded from Concert_Lid_Mirror
  const excludedFromLidNames = [
    'Cabinet_Belly',
    'Cheek_Left',
    'Cheek_Right',
    'Fallboard',
    'Fallboard_Logo',
    'Fallboard_Rosettes',
    'Keybed_Apron',
    'Keybed_Felt',
    'Keyframe_Well',
    'Keylock_Escutcheon',
    'Pedal_0',
    'Pedal_1',
    'Pedal_2',
    'Pedal_Lyre_Brass',
    'Pedal_Lyre_Wood',
    'Spade_Leg_0_Wood',
    'Spade_Leg_0_Brass',
    'Spade_Leg_1_Wood',
    'Spade_Leg_1_Brass',
    'Spade_Leg_2_Wood',
    'Spade_Leg_2_Brass',
    'Spine_Hinges',
  ];
  for (const name of excludedFromLidNames) {
    const mesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.1, 0.1, 0.1), name),
      stdMat(name),
    );
    mesh.name = name;
    scene.add(mesh);
  }

  // Lid pivot and occluders
  const lidPivot = new THREE.Group();
  lidPivot.name = 'Lid_Pivot';
  lidPivot.position.set(-0.77, 0.968, 0);
  lidPivot.rotation.z = 0.82;
  for (const name of ['Concert_Lid', 'Concert_Lid_Flap', 'Lid_Piano_Hinge']) {
    const mesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.1, 0.02, 0.1), name),
      stdMat('Steinway_Ebony_Lacquer'),
    );
    mesh.name = name;
    lidPivot.add(mesh);
  }
  scene.add(lidPivot);

  // 88 Keys
  const ivoryMat = stdMat('Ivory_Key');
  const ebonyMat = stdMat('Ebony_Key');
  for (let i = 0; i < NOTE_COUNT; i++) {
    const midi = MIN_MIDI + i;
    const mesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.02, 0.02, 0.14), `Key_${midi}`),
      i % 2 === 0 ? ivoryMat : ebonyMat,
    );
    mesh.name = `Key_${midi}`;
    scene.add(mesh);
  }

  // 88 Hammers + 88 HammerCores
  const woolMat = stdMat('White_Wool_Felt');
  const mahoganyMat = stdMat('Mahogany_Molding');
  for (let i = 0; i < NOTE_COUNT; i++) {
    const midi = MIN_MIDI + i;
    const hMesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.0115, 0.02, 0.0222), `Hammer_${midi}`),
      woolMat,
    );
    hMesh.name = `Hammer_${midi}`;
    hMesh.position.set(-0.6 + i * 0.013, 0.84, 0.5);
    hMesh.rotation.set(0.05, Math.PI * 0.98, 0);

    const hcMesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.0062, 0.01, 0.014), `HammerCore_${midi}`),
      mahoganyMat,
    );
    hcMesh.name = `HammerCore_${midi}`;
    hMesh.add(hcMesh);
    scene.add(hMesh);
  }

  // 68 Graduated Dampers + Accent + Felt + Wire
  const damperMat = stdMat('Damper_Ebony');
  const accentMat = stdMat('Steinway_Burgundy_Felt');
  const brassMat = stdMat('Concert_Brass');
  for (let i = 0; i < DAMPER_COUNT; i++) {
    const midi = MIN_MIDI + i;
    const lenZ = i < 20
      ? 0.058 + (0.048 - 0.058) * (i / 19)
      : 0.046 + (0.026 - 0.046) * ((i - 20) / 47);

    const dMesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.011, 0.0135, lenZ), `Damper_${midi}`),
      damperMat,
    );
    dMesh.name = `Damper_${midi}`;
    dMesh.position.set(-0.59 + i * 0.015, 0.87, 0.36 + i * 0.004);
    dMesh.rotation.set(0, Math.PI * 0.97, 0);

    const daMesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.0112, 0.0024, lenZ * 0.99), `DamperAccent_${midi}`),
      accentMat,
    );
    daMesh.name = `DamperAccent_${midi}`;
    dMesh.add(daMesh);

    const dfMesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.0106, 0.0072, lenZ * 0.96), `DamperFelt_${midi}`),
      woolMat,
    );
    dfMesh.name = `DamperFelt_${midi}`;
    dMesh.add(dfMesh);

    const dwMesh = new THREE.Mesh(
      trackDispose(new THREE.BoxGeometry(0.002, 0.046, 0.002), `DamperWire_${midi}`),
      brassMat,
    );
    dwMesh.name = `DamperWire_${midi}`;
    dMesh.add(dwMesh);

    scene.add(dMesh);
  }

  return { scene, disposedGeometries };
}

function createFakeRenderer() {
  const renderCalls: Array<{ cameraLayersMask: number }> = [];
  const state = {
    clearColor: new THREE.Color(0x112233),
    clearAlpha: 1,
    renderTarget: null as THREE.WebGLRenderTarget | null,
  };
  const fakeRenderer = {
    xr: { enabled: false },
    shadowMap: { enabled: true, type: THREE.PCFShadowMap, autoUpdate: false, needsUpdate: false },
    autoClear: true,
    state: {
      buffers: { depth: { setMask: vi.fn() } },
      viewport: vi.fn(),
    },
    getClearColor: (target: THREE.Color) => target.copy(state.clearColor),
    getClearAlpha: () => state.clearAlpha,
    setClearColor: (color: THREE.ColorRepresentation, alpha = 1) => {
      state.clearColor.set(color);
      state.clearAlpha = alpha;
    },
    getRenderTarget: () => state.renderTarget,
    setRenderTarget: (rt: THREE.WebGLRenderTarget | null) => {
      state.renderTarget = rt;
    },
    clear: vi.fn(),
    render: (_scene: THREE.Scene, camera: THREE.Camera) => {
      renderCalls.push({ cameraLayersMask: camera.layers.mask });
    },
  };
  return { fakeRenderer: fakeRenderer as unknown as THREE.WebGLRenderer, renderCalls };
}

describe('GrandPianoStage rendering optimizations', () => {
  it('configures static shadow map caching with autoUpdate=false and explicit refresh trigger', () => {
    const fakeRenderer = {
      shadowMap: {
        enabled: false,
        type: THREE.BasicShadowMap,
        autoUpdate: true,
        needsUpdate: false,
      },
    };
    const onRefresh = vi.fn();
    const controller = configureStaticShadowMap(
      fakeRenderer as unknown as Pick<THREE.WebGLRenderer, 'shadowMap'>,
      onRefresh,
    );

    expect(fakeRenderer.shadowMap.enabled).toBe(true);
    expect(fakeRenderer.shadowMap.type).toBe(THREE.PCFShadowMap);
    expect(fakeRenderer.shadowMap.autoUpdate).toBe(false);
    expect(fakeRenderer.shadowMap.needsUpdate).toBe(false);
    expect(onRefresh).not.toHaveBeenCalled();

    // Trigger single bake after model attach
    controller.requestShadowRefresh();
    expect(fakeRenderer.shadowMap.needsUpdate).toBe(true);
    expect(onRefresh).toHaveBeenCalledTimes(1);

    // Simulate WebGLRenderer consuming needsUpdate during the first render pass
    fakeRenderer.shadowMap.needsUpdate = false;
    expect(fakeRenderer.shadowMap.autoUpdate).toBe(false);
    expect(fakeRenderer.shadowMap.needsUpdate).toBe(false);
  });

  it('replaces 448 hammer and damper meshes with 6 InstancedMesh batches and preserves graduated damper lengths', () => {
    const { scene, disposedGeometries } = createMockSteinwayGlbScene();
    const controller = buildSteinwayGlbController(scene);

    const instancedByName = new Map<string, THREE.InstancedMesh>();
    const remainingActionNodes: string[] = [];

    controller.root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        instancedByName.set(obj.name, obj);
      } else if (
        /^(Hammer|HammerCore|Damper|DamperAccent|DamperFelt|DamperWire)_\d+$/.test(obj.name)
      ) {
        remainingActionNodes.push(obj.name);
      }
    });

    expect(remainingActionNodes).toEqual([]);
    expect(instancedByName.size).toBe(6);
    expect(instancedByName.get('Hammer_Instanced')?.count).toBe(NOTE_COUNT);
    expect(instancedByName.get('HammerCore_Instanced')?.count).toBe(NOTE_COUNT);
    expect(instancedByName.get('Damper_Instanced')?.count).toBe(DAMPER_COUNT);
    expect(instancedByName.get('DamperAccent_Instanced')?.count).toBe(DAMPER_COUNT);
    expect(instancedByName.get('DamperFelt_Instanced')?.count).toBe(DAMPER_COUNT);
    expect(instancedByName.get('DamperWire_Instanced')?.count).toBe(DAMPER_COUNT);

    // Shadow casting: all action batches cast shadows except DamperWire_Instanced
    expect(instancedByName.get('Hammer_Instanced')?.castShadow).toBe(true);
    expect(instancedByName.get('Damper_Instanced')?.castShadow).toBe(true);
    expect(instancedByName.get('DamperWire_Instanced')?.castShadow).toBe(false);

    // 442 non-template geometries disposed immediately at load time
    expect(disposedGeometries.length).toBe(87 * 2 + 67 * 4);

    // Verify graduated bass-to-treble damper Z scale (Damper_21 = 0.058, Damper_88 = 0.026)
    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();

    const damperBody = instancedByName.get('Damper_Instanced')!;
    const damperWire = instancedByName.get('DamperWire_Instanced')!;

    damperBody.getMatrixAt(0, mat);
    mat.decompose(pos, quat, scale);
    expect(scale.z).toBeCloseTo(1.0, 5);

    damperBody.getMatrixAt(DAMPER_COUNT - 1, mat);
    mat.decompose(pos, quat, scale);
    expect(scale.z).toBeCloseTo(0.026 / 0.058, 4);

    // Damper wires remain unscaled so they stay cylindrical
    damperWire.getMatrixAt(DAMPER_COUNT - 1, mat);
    mat.decompose(pos, quat, scale);
    expect(scale.z).toBeCloseTo(1.0, 5);

    // Raycast hit targets remain intact
    expect(controller.keyHitTargets.length).toBe(NOTE_COUNT);
    expect(controller.stringHitTargets.length).toBe(NOTE_COUNT);

    controller.dispose();
  });

  it('updates only changed hammer and damper instance matrices on strike, sustain, and una corda', () => {
    const { scene } = createMockSteinwayGlbScene();
    const controller = buildSteinwayGlbController(scene);
    const physics = new GrandPianoPhysics();

    const hammerInst = controller.root.getObjectByName('Hammer_Instanced') as THREE.InstancedMesh;
    const damperInst = controller.root.getObjectByName('Damper_Instanced') as THREE.InstancedMesh;

    // Steady-state rest frame: zero matrix updates
    const hVer0 = hammerInst.instanceMatrix.version;
    const dVer0 = damperInst.instanceMatrix.version;
    controller.update(physics, 0.016, { reducedMotion: false, camMoving: false });
    expect(hammerInst.instanceMatrix.version).toBe(hVer0);
    expect(damperInst.instanceMatrix.version).toBe(dVer0);

    // Strike middle C (MIDI 60 -> idx 39)
    const idx = 60 - MIN_MIDI;
    physics.hammerPos[idx] = 0.8;
    physics.damperLift[idx] = 1.0;
    controller.update(physics, 0.032, { reducedMotion: false, camMoving: false });

    expect(hammerInst.instanceMatrix.version).toBe(hVer0 + 1);
    expect(damperInst.instanceMatrix.version).toBe(dVer0 + 1);

    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();

    hammerInst.getMatrixAt(idx, mat);
    mat.decompose(pos, quat, scale);
    expect(pos.y).toBeCloseTo(0.84 + 0.8 * 0.022, 5);

    damperInst.getMatrixAt(idx, mat);
    mat.decompose(pos, quat, scale);
    expect(pos.y).toBeCloseTo(0.87 + 1.0 * 0.017, 5);

    // Repeating with unchanged state triggers zero buffer uploads
    const hVer1 = hammerInst.instanceMatrix.version;
    const dVer1 = damperInst.instanceMatrix.version;
    controller.update(physics, 0.048, { reducedMotion: false, camMoving: false });
    expect(hammerInst.instanceMatrix.version).toBe(hVer1);
    expect(damperInst.instanceMatrix.version).toBe(dVer1);

    // Una corda shifts all hammers along +X
    physics.unaCordaDepth = 1.0;
    controller.update(physics, 0.064, { reducedMotion: false, camMoving: false });
    expect(hammerInst.instanceMatrix.version).toBe(hVer1 + 1);
    hammerInst.getMatrixAt(0, mat);
    mat.decompose(pos, quat, scale);
    expect(pos.x).toBeCloseTo(-0.6 + 0.003, 5);

    controller.dispose();
  });

  it('scopes Three.js layers strictly for Concert_Lid_Mirror (layer 1) and Fallboard_Key_Mirror (layer 2)', () => {
    const { scene } = createMockSteinwayGlbScene();
    const controller = buildSteinwayGlbController(scene);

    const layer1Meshes: string[] = [];
    const layer2Meshes: string[] = [];
    const layer1Mask = new THREE.Layers();
    layer1Mask.set(STAGE_LAYER_LID_REFLECTION);
    const layer2Mask = new THREE.Layers();
    layer2Mask.set(STAGE_LAYER_FALLBOARD_REFLECTION);
    const layer0Mask = new THREE.Layers();
    layer0Mask.set(STAGE_LAYER_MAIN);

    controller.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj.layers.test(layer1Mask)) layer1Meshes.push(obj.name || obj.type);
      if (obj.layers.test(layer2Mask)) layer2Meshes.push(obj.name || obj.type);
    });

    // Fallboard_Key_Mirror renders only the 88 keys + Cheek_Left + Cheek_Right + Keybed_Felt (91 meshes)
    expect(layer2Meshes.length).toBe(91);
    expect(layer2Meshes).toContain('Cheek_Left');
    expect(layer2Meshes).toContain('Cheek_Right');
    expect(layer2Meshes).toContain('Keybed_Felt');
    expect(layer2Meshes).toContain('Key_21');
    expect(layer2Meshes).toContain('Key_108');
    expect(layer2Meshes).not.toContain('Steinway_Gold_Harp');
    expect(layer2Meshes).not.toContain('Pedal_0');

    // Concert_Lid_Mirror includes upper interior, strings, and 6 instanced batches, excluding lower/floor/occluders
    expect(layer1Meshes).toContain('Steinway_Gold_Harp');
    expect(layer1Meshes).toContain('Sitka_Spruce_Soundboard');
    expect(layer1Meshes).toContain('Hammer_Instanced');
    expect(layer1Meshes).toContain('Damper_Instanced');
    expect(layer1Meshes).not.toContain('Spade_Leg_0_Wood');
    expect(layer1Meshes).not.toContain('Pedal_0');
    expect(layer1Meshes).not.toContain('Pedal_Lyre_Wood');
    expect(layer1Meshes).not.toContain('Concert_Lid');
    expect(layer1Meshes).not.toContain('Concert_Lid_Mirror');
    expect(layer1Meshes).not.toContain('Fallboard_Key_Mirror');
    expect(layer1Meshes).not.toContain('Key_60');
    // 23 static upper interior + 2 string meshes + 6 instanced batches = 31 meshes
    expect(layer1Meshes.length).toBe(31);

    // Hit targets remain on layer 0 for main camera raycasting
    expect(controller.keyHitTargets.every((t) => t.layers.test(layer0Mask))).toBe(true);
    expect(controller.stringHitTargets.every((t) => t.layers.test(layer0Mask))).toBe(true);

    controller.dispose();
  });

  it('staggers stationary reflector passes, skips unchanged fallboard passes, and updates both every frame while camera moves', () => {
    const { scene } = createMockSteinwayGlbScene();
    const controller = buildSteinwayGlbController(scene);
    const physics = new GrandPianoPhysics();

    const hostScene = new THREE.Scene();
    hostScene.add(controller.root);
    hostScene.updateMatrixWorld(true);

    const lidReflector = controller.root.getObjectByName('Concert_Lid_Mirror') as Reflector;
    const fallReflector = controller.root.getObjectByName('Fallboard_Key_Mirror') as Reflector;
    expect(lidReflector).toBeDefined();
    expect(fallReflector).toBeDefined();

    // Camera positioned in front of both reflectors (facing their front normals)
    const camera = new THREE.PerspectiveCamera(36, 16 / 10, 0.08, 25);
    camera.position.set(0.2, 1.35, 2.2);
    camera.lookAt(0, 0.77, 0.2);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();

    const { fakeRenderer, renderCalls } = createFakeRenderer();
    const invokeReflectors = () => {
      renderCalls.length = 0;
      lidReflector.onBeforeRender(
        fakeRenderer,
        hostScene,
        camera,
        lidReflector.geometry,
        lidReflector.material as THREE.Material,
        null as unknown as THREE.Group,
      );
      fallReflector.onBeforeRender(
        fakeRenderer,
        hostScene,
        camera,
        fallReflector.geometry,
        fallReflector.material as THREE.Material,
        null as unknown as THREE.Group,
      );
      return renderCalls.map((c) => c.cameraLayersMask);
    };

    const lidMask = 1 << STAGE_LAYER_LID_REFLECTION;
    const fallMask = 1 << STAGE_LAYER_FALLBOARD_REFLECTION;

    // Frame 1 (initial render): both reflectors render and configure their reflection camera layers
    controller.update(physics, 0.016, { reducedMotion: false, camMoving: false });
    expect(invokeReflectors()).toEqual([lidMask, fallMask]);
    expect(lidReflector.getReflectionCamera(camera).layers.mask).toBe(lidMask);
    expect(fallReflector.getReflectionCamera(camera).layers.mask).toBe(fallMask);

    // Frame 2 (even, stationary, no key change): only lid renders
    controller.update(physics, 0.032, { reducedMotion: false, camMoving: false });
    expect(invokeReflectors()).toEqual([lidMask]);

    // Frame 3 (odd, stationary, no key change): both skip (fallboard is clean)
    controller.update(physics, 0.048, { reducedMotion: false, camMoving: false });
    expect(invokeReflectors()).toEqual([]);

    // Frame 4 (even, stationary, key depressed): lid renders; fallboard waits for odd frame
    physics.keyDepress[60 - MIN_MIDI] = 0.9;
    controller.update(physics, 0.064, { reducedMotion: false, camMoving: false });
    expect(invokeReflectors()).toEqual([lidMask]);

    // Frame 5 (odd, stationary, fallboard dirty from frame 4): fallboard renders and clears dirty
    controller.update(physics, 0.080, { reducedMotion: false, camMoving: false });
    expect(invokeReflectors()).toEqual([fallMask]);

    // Frame 6 (even, stationary): lid renders
    controller.update(physics, 0.096, { reducedMotion: false, camMoving: false });
    expect(invokeReflectors()).toEqual([lidMask]);

    // Frame 7 (odd, stationary, key still held steady): fallboard skips again
    controller.update(physics, 0.112, { reducedMotion: false, camMoving: false });
    expect(invokeReflectors()).toEqual([]);

    // Frame 8 & 9 (camera moving): BOTH reflectors update every frame regardless of parity or key dirty state
    controller.update(physics, 0.128, { reducedMotion: false, camMoving: true });
    expect(invokeReflectors()).toEqual([lidMask, fallMask]);

    controller.update(physics, 0.144, { reducedMotion: false, camMoving: true });
    expect(invokeReflectors()).toEqual([lidMask, fallMask]);

    controller.dispose();
  });
});
