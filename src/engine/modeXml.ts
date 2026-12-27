import { readWrittenChord, shapes } from './harmony';
import { mod, modeSignature, xmlMode } from './modes';
import type { ModePlan } from './modePlan';

const letters = 'CDEFGAB';
const natural = [0, 2, 4, 5, 7, 9, 11];
const accidental = ['flat-flat', 'flat', 'natural', 'sharp', 'double-sharp'];

function setPitch(node: Element, plan: ModePlan, tick: number, pitch?: number) {
  const prefix = node.localName === 'pitch' ? '' : node.localName + '-';
  const step = node.querySelector(prefix + 'step');
  const octave = node.querySelector('octave');
  let alter = node.querySelector(prefix + 'alter');
  const from = letters.indexOf(step?.textContent?.trim() ?? '?');
  if (!step || from < 0) throw Error('Invalid pitch');
  const original =
    (Number(octave?.textContent ?? 4) + 1) * 12 + natural[from] + Number(alter?.textContent ?? 0);
  if (!Number.isInteger(original)) throw Error('Unsupported microtone');
  const to = pitch ?? plan.map(original, tick);
  const { steps, key } = plan.at(tick).target;
  let letter = mod(from + steps, 7);
  let diff = mod(to - natural[letter] + 6) - 6;
  // Pentatonic reductions can move to another letter. Prefer a natural
  // spelling there, retaining the diatonic letter in seven-note modes.
  if (Math.abs(diff) > 2 || /pentatonic/i.test(plan.mode)) {
    letter = natural.findIndex((p) => p === mod(to));
    if (letter < 0) letter = natural.findIndex((p) => mod(p + (key < 0 ? -1 : 1)) === mod(to));
    diff = mod(to - natural[letter] + 6) - 6;
  }
  step.textContent = letters[letter];
  step.removeAttribute('text');
  if (octave) octave.textContent = String((to - natural[letter] - diff) / 12 - 1);
  if (!diff) alter?.remove();
  else {
    if (!alter) {
      alter = node.ownerDocument.createElementNS(node.namespaceURI, prefix + 'alter');
      step.after(alter);
    }
    alter.textContent = String(diff);
  }
  if (!prefix) {
    const sign = node.parentElement?.querySelector('accidental');
    if (sign?.getAttribute('cautionary') === 'yes' || sign?.getAttribute('parentheses') === 'yes')
      sign.textContent = accidental[diff + 2];
    else sign?.remove();
    // Neighbours now follow the target signature.
    node.parentElement?.querySelectorAll('ornaments > accidental-mark').forEach((mark) => {
      mark.remove();
    });
  }
}

// Derive the label from the mapped chord tones, including cadential V7.
// A stale chord label is worse than leaving an unfamiliar sonority unlabelled.
function arrangeChord(node: Element, plan: ModePlan, tick: number) {
  const chord = readWrittenChord(node);
  const source = shapes.find((s) => s.kind === chord?.kind);
  if (!chord || !source || node.querySelector('degree')) return node.remove();
  const root = plan.map(chord.root, tick);
  const tones = source.tones
    .map((n) => mod(plan.map(chord.root + n, tick) - root))
    .sort((a, b) => a - b);
  const target = shapes.find((s) => s.tones.join() === tones.join());
  if (!target) return node.remove();
  node.querySelectorAll('root, bass').forEach((n) => {
    setPitch(n, plan, tick);
  });
  const kind = node.querySelector('kind');
  if (kind) {
    kind.removeAttribute('text');
    kind.textContent = target.kind;
  }
}

export function arrangeXml(text: string, plan: ModePlan, harmonyTicks: number[]) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror, key-step, unpitched')) throw Error('Unsupported score');
  for (const k of doc.querySelectorAll('key')) {
    const fifths = k.querySelector('fifths');
    if (!fifths) continue;
    let mode = k.querySelector('mode');
    const target = modeSignature(
      Number(fifths.textContent),
      mode?.textContent === 'minor',
      plan.semitones,
      plan.mode,
    );
    fifths.textContent = String(target.key);
    k.querySelector('cancel')?.remove();
    if (!mode) {
      mode = doc.createElementNS(k.namespaceURI, 'mode');
      fifths.after(mode);
    }
    mode.textContent = xmlMode(plan.mode);
  }
  doc.querySelectorAll('note > pitch').forEach((n, i) => {
    const entry = plan.heads.get(i);
    setPitch(n, plan, entry?.tick ?? 0, entry?.pitch);
  });
  doc.querySelectorAll('harmony').forEach((h, i) => {
    arrangeChord(h, plan, harmonyTicks[i] ?? 0);
  });
  return new XMLSerializer().serializeToString(doc);
}
