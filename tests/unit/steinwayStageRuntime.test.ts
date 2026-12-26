import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { GrandPianoPhysics, MIN_MIDI, NOTE_COUNT } from '@/components/grandPiano/stringPhysics';
import { buildNoteStringSpecs, buildStringGeometries } from '@/components/grandPiano/steinwayModelD';
import {
  addFloorShadows,
  createDisposableTracker,
  createStringRig,
  updateKeysAndPedals,
  type KeyGlowConfig,
} from '@/components/grandPiano/steinwayStageRuntime';

const GLB_GLOW: KeyGlowConfig = {
  strikeThreshold: 0.56,
  blackLerp: 0.92,
  whiteLerp: 0.94,
  maxEmissive: 1.18,
  blackEmissiveScale: 1.10,
  whiteEmissiveScale: 0.78,
};

const MODEL_D_GLOW: KeyGlowConfig = {
  strikeThreshold: 0.58,
  blackLerp: 0.88,
  whiteLerp: 0.92,
  maxEmissive: 1.25,
  blackEmissiveScale: 1.05,
  whiteEmissiveScale: 0.72,
};

describe('steinwayStageRuntime', () => {
  describe('createStringRig', () => {
    it('builds string meshes with default and explicit render orders, 88 hit targets, and tracks all GPU resources', () => {
      const noteSpecs = buildNoteStringSpecs();
      const rootDefault = new THREE.Group();
      const trackerDefault = createDisposableTracker();

      const defaultRig = createStringRig({
        root: rootDefault,
        noteSpecs,
        buildGeometries: buildStringGeometries,
        track: trackerDefault.track,
      });

      expect(defaultRig.stateData).toHaveLength(NOTE_COUNT * 4);
      expect(defaultRig.stateTex.image.width).toBe(NOTE_COUNT);
      expect(defaultRig.stateTex.image.height).toBe(1);
      expect(defaultRig.stateTex.minFilter).toBe(THREE.NearestFilter);
      expect(defaultRig.stateTex.magFilter).toBe(THREE.NearestFilter);
      expect(defaultRig.stateTex.generateMipmaps).toBe(false);
      expect(defaultRig.stringCoreMesh.frustumCulled).toBe(false);
      expect(defaultRig.stringHaloMesh.frustumCulled).toBe(false);
      expect(defaultRig.stringCoreMesh.renderOrder).toBe(0);
      expect(defaultRig.stringHaloMesh.renderOrder).toBe(0);

      // 88 pluck hit strips aligned to noteSpecs
      expect(defaultRig.stringHitTargets).toHaveLength(NOTE_COUNT);
      const bassSpec = noteSpecs[0];
      const trebleSpec = noteSpecs[NOTE_COUNT - 1];
      const bassStrip = defaultRig.stringHitTargets[0];
      const trebleStrip = defaultRig.stringHitTargets[NOTE_COUNT - 1];

      expect(bassSpec.isBass).toBe(true);
      expect(bassStrip.userData).toEqual({ pitch: MIN_MIDI, kind: 'string' });
      expect(bassStrip.scale.x).toBeCloseTo(0.0155, 6);
      expect(bassStrip.scale.y).toBeCloseTo(bassSpec.front.distanceTo(bassSpec.bridge), 6);
      const bassMid = bassSpec.front.clone().lerp(bassSpec.bridge, 0.5);
      expect(bassStrip.position.x).toBeCloseTo(bassMid.x, 6);
      expect(bassStrip.position.y).toBeCloseTo(bassMid.y + 0.004, 6);
      expect(bassStrip.position.z).toBeCloseTo(bassMid.z, 6);

      expect(trebleSpec.isBass).toBe(false);
      expect(trebleStrip.userData).toEqual({ pitch: MIN_MIDI + NOTE_COUNT - 1, kind: 'string' });
      expect(trebleStrip.scale.x).toBeCloseTo(0.0135, 6);
      expect(trebleStrip.scale.y).toBeCloseTo(trebleSpec.front.distanceTo(trebleSpec.bridge), 6);

      // 7 disposables: stateTex, coreGeo, haloGeo, stringCoreMat, stringHaloMat, hitPlaneGeo, hitMat
      expect(trackerDefault.disposables).toHaveLength(7);
      const disposeSpies = trackerDefault.disposables.map((item) => vi.spyOn(item, 'dispose'));
      trackerDefault.disposeAll();
      for (const spy of disposeSpies) {
        expect(spy).toHaveBeenCalledTimes(1);
      }

      // Explicit renderOrder for GLB model
      const rootGlb = new THREE.Group();
      const trackerGlb = createDisposableTracker();
      const glbRig = createStringRig({
        root: rootGlb,
        noteSpecs,
        buildGeometries: () => ({
          coreGeo: new THREE.BufferGeometry(),
          haloGeo: new THREE.BufferGeometry(),
        }),
        track: trackerGlb.track,
        coreRenderOrder: 2,
        haloRenderOrder: 3,
      });
      expect(glbRig.stringCoreMesh.renderOrder).toBe(2);
      expect(glbRig.stringHaloMesh.renderOrder).toBe(3);
      trackerGlb.disposeAll();
    });

    it('packs RGBA physics state accurately and syncs shader uniforms', () => {
      const noteSpecs = buildNoteStringSpecs();
      const root = new THREE.Group();
      const { track, disposeAll } = createDisposableTracker();
      const rig = createStringRig({
        root,
        noteSpecs,
        buildGeometries: () => ({
          coreGeo: new THREE.BufferGeometry(),
          haloGeo: new THREE.BufferGeometry(),
        }),
        track,
      });

      const physics = new GrandPianoPhysics();
      // Note 0: normal values
      physics.strikeEnergy[0] = 0.5;
      physics.sympEnergy[0] = 0.25;
      physics.harmonicMode[0] = 3;
      physics.handTag[0] = 2;
      physics.damperLift[0] = 1.0;

      // Note 1: boundary clamping (values above max / below min)
      physics.strikeEnergy[1] = 1.5;
      physics.sympEnergy[1] = 2.0;
      physics.harmonicMode[1] = 20;
      physics.handTag[1] = 7;
      physics.damperLift[1] = 1.4;

      // Note 2: harmonicMode 0 clamps up to 1
      physics.harmonicMode[2] = 0;
      physics.handTag[2] = 0;

      const prevVersion = rig.stateTex.version;
      rig.updateStrings(physics, 12.5, { reducedMotion: true });

      expect(rig.stateTex.version).toBe(prevVersion + 1);
      // Note 0
      expect(rig.stateData[0]).toBe(Math.round(0.5 * 255));
      expect(rig.stateData[1]).toBe(Math.round(0.25 * 255));
      expect(rig.stateData[2]).toBe((2 << 4) | 3);
      expect(rig.stateData[3]).toBe(255);

      // Note 1 (clamped)
      expect(rig.stateData[4]).toBe(255);
      expect(rig.stateData[5]).toBe(255);
      expect(rig.stateData[6]).toBe((3 << 4) | 15);
      expect(rig.stateData[7]).toBe(255);

      // Note 2 (mode clamped to >= 1)
      expect(rig.stateData[10]).toBe(1);

      // Uniform sync on both materials
      expect(rig.stringCoreMat.uniforms.uTime.value).toBe(12.5);
      expect(rig.stringCoreMat.uniforms.uResonanceVis.value).toBe(1);
      expect(rig.stringCoreMat.uniforms.uReducedMotion.value).toBe(1);
      expect(rig.stringHaloMat.uniforms.uTime.value).toBe(12.5);
      expect(rig.stringHaloMat.uniforms.uResonanceVis.value).toBe(1);
      expect(rig.stringHaloMat.uniforms.uReducedMotion.value).toBe(1);

      rig.updateStrings(physics, 15.25, { reducedMotion: false });
      expect(rig.stringCoreMat.uniforms.uTime.value).toBe(15.25);
      expect(rig.stringCoreMat.uniforms.uReducedMotion.value).toBe(0);
      expect(rig.stringHaloMat.uniforms.uTime.value).toBe(15.25);
      expect(rig.stringHaloMat.uniforms.uReducedMotion.value).toBe(0);

      disposeAll();
    });
  });

  describe('addFloorShadows', () => {
    it('creates four contact shadow discs and a directional floor shadow plane with explicit configs', () => {
      const root = new THREE.Group();
      const { disposables, track, disposeAll } = createDisposableTracker();
      const preCreatedTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);

      const { contactShadowMeshes, floorShadow } = addFloorShadows({
        root,
        track,
        contactOpacity: 0.72,
        legDiscScale: 0.25,
        planeSize: 7.2,
        shadowColor: '#2b1e11',
        shadowOpacity: 0.20,
        contactShadowTex: preCreatedTex,
      });

      expect(contactShadowMeshes).toHaveLength(4);
      expect(contactShadowMeshes[0].position.toArray()).toEqual([-0.64, 0.002, 0.87]);
      expect(contactShadowMeshes[0].scale.toArray()).toEqual([0.25, 0.25, 1]);
      expect(contactShadowMeshes[1].position.toArray()).toEqual([0.64, 0.002, 0.87]);
      expect(contactShadowMeshes[2].position.toArray()).toEqual([-0.31, 0.002, -1.23]);
      expect(contactShadowMeshes[3].position.toArray()).toEqual([0.0, 0.002, 0.89]);
      expect(contactShadowMeshes[3].scale.toArray()).toEqual([0.44, 0.30, 1]);

      const contactMat = contactShadowMeshes[0].material as THREE.MeshBasicMaterial;
      expect(contactMat.map).toBe(preCreatedTex);
      expect(contactMat.opacity).toBeCloseTo(0.72, 6);
      expect(contactMat.transparent).toBe(true);
      expect(contactMat.depthWrite).toBe(false);

      expect(floorShadow.receiveShadow).toBe(true);
      expect(floorShadow.position.toArray()).toEqual([0, 0.001, -0.20]);
      expect(floorShadow.rotation.x).toBeCloseTo(-Math.PI / 2, 6);
      const floorGeo = floorShadow.geometry as THREE.PlaneGeometry;
      expect(floorGeo.parameters.width).toBe(7.2);
      expect(floorGeo.parameters.height).toBe(7.2);
      const floorMat = floorShadow.material as THREE.ShadowMaterial;
      expect(floorMat.color.getHexString()).toBe('2b1e11');
      expect(floorMat.opacity).toBeCloseTo(0.20, 6);

      // 4 newly created disposables (contactShadowGeo, contactShadowMat, floorShadowGeo, floorShadowMat);
      // preCreatedTex is NOT double-tracked.
      expect(disposables).toHaveLength(4);
      expect(disposables).not.toContain(preCreatedTex);

      disposeAll();
      preCreatedTex.dispose();
    });
  });

  describe('updateKeysAndPedals', () => {
    function createKeyRig() {
      const keyObjects: Array<THREE.Object3D | null> = new Array(NOTE_COUNT).fill(null);
      const keyMaterials: Array<THREE.MeshStandardMaterial | null> = new Array(NOTE_COUNT).fill(null);
      const keyBaseColors: THREE.Color[] = new Array(NOTE_COUNT);
      const keyIsBlack: boolean[] = new Array(NOTE_COUNT).fill(false);

      // Populate index 0 (white), index 1 (black), index 2 (white), leave index 3 null
      const whiteBase = new THREE.Color('#ebe3d4');
      const blackBase = new THREE.Color('#0b0c0f');
      for (const [idx, isBlack] of [
        [0, false],
        [1, true],
        [2, false],
      ] as const) {
        keyObjects[idx] = new THREE.Object3D();
        keyBaseColors[idx] = (isBlack ? blackBase : whiteBase).clone();
        keyMaterials[idx] = new THREE.MeshStandardMaterial({
          color: keyBaseColors[idx].clone(),
          emissive: '#000000',
          emissiveIntensity: 0,
        });
        keyIsBlack[idx] = isBlack;
      }

      const pedalObjects: Array<THREE.Object3D | null> = [
        new THREE.Object3D(),
        null,
        new THREE.Object3D(),
      ];

      return { keyObjects, keyMaterials, keyBaseColors, keyIsBlack, pedalObjects };
    }

    it('updates key depression, glow activation/reset, and pedal rotations with nullable entries', () => {
      const rig = createKeyRig();
      const physics = new GrandPianoPhysics();

      // White key 0: RH depressed fully
      physics.keyDepress[0] = 1.0;
      physics.strikeEnergy[0] = 0.8;
      physics.handTag[0] = 1;

      // Black key 1: Manual key depressed
      physics.keyDepress[1] = 0.8;
      physics.strikeEnergy[1] = 0.9;
      physics.handTag[1] = 3;

      // White key 2: LH triggered only by strike threshold (0.57 triggers GLB 0.56 but not Model D 0.58)
      physics.keyDepress[2] = 0;
      physics.strikeEnergy[2] = 0.57;
      physics.handTag[2] = 2;

      physics.unaCordaDepth = 0.5;
      physics.sostenutoDepth = 0.75;
      physics.sustainDepth = 1.0;

      updateKeysAndPedals(physics, rig, GLB_GLOW);

      // Depression angles: white 0.092, black 0.105
      expect(rig.keyObjects[0]!.rotation.x).toBeCloseTo(0.092, 6);
      expect(rig.keyObjects[1]!.rotation.x).toBeCloseTo(0.8 * 0.105, 6);

      // White key 0 glow (RH)
      const mat0 = rig.keyMaterials[0]!;
      expect(mat0.emissive.getHexString()).toBe('ff5e18');
      expect(mat0.emissiveIntensity).toBeCloseTo(1.0 * 0.78 + 0.8 * 0.22, 6);
      const expectedWhite0 = rig.keyBaseColors[0]
        .clone()
        .lerp(new THREE.Color('#ff7b2e'), 0.94);
      expect(mat0.color.r).toBeCloseTo(expectedWhite0.r, 5);
      expect(mat0.color.g).toBeCloseTo(expectedWhite0.g, 5);
      expect(mat0.color.b).toBeCloseTo(expectedWhite0.b, 5);

      // Black key 1 glow (Manual)
      const mat1 = rig.keyMaterials[1]!;
      expect(mat1.emissive.getHexString()).toBe('ff6e20');
      expect(mat1.emissiveIntensity).toBeCloseTo(0.8 * 1.10 + 0.9 * 0.22, 6);

      // White key 2 glow (LH, strike 0.57 > 0.56 => keyLit = 0.022 > 0.02)
      const mat2 = rig.keyMaterials[2]!;
      expect(mat2.emissive.getHexString()).toBe('e88a18');
      expect(mat2.emissiveIntensity).toBeGreaterThan(0);

      // Pedals (index 1 is null and safely skipped)
      expect(rig.pedalObjects[0]!.rotation.x).toBeCloseTo(0.5 * 0.22, 6);
      expect(rig.pedalObjects[2]!.rotation.x).toBeCloseTo(1.0 * 0.26, 6);

      // Now run Model D config: strike 0.57 <= 0.58 => key 2 resets back to base color & emissiveIntensity 0
      updateKeysAndPedals(physics, rig, MODEL_D_GLOW);
      expect(mat2.emissiveIntensity).toBe(0);
      expect(mat2.color.getHex()).toBe(rig.keyBaseColors[2].getHex());

      // Release key 0 and verify reset
      physics.keyDepress[0] = 0;
      physics.strikeEnergy[0] = 0;
      updateKeysAndPedals(physics, rig, GLB_GLOW);
      expect(rig.keyObjects[0]!.rotation.x).toBe(0);
      expect(mat0.emissiveIntensity).toBe(0);
      expect(mat0.color.getHex()).toBe(rig.keyBaseColors[0].getHex());

      // Verify maxEmissive clamping for both configs
      physics.keyDepress[1] = 1.0;
      physics.strikeEnergy[1] = 1.0;
      updateKeysAndPedals(physics, rig, GLB_GLOW);
      expect(mat1.emissiveIntensity).toBeCloseTo(1.18, 6);
      updateKeysAndPedals(physics, rig, MODEL_D_GLOW);
      expect(mat1.emissiveIntensity).toBeCloseTo(1.25, 6);

      // Clean up test materials
      for (const m of rig.keyMaterials) m?.dispose();
    });

    it('invokes optional onKeyUpdated with depress, emissiveIntensity, and activeHand', () => {
      const physics = new GrandPianoPhysics();
      const keyObjects: Array<THREE.Object3D | null> = Array.from(
        { length: NOTE_COUNT },
        () => null,
      );
      const keyMaterials: Array<THREE.MeshStandardMaterial | null> = Array.from(
        { length: NOTE_COUNT },
        () => null,
      );
      const keyBaseColors = Array.from({ length: NOTE_COUNT }, () => new THREE.Color('#f7f4ec'));
      const keyIsBlack = Array.from({ length: NOTE_COUNT }, () => false);

      keyObjects[0] = new THREE.Object3D();
      keyMaterials[0] = new THREE.MeshStandardMaterial({ color: keyBaseColors[0].clone() });
      keyObjects[1] = new THREE.Object3D();
      keyMaterials[1] = new THREE.MeshStandardMaterial({ color: keyBaseColors[1].clone() });

      physics.keyDepress[0] = 0.5;
      physics.strikeEnergy[0] = 0.4;
      physics.handTag[0] = 2; // LH

      physics.keyDepress[1] = 0;
      physics.strikeEnergy[1] = 0;
      physics.handTag[1] = 1; // Unlit -> activeHand should be 0

      const calls: Array<[number, number, number, number]> = [];
      updateKeysAndPedals(
        physics,
        {
          keyObjects,
          keyMaterials,
          keyBaseColors,
          keyIsBlack,
          pedalObjects: [null, null, null],
          onKeyUpdated: (index, dep, emissiveIntensity, activeHand) => {
            calls.push([index, dep, emissiveIntensity, activeHand]);
          },
        },
        GLB_GLOW,
      );

      expect(calls).toHaveLength(2);
      expect(calls[0][0]).toBe(0);
      expect(calls[0][1]).toBeCloseTo(0.5, 6);
      expect(calls[0][2]).toBeCloseTo(0.5 * 0.78 + 0.4 * 0.22, 6);
      expect(calls[0][3]).toBe(2);

      expect(calls[1]).toEqual([1, 0, 0, 0]);

      for (const m of keyMaterials) m?.dispose();
    });
  });
});
