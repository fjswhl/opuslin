import { repeatOrder } from './repeats';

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
  for (const [i, edge] of boundaries.entries()) {
    if (edge.backward) events.push(i + ':end:');
    if (edge.stop && !edge.passes) events.push(i + ':ending:');
    if (edge.count) events.push(i + ':start:' + edge.count);
    if (edge.passes) events.push(i + ':ending:' + edge.passes);
  }
  if (!events.length) return;
  const written = parts[0].map((_, moment) => ({ moment }));
  const played = repeatOrder(written, events.join(';'));
  if (played.length > written.length) return played.map(entry => entry.moment);
}
