import * as THREE from 'three';
import { pianoKeys, whiteKeyCount } from '../pianoKeys';
import { UNDAMPED_TREBLE_MIDI } from '../../engine/performance/playback';
import { MIN_MIDI, NOTE_COUNT, type GrandPianoPhysics } from './stringPhysics';
import {
  createCastIronMaps,
  createContactShadowTexture,
  createEbonyKeyTexture,
  createFeltTexture,
  createIvoryKeyTexture,
  createMapleVeneerTexture,
  createSpruceTexture,
  createSteinwayCrestTexture,
} from './textures';
import {
  createStringCoreMaterial,
  createStringHaloMaterial,
} from './stringShaders';

export interface NoteStringGeometry {
  midi: number;
  index: number;
  isBass: boolean;
  count: 1 | 2 | 3;
  front: THREE.Vector3;
  bridge: THREE.Vector3;
  hitch: THREE.Vector3;
  pin: THREE.Vector3;
  strikePos: THREE.Vector3;
  damperPos: THREE.Vector3;
}

export interface SteinwayModelController {
  root: THREE.Group;
  keyHitTargets: THREE.Object3D[];
  stringHitTargets: THREE.Object3D[];
  noteSpecs: NoteStringGeometry[];
  update: (
    physics: GrandPianoPhysics,
    elapsedSec: number,
    options: { reducedMotion: boolean; camMoving?: boolean },
  ) => void;
  dispose: () => void;
}

type XZ = [number, number];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Authentic Steinway Model D-274 (2.74 m x 1.54 m) outer bent-maple rim perimeter
function sampleOuterRimXZ(): XZ[] {
  const path = new THREE.Path();
  path.moveTo(-0.77, 1.02);
  path.lineTo(-0.77, -0.95);
  path.bezierCurveTo(-0.77, -1.42, -0.58, -1.56, -0.32, -1.56);
  path.bezierCurveTo(-0.04, -1.56, 0.13, -1.38, 0.15, -1.04);
  path.bezierCurveTo(0.17, -0.68, 0.25, -0.40, 0.48, -0.14);
  path.bezierCurveTo(0.68, 0.08, 0.77, 0.34, 0.77, 0.62);
  path.lineTo(0.77, 1.02);
  path.lineTo(-0.77, 1.02);

  const pts = path.getSpacedPoints(200);
  pts.pop();
  return pts.map((p) => [p.x, p.y]);
}

export function sampleConcertLidXZ(): XZ[] {
  const path = new THREE.Path();
  path.moveTo(-0.77, 0.58);
  path.lineTo(-0.77, -0.95);
  path.bezierCurveTo(-0.77, -1.42, -0.58, -1.56, -0.32, -1.56);
  path.bezierCurveTo(-0.04, -1.56, 0.13, -1.38, 0.15, -1.04);
  path.bezierCurveTo(0.17, -0.68, 0.25, -0.40, 0.48, -0.14);
  path.bezierCurveTo(0.68, 0.08, 0.77, 0.34, 0.77, 0.58);
  path.lineTo(-0.77, 0.58);
  const pts = path.getSpacedPoints(128);
  pts.pop();
  return pts.map((p) => [p.x, p.y]);
}

function offsetPolygonInward(poly: XZ[], inset: number): XZ[] {
  const n = poly.length;
  const out: XZ[] = [];
  for (let i = 0; i < n; i++) {
    const prev = poly[(i - 1 + n) % n];
    const curr = poly[i];
    const next = poly[(i + 1) % n];

    const dx1 = curr[0] - prev[0];
    const dz1 = curr[1] - prev[1];
    const l1 = Math.hypot(dx1, dz1) || 1;
    const n1x = -dz1 / l1;
    const n1z = dx1 / l1;

    const dx2 = next[0] - curr[0];
    const dz2 = next[1] - curr[1];
    const l2 = Math.hypot(dx2, dz2) || 1;
    const n2x = -dz2 / l2;
    const n2z = dx2 / l2;

    let mx = n1x + n2x;
    let mz = n1z + n2z;
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-4) {
      mx = n1x;
      mz = n1z;
    } else {
      mx /= ml;
      mz /= ml;
    }
    const dot = Math.max(0.65, mx * n1x + mz * n1z);
    const dist = Math.min(inset * 1.25, inset / dot);
    out.push([curr[0] + mx * dist, curr[1] + mz * dist]);
  }
  const smoothed: XZ[] = [];
  for (let i = 0; i < n; i++) {
    const p = out[(i - 1 + n) % n];
    const c = out[i];
    const nx = out[(i + 1) % n];
    smoothed.push([
      c[0] * 0.72 + (p[0] + nx[0]) * 0.14,
      c[1] * 0.72 + (p[1] + nx[1]) * 0.14,
    ]);
  }
  return smoothed;
}

/**
 * Watertight sculpted Steinway bent-maple cabinet rim with stepped lower
 * molding bead and smooth radiused mirror-lacquer top edge.
 */
function buildSculptedRimWall(
  outer: XZ[],
  inner: XZ[],
  yBottom: number,
  yTop: number,
): THREE.BufferGeometry {
  const n = outer.length;
  const h = yTop - yBottom;
  const prof: Array<[number, number]> = [
    [0.04, yBottom],
    [-0.08, yBottom + 0.011],
    [-0.08, yBottom + 0.030],
    [0.00, yBottom + 0.040],
    [0.00, yTop - 0.018],
    [0.06, yTop - 0.009],
    [0.16, yTop - 0.003],
    [0.28, yTop],
    [0.76, yTop],
    [0.88, yTop - 0.003],
    [0.96, yTop - 0.009],
    [1.00, yTop - 0.018],
    [1.00, yBottom + h * 0.20],
  ];
  const P = prof.length;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < n; i++) {
    const [ox, oz] = outer[i];
    const [ix, iz] = inner[i];
    for (let k = 0; k < P; k++) {
      const [t, py] = prof[k];
      positions.push(lerp(ox, ix, t), py, lerp(oz, iz, t));
    }
  }

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const b0 = i * P;
    const b1 = next * P;
    for (let k = 0; k < P; k++) {
      const kn = (k + 1) % P;
      indices.push(b0 + k, b1 + k, b1 + kn, b0 + k, b1 + kn, b0 + kn);
    }
  }

  const raw = new THREE.BufferGeometry();
  raw.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  raw.setIndex(indices);
  const geo = raw.toNonIndexed();
  raw.dispose();
  geo.computeVertexNormals();
  return geo;
}

function buildSimpleHollowWall(
  outer: XZ[],
  inner: XZ[],
  yBottom: number,
  yTop: number,
): THREE.BufferGeometry {
  const n = outer.length;
  const prof: Array<[number, number]> = [
    [0, yBottom],
    [0, yTop],
    [1, yTop],
    [1, yBottom],
  ];
  const P = prof.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < n; i++) {
    const [ox, oz] = outer[i];
    const [ix, iz] = inner[i];
    const u = (i / n) * 8;
    for (let k = 0; k < P; k++) {
      const [t, py] = prof[k];
      positions.push(lerp(ox, ix, t), py, lerp(oz, iz, t));
      uvs.push(u, (py - yBottom) / Math.max(0.01, yTop - yBottom));
    }
  }
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const b0 = i * P;
    const b1 = next * P;
    for (let k = 0; k < P; k++) {
      const kn = (k + 1) % P;
      indices.push(b0 + k, b1 + k, b1 + kn, b0 + k, b1 + kn, b0 + kn);
    }
  }
  const raw = new THREE.BufferGeometry();
  raw.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  raw.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  raw.setIndex(indices);
  const geo = raw.toNonIndexed();
  raw.dispose();
  geo.computeVertexNormals();
  return geo;
}

