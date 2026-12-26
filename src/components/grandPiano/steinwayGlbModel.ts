import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { pianoKeys } from '../pianoKeys';
import { UNDAMPED_TREBLE_MIDI } from '../../engine/performance/playback';
import { MIN_MIDI, NOTE_COUNT, type GrandPianoPhysics } from './stringPhysics';
import {
  buildNoteStringSpecs,
  buildStringGeometries,
  sampleConcertLidXZ,
  type SteinwayModelController,
} from './steinwayModelD';
import { createContactShadowTexture } from './textures';
import { createStringCoreMaterial, createStringHaloMaterial } from './stringShaders';

export const STAGE_LAYER_MAIN = 0;
export const STAGE_LAYER_LID_REFLECTION = 1;
export const STAGE_LAYER_FALLBOARD_REFLECTION = 2;

const FALLBOARD_REFLECTION_STATIC_NAMES = new Set([
  'Cheek_Left',
  'Cheek_Right',
  'Keybed_Felt',
]);

const LID_REFLECTION_STATIC_NAMES = new Set([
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
]);

/**
 * True Physical Schlick-Fresnel Piano Lacquer Reflection Shader (AdditiveBlending).
 * Renders ONLY the real-time reflected geometry (over a black void during the reflection pass)
 * weighted by authentic polyester-lacquer Fresnel (IOR ~1.52) so the real 3D jet-black curved
 * Fallboard & Concert Lid preserve their native studio HDRI bevels with ZERO grey sticker edge
 * and ZERO frosted-glass background washout!
 */
