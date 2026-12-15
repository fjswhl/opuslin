import { repeatOrder } from './repeats';

// Only follow a single, unambiguous return. A re-entry plays the opening
// once, even when the first traversal has repeated both halves of a dance.
function daCapo(parts: Element[][], order: number[]) {
  const dc = new Set<number>(), fine = new Set<number>();
  const toCoda = new Map<number, string>(), coda = new Map<number, string>();
  for (const part of parts) for (const [i, measure] of part.entries()) {
    for (const tag of measure.querySelectorAll('sound, direction-type > words')) {
      if (tag.tagName === 'words') {
        const text = tag.textContent?.trim() ?? '';
        // Some engravings supply words only. Ignore incidental "al fine"
        // (e.g. a pedal instruction) and scores without a matching ending.
        if (/^(?:D\.\s*C\.|da\s+capo)\s+al\s+fine\.?$/i.test(text)) dc.add(i);
        if (/^fine\.?$/i.test(text)) fine.add(i);
      } else {
        if (tag.hasAttribute('dalsegno')) return;
        if (tag.getAttribute('dacapo') === 'yes') dc.add(i);
        if (tag.hasAttribute('fine')) fine.add(i);
        for (const [attr, marks] of [['tocoda', toCoda], ['coda', coda]] as const) {
          const id = tag.getAttribute(attr);
          if (!id) continue;
          if (marks.has(i) && marks.get(i) !== id) return;
          marks.set(i, id);
        }
      }
    }
  }
  if (dc.size !== 1) return;
  const [jump] = dc, count = parts[0].length;
  const last = order.lastIndexOf(jump);
  if (last < 0) return;
  let end: number, resume = order.length;
  if (fine.size === 1 && !toCoda.size && !coda.size) {
    [end] = fine;
    // Allow a trailing rest bar after the instruction, never discard music.
    if (parts.some(part => part.slice(jump + 1).some(m => m.querySelector('note > pitch')))) return;
  } else if (!fine.size && toCoda.size === 1 && coda.size === 1) {
    [end] = toCoda.keys();
    const [target] = coda.keys();
    if (target <= jump || coda.get(target) !== toCoda.get(end)) return;
    resume = order.indexOf(target, last + 1);
    if (resume < 0) return;
  } else return;
  if (end >= jump || last + end + 2 + order.length - resume > Math.max(100_000, count * 16)) return;
  return order.slice(0, last + 1).concat(Array.from({ length: end + 1 }, (_, i) => i), order.slice(resume));
}

// XML barlines sit on either side of a measure boundary. Combine the parts
// before walking them, so a repeat printed on one staff moves the whole piano.
export function xmlMeasureOrder(parts: Element[][]) {
  const count = parts[0].length;
  if (!count || parts.some(measures => measures.length !== count)) return;
  type Boundary = { forward?: boolean; backward?: number; passes?: string; stop?: boolean; count?: number };
  const boundaries: Boundary[] = Array.from({ length: count + 1 }, () => ({}));
  for (const measures of parts) for (const [i, measure] of measures.entries()) {
    for (const bar of measure.querySelectorAll('barline')) {
      const repeat = bar.querySelector('repeat');
      const ending = bar.querySelector('ending');
      const location = bar.getAttribute('location');
      if (location === 'middle') continue;
      const edge = boundaries[location === 'left' ? i : i + 1];
      const direction = repeat?.getAttribute('direction');
      if (direction === 'forward') edge.forward = true;
      if (direction === 'backward') edge.backward = Number(repeat?.getAttribute('times')) || 2;
      if (ending?.getAttribute('type') === 'start') {
        const passes = ending.getAttribute('number')?.match(/\d+/g);
        if (passes) edge.passes = passes.join(',');
      } else if (ending) edge.stop = true;
    }
  }

  const starts: number[] = [];
  let implicit = 0;
  for (const [i, edge] of boundaries.entries()) {
    if (edge.backward) {
      const start = starts.pop() ?? implicit; // No forward sign means return to the beginning.
      boundaries[start].count = edge.backward;
      implicit = i;
    }
    if (edge.stop && !edge.passes) implicit = i;
    if (edge.forward) starts.push(i);
  }
  const events: string[] = [];
  let sharedEnding = false;
  for (const [i, edge] of boundaries.entries()) {
    // At a double repeat (Brahms Op. 116 No. 5), the last volta can be
    // the opening of the next section. Finish the previous passes here.
    // Its printed bracket must not end the new repeat a measure later.
    const joined = edge.forward && edge.backward && edge.stop && edge.passes === String(edge.backward);
    if (edge.backward) events.push(i + ':end:');
    if (joined || (edge.stop && !edge.passes && !sharedEnding)) events.push(i + ':ending:');
    if (edge.count) events.push(i + ':start:' + edge.count);
    if (edge.passes && !joined) events.push(i + ':ending:' + edge.passes);
    if (edge.stop || edge.passes) sharedEnding = !!joined;
  }
  const written = parts[0].map((_, moment) => ({ moment }));
  const order = (events.length ? repeatOrder(written, events.join(';')) : written).map(entry => entry.moment);
  // A literal return through numbered alternatives would require a separate
  // pass policy. Leave those to the existing volta walker.
  const played = boundaries.some(edge => edge.passes) ? order : daCapo(parts, order) ?? order;
  if (played.length > written.length) return played;
}
