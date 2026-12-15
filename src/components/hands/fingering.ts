import { keyCenter, type KeyboardLayout } from '../music/PlaybackKeyboard';
import { pianoKeys } from '../pianoKeys';
import { atTime } from '../../engine/followScore';

// Distances on the piano are in mm. In either hand's own space the thumb
// lies on the negative side and the little finger on the positive side.
export const keyWidth = 23.5;
export const keyDepth = 128;
const spread = [-58, -24, 0, 24, 48];
const minReach = [-94, -65, -34, -6, 20];
const maxReach = [-24, 8, 32, 57, 78];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));
const ease = (t: number) => {
  const f = clamp(t, 0, 1);
  return f * f * (3 - 2 * f);
};

// Measurements of the posed metacarpals relative to the wrist pivot.
// Leave headroom for movement above the keys, especially on the short fifth.
export const yaw = .04;
const knuckleX = [-15, -20, 3, 23, 40];
const knuckleZ = [1, -73, -75, -70, -63];
const radius = [101, 72, 79, 70, 51];
const whiteDepth = [116, 93, 89, 95, 108];
const blackDepth = [73, 61, 58, 61, 67];
type Stroke = KeyboardLayout['events'][number] & { x: number; black: boolean; finger: number };
type Frame = { start: number; notes: Stroke[]; x: number; z: number; force: number };
type Option = { notes: Stroke[]; fingers: number[]; x: number; cost: number; from?: Option };
export type Part = { frames: Frame[]; fingers: Stroke[][]; side: number };

// All ordered fingerings of the sounding chord, including held notes.
// A dynamic programme keeps the least costly path to each one. The local
// middle-finger estimate is refined below using adjacent wrist positions.
function choices(notes: Stroke[], side: number) {
  const list: Option[] = [];
  function add(fingers: number[], first: number) {
    const i = fingers.length;
    if (i < notes.length) {
      for (let f = first; f <= 5 - notes.length + i; f++) add([...fingers, f], f + 1);
      return;
    }
    let cost = 0, lo = -Infinity, hi = Infinity, center = 0;
    const neutral = notes.map((n, j) => {
      const f = fingers[j];
      lo = Math.max(lo, n.x * side - maxReach[f]);
      hi = Math.min(hi, n.x * side - minReach[f]);
      cost += n.black ? [4, 0, 0, .1, 2][f] : [.2, 0, 0, .2, .45][f];
      center += n.x * side - spread[f];
      return n.x * side - spread[f];
    });
    const wrist = lo <= hi ? clamp(center / notes.length, lo, hi) : (lo + hi) / 2;
    for (const x of neutral) cost += ((x - wrist) / 24) ** 2;
    for (let i = 1; i < notes.length; i++) {
      if (!fingers[i - 1]) continue;
      const stretch = Math.abs(notes[i].x - notes[i - 1].x) / (fingers[i] - fingers[i - 1]);
      cost += (Math.max(0, stretch - 34) / 10) ** 2;
    }
    if (notes[0].black && fingers[0] === 0) {
      cost += Math.max(0, wrist - side * notes[0].x - 48) ** 2 / 80;
    }
    if (hi < lo) cost += 100 + (lo - hi) ** 2;
    list.push({ notes, fingers, x: wrist * side, cost });
  }
  add([], 0);
  return list;
}

function connection(a: Option, b: Option, dt: number, side: number) {
  const travel = Math.abs(a.x - b.x);
  let cost = travel / (9 + 27 * Math.min(dt, .8)) + (travel / (30 + dt * 280)) ** 2;
  for (let j = 0; j < b.notes.length; j++) {
    const n = b.notes[j], finger = b.fingers[j], held = a.notes.indexOf(n);
    if (held >= 0) {
      if (a.fingers[held] !== finger) return Infinity;
      continue;
    }
    for (let k = 0; k < a.notes.length; k++) {
      const p = a.notes[k], prev = a.fingers[k];
      if (b.notes.includes(p)) continue;
      const distance = (n.x - p.x) * side;
      if (finger === prev && p.end > n.start) {
        // Short overlaps in successive octaves can be played by releasing
        // the preceding octave slightly early. Keep the audio untouched.
        if (p.end - n.start > .045) return Infinity;
        cost += 22;
      }
      if (distance === 0) cost += prev === finger ? 0 : 2;
      else if (dt < .7 && Math.abs(distance) < 145) {
        if (finger === prev) cost += 6;
        else if ((finger - prev) * distance < 0) cost += prev && finger ? 10 : 2;
        else cost += Math.abs(distance - (spread[finger] - spread[prev])) / 26;
      }
    }
  }
  return cost;
}

