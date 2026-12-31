import { repeatOrder } from './repeats';

// Only follow a single, unambiguous return. A re-entry plays the opening
// once, even when the first traversal has repeated both halves of a dance.
function returnOrder(parts: Element[][], order: number[], hasEndings: boolean) {
  const dc = new Set<number>(),
    fine = new Set<number>();
  let otherJump = false;
  const ds = new Map<number, string>(),
    segno = new Map<number, string>();
  const toCoda = new Map<number, string>(),
    coda = new Map<number, string>();
  const signs = [
    ['dalsegno', ds],
    ['segno', segno],
    ['tocoda', toCoda],
    ['coda', coda],
  ] as const;
  for (const part of parts)
    for (const [i, measure] of part.entries()) {
      for (const tag of measure.querySelectorAll('sound, direction-type > words')) {
        if (tag.tagName === 'words') {
          const text = tag.textContent?.trim() ?? '';
          // Some engravings supply words only. Ignore incidental "al fine"
          // (e.g. a pedal instruction) and scores without a matching ending.
          if (/^(?:D\.\s*C\.|(?:polonaise\s+)?da\s+capo)\s+al\s+fine?\.?$/i.test(text)) dc.add(i);
          else if (/^(?:D\.\s*[SC]\.|da\s+capo\b|dal\s+segno\b)/i.test(text)) otherJump = true;
          if (/^fine?\.?$/i.test(text)) fine.add(i);
        } else {
          if (tag.getAttribute('dacapo') === 'yes') dc.add(i);
          if (tag.hasAttribute('fine')) fine.add(i);
          if (
            (tag.hasAttribute('dalsegno') || tag.hasAttribute('dacapo')) &&
            tag.hasAttribute('time-only')
          )
            return;
          for (const [attr, marks] of signs) {
            const id = tag.getAttribute(attr)?.trim();
            if (id == null) continue;
            if (!id || (marks.has(i) && marks.get(i) !== id)) return;
            marks.set(i, id);
          }
        }
      }
    }
  if (dc.size + ds.size !== 1 || (dc.size && hasEndings && (otherJump || segno.size || !fine.size)))
    return;
  const [jump] = ds.size ? ds.keys() : dc,
    count = parts[0].length;
  const last = order.lastIndexOf(jump);
  if (last < 0) return;
  let end: number,
    resume = order.length;
  if (fine.size === 1 && !toCoda.size && !coda.size) {
    [end] = fine;
    // Allow a trailing rest bar after the instruction, never discard music.
    if (parts.some((part) => part.slice(jump + 1).some((m) => m.querySelector('note > pitch'))))
      return;
  } else if (!ds.size && !fine.size && toCoda.size === 1 && coda.size === 1) {
    [end] = toCoda.keys();
    const [target] = coda.keys();
    if (target <= jump || coda.get(target) !== toCoda.get(end)) return;
    resume = order.indexOf(target, last + 1);
    if (resume < 0) return;
  } else return;
  if (end >= jump || last + end + 2 + order.length - resume > Math.max(100_000, count * 16)) return;
  if (ds.size || hasEndings) {
    let entry = 0;
    if (ds.size) {
      if (segno.size !== 1 || order.indexOf(jump) !== last) return;
      [entry] = segno.keys();
      if (segno.get(entry) !== ds.get(jump) || entry > end) return;
    }
    if (
      parts.some((part) =>
        part.slice(entry, end + 1).some((m) => m.querySelector('repeat[after-jump="yes"]')),
      )
    )
      return;

    // Both returns take the final pass of each strain. The last visit to a
    // first ending precedes the last visit to the bar leading into it.
    // Spirit of Independence repeats its last strain before the D.C., then
    // goes from 1 to 19 and straight to the second ending at 21.
    const visits = new Map<number, number>();
    for (let i = 0; i < last; i++) visits.set(order[i], i);
    const replay: number[] = [];
    let previous = -1;
    for (let bar = entry; bar <= end; bar++) {
      const visit = visits.get(bar);
      if (visit === undefined) return;
      if (visit <= previous) continue;
      replay.push(bar);
      previous = visit;
    }
    if (replay.at(-1) !== end) return;
    return order.slice(0, last + 1).concat(replay);
  }
  return order.slice(0, last + 1).concat(
    Array.from({ length: end + 1 }, (_, i) => i),
    order.slice(resume),
  );
}

// XML barlines sit on either side of a measure boundary. Combine the parts
// before walking them, so a repeat printed on one staff moves the whole piano.
export function xmlMeasureOrder(parts: Element[][]) {
  const count = parts[0].length;
  if (!count || parts.some((measures) => measures.length !== count)) return;
  type Boundary = {
    forward?: boolean;
    backward?: number;
    passes?: string;
    stop?: boolean;
    count?: number;
    final?: boolean;
  };
  const boundaries: Boundary[] = Array.from({ length: count + 1 }, () => ({}));
  for (const measures of parts)
    for (const [i, measure] of measures.entries()) {
      for (const bar of measure.querySelectorAll('barline')) {
        const repeat = bar.querySelector('repeat');
        const ending = bar.querySelector('ending');
        const location = bar.getAttribute('location');
        if (location === 'middle') continue;
        const edge = boundaries[location === 'left' ? i : i + 1];
        const direction = repeat?.getAttribute('direction');
        if (
          !repeat &&
          !ending &&
          bar.querySelector('bar-style')?.textContent?.trim() === 'light-heavy'
        )
          edge.final = true;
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
    // In a complete suite a new movement may omit its opening repeat.
    // Require a final barline and a numbering reset, never just a double bar.
    if (
      edge.final &&
      !edge.backward &&
      !edge.stop &&
      !edge.passes &&
      i > 0 &&
      i < count &&
      parts.every((part) => /^[01]$/.test(part[i].getAttribute('number') ?? ''))
    )
      implicit = i;
    if (edge.forward) starts.push(i);
  }
  const events: string[] = [];
  let sharedEnding = false;
  for (const [i, edge] of boundaries.entries()) {
    // At a double repeat (Brahms Op. 116 No. 5), the last volta can be
    // the opening of the next section. Finish the previous passes here.
    // Its printed bracket must not end the new repeat a measure later.
    const joined =
      edge.forward && edge.backward && edge.stop && edge.passes === String(edge.backward);
    if (edge.backward) events.push(i + ':end:');
    if (joined || (edge.stop && !edge.passes && !sharedEnding)) events.push(i + ':ending:');
    if (edge.count) events.push(i + ':start:' + edge.count);
    if (edge.passes && !joined) events.push(i + ':ending:' + edge.passes);
    if (edge.stop || edge.passes) sharedEnding = !!joined;
  }
  const written = parts[0].map((_, moment) => ({ moment }));
  const order = (events.length ? repeatOrder(written, events.join(';')) : written).map(
    (entry) => entry.moment,
  );
  const played =
    returnOrder(
      parts,
      order,
      boundaries.some((edge) => edge.passes),
    ) ?? order;
  if (played.length > written.length) return played;
}
