import * as THREE from 'three';
import { NOTE_COUNT, type GrandPianoPhysics } from './stringPhysics';
import type { NoteStringGeometry } from './steinwayModelD';
import { createContactShadowTexture } from './textures';
import { createStringCoreMaterial, createStringHaloMaterial } from './stringShaders';

export interface Disposable {
  dispose: () => void;
}

export type TrackDisposable = <T extends Disposable>(item: T) => T;

export function createDisposableTracker(): {
  disposables: Disposable[];
  track: TrackDisposable;
  disposeAll: () => void;
} {
  const disposables: Disposable[] = [];
  const track: TrackDisposable = <T extends Disposable>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const disposeAll = () => {
    for (const item of disposables) item.dispose();
  };
  return { disposables, track, disposeAll };
}

export interface StringRigOptions {
  root: THREE.Group;
  noteSpecs: NoteStringGeometry[];
  buildGeometries: (specs: NoteStringGeometry[]) => {
    coreGeo: THREE.BufferGeometry;
    haloGeo: THREE.BufferGeometry;
  };
  track: TrackDisposable;
  coreRenderOrder?: number;
  haloRenderOrder?: number;
}

export interface StringRig {
  stateData: Uint8Array;
  stateTex: THREE.DataTexture;
  stringCoreMat: THREE.ShaderMaterial;
  stringHaloMat: THREE.ShaderMaterial;
  stringCoreMesh: THREE.Mesh;
  stringHaloMesh: THREE.Mesh;
  stringHitTargets: THREE.Object3D[];
  updateStrings: (
    physics: GrandPianoPhysics,
    elapsedSec: number,
    options: { reducedMotion: boolean },
  ) => void;
}