function shapeFromXZ(poly: XZ[]): THREE.Shape {
  const shape = new THREE.Shape();
  poly.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

function pathFromXZ(poly: XZ[]): THREE.Path {
  const p = new THREE.Path();
  poly.forEach(([x, z], i) => {
    if (i === 0) p.moveTo(x, -z);
    else p.lineTo(x, -z);
  });
  p.closePath();
  return p;
}

function smoothCurveXZ(points: XZ[], segments = 48): XZ[] {
  const curve = new THREE.SplineCurve(points.map(([x, z]) => new THREE.Vector2(x, z)));
  return curve.getPoints(segments).map((v) => [v.x, v.y]);
}

/**
 * Builds a flat, tightly woven Steinway burgundy-crimson felt ribbon along a
 * 3D curve (replaces chunky round tubes with authentic 3.5 mm flat plush wool).
 */
function buildFlatFeltRibbon(
  pts: THREE.Vector3[],
  halfWidth: number,
  thickness: number,
  mat: THREE.Material,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 56;
  const cross: Array<[number, number]> = [
    [-1, 0],
    [1, 0],
    [0.92, 0.72],
    [0.55, 1.0],
    [-0.55, 1.0],
    [-0.92, 0.72],
  ];
  const C = cross.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const c = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, c);
    curve.getTangentAt(t, tan).normalize();
    side.crossVectors(up, tan).normalize();
    for (let k = 0; k < C; k++) {
      const [cx, cy] = cross[k];
      positions.push(c.x + side.x * cx * halfWidth, c.y + cy * thickness, c.z + side.z * cx * halfWidth);
      uvs.push(t * 16, k / C);
    }
  }
  for (let i = 0; i < segs; i++) {
    const b0 = i * C;
    const b1 = (i + 1) * C;
    for (let k = 0; k < C; k++) {
      const kn = (k + 1) % C;
      indices.push(b0 + k, b1 + k, b1 + kn, b0 + k, b1 + kn, b0 + kn);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Exact physical string coordinates for all 88 notes (243 physical wires)
 * in Steinway Model D-274 overstrung 4-bay concert layout.
 */
export function buildNoteStringSpecs(): NoteStringGeometry[] {
  const specs: NoteStringGeometry[] = [];
  const Y_TENOR = 0.858;
  const Y_BASS = 0.881;

  for (let i = 0; i < NOTE_COUNT; i++) {
    const midi = i + MIN_MIDI;

    if (midi <= 40) {
      const u = (midi - 21) / 19;
      const count: 1 | 2 | 3 = midi <= 28 ? 1 : 2;
      const frontX = lerp(-0.615, -0.345, u);
      const frontZ = lerp(0.71, 0.725, u);
      const bridgeX = lerp(-0.52, -0.05, Math.pow(u, 0.96));
      const bridgeZ = lerp(-1.28, -0.78, Math.pow(u, 0.92));

      const dx = bridgeX - frontX;
      const dz = bridgeZ - frontZ;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;

      const front = new THREE.Vector3(frontX, Y_BASS - 0.002, frontZ);
      const bridge = new THREE.Vector3(bridgeX, Y_BASS + 0.002, bridgeZ);
      const hitch = new THREE.Vector3(bridgeX + ux * lerp(0.11, 0.095, u), Y_BASS - 0.006, bridgeZ + uz * lerp(0.11, 0.095, u));
      const pin = new THREE.Vector3(frontX - ux * 0.125, 0.855, frontZ - uz * 0.125);
      const strikePos = front.clone().lerp(bridge, 0.115);
      const damperPos = front.clone().lerp(bridge, 0.175);
      specs.push({ midi, index: i, isBass: true, count, front, bridge, hitch, pin, strikePos, damperPos });
    } else if (midi <= 64) {
      const u = (midi - 41) / 23;
      const frontX = lerp(-0.242, 0.082, u);
      const frontZ = lerp(0.715, 0.735, u);
      const bridgeX = lerp(-0.435, -0.055, u);
      const bridgeZ = lerp(-0.92, -0.23, Math.pow(u, 0.88));

      const dx = bridgeX - frontX;
      const dz = bridgeZ - frontZ;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;

      const front = new THREE.Vector3(frontX, Y_TENOR - 0.002, frontZ);
      const bridge = new THREE.Vector3(bridgeX, Y_TENOR, bridgeZ);
      const hitch = new THREE.Vector3(bridgeX + ux * lerp(0.13, 0.105, u), Y_TENOR - 0.006, bridgeZ + uz * lerp(0.13, 0.105, u));
      const pin = new THREE.Vector3(frontX - ux * 0.12, 0.848, frontZ - uz * 0.12);
      const strikePos = front.clone().lerp(bridge, 0.125);
      const damperPos = front.clone().lerp(bridge, 0.19);
      specs.push({ midi, index: i, isBass: false, count: 3, front, bridge, hitch, pin, strikePos, damperPos });
    } else if (midi <= 84) {
      const u = (midi - 65) / 19;
      const frontX = lerp(0.145, 0.386, u);
      const frontZ = lerp(0.738, 0.764, u);
      const bridgeX = lerp(0.02, 0.335, u);
      const bridgeZ = lerp(-0.14, 0.25, Math.pow(u, 0.92));

      const dx = bridgeX - frontX;
      const dz = bridgeZ - frontZ;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;

      const front = new THREE.Vector3(frontX, Y_TENOR - 0.002, frontZ);
      const bridge = new THREE.Vector3(bridgeX, Y_TENOR, bridgeZ);
      const hitch = new THREE.Vector3(bridgeX + ux * lerp(0.11, 0.088, u), Y_TENOR - 0.006, bridgeZ + uz * lerp(0.11, 0.088, u));
      const pin = new THREE.Vector3(frontX - ux * 0.115, 0.848, frontZ - uz * 0.115);
      const strikePos = front.clone().lerp(bridge, 0.135);
      const damperPos = front.clone().lerp(bridge, 0.21);
      specs.push({ midi, index: i, isBass: false, count: 3, front, bridge, hitch, pin, strikePos, damperPos });
    } else {
      const u = (midi - 85) / 23;
      const frontX = lerp(0.445, 0.625, u);
      const frontZ = lerp(0.768, 0.818, u);
      const bridgeX = lerp(0.395, 0.612, u);
      const bridgeZ = lerp(0.295, 0.655, Math.pow(u, 0.90));

      const dx = bridgeX - frontX;
      const dz = bridgeZ - frontZ;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;

      const front = new THREE.Vector3(frontX, Y_TENOR - 0.002, frontZ);
      const bridge = new THREE.Vector3(bridgeX, Y_TENOR, bridgeZ);
      const hitch = new THREE.Vector3(bridgeX + ux * lerp(0.082, 0.056, u), Y_TENOR - 0.006, bridgeZ + uz * lerp(0.082, 0.056, u));
      const pin = new THREE.Vector3(frontX - ux * 0.105, 0.848, frontZ - uz * 0.105);
      const strikePos = front.clone().lerp(bridge, 0.16);
      const damperPos = front.clone().lerp(bridge, 0.25);
      specs.push({ midi, index: i, isBass: false, count: 3, front, bridge, hitch, pin, strikePos, damperPos });
    }
  }
  return specs;
}

export function buildStringGeometries(specs: NoteStringGeometry[]) {
  const SEG_SOUNDING = 24;
  const SEG_DUPLEX = 4;
  const TOTAL_SEGS = SEG_SOUNDING + SEG_DUPLEX;

  let wireCount = 0;
  for (const s of specs) wireCount += s.count;

  const SIDES = 3;
  const coreVertsPerWire = (TOTAL_SEGS + 1) * SIDES;
  const coreTrisPerWire = TOTAL_SEGS * SIDES * 2;
  const corePos = new Float32Array(wireCount * coreVertsPerWire * 3);
  const coreNorm = new Float32Array(wireCount * coreVertsPerWire * 3);
  const coreNote = new Float32Array(wireCount * coreVertsPerWire);
  const coreAlong = new Float32Array(wireCount * coreVertsPerWire);
  const coreBass = new Float32Array(wireCount * coreVertsPerWire);
  const coreVibAxis = new Float32Array(wireCount * coreVertsPerWire * 3);
  const coreHalfW = new Float32Array(wireCount * coreVertsPerWire);
  const coreIndices = new Uint32Array(wireCount * coreTrisPerWire * 3);

  const haloVertsPerNote = (TOTAL_SEGS + 1) * 2;
  const haloTrisPerNote = TOTAL_SEGS * 2;
  const haloPos = new Float32Array(specs.length * haloVertsPerNote * 3);
  const haloNote = new Float32Array(specs.length * haloVertsPerNote);
  const haloAlong = new Float32Array(specs.length * haloVertsPerNote);
  const haloBass = new Float32Array(specs.length * haloVertsPerNote);
  const haloVibAxis = new Float32Array(specs.length * haloVertsPerNote * 3);
  const haloHalfW = new Float32Array(specs.length * haloVertsPerNote);
  const haloIndices = new Uint32Array(specs.length * haloTrisPerNote * 3);

  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const pt = new THREE.Vector3();

  let cv = 0;
  let ci = 0;
  let hv = 0;
  let hi = 0;

  for (const spec of specs) {
    tangent.subVectors(spec.bridge, spec.front).normalize();
    side.crossVectors(up, tangent).normalize();
    const radius = spec.isBass
      ? lerp(0.00225, 0.0014, (spec.midi - 21) / 19)
      : lerp(0.00095, 0.00068, (spec.midi - 41) / 67);
    const wireSpread = spec.count === 1 ? 0 : spec.count === 2 ? 0.0046 : 0.0026;

    const haloBaseV = hv;
    for (let s = 0; s <= TOTAL_SEGS; s++) {
      let along: number;
      if (s <= SEG_SOUNDING) {
        along = s / SEG_SOUNDING;
        pt.lerpVectors(spec.front, spec.bridge, along);
      } else {
        const d = (s - SEG_SOUNDING) / SEG_DUPLEX;
        along = 1.0 + d * 0.25;
        pt.lerpVectors(spec.bridge, spec.hitch, d);
      }
      for (let edge = 0; edge < 2; edge++) {
        haloPos[hv * 3] = pt.x;
        haloPos[hv * 3 + 1] = pt.y;
        haloPos[hv * 3 + 2] = pt.z;
        haloNote[hv] = spec.index;
        haloAlong[hv] = along;
        haloBass[hv] = spec.isBass ? 1 : 0;
        haloVibAxis[hv * 3] = side.x;
        haloVibAxis[hv * 3 + 1] = side.y;
        haloVibAxis[hv * 3 + 2] = side.z;
        haloHalfW[hv] = edge === 0 ? -1 : 1;
        hv++;
      }
      if (s < TOTAL_SEGS) {
        const row0 = haloBaseV + s * 2;
        const row1 = row0 + 2;
        haloIndices[hi++] = row0;
        haloIndices[hi++] = row1;
        haloIndices[hi++] = row0 + 1;
        haloIndices[hi++] = row0 + 1;
        haloIndices[hi++] = row1;
        haloIndices[hi++] = row1 + 1;
      }
    }

    for (let w = 0; w < spec.count; w++) {
      const offset = (w - (spec.count - 1) * 0.5) * wireSpread;
      const wireBaseV = cv;
      for (let s = 0; s <= TOTAL_SEGS; s++) {
        let along: number;
        if (s <= SEG_SOUNDING) {
          along = s / SEG_SOUNDING;
          pt.lerpVectors(spec.front, spec.bridge, along);
        } else {
          const d = (s - SEG_SOUNDING) / SEG_DUPLEX;
          along = 1.0 + d * 0.25;
          pt.lerpVectors(spec.bridge, spec.hitch, d);
        }
        pt.addScaledVector(side, offset);

        for (let k = 0; k < SIDES; k++) {
          const ang = (k / SIDES) * Math.PI * 2 + Math.PI * 0.1667;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const nx = side.x * ca;
          const ny = sa;
          const nz = side.z * ca;

          corePos[cv * 3] = pt.x + nx * radius;
          corePos[cv * 3 + 1] = pt.y + ny * radius;
          corePos[cv * 3 + 2] = pt.z + nz * radius;
          coreNorm[cv * 3] = nx;
          coreNorm[cv * 3 + 1] = ny;
          coreNorm[cv * 3 + 2] = nz;
          coreNote[cv] = spec.index;
          coreAlong[cv] = along;
          coreBass[cv] = spec.isBass ? 1 : 0;
          coreVibAxis[cv * 3] = side.x;
          coreVibAxis[cv * 3 + 1] = side.y;
          coreVibAxis[cv * 3 + 2] = side.z;
          coreHalfW[cv] = ca;
          cv++;
        }

        if (s < TOTAL_SEGS) {
          const r0 = wireBaseV + s * SIDES;
          const r1 = r0 + SIDES;
          for (let k = 0; k < SIDES; k++) {
            const kn = (k + 1) % SIDES;
            coreIndices[ci++] = r0 + k;
            coreIndices[ci++] = r1 + k;
            coreIndices[ci++] = r0 + kn;
            coreIndices[ci++] = r0 + kn;
            coreIndices[ci++] = r1 + k;
            coreIndices[ci++] = r1 + kn;
          }
        }
      }
    }
  }

  const coreGeo = new THREE.BufferGeometry();
  coreGeo.setAttribute('position', new THREE.BufferAttribute(corePos, 3));
  coreGeo.setAttribute('normal', new THREE.BufferAttribute(coreNorm, 3));
  coreGeo.setAttribute('aNoteIndex', new THREE.BufferAttribute(coreNote, 1));
  coreGeo.setAttribute('aAlong', new THREE.BufferAttribute(coreAlong, 1));
  coreGeo.setAttribute('aIsBass', new THREE.BufferAttribute(coreBass, 1));
  coreGeo.setAttribute('aVibAxis', new THREE.BufferAttribute(coreVibAxis, 3));
  coreGeo.setAttribute('aHalfWidth', new THREE.BufferAttribute(coreHalfW, 1));
  coreGeo.setIndex(new THREE.BufferAttribute(coreIndices, 1));
  coreGeo.computeBoundingSphere();

  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
  haloGeo.setAttribute('aNoteIndex', new THREE.BufferAttribute(haloNote, 1));
  haloGeo.setAttribute('aAlong', new THREE.BufferAttribute(haloAlong, 1));
  haloGeo.setAttribute('aIsBass', new THREE.BufferAttribute(haloBass, 1));
  haloGeo.setAttribute('aVibAxis', new THREE.BufferAttribute(haloVibAxis, 3));
  haloGeo.setAttribute('aHalfWidth', new THREE.BufferAttribute(haloHalfW, 1));
  haloGeo.setIndex(new THREE.BufferAttribute(haloIndices, 1));
  haloGeo.computeBoundingSphere();

  return { coreGeo, haloGeo };
}

/**
 * Wide, architectural poured-cast-iron Steinway cupola strut with recessed side
 * web flutes, chamfered flat-crowned top rib, and organic flared cast feet.
 */
function buildCastCupolaStrut(
  pts: Array<[number, number, number]>,
  width: number,
  height: number,
  mat: THREE.Material,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const segs = 44;
  // Wide sculptural T/I-beam cast-iron profile (genuine Steinway architectural beam proportions)
  const cross: Array<[number, number]> = [
    [-1.0, -0.52],
    [1.0, -0.52],
    [1.0, -0.18],
    [0.52, -0.02],
    [0.44, 0.56],
    [0.64, 0.78],
    [0.46, 1.0],
    [-0.46, 1.0],
    [-0.64, 0.78],
    [-0.44, 0.56],
    [-0.52, -0.02],
    [-1.0, -0.18],
  ];
  const C = cross.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  const binorm = new THREE.Vector3();
  const center = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, center);
    curve.getTangentAt(t, tan).normalize();
    side.crossVectors(up, tan).normalize();
    binorm.crossVectors(tan, side).normalize();
    // Smooth cast-metal fillet flares merging into pinblock & rim flange
    const flare = 1.0 + 0.42 * Math.exp(-t * 11) + 0.34 * Math.exp(-(1 - t) * 11);
    const w = width * flare * (1 - 0.14 * t);
    const h = height * (1 - 0.12 * t);

    for (let k = 0; k < C; k++) {
      const [cx, cy] = cross[k];
      positions.push(
        center.x + side.x * cx * w + binorm.x * cy * h,
        center.y + side.y * cx * w + binorm.y * cy * h,
        center.z + side.z * cx * w + binorm.z * cy * h,
      );
      uvs.push(t * 4, k / C);
    }
  }
  for (let i = 0; i < segs; i++) {
    const b0 = i * C;
    const b1 = (i + 1) * C;
    for (let k = 0; k < C; k++) {
      const kn = (k + 1) % C;
      indices.push(b0 + k, b1 + k, b1 + kn, b0 + k, b1 + kn, b0 + kn);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Concave cast-iron bell-mouth acoustic porthole collar (LatheGeometry) that blends
 * organically from the horizontal harp plate surface down into the recessed throat.
 */
function buildPortholeCollarGeometry(): THREE.BufferGeometry {
  // Normalized radius r = 1 at inner opening, flaring smoothly to 1.28 on the plate deck
  const pts = [
    new THREE.Vector2(0.95, -0.022),
    new THREE.Vector2(0.96, -0.005),
    new THREE.Vector2(1.00, 0.004),
    new THREE.Vector2(1.08, 0.0085),
    new THREE.Vector2(1.18, 0.006),
    new THREE.Vector2(1.30, 0.0005),
  ];
  return new THREE.LatheGeometry(pts, 36);
}

/**
 * Sculpted concave-front Steinway fallboard (open key cover) profile extruded across
 * the full 88-key span — replaces boxy rectangle + separate top cylinder.
 */
function buildSculptedFallboardGeometry(width: number): THREE.BufferGeometry {
  // Side profile in (z, y) where z=0 is rear and z=+0.055 is front lip above keys:
  // Gentle concave lower lacquer face curving into a smooth rolled upper crest
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.044, 0);
  shape.bezierCurveTo(0.040, 0.035, 0.042, 0.072, 0.048, 0.094);
  shape.quadraticCurveTo(0.048, 0.114, 0.026, 0.114);
  shape.quadraticCurveTo(0.004, 0.114, 0, 0.092);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 4,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(width * 0.5, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Authentic tapered & sloped African ebony black sharp key.
 */
function buildSculptedBlackKeyGeometry(baseWidth: number, height: number, length: number): THREE.BufferGeometry {
  const hwBot = baseWidth * 0.5;
  const hwTop = baseWidth * 0.37;
  const topLen = length - 0.012;

  const v = [
    [-hwBot, 0, 0],
    [hwBot, 0, 0],
    [hwBot, 0, length],
    [-hwBot, 0, length],
    [-hwTop, height, 0.002],
    [hwTop, height, 0.002],
    [hwTop, height, topLen],
    [-hwTop, height, topLen],
  ];
  const quads = [
    [4, 7, 6, 5],
    [7, 3, 2, 6],
    [5, 6, 2, 1],
    [0, 3, 7, 4],
    [0, 4, 5, 1],
  ];
  const positions: number[] = [];
  const uvs: number[] = [];
  for (const [a, b, c, d] of quads) {
    const pA = v[a], pB = v[b], pC = v[c], pD = v[d];
    positions.push(...pA, ...pB, ...pC, ...pA, ...pC, ...pD);
    uvs.push(0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Authentic ivory white key with chamfered overhanging top plate and recessed vertical front.
 */
function buildSculptedWhiteKeyGeometry(width: number, height: number, length: number): THREE.BufferGeometry {
  const topH = 0.0044;
  const overhang = 0.0024;
  const shape = new THREE.Shape();
  shape.moveTo(0, -height);
  shape.lineTo(length - overhang, -height);
  shape.lineTo(length - overhang, -topH);
  shape.lineTo(length, -topH);
  shape.lineTo(length, -0.0008);
  shape.lineTo(length - 0.001, 0);
  shape.lineTo(0, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.0017, // crisp 1.7 mm inter-key shadow slit!
    bevelEnabled: true,
    bevelThickness: 0.0006,
    bevelSize: 0.0006,
    bevelSegments: 2,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate((width - 0.0017) * 0.5, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Gracefully swept Steinway S-curve keyblock (cheek arm) with ultra-smooth 8-segment
 * rounded edge molding so feathered studio highlights glide smoothly without boxy seams.
 */
function buildSculptedCheekGeometry(width: number, height: number, length: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(length - 0.022, 0);
  shape.quadraticCurveTo(length, 0, length, 0.028);
  shape.lineTo(length, height * 0.42);
  shape.bezierCurveTo(length, height * 0.78, length - 0.045, height, length - 0.12, height);
  shape.lineTo(0, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.007,
    bevelSegments: 8,
    curveSegments: 24,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(width * 0.5, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Tapered octagonal-beveled Steinway Model D concert spade leg with stepped
 * capital, brass collar, ferrule, caster fork, and double brass wheels.
 */
function buildSteinwaySpadeLeg(
  rimMat: THREE.Material,
  brassMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const leg = new THREE.Group();
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const capTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.118, 0.055, 0.118)), rimMat);
  capTop.position.y = 0.635;
  capTop.castShadow = true;
  const capStep = new THREE.Mesh(track(new THREE.BoxGeometry(0.098, 0.026, 0.098)), rimMat);
  capStep.position.y = 0.596;
  capStep.castShadow = true;

  const pillarGeo = track(new THREE.CylinderGeometry(0.044, 0.026, 0.49, 8));
  pillarGeo.rotateY(Math.PI / 8);
  const pillar = new THREE.Mesh(pillarGeo, rimMat);
  pillar.position.y = 0.34;
  pillar.castShadow = true;

  const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.043, 0.045, 0.014, 8)), brassMat);
  collar.rotation.y = Math.PI / 8;
  collar.position.y = 0.576;

  const ferrule = new THREE.Mesh(track(new THREE.CylinderGeometry(0.029, 0.025, 0.048, 14)), brassMat);
  ferrule.position.y = 0.082;
  ferrule.castShadow = true;

  const fork = new THREE.Mesh(track(new THREE.BoxGeometry(0.044, 0.036, 0.026)), brassMat);
  fork.position.set(0, 0.046, 0.008);
  const wheelGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 18));
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelL = new THREE.Mesh(wheelGeo, brassMat);
  wheelL.position.set(-0.015, 0.024, 0.012);
  wheelL.castShadow = true;
  const wheelR = new THREE.Mesh(wheelGeo, brassMat);
  wheelR.position.set(0.015, 0.024, 0.012);
  wheelR.castShadow = true;

  leg.add(capTop, capStep, collar, pillar, ferrule, fork, wheelL, wheelR);
  return leg;
}

function buildSculptedPedalGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.009, 0);
  shape.lineTo(0.009, 0);
  shape.lineTo(0.011, 0.088);
  shape.quadraticCurveTo(0.020, 0.112, 0.017, 0.136);
  shape.quadraticCurveTo(0, 0.152, -0.017, 0.136);
  shape.quadraticCurveTo(-0.020, 0.112, -0.011, 0.088);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 3,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildBridgeMesh(
  points: THREE.Vector3[],
  baseY: number,
  topY: number,
  halfWidth: number,
  bodyMat: THREE.Material,
  capMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const n = points.length;
  const leftSide: XZ[] = [];
  const rightSide: XZ[] = [];
  for (let i = 0; i < n; i++) {
    const pPrev = points[Math.max(0, i - 1)];
    const pNext = points[Math.min(n - 1, i + 1)];
    const dx = pNext.x - pPrev.x;
    const dz = pNext.z - pPrev.z;
    const l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l;
    const nz = dx / l;
    leftSide.push([points[i].x + nx * halfWidth, points[i].z + nz * halfWidth]);
    rightSide.push([points[i].x - nx * halfWidth, points[i].z - nz * halfWidth]);
  }
  const contour: XZ[] = [...leftSide, ...rightSide.reverse()];
  const shape = shapeFromXZ(contour);

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.008, topY - baseY - 0.006),
    bevelEnabled: true,
    bevelThickness: 0.0035,
    bevelSize: 0.0025,
    bevelSegments: 2,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.rotation.x = -Math.PI / 2;
  body.position.y = baseY;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const capGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.0055, bevelEnabled: false });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = topY - 0.0055;
  cap.receiveShadow = true;
  group.add(cap);

  return group;
}

/**
 * Museum-grade photorealistic 3D Steinway Model D-274 Concert Grand Piano.
 */
export function createSteinwayModelD(): SteinwayModelController {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Procedural Luthiery PBR Maps ---
  const spruceTex = track(createSpruceTexture());
  const { colorMap: plateColTex, roughnessMap: plateRoughTex } = createCastIronMaps();
  track(plateColTex);
  track(plateRoughTex);
  const mapleTex = track(createMapleVeneerTexture());
  const feltTex = track(createFeltTexture());
  const ebonyKeyTex = track(createEbonyKeyTexture());
  const ivoryKeyTex = track(createIvoryKeyTexture());
  const contactShadowTex = track(createContactShadowTexture());
  const fallboardCrestTex = track(createSteinwayCrestTexture('STEINWAY & SONS', '', true));
  const plateCrestTex = track(createSteinwayCrestTexture('STEINWAY & SONS', 'MODEL D · 274', false));

  // --- Unified Photorealistic Steinway Materials ---
  // Mirror-gloss Jet Ebony polyester lacquer catching feathered studio softbox reflections
  const rimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#050507',
      roughness: 0.045,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.020,
      reflectivity: 0.92,
      envMapIntensity: 1.15,
    }),
  );
  const innerMapleMat = track(
    new THREE.MeshStandardMaterial({
      map: mapleTex,
      color: '#9b6738',
      roughness: 0.36,
      metalness: 0.02,
    }),
  );
  // UNIFIED Steinway Satin Champagne Bronze-Gold shared seamlessly across plate, portholes & cupola struts!
  const harpGoldMat = track(
    new THREE.MeshPhysicalMaterial({
      map: plateColTex,
      color: '#d4ac54',
      metalness: 0.68,
      roughness: 0.30,
      roughnessMap: plateRoughTex,
      bumpMap: plateRoughTex,
      bumpScale: 0.0020,
      clearcoat: 0.24,
      clearcoatRoughness: 0.26,
      envMapIntensity: 1.25,
    }),
  );
  // Deep plush Steinway burgundy-crimson woven wool felt
  const feltMat = track(
    new THREE.MeshStandardMaterial({
      map: feltTex,
      color: '#88121a',
      roughness: 0.96,
      metalness: 0.0,
      bumpMap: feltTex,
      bumpScale: 0.002,
    }),
  );
  const greenFeltMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1b4a2e',
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  // Mirror-warm musical brass hardware
  const brassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#e5be62',
      metalness: 0.92,
      roughness: 0.15,
      clearcoat: 0.35,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.45,
    }),
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1c1917',
      metalness: 0.55,
      roughness: 0.48,
    }),
  );
  const darkCavityMat = track(
    new THREE.MeshStandardMaterial({
      color: '#0a0909',
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  // Blued-steel tuning pins & coiled wire collars
  const pinMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#5a6372',
      metalness: 0.90,
      roughness: 0.24,
      envMapIntensity: 1.25,
    }),
  );
  const coilWireMat = track(
    new THREE.MeshStandardMaterial({
      color: '#a8b0bc',
      metalness: 0.92,
      roughness: 0.22,
    }),
  );
  const spruceMat = track(
    new THREE.MeshStandardMaterial({
      map: spruceTex,
      roughness: 0.32,
      metalness: 0.02,
      envMapIntensity: 0.65,
    }),
  );
  const bridgeBodyMat = track(
    new THREE.MeshStandardMaterial({
      map: mapleTex,
      color: '#824f25',
      roughness: 0.38,
      metalness: 0.02,
    }),
  );
  const bridgeCapMat = track(
    new THREE.MeshStandardMaterial({
      color: '#201814',
      roughness: 0.34,
      metalness: 0.14,
    }),
  );
  const fallboardCrestMat = track(
    new THREE.MeshBasicMaterial({
      map: fallboardCrestTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.94,
    }),
  );
  const plateCrestMat = track(
    new THREE.MeshBasicMaterial({
      map: plateCrestTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    }),
  );

  // =========================================================================
  // 1. SCULPTED BENT-MAPLE RIM, MAPLE LINER, CONCAVE FALLBOARD & KEYBED
  // =========================================================================
  const outerRim = sampleOuterRimXZ();
  const innerRim = offsetPolygonInward(outerRim, 0.052);
  const innerLinerHole = offsetPolygonInward(outerRim, 0.060);

  const rimWall = new THREE.Mesh(track(buildSculptedRimWall(outerRim, innerRim, 0.662, 0.968)), rimMat);
  rimWall.castShadow = true;
  rimWall.receiveShadow = true;
  root.add(rimWall);

  const bellyShape = shapeFromXZ(offsetPolygonInward(outerRim, 0.015));
  const belly = new THREE.Mesh(
    track(new THREE.ExtrudeGeometry(bellyShape, { depth: 0.062, bevelEnabled: false })),
    rimMat,
  );
  belly.rotation.x = -Math.PI / 2;
  belly.position.y = 0.662;
  belly.castShadow = true;
  root.add(belly);

  const liner = new THREE.Mesh(track(buildSimpleHollowWall(innerRim, innerLinerHole, 0.778, 0.954)), innerMapleMat);
  liner.receiveShadow = true;
  root.add(liner);

  // Keybed apron + dark recessed keyframe bed right under the 88 keys (deep shadow gaps!)
  const keybed = new THREE.Mesh(track(new THREE.BoxGeometry(1.558, 0.072, 0.248)), rimMat);
  keybed.position.set(0, 0.698, 1.096);
  keybed.castShadow = true;
  keybed.receiveShadow = true;
  root.add(keybed);

  const keyframeBed = new THREE.Mesh(track(new THREE.BoxGeometry(1.236, 0.012, 0.168)), darkCavityMat);
  keyframeBed.position.set(0, 0.742, 1.110);
  root.add(keyframeBed);

  // Rounded front keyslip + centered polished brass keylock keyhole escutcheon
  const keyslip = new THREE.Mesh(track(new THREE.BoxGeometry(1.246, 0.028, 0.018)), rimMat);
  keyslip.position.set(0, 0.742, 1.200);
  keyslip.castShadow = true;
  root.add(keyslip);

  const keyholePlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.012, 0.003)), brassMat);
  keyholePlate.position.set(0, 0.742, 1.210);
  const keyholeSlot = new THREE.Mesh(track(new THREE.BoxGeometry(0.005, 0.007, 0.004)), darkCavityMat);
  keyholeSlot.position.set(0, 0.742, 1.2105);
  root.add(keyholePlate, keyholeSlot);

  // Ultra-smooth curved Steinway S-profile cheek blocks (keyblocks)
  const cheekGeo = track(buildSculptedCheekGeometry(0.156, 0.168, 0.252));
  const leftCheek = new THREE.Mesh(cheekGeo, rimMat);
  leftCheek.position.set(-0.696, 0.734, 0.954);
  leftCheek.castShadow = true;
  leftCheek.receiveShadow = true;
  root.add(leftCheek);

  const rightCheek = new THREE.Mesh(cheekGeo, rimMat);
  rightCheek.position.set(0.696, 0.734, 0.954);
  rightCheek.castShadow = true;
  rightCheek.receiveShadow = true;
  root.add(rightCheek);

  // Sculpted concave-front Steinway open fallboard + twin brass end-hinge pins + delicate gilded crest
  const fallboard = new THREE.Mesh(track(buildSculptedFallboardGeometry(1.238)), rimMat);
  fallboard.position.set(0, 0.774, 0.986);
  fallboard.castShadow = true;
  fallboard.receiveShadow = true;
  root.add(fallboard);

  // Twin brass end rosettes where fallboard pivots into cheeks
  const rosetteGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 14));
  rosetteGeo.rotateZ(Math.PI / 2);
  for (const rx of [-0.618, 0.618]) {
    const ros = new THREE.Mesh(rosetteGeo, brassMat);
    ros.position.set(rx, 0.805, 1.015);
    root.add(ros);
  }

  // Refined Steinway & Sons gilded lyre & lettering seated cleanly on the concave fallboard face
  const frontCrest = new THREE.Mesh(track(new THREE.PlaneGeometry(0.24, 0.060)), fallboardCrestMat);
  frontCrest.position.set(0, 0.826, 1.0355);
  root.add(frontCrest);

  // Plush deep-burgundy recessed keybed felt strip peeking cleanly right behind all 88 keys
  const keyFelt = new THREE.Mesh(track(new THREE.BoxGeometry(1.232, 0.009, 0.012)), feltMat);
  keyFelt.position.set(0, 0.779, 1.031);
  root.add(keyFelt);

  // =========================================================================
  // 2. OPEN CONCERT LID, 3 BRASS STRAP HINGES, OCTAGONAL PROP STICK & HALF-STICK
  // =========================================================================
  const lidPivot = new THREE.Group();
  lidPivot.position.set(-0.77, 0.968, 0);
  const LID_ANGLE = 0.82;
  lidPivot.rotation.z = LID_ANGLE;

  const lidContour = sampleConcertLidXZ().map(([x, z]): XZ => [x + 0.77, z]);
  const lidMesh = new THREE.Mesh(
    track(
      new THREE.ExtrudeGeometry(shapeFromXZ(lidContour), {
        depth: 0.020,
        bevelEnabled: true,
        bevelThickness: 0.0055,
        bevelSize: 0.005,
        bevelSegments: 5,
        curveSegments: 28,
      }),
    ),
    rimMat,
  );
  lidMesh.rotation.x = -Math.PI / 2;
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidPivot.add(lidMesh);

  // Seamless folded concert front lid flap resting flush atop the main lid
  const flapMesh = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 0.015, 0.35)), rimMat);
  flapMesh.position.set(0.76, 0.029, 0.395);
  flapMesh.castShadow = true;
  lidPivot.add(flapMesh);

  const lidHingeBar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0042, 0.0042, 1.51, 10)), brassMat);
  lidHingeBar.rotation.z = Math.PI / 2;
  lidHingeBar.position.set(0.76, 0.022, 0.576);
  lidPivot.add(lidHingeBar);

  root.add(lidPivot);

  // 3 Detailed brass strap hinges along the left bass spine (x = -0.77)
  const knuckleGeo = track(new THREE.CylinderGeometry(0.0068, 0.0068, 0.062, 12));
  knuckleGeo.rotateX(Math.PI / 2);
  const strapGeo = track(new THREE.BoxGeometry(0.004, 0.028, 0.062));
  for (const hz of [0.36, -0.30, -0.88]) {
    const knuckle = new THREE.Mesh(knuckleGeo, brassMat);
    knuckle.position.set(-0.772, 0.968, hz);
    const strap = new THREE.Mesh(strapGeo, brassMat);
    strap.position.set(-0.772, 0.952, hz);
    root.add(knuckle, strap);
  }

  // Turned octagonal ebony concert lid prop stick + folded half-stick on right inner rim rail
  const propBase = new THREE.Vector3(0.68, 0.964, 0.28);
  const localPropX = 1.24;
  const propTop = new THREE.Vector3(
    -0.77 + localPropX * Math.cos(LID_ANGLE),
    0.968 + localPropX * Math.sin(LID_ANGLE),
    0.28,
  );
  const propDir = new THREE.Vector3().subVectors(propTop, propBase);
  const propStick = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.0075, 0.0115, propDir.length(), 8)),
    rimMat,
  );
  propStick.position.copy(propBase).addScaledVector(propDir, 0.5);
  propStick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), propDir.clone().normalize());
  propStick.castShadow = true;
  root.add(propStick);

  // Folded shorter half-stick resting cleanly along the right inner rim rail
  const halfStick = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0065, 0.0085, 0.34, 8)), rimMat);
  halfStick.rotation.x = Math.PI / 2;
  halfStick.position.set(0.695, 0.966, 0.48);
  root.add(halfStick);

  const propCupGeo = track(new THREE.CylinderGeometry(0.014, 0.011, 0.015, 14));
  const propBaseCup = new THREE.Mesh(propCupGeo, brassMat);
  propBaseCup.position.copy(propBase);
  const propTopCup = new THREE.Mesh(propCupGeo, brassMat);
  propTopCup.position.copy(propTop);
  root.add(propBaseCup, propTopCup);

  // =========================================================================
  // 3. QUARTER-SAWN SITKA SPRUCE SOUNDBOARD (PURE — NO SOUNDWAVE RINGS)
  // =========================================================================
  const soundboardPoly = offsetPolygonInward(outerRim, 0.056);
  const soundboardShape = shapeFromXZ(soundboardPoly);
  const soundboardGeo = track(new THREE.ExtrudeGeometry(soundboardShape, { depth: 0.014, bevelEnabled: false }));
  const sbPos = soundboardGeo.attributes.position;
  const sbUv = soundboardGeo.attributes.uv;
  for (let i = 0; i < sbPos.count; i++) {
    sbUv.setXY(i, (sbPos.getX(i) + 0.85) * 0.56, (sbPos.getY(i) + 1.15) * 0.36);
  }
  const soundboard = new THREE.Mesh(soundboardGeo, spruceMat);
  soundboard.rotation.x = -Math.PI / 2;
  soundboard.position.y = 0.772;
  soundboard.receiveShadow = true;
  root.add(soundboard);

  // =========================================================================
  // 4. UNIFIED CHAMPAGNE-GOLD CAST-IRON HARP, CONCAVE PORTHOLES & PINBLOCK BAYS
  // =========================================================================
  const platePoly = offsetPolygonInward(outerRim, 0.060);
  const plateShape = shapeFromXZ(platePoly);

  const windowPts = smoothCurveXZ(
    [
      [-0.635, 0.58],
      [-0.645, -0.15],
      [-0.63, -0.86],
      [-0.49, -1.24],
      [-0.22, -1.22],
      [-0.12, -0.82],
      [-0.04, -0.44],
      [0.10, -0.10],
      [0.32, 0.24],
      [0.50, 0.52],
      [0.48, 0.61],
      [0.05, 0.61],
      [-0.36, 0.60],
    ],
    64,
  );
  plateShape.holes.push(pathFromXZ(windowPts));

  const portholes: Array<{ x: number; z: number; r: number }> = [
    { x: -0.17, z: -1.35, r: 0.045 },
    { x: -0.01, z: -1.12, r: 0.044 },
    { x: 0.05, z: -0.82, r: 0.044 },
    { x: 0.145, z: -0.50, r: 0.045 },
    { x: 0.34, z: -0.16, r: 0.045 },
    { x: 0.56, z: 0.19, r: 0.042 },
  ];

  for (const h of portholes) {
    const holePath = new THREE.Path();
    holePath.absarc(h.x, -h.z, h.r, 0, Math.PI * 2, true);
    plateShape.holes.push(holePath);
  }

  const plateGeo = track(
    new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.0055,
      bevelSize: 0.0045,
      bevelSegments: 3,
      curveSegments: 24,
    }),
  );
  const plateMesh = new THREE.Mesh(plateGeo, harpGoldMat);
  plateMesh.rotation.x = -Math.PI / 2;
  plateMesh.position.y = 0.804;
  plateMesh.castShadow = true;
  plateMesh.receiveShadow = true;
  root.add(plateMesh);

  // Smooth concave cast-iron bell-mouth porthole collars (LatheGeometry) + deep shadow wells
  const portholeCollarGeo = track(buildPortholeCollarGeometry());
  const portholeWellGeo = track(new THREE.CircleGeometry(1, 28));
  const portholeWellMat = track(
    new THREE.MeshBasicMaterial({ color: '#1b1108', transparent: true, opacity: 0.52 }),
  );
  for (const h of portholes) {
    const collar = new THREE.Mesh(portholeCollarGeo, harpGoldMat);
    collar.scale.set(h.r, 1, h.r);
    collar.position.set(h.x, 0.831, h.z);
    collar.castShadow = true;
    collar.receiveShadow = true;
    root.add(collar);

    const well = new THREE.Mesh(portholeWellGeo, portholeWellMat);
    well.rotation.x = -Math.PI / 2;
    well.scale.set(h.r * 0.96, h.r * 0.96, 1);
    well.position.set(h.x, 0.790, h.z);
    root.add(well);
  }

  // Wrestplank / Pinblock deck with authentic framed rock-maple open tuning-pin bays
  const pinblock = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.022, 0.24)), harpGoldMat);
  pinblock.position.set(0, 0.827, 0.855);
  pinblock.receiveShadow = true;
  root.add(pinblock);

  // 4 Open rock-maple wrestplank windows separated cleanly by the golden strut ribs
  const pinBays: Array<[number, number, number]> = [
    [-0.48, 0.30, 0.865],
    [-0.08, 0.34, 0.868],
    [0.265, 0.25, 0.876],
    [0.535, 0.19, 0.892],
  ];
  for (const [bx, bw, bz] of pinBays) {
    const bay = new THREE.Mesh(track(new THREE.BoxGeometry(bw, 0.005, 0.105)), innerMapleMat);
    bay.position.set(bx, 0.838, bz);
    bay.receiveShadow = true;
    root.add(bay);
  }

  // 16 Machined Brass Cast-Iron Flange Bolts & Washers
  const boltCoords: XZ[] = [
    [-0.68, 0.62], [-0.68, 0.05], [-0.68, -0.58], [-0.64, -1.16],
    [-0.44, -1.45], [-0.25, -1.46], [-0.07, -1.39], [0.05, -1.20],
    [0.09, -0.94], [0.14, -0.66], [0.24, -0.34], [0.43, -0.04],
    [0.62, 0.26], [0.66, 0.58], [0.65, 0.86], [-0.65, 0.86],
  ];
  const washerGeo = track(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 14));
  const boltHeadGeo = track(new THREE.CylinderGeometry(0.0068, 0.0068, 0.010, 6));
  const washers = new THREE.InstancedMesh(washerGeo, darkMetalMat, boltCoords.length);
  const boltHeads = new THREE.InstancedMesh(boltHeadGeo, brassMat, boltCoords.length);
  const tmpObj = new THREE.Object3D();
  boltCoords.forEach(([bx, bz], idx) => {
    tmpObj.position.set(bx, 0.834, bz);
    tmpObj.rotation.set(0, idx * 0.4, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    washers.setMatrixAt(idx, tmpObj.matrix);
    tmpObj.position.y = 0.839;
    tmpObj.updateMatrix();
    boltHeads.setMatrixAt(idx, tmpObj.matrix);
  });
  washers.instanceMatrix.needsUpdate = true;
  boltHeads.instanceMatrix.needsUpdate = true;
  root.add(washers, boltHeads);

  // Subtle gilded embossed cast-iron crest on right treble shoulder
  const plateCrest = new THREE.Mesh(track(new THREE.PlaneGeometry(0.24, 0.060)), plateCrestMat);
  plateCrest.rotation.x = -Math.PI / 2;
  plateCrest.rotation.z = -0.36;
  plateCrest.position.set(0.57, 0.837, 0.44);
  root.add(plateCrest);

  // =========================================================================
  // 5. ARCHITECTURAL WIDE CAST-IRON CUPOLA STRUTS (SAME MONUMENTAL GOLD CASTING)
  // =========================================================================
  const strutsGroup = new THREE.Group();
  strutsGroup.add(
    buildCastCupolaStrut(
      [
        [-0.665, 0.836, 0.84],
        [-0.675, 0.892, 0.10],
        [-0.665, 0.896, -0.78],
        [-0.59, 0.838, -1.40],
      ],
      0.023,
      0.020,
      harpGoldMat,
    ),
  );
  // Iconic Steinway forked central bell-strut
  strutsGroup.add(
    buildCastCupolaStrut(
      [
        [-0.315, 0.836, 0.88],
        [-0.305, 0.898, 0.52],
        [-0.265, 0.918, 0.15],
      ],
      0.025,
      0.022,
      harpGoldMat,
    ),
  );
  strutsGroup.add(
    buildCastCupolaStrut(
      [
        [-0.255, 0.836, 0.88],
        [-0.265, 0.898, 0.52],
        [-0.265, 0.918, 0.15],
      ],
      0.023,
      0.020,
      harpGoldMat,
    ),
  );
  strutsGroup.add(
    buildCastCupolaStrut(
      [
        [-0.265, 0.918, 0.15],
        [-0.34, 0.915, -0.52],
        [-0.41, 0.885, -1.12],
        [-0.44, 0.838, -1.44],
      ],
      0.024,
      0.020,
      harpGoldMat,
    ),
  );
  strutsGroup.add(
    buildCastCupolaStrut(
      [
        [-0.265, 0.918, 0.15],
        [-0.12, 0.912, -0.46],
        [-0.01, 0.885, -0.96],
        [0.035, 0.838, -1.25],
      ],
      0.022,
      0.019,
      harpGoldMat,
    ),
  );
  strutsGroup.add(
    buildCastCupolaStrut(
      [
        [-0.265, 0.918, 0.15],
        [-0.04, 0.898, -0.18],
        [0.14, 0.838, -0.54],
      ],
      0.020,
      0.017,
      harpGoldMat,
    ),
  );
  const hub = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 20, 14)), harpGoldMat);
  hub.scale.set(1.25, 0.58, 1.52);
  hub.position.set(-0.265, 0.916, 0.15);
  hub.castShadow = true;
  strutsGroup.add(hub);

  const hubNut = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 6)), brassMat);
  hubNut.position.set(-0.265, 0.935, 0.15);
  strutsGroup.add(hubNut);

  // Mid-treble & High-treble Capo bay struts
  strutsGroup.add(
    buildCastCupolaStrut(
      [
        [0.114, 0.836, 0.87],
        [0.155, 0.888, 0.36],
        [0.215, 0.878, -0.04],
        [0.258, 0.836, -0.32],
      ],
      0.019,
      0.017,
      harpGoldMat,
    ),
  );
  strutsGroup.add(
    buildCastCupolaStrut(
      [
        [0.416, 0.836, 0.87],
        [0.442, 0.880, 0.50],
        [0.470, 0.866, 0.25],
        [0.490, 0.836, 0.08],
      ],
      0.017,
      0.016,
      harpGoldMat,
    ),
  );
  // Capo d'Astro pressure bar
  strutsGroup.add(
    buildCastCupolaStrut(
      [
        [0.135, 0.864, 0.738],
        [0.39, 0.864, 0.764],
        [0.635, 0.864, 0.818],
      ],
      0.010,
      0.010,
      harpGoldMat,
    ),
  );
  strutsGroup.traverse((c) => {
    if (c instanceof THREE.Mesh) disposables.push(c.geometry);
  });
  root.add(strutsGroup);

  // =========================================================================
  // 6. 243 STRINGS, MAPLE BRIDGES, FLAT WOVEN BURGUNDY FELT & TUNING COILS
  // =========================================================================
  const noteSpecs = buildNoteStringSpecs();

  const bassBridgePts = noteSpecs.slice(0, 20).map((s) => s.bridge);
  const trebleBridgePts = noteSpecs.slice(20).map((s) => s.bridge);
  const bassBridge = buildBridgeMesh(bassBridgePts, 0.785, 0.881, 0.022, bridgeBodyMat, bridgeCapMat);
  const trebleBridge = buildBridgeMesh(trebleBridgePts, 0.785, 0.858, 0.019, bridgeBodyMat, bridgeCapMat);
  bassBridge.traverse((c) => { if (c instanceof THREE.Mesh) disposables.push(c.geometry); });
  trebleBridge.traverse((c) => { if (c instanceof THREE.Mesh) disposables.push(c.geometry); });
  root.add(bassBridge, trebleBridge);

  // Authentic FLAT tightly woven deep-burgundy Steinway felt ribbons tucked cleanly under/around hitch pins
  const bassHitchFelt = buildFlatFeltRibbon(
    noteSpecs.slice(0, 20).map((s) => new THREE.Vector3(s.hitch.x, s.hitch.y - 0.004, s.hitch.z)),
    0.0095,
    0.0042,
    feltMat,
  );
  const trebleHitchFelt = buildFlatFeltRibbon(
    noteSpecs.slice(20).map((s) => new THREE.Vector3(s.hitch.x, s.hitch.y - 0.004, s.hitch.z)),
    0.0085,
    0.0040,
    feltMat,
  );
  const frontDuplexFelt = buildFlatFeltRibbon(
    noteSpecs.map((s, i) => s.pin.clone().lerp(s.front, 0.42).setY(i < 20 ? 0.844 : 0.842)),
    0.0075,
    0.0034,
    feltMat,
  );
  disposables.push(bassHitchFelt.geometry, trebleHitchFelt.geometry, frontDuplexFelt.geometry);
  root.add(bassHitchFelt, trebleHitchFelt, frontDuplexFelt);

  // 243 Blued-Steel Tuning Pins + Metallic Wire Coils + 88 Brass Agraffes + 176 Brass Bridge Pins
  const totalWires = noteSpecs.reduce((acc, s) => acc + s.count, 0);
  const pinGeo = track(new THREE.CylinderGeometry(0.0031, 0.0033, 0.030, 8));
  const coilGeo = track(new THREE.CylinderGeometry(0.0041, 0.0041, 0.010, 8));
  const agraffeGeo = track(new THREE.CylinderGeometry(0.0038, 0.0044, 0.017, 6));
  const hitchPinGeo = track(new THREE.CylinderGeometry(0.0025, 0.0025, 0.015, 6));
  const bridgePinGeo = track(new THREE.CylinderGeometry(0.0014, 0.0014, 0.012, 6));

  const tuningPins = new THREE.InstancedMesh(pinGeo, pinMetalMat, totalWires);
  const wireCoils = new THREE.InstancedMesh(coilGeo, coilWireMat, totalWires);
  const agraffes = new THREE.InstancedMesh(agraffeGeo, brassMat, NOTE_COUNT);
  const hitchPins = new THREE.InstancedMesh(hitchPinGeo, pinMetalMat, NOTE_COUNT);
  const bridgePins = new THREE.InstancedMesh(bridgePinGeo, brassMat, NOTE_COUNT * 2);

  const upVec = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();
  const sideVec = new THREE.Vector3();
  let pinIdx = 0;
  let bpIdx = 0;

  for (const s of noteSpecs) {
    dirVec.subVectors(s.bridge, s.front).normalize();
    sideVec.crossVectors(upVec, dirVec).normalize();

    tmpObj.position.set(s.front.x, s.front.y - 0.004, s.front.z);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.scale.set(1, 1, 1);
    tmpObj.updateMatrix();
    agraffes.setMatrixAt(s.index, tmpObj.matrix);

    tmpObj.position.set(s.hitch.x, s.hitch.y + 0.002, s.hitch.z);
    tmpObj.updateMatrix();
    hitchPins.setMatrixAt(s.index, tmpObj.matrix);

    for (const sign of [-1, 1]) {
      tmpObj.position.set(
        s.bridge.x + dirVec.x * sign * 0.007 + sideVec.x * sign * 0.002,
        s.bridge.y + 0.002,
        s.bridge.z + dirVec.z * sign * 0.007 + sideVec.z * sign * 0.002,
      );
      tmpObj.updateMatrix();
      bridgePins.setMatrixAt(bpIdx++, tmpObj.matrix);
    }

    for (let w = 0; w < s.count; w++) {
      const spread = (w - (s.count - 1) * 0.5) * 0.0052;
      const staggerZ = (w - (s.count - 1) * 0.5) * 0.022 + ((s.index % 2) - 0.5) * 0.014;
      const px = s.pin.x + sideVec.x * spread;
      const pz = s.pin.z + staggerZ;
      tmpObj.position.set(px, 0.850, pz);
      tmpObj.updateMatrix();
      tuningPins.setMatrixAt(pinIdx, tmpObj.matrix);

      tmpObj.position.set(px, 0.844, pz);
      tmpObj.updateMatrix();
      wireCoils.setMatrixAt(pinIdx, tmpObj.matrix);
      pinIdx++;
    }
  }
  tuningPins.instanceMatrix.needsUpdate = true;
  wireCoils.instanceMatrix.needsUpdate = true;
  agraffes.instanceMatrix.needsUpdate = true;
  hitchPins.instanceMatrix.needsUpdate = true;
  bridgePins.instanceMatrix.needsUpdate = true;
  root.add(tuningPins, wireCoils, agraffes, hitchPins, bridgePins);

  const stateData = new Uint8Array(NOTE_COUNT * 4);
  const stateTex = track(new THREE.DataTexture(stateData, NOTE_COUNT, 1, THREE.RGBAFormat, THREE.UnsignedByteType));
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
  root.add(stringCoreMesh, stringHaloMesh);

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
  // 7. REGISTER-GRADUATED 68 STEINWAY DAMPERS + GREEN GUIDE RAIL + 88 HAMMERS
  // =========================================================================
  const DAMPER_COUNT = UNDAMPED_TREBLE_MIDI - MIN_MIDI; // 68 (A0..F6); F#6..C8 undamped!
  // Unit-length damper geometries scaled smoothly per note (long 58 mm bass wedges -> compact 26 mm treble!)
  const damperHeadGeo = track(new THREE.BoxGeometry(0.0110, 0.0135, 1.0));
  const damperHeadMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#110f10',
      roughness: 0.20,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    }),
  );
  const damperAccentGeo = track(new THREE.BoxGeometry(0.0112, 0.0028, 1.0));
  const damperFeltGeo = track(new THREE.BoxGeometry(0.0106, 0.0090, 0.96));
  const damperFeltMat = track(
    new THREE.MeshStandardMaterial({ color: '#f3eee4', roughness: 0.94, metalness: 0.0 }),
  );
  const damperWireGeo = track(new THREE.CylinderGeometry(0.001, 0.001, 0.048, 6));

  const damperHeads = new THREE.InstancedMesh(damperHeadGeo, damperHeadMat, DAMPER_COUNT);
  const damperAccents = new THREE.InstancedMesh(damperAccentGeo, feltMat, DAMPER_COUNT);
  const damperFelts = new THREE.InstancedMesh(damperFeltGeo, damperFeltMat, DAMPER_COUNT);
  const damperWires = new THREE.InstancedMesh(damperWireGeo, brassMat, DAMPER_COUNT);
  damperHeads.castShadow = true;
  damperHeads.receiveShadow = true;
  root.add(damperHeads, damperAccents, damperFelts, damperWires);

  // Visible subtle maple + green-felt-bushed damper guide rail underneath the dampers
  const guideRailPts = noteSpecs
    .slice(0, DAMPER_COUNT)
    .map((s) => new THREE.Vector3(s.damperPos.x, s.damperPos.y - 0.032, s.damperPos.z));
  const damperGuideRail = buildFlatFeltRibbon(guideRailPts, 0.011, 0.006, greenFeltMat);
  disposables.push(damperGuideRail.geometry);
  root.add(damperGuideRail);

  // 88 Pear-shaped double-felted wool hammers with crimson underfelt & hornbeam maple shanks
  const hammerWoolGeo = track(new THREE.CylinderGeometry(0.0052, 0.0082, 0.022, 10));
  hammerWoolGeo.scale(0.85, 1.0, 1.55);
  const hammerWoolMat = track(
    new THREE.MeshStandardMaterial({ color: '#f6f1e6', roughness: 0.88, metalness: 0.0 }),
  );
  const hammerCoreGeo = track(new THREE.BoxGeometry(0.0068, 0.012, 0.015));
  const hammers = new THREE.InstancedMesh(hammerWoolGeo, hammerWoolMat, NOTE_COUNT);
  const hammerCores = new THREE.InstancedMesh(hammerCoreGeo, feltMat, NOTE_COUNT);
  root.add(hammers, hammerCores);

  const stringAngles = noteSpecs.map((s) =>
    Math.atan2(s.bridge.x - s.front.x, s.bridge.z - s.front.z),
  );
  const damperLengths = noteSpecs.slice(0, DAMPER_COUNT).map((_, i) =>
    i < 20 ? lerp(0.058, 0.048, i / 19) : lerp(0.046, 0.026, (i - 20) / Math.max(1, DAMPER_COUNT - 21)),
  );

  // =========================================================================
  // 8. 88 SCULPTED IVORY-GRAIN WHITE KEYS & TAPERED AFRICAN EBONY SHARPS
  // =========================================================================
  const KEYBED_WIDTH = 1.224;
  const WHITE_PITCH = KEYBED_WIDTH / whiteKeyCount;
  const WHITE_LEN = 0.155;
  const BLACK_LEN = 0.095;
  const KEY_PIVOT_Z = 1.031;

  const whiteKeyGeo = track(buildSculptedWhiteKeyGeometry(WHITE_PITCH, 0.023, WHITE_LEN));
  const blackKeyGeo = track(buildSculptedBlackKeyGeometry(WHITE_PITCH * 0.62, 0.0155, BLACK_LEN));

  const keyPivots: THREE.Mesh[] = new Array(NOTE_COUNT);
  const keyBaseMats: THREE.MeshPhysicalMaterial[] = new Array(NOTE_COUNT);
  const keyBaseColors: THREE.Color[] = new Array(NOTE_COUNT);
  const keyIsBlack: boolean[] = new Array(NOTE_COUNT);
  const keyHitTargets: THREE.Object3D[] = [];
  const keysGroup = new THREE.Group();

  const SHARP_OFFSETS: Record<number, number> = { 1: -0.08, 3: 0.08, 6: -0.10, 8: 0, 10: 0.10 };
  for (let i = 0; i < NOTE_COUNT; i++) {
    const info = pianoKeys[i];
    const black = info.black;
    keyIsBlack[i] = black;
    const offset = black ? (SHARP_OFFSETS[info.pitch % 12] ?? 0) * WHITE_PITCH : 0;
    const x = -KEYBED_WIDTH / 2 + info.center * WHITE_PITCH + offset;

    const warmJitter = ((i * 37) % 11 - 5) * 0.0022;
    const ivoryCol = new THREE.Color('#f7f1e5').offsetHSL(0, warmJitter * 0.5, warmJitter);
    const baseCol = black ? new THREE.Color('#18191d') : ivoryCol;
    keyBaseColors[i] = baseCol;

    const mat = track(
      new THREE.MeshPhysicalMaterial(
        black
          ? {
              map: ebonyKeyTex,
              color: baseCol.clone(),
              roughness: 0.34,
              metalness: 0.03,
              clearcoat: 0.22,
              clearcoatRoughness: 0.28,
              emissive: '#000000',
              emissiveIntensity: 0,
            }
          : {
              map: ivoryKeyTex,
              color: baseCol.clone(),
              roughness: 0.14,
              metalness: 0.01,
              clearcoat: 0.78,
              clearcoatRoughness: 0.10,
              emissive: '#000000',
              emissiveIntensity: 0,
            },
      ),
    );
    keyBaseMats[i] = mat;

    const mesh = new THREE.Mesh(black ? blackKeyGeo : whiteKeyGeo, mat);
    mesh.position.set(x, black ? 0.768 : 0.770, KEY_PIVOT_Z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { pitch: info.pitch, kind: 'key' };
    keysGroup.add(mesh);
    keyPivots[i] = mesh;
    keyHitTargets.push(mesh);
  }
  root.add(keysGroup);

  // =========================================================================
  // 9. STEINWAY SPADE LEGS, CONCERT LYRE, 3 PEDALS & GROUNDED FLOOR CONTACT AO
  // =========================================================================
  const contactShadowGeo = track(new THREE.PlaneGeometry(1, 1));
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  const addContactShadow = (x: number, z: number, sx: number, sz: number) => {
    const disc = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.002, z);
    disc.scale.set(sx, sz, 1);
    root.add(disc);
  };

  const legCoords: Array<[number, number]> = [
    [-0.64, 0.86],
    [0.64, 0.86],
    [-0.31, -1.24],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = buildSteinwaySpadeLeg(rimMat, brassMat, disposables);
    leg.position.set(lx, 0, lz);
    root.add(leg);
    addContactShadow(lx, lz + 0.01, 0.24, 0.24);
  }

  const lyreGroup = new THREE.Group();
  lyreGroup.position.set(0, 0, 0.86);

  const lyreColGeo = track(new THREE.BoxGeometry(0.034, 0.56, 0.036));
  const lyreLeft = new THREE.Mesh(lyreColGeo, rimMat);
  lyreLeft.position.set(-0.125, 0.39, 0);
  lyreLeft.castShadow = true;
  const lyreRight = new THREE.Mesh(lyreColGeo, rimMat);
  lyreRight.position.set(0.125, 0.39, 0);
  lyreRight.castShadow = true;

  const lyreBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.082, 0.105)), rimMat);
  lyreBox.position.set(0, 0.095, 0);
  lyreBox.castShadow = true;

  const stayGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 8));
  for (const sx of [-0.095, 0.095]) {
    const stay = new THREE.Mesh(stayGeo, rimMat);
    stay.position.set(sx, 0.37, -0.17);
    stay.rotation.x = 0.52;
    stay.castShadow = true;
    lyreGroup.add(stay);
  }

  const lyreRodGeo = track(new THREE.CylinderGeometry(0.0055, 0.0055, 0.54, 10));
  for (const rx of [-0.062, 0, 0.062]) {
    const rod = new THREE.Mesh(lyreRodGeo, brassMat);
    rod.position.set(rx, 0.39, 0.006);
    lyreGroup.add(rod);
  }
  const brassEscutcheon = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.030, 0.006)), brassMat);
  brassEscutcheon.position.set(0, 0.092, 0.054);
  lyreGroup.add(lyreLeft, lyreRight, lyreBox, brassEscutcheon);

  const pedalGeo = track(buildSculptedPedalGeometry());
  const unaCordaPedal = new THREE.Mesh(pedalGeo, brassMat);
  unaCordaPedal.position.set(-0.072, 0.086, 0.032);
  unaCordaPedal.castShadow = true;
  const sostenutoPedal = new THREE.Mesh(pedalGeo, brassMat);
  sostenutoPedal.position.set(0, 0.086, 0.032);
  sostenutoPedal.castShadow = true;
  const sustainPedal = new THREE.Mesh(pedalGeo, brassMat);
  sustainPedal.position.set(0.072, 0.086, 0.032);
  sustainPedal.castShadow = true;
  lyreGroup.add(unaCordaPedal, sostenutoPedal, sustainPedal);
  root.add(lyreGroup);
  addContactShadow(0, 0.89, 0.44, 0.30);

  // Soft directional floor shadow receiver
  const floorShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.0, 7.0)),
    track(new THREE.ShadowMaterial({ color: '#281c10', opacity: 0.22 })),
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.set(0, 0.001, -0.20);
  floorShadow.receiveShadow = true;
  root.add(floorShadow);

  // =========================================================================
  // PER-FRAME PHYSICAL ANIMATION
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

  function update(
    physics: GrandPianoPhysics,
    elapsedSec: number,
    options: { reducedMotion: boolean },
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

    stringCoreMat.uniforms.uTime.value = elapsedSec;
    stringCoreMat.uniforms.uResonanceVis.value = 1;
    stringCoreMat.uniforms.uReducedMotion.value = options.reducedMotion ? 1 : 0;

    stringHaloMat.uniforms.uTime.value = elapsedSec;
    stringHaloMat.uniforms.uResonanceVis.value = 1;
    stringHaloMat.uniforms.uReducedMotion.value = options.reducedMotion ? 1 : 0;

    const ucShiftX = physics.unaCordaDepth * 0.003;
    for (let i = 0; i < NOTE_COUNT; i++) {
      const dep = physics.keyDepress[i];
      const isBlack = keyIsBlack[i];
      keyPivots[i].rotation.x = dep * (isBlack ? 0.105 : 0.092);

      const mat = keyBaseMats[i];
      const strike = physics.strikeEnergy[i];
      const keyLit = Math.max(dep, strike > 0.58 ? (strike - 0.58) * 2.2 : 0);
      if (keyLit > 0.02) {
        const h = physics.handTag[i];
        const emCol = h === 3 ? strikeManualCol : h === 2 ? strikeLHCol : strikeRHCol;
        const surfCol = isBlack
          ? (h === 3 ? keyGlowBlackManual : h === 2 ? keyGlowBlackLH : keyGlowBlackRH)
          : (h === 3 ? keyGlowWhiteManual : h === 2 ? keyGlowWhiteLH : keyGlowWhiteRH);
        mat.color.copy(keyBaseColors[i]).lerp(surfCol, Math.min(1, keyLit * (isBlack ? 0.88 : 0.92)));
        mat.emissive.copy(emCol);
        mat.emissiveIntensity = Math.min(1.25, keyLit * (isBlack ? 1.05 : 0.72) + strike * 0.22);
      } else if (mat.emissiveIntensity !== 0) {
        mat.color.copy(keyBaseColors[i]);
        mat.emissiveIntensity = 0;
      }

      const spec = noteSpecs[i];
      const hLift = physics.hammerPos[i] * 0.019;
      tmpObj.position.set(
        spec.strikePos.x + ucShiftX,
        spec.strikePos.y - 0.024 + hLift,
        spec.strikePos.z,
      );
      tmpObj.rotation.set(physics.hammerPos[i] * 0.26, stringAngles[i], 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      hammers.setMatrixAt(i, tmpObj.matrix);

      tmpObj.position.y -= 0.004;
      tmpObj.updateMatrix();
      hammerCores.setMatrixAt(i, tmpObj.matrix);
    }
    hammers.instanceMatrix.needsUpdate = true;
    hammerCores.instanceMatrix.needsUpdate = true;

    // 68 Register-Graduated Dampers (longer bass wedges -> compact treble flat dampers)
    for (let i = 0; i < DAMPER_COUNT; i++) {
      const spec = noteSpecs[i];
      const lift = physics.damperLift[i] * 0.017;
      const dLen = damperLengths[i];

      tmpObj.position.set(spec.damperPos.x, spec.damperPos.y + 0.011 + lift, spec.damperPos.z);
      tmpObj.rotation.set(0, stringAngles[i], 0);
      tmpObj.scale.set(1, 1, dLen);
      tmpObj.updateMatrix();
      damperHeads.setMatrixAt(i, tmpObj.matrix);

      tmpObj.position.y = spec.damperPos.y + 0.0055 + lift;
      tmpObj.updateMatrix();
      damperAccents.setMatrixAt(i, tmpObj.matrix);

      tmpObj.position.y = spec.damperPos.y + 0.002 + lift;
      tmpObj.updateMatrix();
      damperFelts.setMatrixAt(i, tmpObj.matrix);

      tmpObj.position.y = spec.damperPos.y - 0.014 + lift;
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      damperWires.setMatrixAt(i, tmpObj.matrix);
    }
    damperHeads.instanceMatrix.needsUpdate = true;
    damperAccents.instanceMatrix.needsUpdate = true;
    damperFelts.instanceMatrix.needsUpdate = true;
    damperWires.instanceMatrix.needsUpdate = true;

    unaCordaPedal.rotation.x = physics.unaCordaDepth * 0.22;
    sostenutoPedal.rotation.x = physics.sostenutoDepth * 0.22;
    sustainPedal.rotation.x = physics.sustainDepth * 0.26;
  }

  function dispose() {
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