function createPianoLacquerReflectorShader(options: {
  baseTint?: THREE.Color;
  f0: number;
  maxRefl: number;
  fresnelPow: number;
  edgeFeatherY: number;
  edgeFeatherX: number;
  tint: THREE.Color;
}) {
  return {
    name: 'SteinwayLacquerReflectorShader',
    uniforms: {
      color: { value: options.tint.clone() },
      uBaseTint: { value: (options.baseTint ?? new THREE.Color(0x000000)).clone() },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      uF0: { value: options.f0 },
      uMaxRefl: { value: options.maxRefl },
      uFresnelPow: { value: options.fresnelPow },
      uFeatherY: { value: options.edgeFeatherY },
      uFeatherX: { value: options.edgeFeatherX },
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      varying vec4 vUv;
      varying vec2 vLocalUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      #include <common>
      #include <logdepthbuf_pars_vertex>

      void main() {
        vUv = textureMatrix * vec4(position, 1.0);
        vLocalUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
        #include <logdepthbuf_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform vec3 uBaseTint;
      uniform sampler2D tDiffuse;
      uniform float uF0;
      uniform float uMaxRefl;
      uniform float uFresnelPow;
      uniform float uFeatherY;
      uniform float uFeatherX;

      varying vec4 vUv;
      varying vec2 vLocalUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      #include <logdepthbuf_pars_fragment>

      void main() {
        #include <logdepthbuf_fragment>

        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float fresnel = uF0 + (uMaxRefl - uF0) * pow(1.0 - ndotv, uFresnelPow);

        vec3 refl = texture2DProj(tDiffuse, vUv).rgb * color;

        float mask = 1.0;
        if (uFeatherY > 0.001) {
          mask *= smoothstep(0.0, uFeatherY, vLocalUv.y) * smoothstep(1.0, 1.0 - uFeatherY, vLocalUv.y);
        }
        if (uFeatherX > 0.001) {
          mask *= smoothstep(0.0, uFeatherX, vLocalUv.x) * smoothstep(1.0, 1.0 - uFeatherX, vLocalUv.x);
        }

        gl_FragColor = vec4(uBaseTint + refl * fresnel * mask, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  };
}

function buildLidMirrorGeometry(): THREE.ShapeGeometry {
  // Exact Steinway concert lid silhouette inset slightly inside the beveled black rim
  // in Lid_Pivot local coordinates (x shifted +0.77).
  // Shape lives in XY with y = +z so rotating +90 deg around X puts it at (x, 0, +z)
  // with local +Z normal pointing straight DOWN (-Y) into the golden harp & strings.
  const raw = sampleConcertLidXZ();
  // Shrink 1.6% toward lid centroid so the beveled ebony outer edge frames the mirror seamlessly
  let cx = 0;
  let cz = 0;
  for (const [x, z] of raw) {
    cx += x;
    cz += z;
  }
  cx /= raw.length;
  cz /= raw.length;
  const pts = raw.map(
    ([x, z]) => [cx + (x - cx) * 0.975 + 0.77, cz + (z - cz) * 0.975] as [number, number],
  );
  // Ensure CCW winding in XY for outward (+Z -> -Y) facing normal
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    area += x0 * y1 - x1 * y0;
  }
  const ordered = area < 0 ? pts.slice().reverse() : pts;
  const shape = new THREE.Shape();
  ordered.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/**
 * Loads the Blender-sculpted, Cycles-AO-baked Steinway Model D-274 GLB,
 * enhances PBR clearcoat/AO/HDRI reflections, mounts live Fresnel obsidian
 * mirror Reflectors on both the open Concert Lid and concave Fallboard, and
 * binds all 88 notched keys, 68 dampers, 88 hammers, 3 pedals & 243 GLSL strings.
 */
export async function loadSteinwayGlbModel(options: {
  glbUrl?: string;
  dracoPath?: string;
  mobile?: boolean;
  signal?: AbortSignal;
} = {}): Promise<SteinwayModelController> {
  const glbUrl = options.glbUrl ?? '/grand/steinway-d274.glb';
  const dracoPath = options.dracoPath ?? '/draco/';
  const mobile = Boolean(options.mobile);

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(dracoPath);
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  const gltf = await new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>((resolve, reject) => {
    if (options.signal?.aborted) {
      dracoLoader.dispose();
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const onAbort = () => {
      dracoLoader.dispose();
      reject(new DOMException('Aborted', 'AbortError'));
    };
    options.signal?.addEventListener('abort', onAbort, { once: true });

    gltfLoader
      .loadAsync(glbUrl)
      .then((res) => {
        options.signal?.removeEventListener('abort', onAbort);
        dracoLoader.dispose();
        resolve(res);
      })
      .catch((err) => {
        options.signal?.removeEventListener('abort', onAbort);
        dracoLoader.dispose();
        reject(err);
      });
  });

  return buildSteinwayGlbController(gltf.scene, { mobile });
}

/**
 * Configures a loaded Steinway Model D-274 scene graph: tunes PBR materials,
 * replaces the 448 individual hammer/damper meshes with 6 InstancedMesh batches,
 * assigns Three.js camera layers for scoped lid/fallboard reflections, mounts
 * staggered Fresnel reflectors, and binds real-time key/action/string animation.
 */
export function buildSteinwayGlbController(
  modelRoot: THREE.Object3D,
  options: { mobile?: boolean } = {},
): SteinwayModelController {
  const mobile = Boolean(options.mobile);

  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  root.add(modelRoot);

  // Track every GLB geometry/material/texture for deterministic GPU disposal
  const seenMaterials = new Set<THREE.Material>();
  const seenTextures = new Set<THREE.Texture>();
  const registerMaterial = (mat: THREE.Material) => {
    if (seenMaterials.has(mat)) return;
    seenMaterials.add(mat);
    disposables.push(mat);
    const anyMat = mat as unknown as Record<string, unknown>;
    for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
      const tex = anyMat[key];
      if (tex instanceof THREE.Texture && !seenTextures.has(tex)) {
        seenTextures.add(tex);
        disposables.push(tex);
      }
    }
  };

  // Match Blender 5.3 Cycles Principled BSDF materials 1:1 under studio_salon.hdr + AgX tone mapping!
  // IMPORTANT: Never overwrite `mat.roughness` below 1.0 when `mat.roughnessMap` is attached
  // (in Three.js `roughness * roughnessMap` multiplies, which previously turned satin cast-iron into chrome!).
  const tuneMaterial = (mat: THREE.Material) => {
    registerMaterial(mat);
    if (!(mat instanceof THREE.MeshStandardMaterial)) return;
    const name = mat.name || '';
    const phys = mat instanceof THREE.MeshPhysicalMaterial ? mat : null;

    if (name.startsWith('Steinway_Ebony_Lacquer')) {
      mat.color.setRGB(0.003, 0.003, 0.004);
      // Hand-rubbed liquid polyester lacquer: deep ink-black body from ALL 360 deg angles,
      // catching silky warm recital ceiling highlights without turning white-chrome at grazing angles!
      mat.roughness = 0.036;
      mat.metalness = 0.01;
      mat.envMapIntensity = 0.92;
      if (phys) {
        phys.clearcoat = 1.0;
        phys.clearcoatRoughness = 0.022;
        phys.ior = 1.48;
      }
    } else if (name.startsWith('Steinway_Champagne_Gold_Iron')) {
      // Rich warm burnished Steinway bronze-gold sand-cast iron (never sun-bleached beige!)
      mat.color.set('#d2a44a');
      mat.metalness = 0.78;
      mat.roughness = mat.roughnessMap ? 1.0 : 0.30;
      mat.envMapIntensity = 1.18;
      if (mat.aoMap) mat.aoMapIntensity = 0.90;
      if (phys) {
        phys.clearcoat = 0.24;
        phys.clearcoatRoughness = 0.22;
      }
    } else if (name.startsWith('Sitka_Spruce_Soundboard')) {
      // Warm hand-varnished honey-amber Sitka spruce soundboard (rich depth under indoor recital light)
      mat.color.set('#e0b97a');
      mat.roughness = 0.30;
      mat.envMapIntensity = 0.95;
      if (mat.aoMap) mat.aoMapIntensity = 0.92;
      if (phys) {
        phys.clearcoat = 0.38;
        phys.clearcoatRoughness = 0.18;
      }
    } else if (name.startsWith('Rock_Maple_Veneer') || name.startsWith('Bridge_Rock_Maple')) {
      // Warm oiled rock maple inner rim & pinblock bays (rich natural wood tone with Cycles pin shadows!)
      mat.color.set(name.startsWith('Bridge_Rock_Maple') ? '#c4925c' : '#dbb88e');
      mat.roughness = mat.roughnessMap ? 1.0 : 0.34;
      mat.envMapIntensity = 0.88;
      if (mat.aoMap) mat.aoMapIntensity = 0.92;
      if (phys) {
        phys.clearcoat = 0.28;
        phys.clearcoatRoughness = 0.22;
      }
    } else if (name.startsWith('Concert_Brass')) {
      mat.color.set('#e4b44c');
      mat.metalness = 0.94;
      mat.roughness = 0.16;
      mat.envMapIntensity = 1.25;
      if (phys) {
        phys.clearcoat = 0.30;
        phys.clearcoatRoughness = 0.10;
      }
    } else if (name.startsWith('Blued_Steel_Pin') || name.startsWith('Steel_Wire_Coil')) {
      mat.envMapIntensity = 1.12;
    } else if (name.startsWith('Damper_Ebony')) {
      mat.color.setRGB(0.008, 0.007, 0.008);
      mat.roughness = 0.15;
      mat.envMapIntensity = 0.95;
      if (phys) {
        phys.clearcoat = 0.88;
        phys.clearcoatRoughness = 0.09;
      }
    } else if (name.startsWith('Steinway_Burgundy_Felt') || name.startsWith('Damper_Green_Felt')) {
      mat.roughness = 0.96;
      mat.envMapIntensity = 0.68;
    } else if (name.startsWith('White_Wool_Felt')) {
      mat.roughness = 0.92;
      mat.envMapIntensity = 0.72;
    } else if (name.startsWith('Dark_Interior_Cavity')) {
      mat.color.setRGB(0.002, 0.002, 0.002);
      mat.roughness = 0.98;
      mat.envMapIntensity = 0.10;
    }
  };

  // Named animatable bindings extracted directly from the Blender GLB scene graph
  const keyObjects: Array<THREE.Mesh | null> = new Array(NOTE_COUNT).fill(null);
  const keyMaterials: Array<THREE.MeshStandardMaterial | null> = new Array(NOTE_COUNT).fill(null);
  const keyBaseColors: THREE.Color[] = new Array(NOTE_COUNT);
  const keyIsBlack: boolean[] = new Array(NOTE_COUNT);
  const keyHitTargets: THREE.Object3D[] = [];

  const DAMPER_COUNT = UNDAMPED_TREBLE_MIDI - MIN_MIDI; // 68 (A0..F6)
  const damperSourceMeshes: Array<THREE.Mesh | null> = new Array(DAMPER_COUNT).fill(null);
  const damperAccentSourceMeshes: Array<THREE.Mesh | null> = new Array(DAMPER_COUNT).fill(null);
  const damperFeltSourceMeshes: Array<THREE.Mesh | null> = new Array(DAMPER_COUNT).fill(null);
  const damperWireSourceMeshes: Array<THREE.Mesh | null> = new Array(DAMPER_COUNT).fill(null);
  const damperRestPos: Array<THREE.Vector3 | null> = new Array(DAMPER_COUNT).fill(null);
  const damperRestQuat: Array<THREE.Quaternion | null> = new Array(DAMPER_COUNT).fill(null);
  const damperBaseScale: Array<THREE.Vector3 | null> = new Array(DAMPER_COUNT).fill(null);
  const damperScaleZ = new Float32Array(DAMPER_COUNT).fill(1);

  const hammerSourceMeshes: Array<THREE.Mesh | null> = new Array(NOTE_COUNT).fill(null);
  const hammerCoreSourceMeshes: Array<THREE.Mesh | null> = new Array(NOTE_COUNT).fill(null);
  const hammerRestPos: Array<THREE.Vector3 | null> = new Array(NOTE_COUNT).fill(null);
  const hammerRestEuler: Array<THREE.Euler | null> = new Array(NOTE_COUNT).fill(null);
  const hammerRestScale: Array<THREE.Vector3 | null> = new Array(NOTE_COUNT).fill(null);

  const pedalObjects: Array<THREE.Object3D | null> = [null, null, null];
  let lidPivot: THREE.Object3D | null = null;
  const lidOccluders: THREE.Object3D[] = [];
  let fallboardObj: THREE.Object3D | null = null;

  const NO_CAST_SHADOW_NAMES = new Set([
    'Tuning_Pins',
    'Tuning_Coils',
    'Brass_Agraffes',
    'Brass_Bridge_Pins',
    'Harp_Lag_Bolts',
    'Harp_Washers',
    'Fallboard_Logo',
    'Fallboard_Rosettes',
    'Keylock_Escutcheon',
    'Music_Desk_Tracks',
    'Inner_Maple_Rim',
    'Sitka_Spruce_Soundboard',
    'Pinblock_Maple_Bays',
  ]);

  const parseMidiIndex = (name: string, prefix: string, maxCount: number): number => {
    if (!name.startsWith(prefix)) return -1;
    const midi = Number(name.slice(prefix.length));
    const idx = midi - MIN_MIDI;
    return Number.isInteger(idx) && idx >= 0 && idx < maxCount ? idx : -1;
  };

  modelRoot.traverse((obj) => {
    if (obj.name === 'Lid_Pivot') {
      lidPivot = obj;
    } else if (obj.name === 'Fallboard') {
      fallboardObj = obj;
    } else if (
      obj.name === 'Concert_Lid' ||
      obj.name === 'Concert_Lid_Flap' ||
      obj.name === 'Lid_Piano_Hinge'
    ) {
      lidOccluders.push(obj);
    } else if (obj.name === 'Pedal_0') {
      pedalObjects[0] = obj;
    } else if (obj.name === 'Pedal_1') {
      pedalObjects[1] = obj;
    } else if (obj.name === 'Pedal_2') {
      pedalObjects[2] = obj;
    }

    if (obj instanceof THREE.Mesh) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(tuneMaterial);

      // Collect individual hammer and damper meshes for load-time instancing
      const damperIdx = parseMidiIndex(obj.name, 'Damper_', DAMPER_COUNT);
      if (damperIdx >= 0) {
        damperSourceMeshes[damperIdx] = obj;
        damperRestPos[damperIdx] = obj.position.clone();
        damperRestQuat[damperIdx] = obj.quaternion.clone();
        damperBaseScale[damperIdx] = obj.scale.clone();
        return;
      }
      const damperAccentIdx = parseMidiIndex(obj.name, 'DamperAccent_', DAMPER_COUNT);
      if (damperAccentIdx >= 0) {
        damperAccentSourceMeshes[damperAccentIdx] = obj;
        return;
      }
      const damperFeltIdx = parseMidiIndex(obj.name, 'DamperFelt_', DAMPER_COUNT);
      if (damperFeltIdx >= 0) {
        damperFeltSourceMeshes[damperFeltIdx] = obj;
        return;
      }
      const damperWireIdx = parseMidiIndex(obj.name, 'DamperWire_', DAMPER_COUNT);
      if (damperWireIdx >= 0) {
        damperWireSourceMeshes[damperWireIdx] = obj;
        return;
      }
      const hammerIdx = parseMidiIndex(obj.name, 'Hammer_', NOTE_COUNT);
      if (hammerIdx >= 0) {
        hammerSourceMeshes[hammerIdx] = obj;
        hammerRestPos[hammerIdx] = obj.position.clone();
        hammerRestEuler[hammerIdx] = obj.rotation.clone();
        hammerRestScale[hammerIdx] = obj.scale.clone();
        return;
      }
      const hammerCoreIdx = parseMidiIndex(obj.name, 'HammerCore_', NOTE_COUNT);
      if (hammerCoreIdx >= 0) {
        hammerCoreSourceMeshes[hammerCoreIdx] = obj;
        return;
      }

      disposables.push(obj.geometry);
      obj.receiveShadow = true;
      obj.castShadow = !NO_CAST_SHADOW_NAMES.has(obj.name);

      if (LID_REFLECTION_STATIC_NAMES.has(obj.name)) {
        obj.layers.enable(STAGE_LAYER_LID_REFLECTION);
      }
      if (FALLBOARD_REFLECTION_STATIC_NAMES.has(obj.name)) {
        obj.layers.enable(STAGE_LAYER_FALLBOARD_REFLECTION);
      }

      // Clone per-key material for independent backlit strike illumination & raycast interaction
      if (obj.name.startsWith('Key_')) {
        const midi = Number(obj.name.slice(4));
        const idx = midi - MIN_MIDI;
        if (idx >= 0 && idx < NOTE_COUNT) {
          obj.layers.enable(STAGE_LAYER_FALLBOARD_REFLECTION);
          const info = pianoKeys[idx];
          const isBlack = info.black;
          keyIsBlack[idx] = isBlack;

          const baseMat = (Array.isArray(obj.material) ? obj.material[0] : obj.material) as THREE.MeshStandardMaterial;
          const cloned = baseMat.clone();
          // Subtle authentic ivory micro-variation across the 52 natural keys & rich jet-black ebony sharps
          if (!isBlack) {
            // Bake crisp Cycles-style vertical crevice AO onto key flanks & front overhang underlip
            const posAttr = obj.geometry.getAttribute('position');
            const normAttr = obj.geometry.getAttribute('normal');
            if (posAttr && normAttr) {
              const colors = new Float32Array(posAttr.count * 3);
              for (let v = 0; v < posAttr.count; v++) {
                const vy = posAttr.getY(v);
                const nx = Math.abs(normAttr.getX(v));
                const ny = normAttr.getY(v);
                // Top ivory face stays crisp 1.0; vertical side flanks in the 1.7 mm inter-key gap
                // darken smoothly like real ray-traced inter-key ambient occlusion!
                let ao = 1.0;
                if (ny < 0.65) {
                  const depthT = Math.min(1, Math.max(0, -vy / 0.020));
                  ao = nx > 0.55 ? 0.58 - depthT * 0.28 : 0.86 - depthT * 0.22;
                }
                colors[v * 3] = ao;
                colors[v * 3 + 1] = ao * 0.99;
                colors[v * 3 + 2] = ao * 0.97;
              }
              obj.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
              cloned.vertexColors = true;
            }
            const warmJitter = (((idx * 37) % 11) - 5) * 0.0018;
            cloned.color.set('#ebe3d4').offsetHSL(0, warmJitter * 0.4, warmJitter);
            cloned.roughness = 0.16;
            cloned.metalness = 0.0;
            cloned.envMapIntensity = 0.84;
            if (cloned instanceof THREE.MeshPhysicalMaterial) {
              cloned.clearcoat = 0.70;
              cloned.clearcoatRoughness = 0.12;
            }
          } else {
            cloned.color.set('#0b0c0f');
            cloned.roughness = 0.30;
            cloned.metalness = 0.02;
            cloned.envMapIntensity = 0.82;
            if (cloned instanceof THREE.MeshPhysicalMaterial) {
              cloned.clearcoat = 0.24;
              cloned.clearcoatRoughness = 0.22;
            }
          }
          cloned.emissive.set('#000000');
          cloned.emissiveIntensity = 0;
          disposables.push(cloned);
          obj.material = cloned;

          keyObjects[idx] = obj;
          keyMaterials[idx] = cloned;
          keyBaseColors[idx] = cloned.color.clone();
          obj.userData = { pitch: midi, kind: 'key' };
          keyHitTargets.push(obj);
        }
      }
    }
  });

  // =========================================================================
  // INSTANCED ACTION MESHES (176 HAMMERS + 272 DAMPERS -> 6 INSTANCED BATCHES)
  // =========================================================================
  const instancedMeshes: THREE.InstancedMesh[] = [];
  const tmpMatrix = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpEuler = new THREE.Euler();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();
  const zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

  const createActionInstancedMesh = (
    name: string,
    template: THREE.Mesh | null,
    count: number,
    castShadow: boolean,
  ): THREE.InstancedMesh | null => {
    if (!template) return null;
    disposables.push(template.geometry);
    const inst = new THREE.InstancedMesh(template.geometry, template.material, count);
    inst.name = name;
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    inst.frustumCulled = false;
    inst.layers.enable(STAGE_LAYER_LID_REFLECTION);
    instancedMeshes.push(inst);
    modelRoot.add(inst);
    return inst;
  };

  const disposeNonTemplateGeometries = (
    meshes: Array<THREE.Mesh | null>,
    template: THREE.Mesh | null,
  ) => {
    for (const m of meshes) {
      if (m && m !== template && m.geometry !== template?.geometry) {
        m.geometry.dispose();
      }
    }
  };

  const firstHammerTemplate = hammerSourceMeshes.find((m) => m !== null) ?? null;
  const firstHammerCoreTemplate = hammerCoreSourceMeshes.find((m) => m !== null) ?? null;
  const hammerHeadInst = createActionInstancedMesh('Hammer_Instanced', firstHammerTemplate, NOTE_COUNT, true);
  const hammerCoreInst = createActionInstancedMesh('HammerCore_Instanced', firstHammerCoreTemplate, NOTE_COUNT, true);

  for (let i = 0; i < NOTE_COUNT; i++) {
    const hMesh = hammerSourceMeshes[i];
    const hRest = hammerRestPos[i];
    const hEuler = hammerRestEuler[i];
    const hScale = hammerRestScale[i];
    if (hRest && hEuler && hScale) {
      tmpQuat.setFromEuler(hEuler);
      tmpMatrix.compose(hRest, tmpQuat, hScale);
      hammerHeadInst?.setMatrixAt(i, tmpMatrix);
      hammerCoreInst?.setMatrixAt(i, tmpMatrix);
    } else {
      hammerHeadInst?.setMatrixAt(i, zeroMatrix);
      hammerCoreInst?.setMatrixAt(i, zeroMatrix);
    }
    hMesh?.parent?.remove(hMesh);
    hammerCoreSourceMeshes[i]?.parent?.remove(hammerCoreSourceMeshes[i]!);
  }
  disposeNonTemplateGeometries(hammerSourceMeshes, firstHammerTemplate);
  disposeNonTemplateGeometries(hammerCoreSourceMeshes, firstHammerCoreTemplate);
  if (hammerHeadInst) hammerHeadInst.instanceMatrix.needsUpdate = true;
  if (hammerCoreInst) hammerCoreInst.instanceMatrix.needsUpdate = true;

  const firstDamperTemplate = damperSourceMeshes.find((m) => m !== null) ?? null;
  const firstDamperAccentTemplate = damperAccentSourceMeshes.find((m) => m !== null) ?? null;
  const firstDamperFeltTemplate = damperFeltSourceMeshes.find((m) => m !== null) ?? null;
  const firstDamperWireTemplate = damperWireSourceMeshes.find((m) => m !== null) ?? null;

  const getGeometryLengthZ = (geo: THREE.BufferGeometry): number => {
    if (!geo.boundingBox) geo.computeBoundingBox();
    const box = geo.boundingBox;
    if (!box) return 1;
    return Math.max(1e-6, box.max.z - box.min.z);
  };

  const refDamperLenZ = firstDamperTemplate ? getGeometryLengthZ(firstDamperTemplate.geometry) : 1;
  const damperBodyInst = createActionInstancedMesh('Damper_Instanced', firstDamperTemplate, DAMPER_COUNT, true);
  const damperAccentInst = createActionInstancedMesh('DamperAccent_Instanced', firstDamperAccentTemplate, DAMPER_COUNT, true);
  const damperFeltInst = createActionInstancedMesh('DamperFelt_Instanced', firstDamperFeltTemplate, DAMPER_COUNT, true);
  const damperWireInst = createActionInstancedMesh('DamperWire_Instanced', firstDamperWireTemplate, DAMPER_COUNT, false);

  for (let i = 0; i < DAMPER_COUNT; i++) {
    const dMesh = damperSourceMeshes[i];
    const dRest = damperRestPos[i];
    const dQuat = damperRestQuat[i];
    const dScale = damperBaseScale[i];
    if (dMesh && dRest && dQuat && dScale) {
      const lenZ = getGeometryLengthZ(dMesh.geometry);
      damperScaleZ[i] = lenZ / refDamperLenZ;
      tmpScale.set(dScale.x, dScale.y, dScale.z * damperScaleZ[i]);
      tmpMatrix.compose(dRest, dQuat, tmpScale);
      damperBodyInst?.setMatrixAt(i, tmpMatrix);
      damperAccentInst?.setMatrixAt(i, tmpMatrix);
      damperFeltInst?.setMatrixAt(i, tmpMatrix);

      tmpMatrix.compose(dRest, dQuat, dScale);
      damperWireInst?.setMatrixAt(i, tmpMatrix);
    } else {
      damperBodyInst?.setMatrixAt(i, zeroMatrix);
      damperAccentInst?.setMatrixAt(i, zeroMatrix);
      damperFeltInst?.setMatrixAt(i, zeroMatrix);
      damperWireInst?.setMatrixAt(i, zeroMatrix);
    }
    dMesh?.parent?.remove(dMesh);
    damperAccentSourceMeshes[i]?.parent?.remove(damperAccentSourceMeshes[i]!);
    damperFeltSourceMeshes[i]?.parent?.remove(damperFeltSourceMeshes[i]!);
    damperWireSourceMeshes[i]?.parent?.remove(damperWireSourceMeshes[i]!);
  }
  disposeNonTemplateGeometries(damperSourceMeshes, firstDamperTemplate);
  disposeNonTemplateGeometries(damperAccentSourceMeshes, firstDamperAccentTemplate);
  disposeNonTemplateGeometries(damperFeltSourceMeshes, firstDamperFeltTemplate);
  disposeNonTemplateGeometries(damperWireSourceMeshes, firstDamperWireTemplate);
  if (damperBodyInst) damperBodyInst.instanceMatrix.needsUpdate = true;
  if (damperAccentInst) damperAccentInst.instanceMatrix.needsUpdate = true;
  if (damperFeltInst) damperFeltInst.instanceMatrix.needsUpdate = true;
  if (damperWireInst) damperWireInst.instanceMatrix.needsUpdate = true;

  // =========================================================================
  // LIVE ADDITIVE FRESNEL MIRROR REFLECTORS (CONCERT LID + CONCAVE FALLBOARD)
  // Temporarily clears scene.background to pure black void during reflection pass
  // and blends additively over the real jet-black 3D lacquer meshes -> ZERO grey
  // sticker band, ZERO frosted milkiness, 100% Cycles-grade liquid black mirror!
  // =========================================================================
  const reflectors: Reflector[] = [];
  const savedClearColor = new THREE.Color();
  let camMovingState = true;
  let frameIndex = 0;
  let fallboardDirty = true;

  const wrapDarkVoidReflectionPass = (
    reflector: Reflector,
    layer: number,
    occluders: THREE.Object3D[],
    shouldRender: () => boolean,
    onRendered?: () => void,
  ) => {
    const baseBefore = reflector.onBeforeRender;
    let hasRendered = false;
    reflector.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      const reflectionCamera = reflector.getReflectionCamera(camera);
      reflectionCamera.layers.set(layer);

      if (hasRendered && !camMovingState && !shouldRender()) {
        return;
      }

      const prevBg = scene.background;
      renderer.getClearColor(savedClearColor);
      const prevClearAlpha = renderer.getClearAlpha();
      scene.background = null;
      renderer.setClearColor(0x000000, 1);
      for (const r of reflectors) r.visible = false;
      for (const o of occluders) o.visible = false;
      baseBefore.call(this, renderer, scene, camera, geometry, material, group);
      for (const o of occluders) o.visible = true;
      for (const r of reflectors) r.visible = true;
      scene.background = prevBg;
      renderer.setClearColor(savedClearColor, prevClearAlpha);
      hasRendered = true;
      onRendered?.();
    };
  };

  if (lidPivot) {
    const lidMirrorGeo = track(buildLidMirrorGeometry());
    // Opaque obsidian-black Fresnel mirror replaces Concert_Lid's unoccluded white-wall reflection:
    // dark void reflects pure jet-black polyester lacquer while the golden harp, spruce soundboard
    // and live vibrating glowing strings shimmer vividly inside the glossy black open lid!
    const lidShader = createPianoLacquerReflectorShader({
      baseTint: new THREE.Color(0x020203),
      f0: 0.14,
      maxRefl: 0.56,
      fresnelPow: 3.6,
      edgeFeatherY: 0.0,
      edgeFeatherX: 0.0,
      tint: new THREE.Color('#fff9ee'),
    });
    const lidReflector = new Reflector(lidMirrorGeo, {
      textureWidth: mobile ? 512 : 1024,
      textureHeight: mobile ? 512 : 1024,
      clipBias: 0.001,
      multisample: mobile ? 0 : 4,
      shader: lidShader,
    });
    wrapDarkVoidReflectionPass(
      lidReflector,
      STAGE_LAYER_LID_REFLECTION,
      lidOccluders,
      () => (frameIndex & 1) === 0,
    );

    // Concert_Lid has bevel_depth=0.005 so its underside sits at y=-0.005 in Lid_Pivot space.
    lidReflector.rotation.x = Math.PI / 2;
    lidReflector.position.set(0, -0.0064, 0);
    lidReflector.name = 'Concert_Lid_Mirror';
    (lidPivot as THREE.Object3D).add(lidReflector);
    reflectors.push(lidReflector);
  }

  // Seamless Additive Fresnel Key Reflection on the Concave Black Fallboard
  // (placed cleanly behind the 3D gilded STEINWAY & SONS letters at z=1.033!)
  const fallMirrorGeo = track(new THREE.PlaneGeometry(1.224, 0.078));
  const fallShader = createPianoLacquerReflectorShader({
    f0: 0.16,
    maxRefl: 0.34,
    fresnelPow: 4.5,
    edgeFeatherY: 0.24,
    edgeFeatherX: 0.025,
    tint: new THREE.Color('#f7f4ee'),
  });
  const fallReflector = new Reflector(fallMirrorGeo, {
    textureWidth: mobile ? 256 : 512,
    textureHeight: mobile ? 128 : 256,
    clipBias: 0.0005,
    multisample: mobile ? 0 : 2,
    shader: fallShader,
  });
  const fallMat = fallReflector.material as THREE.ShaderMaterial;
  fallMat.transparent = true;
  fallMat.depthWrite = false;
  fallMat.blending = THREE.AdditiveBlending;
  wrapDarkVoidReflectionPass(
    fallReflector,
    STAGE_LAYER_FALLBOARD_REFLECTION,
    fallboardObj ? [fallboardObj] : [],
    () => (frameIndex & 1) === 1 && fallboardDirty,
    () => {
      fallboardDirty = false;
    },
  );
  fallReflector.position.set(0, 0.818, 1.0312);
  fallReflector.renderOrder = 1;
  fallReflector.name = 'Fallboard_Key_Mirror';
  root.add(fallReflector);
  reflectors.push(fallReflector);

  // =========================================================================
  // 243 PHYSICAL GLSL VIBRATING & SYMPATHETICALLY RESONATING PIANO STRINGS
  // =========================================================================
  const noteSpecs = buildNoteStringSpecs();
  const stateData = new Uint8Array(NOTE_COUNT * 4);
  const stateTex = track(
    new THREE.DataTexture(stateData, NOTE_COUNT, 1, THREE.RGBAFormat, THREE.UnsignedByteType),
  );
  stateTex.minFilter = THREE.NearestFilter;
  stateTex.magFilter = THREE.NearestFilter;
  stateTex.generateMipmaps = false;
  stateTex.needsUpdate = true;

  const { coreGeo, haloGeo } = buildStringGeometries(noteSpecs);
  track(coreGeo);
  track(haloGeo);
  const stringCoreMat = track(createStringCoreMaterial(stateTex));
  const stringHaloMat = track(createStringHaloMaterial(stateTex));
  const stringCoreMesh = new THREE.Mesh(coreGeo, stringCoreMat);
  const stringHaloMesh = new THREE.Mesh(haloGeo, stringHaloMat);
  stringCoreMesh.frustumCulled = false;
  stringHaloMesh.frustumCulled = false;
  stringCoreMesh.renderOrder = 2;
  stringHaloMesh.renderOrder = 3;
  stringCoreMesh.layers.enable(STAGE_LAYER_LID_REFLECTION);
  stringHaloMesh.layers.enable(STAGE_LAYER_LID_REFLECTION);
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

  // =========================================================================
  // GROUNDED STUDIO FLOOR CONTACT SHADOWS & SOFT DIRECTIONAL SHADOW RECEIVER
  // =========================================================================
  const contactShadowTex = track(createContactShadowTexture());
  const contactShadowGeo = track(new THREE.PlaneGeometry(1, 1));
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  const addContactShadow = (x: number, z: number, sx: number, sz: number) => {
    const disc = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.002, z);
    disc.scale.set(sx, sz, 1);
    root.add(disc);
  };
  addContactShadow(-0.64, 0.87, 0.25, 0.25);
  addContactShadow(0.64, 0.87, 0.25, 0.25);
  addContactShadow(-0.31, -1.23, 0.25, 0.25);
  addContactShadow(0.0, 0.89, 0.44, 0.30);

  const floorShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.2, 7.2)),
    track(new THREE.ShadowMaterial({ color: '#2b1e11', opacity: 0.20 })),
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.set(0, 0.001, -0.20);
  floorShadow.receiveShadow = true;
  root.add(floorShadow);

  // =========================================================================
  // PER-FRAME REAL-TIME MECHANICAL & RESONANCE ANIMATION
  // =========================================================================
  const strikeRHCol = new THREE.Color('#ff5e18');
  const strikeLHCol = new THREE.Color('#e88a18');
  const strikeManualCol = new THREE.Color('#ff6e20');
  const keyGlowWhiteRH = new THREE.Color('#ff7b2e');
  const keyGlowWhiteLH = new THREE.Color('#f5a638');
  const keyGlowWhiteManual = new THREE.Color('#ff8434');
  const keyGlowBlackRH = new THREE.Color('#ff9d48');
  const keyGlowBlackLH = new THREE.Color('#ffc458');
  const keyGlowBlackManual = new THREE.Color('#ffad52');

  const prevKeyDepress = new Float32Array(NOTE_COUNT);
  const prevKeyEmissive = new Float32Array(NOTE_COUNT);
  const prevKeyHand = new Uint8Array(NOTE_COUNT);
  const prevHammerPos = new Float32Array(NOTE_COUNT);
  let prevUnaCordaShiftX = 0;
  const prevDamperLift = new Float32Array(DAMPER_COUNT);

  function update(
    physics: GrandPianoPhysics,
    elapsedSec: number,
    opts: { reducedMotion: boolean; camMoving?: boolean },
  ) {
    camMovingState = Boolean(opts.camMoving);
    frameIndex += 1;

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

    stringCoreMat.uniforms.uTime.value = elapsedSec;
    stringCoreMat.uniforms.uResonanceVis.value = 1;
    stringCoreMat.uniforms.uReducedMotion.value = opts.reducedMotion ? 1 : 0;

    stringHaloMat.uniforms.uTime.value = elapsedSec;
    stringHaloMat.uniforms.uResonanceVis.value = 1;
    stringHaloMat.uniforms.uReducedMotion.value = opts.reducedMotion ? 1 : 0;

    const ucShiftX = physics.unaCordaDepth * 0.003;
    const ucChanged = Math.abs(ucShiftX - prevUnaCordaShiftX) > 1e-6;
    let hammersDirty = false;

    for (let i = 0; i < NOTE_COUNT; i++) {
      const keyObj = keyObjects[i];
      const mat = keyMaterials[i];
      if (keyObj && mat) {
        const dep = physics.keyDepress[i];
        const isBlack = keyIsBlack[i];
        keyObj.rotation.x = dep * (isBlack ? 0.105 : 0.092);

        const strike = physics.strikeEnergy[i];
        const keyLit = Math.max(dep, strike > 0.56 ? (strike - 0.56) * 2.2 : 0);
        let nextHand = 0;
        if (keyLit > 0.02) {
          const h = physics.handTag[i];
          nextHand = h;
          const emCol = h === 3 ? strikeManualCol : h === 2 ? strikeLHCol : strikeRHCol;
          const surfCol = isBlack
            ? (h === 3 ? keyGlowBlackManual : h === 2 ? keyGlowBlackLH : keyGlowBlackRH)
            : (h === 3 ? keyGlowWhiteManual : h === 2 ? keyGlowWhiteLH : keyGlowWhiteRH);
          mat.color.copy(keyBaseColors[i]).lerp(surfCol, Math.min(1, keyLit * (isBlack ? 0.92 : 0.94)));
          mat.emissive.copy(emCol);
          // Rich saturated key glow strictly below bloom threshold (1.45) so keys never turn hazy!
          mat.emissiveIntensity = Math.min(1.18, keyLit * (isBlack ? 1.10 : 0.78) + strike * 0.22);
        } else if (mat.emissiveIntensity !== 0) {
          mat.color.copy(keyBaseColors[i]);
          mat.emissiveIntensity = 0;
        }

        if (
          Math.abs(dep - prevKeyDepress[i]) > 1e-4 ||
          Math.abs(mat.emissiveIntensity - prevKeyEmissive[i]) > 1e-4 ||
          nextHand !== prevKeyHand[i]
        ) {
          fallboardDirty = true;
          prevKeyDepress[i] = dep;
          prevKeyEmissive[i] = mat.emissiveIntensity;
          prevKeyHand[i] = nextHand;
        }
      }

      const hRest = hammerRestPos[i];
      const hEuler = hammerRestEuler[i];
      const hScale = hammerRestScale[i];
      if (hRest && hEuler && hScale && (hammerHeadInst || hammerCoreInst)) {
        const hp = physics.hammerPos[i];
        if (ucChanged || Math.abs(hp - prevHammerPos[i]) > 1e-5) {
          tmpPos.set(hRest.x + ucShiftX, hRest.y + hp * 0.022, hRest.z);
          tmpEuler.set(hEuler.x + hp * 0.24, hEuler.y, hEuler.z, hEuler.order);
          tmpQuat.setFromEuler(tmpEuler);
          tmpMatrix.compose(tmpPos, tmpQuat, hScale);
          hammerHeadInst?.setMatrixAt(i, tmpMatrix);
          hammerCoreInst?.setMatrixAt(i, tmpMatrix);
          prevHammerPos[i] = hp;
          hammersDirty = true;
        }
      }
    }

    if (hammersDirty) {
      if (hammerHeadInst) hammerHeadInst.instanceMatrix.needsUpdate = true;
      if (hammerCoreInst) hammerCoreInst.instanceMatrix.needsUpdate = true;
      prevUnaCordaShiftX = ucShiftX;
    }

    let dampersDirty = false;
    for (let i = 0; i < DAMPER_COUNT; i++) {
      const dRest = damperRestPos[i];
      const dQuat = damperRestQuat[i];
      const dScale = damperBaseScale[i];
      if (dRest && dQuat && dScale && (damperBodyInst || damperAccentInst || damperFeltInst || damperWireInst)) {
        const dl = physics.damperLift[i];
        if (Math.abs(dl - prevDamperLift[i]) > 1e-5) {
          tmpPos.set(dRest.x, dRest.y + dl * 0.017, dRest.z);
          tmpScale.set(dScale.x, dScale.y, dScale.z * damperScaleZ[i]);
          tmpMatrix.compose(tmpPos, dQuat, tmpScale);
          damperBodyInst?.setMatrixAt(i, tmpMatrix);
          damperAccentInst?.setMatrixAt(i, tmpMatrix);
          damperFeltInst?.setMatrixAt(i, tmpMatrix);

          tmpMatrix.compose(tmpPos, dQuat, dScale);
          damperWireInst?.setMatrixAt(i, tmpMatrix);
          prevDamperLift[i] = dl;
          dampersDirty = true;
        }
      }
    }

    if (dampersDirty) {
      if (damperBodyInst) damperBodyInst.instanceMatrix.needsUpdate = true;
      if (damperAccentInst) damperAccentInst.instanceMatrix.needsUpdate = true;
      if (damperFeltInst) damperFeltInst.instanceMatrix.needsUpdate = true;
      if (damperWireInst) damperWireInst.instanceMatrix.needsUpdate = true;
    }

    if (pedalObjects[0]) pedalObjects[0].rotation.x = physics.unaCordaDepth * 0.22;
    if (pedalObjects[1]) pedalObjects[1].rotation.x = physics.sostenutoDepth * 0.22;
    if (pedalObjects[2]) pedalObjects[2].rotation.x = physics.sustainDepth * 0.26;
  }

  function dispose() {
    for (const r of reflectors) r.dispose();
    for (const inst of instancedMeshes) inst.dispose();
    for (const item of disposables) item.dispose();
  }

  return {
    root,
    keyHitTargets,
    stringHitTargets,
    noteSpecs,
    update,
    dispose,
  };
}