export function createStringRig(options: StringRigOptions): StringRig {
  const {
    root,
    noteSpecs,
    buildGeometries,
    track,
    coreRenderOrder = 0,
    haloRenderOrder = 0,
  } = options;

  const stateData = new Uint8Array(NOTE_COUNT * 4);
  const stateTex = track(
    new THREE.DataTexture(stateData, NOTE_COUNT, 1, THREE.RGBAFormat, THREE.UnsignedByteType),
  );
  stateTex.minFilter = THREE.NearestFilter;
  stateTex.magFilter = THREE.NearestFilter;
  stateTex.generateMipmaps = false;
  stateTex.needsUpdate = true;

  const { coreGeo, haloGeo } = buildGeometries(noteSpecs);
  track(coreGeo);
  track(haloGeo);
  const stringCoreMat = track(createStringCoreMaterial(stateTex));
  const stringHaloMat = track(createStringHaloMaterial(stateTex));
  const stringCoreMesh = new THREE.Mesh(coreGeo, stringCoreMat);
  const stringHaloMesh = new THREE.Mesh(haloGeo, stringHaloMat);
  stringCoreMesh.frustumCulled = false;
  stringHaloMesh.frustumCulled = false;
  stringCoreMesh.renderOrder = coreRenderOrder;
  stringHaloMesh.renderOrder = haloRenderOrder;
  root.add(stringCoreMesh, stringHaloMesh);

  // Invisible per-note pluck hit strips aligned 1:1 with the sounding strings
  const stringHitTargets: THREE.Object3D[] = [];
  const hitPlaneGeo = track(new THREE.PlaneGeometry(1, 1));
  const hitMat = track(new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
  const stringHitGroup = new THREE.Group();
  for (const s of noteSpecs) {
    const mid = s.front.clone().lerp(s.bridge, 0.5);
    const span = s.front.distanceTo(s.bridge);
    const angle = Math.atan2(s.bridge.x - s.front.x, s.bridge.z - s.front.z);
    const width = s.isBass ? 0.0155 : 0.0135;
    const strip = new THREE.Mesh(hitPlaneGeo, hitMat);
    strip.position.set(mid.x, mid.y + 0.004, mid.z);
    strip.rotation.order = 'YXZ';
    strip.rotation.y = angle;
    strip.rotation.x = -Math.PI / 2;
    strip.scale.set(width, span, 1);
    strip.userData = { pitch: s.midi, kind: 'string' };
    stringHitGroup.add(strip);
    stringHitTargets.push(strip);
  }
  root.add(stringHitGroup);

  function updateStrings(
    physics: GrandPianoPhysics,
    elapsedSec: number,
    updateOpts: { reducedMotion: boolean },
  ) {
    for (let i = 0; i < NOTE_COUNT; i++) {
      const o = i * 4;
      stateData[o] = Math.min(255, Math.round(physics.strikeEnergy[i] * 255));
      stateData[o + 1] = Math.min(255, Math.round(physics.sympEnergy[i] * 255));
      const modeBits = Math.max(1, Math.min(15, Math.round(physics.harmonicMode[i])));
      const handBits = Math.min(3, physics.handTag[i]);
      stateData[o + 2] = (handBits << 4) | modeBits;
      stateData[o + 3] = Math.min(255, Math.round(physics.damperLift[i] * 255));
    }
    stateTex.needsUpdate = true;

    const reducedMotion = updateOpts.reducedMotion ? 1 : 0;
    stringCoreMat.uniforms.uTime.value = elapsedSec;
    stringCoreMat.uniforms.uResonanceVis.value = 1;
    stringCoreMat.uniforms.uReducedMotion.value = reducedMotion;

    stringHaloMat.uniforms.uTime.value = elapsedSec;
    stringHaloMat.uniforms.uResonanceVis.value = 1;
    stringHaloMat.uniforms.uReducedMotion.value = reducedMotion;
  }

  return {
    stateData,
    stateTex,
    stringCoreMat,
    stringHaloMat,
    stringCoreMesh,
    stringHaloMesh,
    stringHitTargets,
    updateStrings,
  };
}

export interface FloorShadowOptions {
  root: THREE.Group;
  track: TrackDisposable;
  contactOpacity: number;
  legDiscScale: number;
  planeSize: number;
  shadowColor: string;
  shadowOpacity: number;
  contactShadowTex?: THREE.Texture;
}

export function addFloorShadows(options: FloorShadowOptions): {
  contactShadowMeshes: THREE.Mesh[];
  floorShadow: THREE.Mesh;
} {
  const {
    root,
    track,
    contactOpacity,
    legDiscScale,
    planeSize,
    shadowColor,
    shadowOpacity,
    contactShadowTex,
  } = options;

  const tex = contactShadowTex ?? track(createContactShadowTexture());
  const contactShadowGeo = track(new THREE.PlaneGeometry(1, 1));
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: contactOpacity,
    }),
  );

  const contactShadowMeshes: THREE.Mesh[] = [];
  const addContactShadow = (x: number, z: number, sx: number, sz: number) => {
    const disc = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.002, z);
    disc.scale.set(sx, sz, 1);
    root.add(disc);
    contactShadowMeshes.push(disc);
  };

  addContactShadow(-0.64, 0.87, legDiscScale, legDiscScale);
  addContactShadow(0.64, 0.87, legDiscScale, legDiscScale);
  addContactShadow(-0.31, -1.23, legDiscScale, legDiscScale);
  addContactShadow(0.0, 0.89, 0.44, 0.3);

  const floorShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(planeSize, planeSize)),
    track(new THREE.ShadowMaterial({ color: shadowColor, opacity: shadowOpacity })),
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.set(0, 0.001, -0.2);
  floorShadow.receiveShadow = true;
  root.add(floorShadow);

  return { contactShadowMeshes, floorShadow };
}

export interface KeyGlowConfig {
  strikeThreshold: number;
  blackLerp: number;
  whiteLerp: number;
  maxEmissive: number;
  blackEmissiveScale: number;
  whiteEmissiveScale: number;
}