export function plan(layout: KeyboardLayout, hand: 'left' | 'right'): Part {
  const side = hand === 'right' ? 1 : -1;
  const strokes: Stroke[] = layout.events.filter(e => e.hand === hand).map(e => ({
    ...e, x: (keyCenter(e.pitch) - layout.left) * keyWidth, black: pianoKeys[e.pitch - 21].black, finger: -1,
  }));
  const frames: Frame[] = [];
  let previous: Option[] = [];
  for (let i = 0; i < strokes.length;) {
    const { start } = strokes[i];
    const chord = [strokes[i++]];
    // Allow human staggering, but keep repeated strikes and trills separate.
    while (i < strokes.length && strokes[i].start - start < .044 &&
      !chord.some(c => c.pitch === strokes[i].pitch || c.end <= strokes[i].start)) chord.push(strokes[i++]);
    const last = frames.at(-1);
    const held = last?.notes.filter(n => n.end > start + .045 && !chord.some(c => c.pitch === n.pitch)) ?? [];
    const notes = [...held, ...chord].sort((a, b) => side * (a.x - b.x));
    const candidates = choices(notes, side);
    // Alternating hands on a repeated note need space on opposite sides
    // of that key. Prefer the inner fingers for the hand-off.
    const other = layout.events;
    for (let j = atTime(other, start + .32); j >= 0 && other[j].start > start - .32; j--) {
      const note = other[j];
      if (note.hand === hand || !chord.some(n => Math.abs(n.pitch - note.pitch) < 2)) continue;
      for (const c of candidates) {
        const clearance = side * (c.x - (keyCenter(note.pitch) - layout.left) * keyWidth);
        c.cost += Math.max(0, 58 - clearance) ** 2 / 150;
      }
      break;
    }
    if (!candidates.length) throw new Error('Chord exceeds hand capacity');
    if (last) for (const next of candidates) {
      let best = Infinity;
      for (const prev of previous) {
        const cost = prev.cost + connection(prev, next, start - last.start, side);
        if (cost < best) {
          best = cost;
          next.from = prev;
        }
      }
      next.cost += best;
    }
    previous = candidates.filter(c => Number.isFinite(c.cost));
    if (!previous.length) throw new Error('No playable fingering');
    frames.push({ start, notes, x: 0, z: 0, force: Math.max(...chord.map(n => n.velocity)) / 127 });
  }

  const fingers: Stroke[][] = [[], [], [], [], []];
  if (!frames.length) throw new Error('Missing hand part');
  let pick = previous.reduce((a, b) => a.cost < b.cost ? a : b);
  for (let i = frames.length - 1; i >= 0; i--) {
    const frame = frames[i];
    frame.x = pick.x;
    frame.notes.forEach((n, j) => { n.finger = pick.fingers[j]; });
    pick = pick.from!;
  }
  for (const stroke of strokes) {
    const digit = fingers[stroke.finger];
    const previous = digit.at(-1);
    if (previous && previous.end >= stroke.start) {
      previous.end = stroke.start - Math.min(.035, (stroke.start - previous.start) / 3);
    }
    digit.push(stroke);
  }

  // Prefer one relaxed position over a sequence of tiny wrist jumps.
  // Cap the averaging by each held finger's reach, especially on octaves.
  const smooth = frames.map((frame, i) => {
    let sum = 0, weight = 0, lo = -Infinity, hi = Infinity;
    for (const n of frame.notes) {
      lo = Math.max(lo, side * n.x - maxReach[n.finger]);
      hi = Math.min(hi, side * n.x - minReach[n.finger]);
    }
    for (let j = Math.max(0, i - 4); j <= Math.min(i + 4, frames.length - 1); j++) {
      const d = frames[j], dist = Math.abs(d.x - frame.x);
      const w = Math.exp(-((d.start - frame.start) ** 2 / .38 + dist ** 2 / 2400));
      sum += w * d.x;
      weight += w;
    }
    if (frame.notes[0].black && frame.notes[0].finger === 0) hi = Math.min(hi, side * frame.notes[0].x + 68);
    return side * clamp(side * sum / weight, lo, hi);
  });
  frames.forEach((frame, i) => {
    frame.x = smooth[i];
    let z = 207;
    for (const n of frame.notes) {
      const f = n.finger;
      const reach = (n.x - frame.x) * side - knuckleX[f];
      const depth = (n.black ? blackDepth : whiteDepth)[f];
      z = Math.min(z, depth - knuckleZ[f] + Math.sqrt(Math.max(0, radius[f] ** 2 - reach ** 2)));
    }
    frame.z = Math.max(161, z);
  });
  return { frames, fingers, side };
}

