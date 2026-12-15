import {
  Group,
  OrthographicCamera, Quaternion, Scene, SkinnedMesh, Vector3, WebGLRenderer, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import handUrl from './hand.glb?url';
import { skin } from './skin';
import { keyWidth, keyDepth, sample, yaw, framing, type Part } from './fingering';

// Godot XR Tools right hand by Miodrag Sejic, CC0. The rig's +X is
// dorsal, +Y points to the thumb, -Z towards the ends of the fingers.
// World space is in mm, +X up the keyboard, +Y off the keys, +Z towards us.
const mm = 930;
const up = new Vector3(0, 1, 0);
const digits = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];

export async function loadHand(signal: AbortSignal) {
  const response = await fetch(handUrl, { signal });
  if (!response.ok) throw new Error('Missing hand mesh');
  const { scene } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
  return scene;
}

// Express each phalanx relative to its bind pose, so bending retains the
// anatomical twist of the thumb and the nail side of each finger.
function chain(model: Object3D, name: string) {
  const thumb = name === 'Thumb';
  const joints = (thumb ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal'])
    .map(segment => model.getObjectByName(name + '_' + segment + '_R')!);
  const base = joints[0].getWorldPosition(new Vector3());
  const parent = joints[0].parent!.getWorldQuaternion(new Quaternion());
  const rest = joints.map(j => j.getWorldQuaternion(new Quaternion()));
  const axis = rest.map(q => up.clone().applyQuaternion(q));
  const [a, b] = joints.slice(1).map(j => j.position.length() * mm);
  // Aim the pad, a few mm in from the end of the bone, at the key.
  const c = [24, 20, 21, 20, 14][digits.indexOf(name)];
  const ratio = thumb ? .28 : .62;
  const rotation = new Quaternion(), dir = new Vector3(), inverse = new Quaternion();

  return function solve(x: number, y: number, z: number) {
    const dx = x - base.x, drop = base.y - y, run = base.z - z;
    const distance2 = dx * dx + drop * drop + run * run;
    const turn = Math.atan2(dx, run);
    // Couple DIP and PIP flexion, leaving a monotonic reach equation.
    // Solve in the finger's vertical plane, then orient that plane in 3D.
    let lo = 0, hi = thumb ? 1.27 : 1.68;
    for (let i = 0; i < 11; i++) {
      const flex = (lo + hi) * .5;
      const d2 = a*a + b*b + c*c + 2 * (a*b*Math.cos(flex) +
        b*c*Math.cos(flex * ratio) + a*c*Math.cos(flex * (1 + ratio)));
      if (d2 > distance2) lo = flex;
      else hi = flex;
    }
    const bend = lo * (1 + ratio);
    const pitch = Math.atan2(drop, Math.hypot(dx, run)) - Math.atan2(
      b*Math.sin(lo) + c*Math.sin(bend), a + b*Math.cos(lo) + c*Math.cos(bend));
    inverse.copy(parent).invert();
    for (let j = 0; j < 3; j++) {
      const tilt = pitch + (j === 1 ? lo : j === 2 ? bend : 0);
      dir.set(Math.sin(turn) * Math.cos(tilt), -Math.sin(tilt), -Math.cos(turn) * Math.cos(tilt));
      rotation.setFromUnitVectors(axis[j], dir).multiply(rest[j]);
      joints[j].quaternion.multiplyQuaternions(inverse, rotation);
      inverse.copy(rotation).invert();
    }
  };
}

function hand(template: Group, part: Part, scene: Scene) {
  const group = new Group(), model = clone(template);
  const mesh = model.getObjectByName('mesh_Hand_R') as SkinnedMesh;
  mesh.frustumCulled = false;
  const material = skin();
  mesh.material = material;
  model.rotation.z = Math.PI / 2;
  model.scale.setScalar(mm);
  group.add(model);
  const solvers = digits.map(name => chain(model, name));
  group.scale.x = part.side;
  scene.add(group);
  return {
    pose(time: number) {
      const { x, y, z, targets, contact } = sample(part, time);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      group.rotation.y = part.side * yaw;
      group.position.set(x + part.side * 90 * s, y, z - 90 * (1 - c));
      targets.forEach((p, i) => {
        const dz = p.z - z + 90;
        solvers[i](c * p.x - s * dz, p.y - y, s * p.x + c * dz - 90);
      });
      return { x, free: 1 - contact };
    },
    yieldSpace(distance: number) {
      group.position.x += part.side * distance;
      group.position.z += Math.min(distance * .36, 44);
    },
    dispose() {
      material.dispose();
      mesh.skeleton.dispose();
    },
  };
}

export function createStage(canvas: HTMLCanvasElement, template: Group, parts: Part[], whites: number) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  const scene = new Scene();
  const hands = parts.map(part => hand(template, part, scene));
  const width = whites * keyWidth, angle = .115;
  const view = framing(parts, width);
  const camera = new OrthographicCamera(0, width, 0, -keyDepth, 1, 1200);
  camera.position.set(0, 500 * Math.cos(angle), 500 * Math.sin(angle));
  camera.rotation.x = angle - Math.PI / 2;
  return {
    resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2.5, window.devicePixelRatio || 1, 3072 / w);
      renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
      camera.bottom = -width * h / w;
      camera.updateProjectionMatrix();
    },
    draw(time: number) {
      const [left, right] = hands.map(h => h.pose(time));
      const overlap = 140 - (right.x - left.x);
      const free = left.free + right.free;
      if (overlap > 0 && free > 0) {
        hands[0].yieldSpace(overlap * left.free / free);
        hands[1].yieldSpace(overlap * right.free / free);
      }
      renderer.render(scene, camera);
      return view(time);
    },
    dispose() {
      hands.forEach(h => h.dispose());
      (template.getObjectByName('mesh_Hand_R') as SkinnedMesh).geometry.dispose();
      renderer.dispose();
    },
  };
}