export interface KeysAndPedalsRig {
  keyObjects: ReadonlyArray<THREE.Object3D | null>;
  keyMaterials: ReadonlyArray<THREE.MeshStandardMaterial | null>;
  keyBaseColors: ReadonlyArray<THREE.Color>;
  keyIsBlack: ReadonlyArray<boolean>;
  pedalObjects: ReadonlyArray<THREE.Object3D | null>;
  onKeyUpdated?: (
    index: number,
    depress: number,
    emissiveIntensity: number,
    activeHand: number,
  ) => void;
}

const STRIKE_RH_COL = new THREE.Color('#ff5e18');
const STRIKE_LH_COL = new THREE.Color('#e88a18');
const STRIKE_MANUAL_COL = new THREE.Color('#ff6e20');
const KEY_GLOW_WHITE_RH = new THREE.Color('#ff7b2e');
const KEY_GLOW_WHITE_LH = new THREE.Color('#f5a638');
const KEY_GLOW_WHITE_MANUAL = new THREE.Color('#ff8434');
const KEY_GLOW_BLACK_RH = new THREE.Color('#ff9d48');
const KEY_GLOW_BLACK_LH = new THREE.Color('#ffc458');
const KEY_GLOW_BLACK_MANUAL = new THREE.Color('#ffad52');

export function updateKeysAndPedals(
  physics: GrandPianoPhysics,
  rig: KeysAndPedalsRig,
  glow: KeyGlowConfig,
): void {
  const { keyObjects, keyMaterials, keyBaseColors, keyIsBlack, pedalObjects, onKeyUpdated } = rig;

  for (let i = 0; i < NOTE_COUNT; i++) {
    const keyObj = keyObjects[i];
    const mat = keyMaterials[i];
    if (!keyObj || !mat) continue;

    const dep = physics.keyDepress[i];
    const isBlack = keyIsBlack[i];
    keyObj.rotation.x = dep * (isBlack ? 0.105 : 0.092);

    const strike = physics.strikeEnergy[i];
    const keyLit = Math.max(
      dep,
      strike > glow.strikeThreshold ? (strike - glow.strikeThreshold) * 2.2 : 0,
    );
    let nextHand = 0;
    if (keyLit > 0.02) {
      const h = physics.handTag[i];
      nextHand = h;
      const emCol = h === 3 ? STRIKE_MANUAL_COL : h === 2 ? STRIKE_LH_COL : STRIKE_RH_COL;
      const surfCol = isBlack
        ? h === 3
          ? KEY_GLOW_BLACK_MANUAL
          : h === 2
            ? KEY_GLOW_BLACK_LH
            : KEY_GLOW_BLACK_RH
        : h === 3
          ? KEY_GLOW_WHITE_MANUAL
          : h === 2
            ? KEY_GLOW_WHITE_LH
            : KEY_GLOW_WHITE_RH;
      mat.color
        .copy(keyBaseColors[i])
        .lerp(surfCol, Math.min(1, keyLit * (isBlack ? glow.blackLerp : glow.whiteLerp)));
      mat.emissive.copy(emCol);
      mat.emissiveIntensity = Math.min(
        glow.maxEmissive,
        keyLit * (isBlack ? glow.blackEmissiveScale : glow.whiteEmissiveScale) + strike * 0.22,
      );
    } else if (mat.emissiveIntensity !== 0) {
      mat.color.copy(keyBaseColors[i]);
      mat.emissiveIntensity = 0;
    }

    onKeyUpdated?.(i, dep, mat.emissiveIntensity, nextHand);
  }

  if (pedalObjects[0]) pedalObjects[0].rotation.x = physics.unaCordaDepth * 0.22;
  if (pedalObjects[1]) pedalObjects[1].rotation.x = physics.sostenutoDepth * 0.22;
  if (pedalObjects[2]) pedalObjects[2].rotation.x = physics.sustainDepth * 0.26;
}