// No integration from the previous display frame: jumping, pausing and
// changing playback speed sample exactly the same position at a given time.
export function sample(part: Part, time: number) {
  const { frames, fingers, side } = part;
  const i = Math.max(0, atTime(frames, time));
  const frame = frames[i], next = frames[i + 1] ?? frame;
  const travel = Math.hypot(next.x - frame.x, next.z - frame.z);
  const span = Math.min(next.start - frame.start, .19 + travel / 1650);
  // Keep the held notes planted. Small wrist movements may be prepared
  // early, but start large jumps only once the fingers can actually travel.
  const last = Math.max(frame.start, ...frame.notes.filter(n => !next.notes.includes(n)).map(n => n.end));
  const flight = Math.min(span, .03 + travel / 5200);
  const after = Math.min(next.start - flight, Math.max(next.start - span, last - Math.max(0, .08 - travel / 500)));
  const t = frame === next ? 0 : ease((time - after) / (next.start - after));
  const arc = 4 * t * (1 - t);
  const beat = Math.min(Math.abs(time - frame.start), frame === next ? Infinity : next.start - time);
  const x = frame.x + (next.x - frame.x) * t;
  const z = frame.z + (next.z - frame.z) * t;
  const y = 34 + arc * Math.min(20, travel * .075)
    - 6 * (frame.force + (next.force - frame.force) * t) * Math.exp(-(beat ** 2) / .008);
  let contact = 0;
  const targets = fingers.map((events, f) => {
    const index = atTime(events, time);
    const a = events[index], b = events[index + 1];
    const off = a?.end ?? -Infinity;
    const on = b?.start ?? Infinity;
    const gap = on - off;
    const release = ease(1 - (time - off) / Math.min(.24, gap));
    const attack = ease(1 - (on - time) / Math.min(.22, gap));
    const mix = a && b ? ease((time - off) / gap) : b ? 1 : 0;
    const wa = release * (1 - mix), wb = attack * mix;
    const press = ease(1 - Math.min(time - off, on - time) / Math.min(.082, gap * .5));
    contact = Math.max(contact, press);
    const black = (a?.black ? wa : 0) + (b?.black ? wb : 0);
    const neutral = [-63, -28, 1, 29, 54][f];
    const aim = (n: Stroke) => {
      if (!n) return 0;
      const distance = side * (n.x - x);
      const limit = clamp(distance, minReach[f] - 6, maxReach[f] + 6);
      return limit + (distance - limit) * press;
    };
    const px = neutral * (1 - wa - wb) + aim(a) * wa + aim(b) * wb;
    const rest = Math.max(48, z - [96, 137, 144, 134, 112][f]);
    const depth = rest * (1 - wa - wb) + whiteDepth[f] * (wa + wb - black) + blackDepth[f] * black;
    const lift = b ? Math.sin(Math.PI * attack) * (4 + 10 * b.velocity / 127) : 0;
    const height = 23 + lift + black * 11 - press * 18;
    // The pad can slide along a key. Keep it in front of the knuckle
    // during a change of depth instead of swivelling the joint backwards.
    const run = Math.sqrt(Math.max(0, radius[f] ** 2 - (px - knuckleX[f]) ** 2));
    const pad = clamp(depth, Math.min(z + knuckleZ[f] - run, 121 - 47 * black), z + knuckleZ[f] - 19);
    return { x: px, y: height, z: pad, weight: wa + wb };
  });
  // Passing the thumb underneath a long finger is possible; unassigned
  // fingers should yield laterally instead of occupying the same key.
  for (let run = 0; run < 4; run++) {
    for (let j = 1; j < targets.length; j++) {
      const l = targets[j - 1], r = targets[j];
      const overlap = (j === 1 ? 28 : 22) - (r.x - l.x);
      if (overlap <= 0 || l.weight + r.weight >= 1.9999) continue;
      const fraction = (1 - l.weight) / (2 - l.weight - r.weight);
      l.x -= overlap * fraction;
      r.x += overlap * (1 - fraction);
    }
  }
  return { x, y, z, targets, contact };
}


// Look ahead through the next phrase instead of following every individual
// keystroke with the camera. Leave room for a spread hand on either side.
export function framing(parts: Part[], width: number) {
  const end = Math.max(...parts.map(p => p.frames.at(-1)!.start));
  const path = Array.from({ length: Math.ceil(end * 10) + 1 }, (_, i) => {
    let left = width, right = 0;
    for (const { frames } of parts) {
      const t = i / 10;
      const first = Math.max(0, atTime(frames, t - .7));
      const last = Math.min(frames.length - 1, atTime(frames, t + .9) + 1);
      for (let j = first; j <= last; j++) {
        left = Math.min(left, frames[j].x - 98);
        right = Math.max(right, frames[j].x + 98);
      }
    }
    return { left: Math.max(0, left) / width, right: Math.min(width, right) / width };
  });
  const smooth = path.map((_, i) => {
    const range = path.slice(Math.max(0, i - 4), i + 5);
    const mean = (edge: 'left' | 'right') => range.reduce((sum, f) => sum + f[edge], 0) / range.length;
    return { left: mean('left'), right: mean('right') };
  });
  return (time: number) => {
    const i = Math.min(smooth.length - 1, Math.floor(time * 10));
    const a = smooth[i], b = smooth[i + 1] ?? a, t = time * 10 - i;
    const left = a.left + (b.left - a.left) * t, right = a.right + (b.right - a.right) * t;
    return { center: (left + right) / 2, span: right - left };
  };
}
