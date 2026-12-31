import { renderDenseSystems } from './denseScoreSpacing';
import { LocalizedError } from '../i18n';
/**
 * Lazy-loaded MusicXML sheet music engraver powered by OpenSheetMusicDisplay (OSMD).
 *
 * Dynamically imports `opensheetmusicdisplay` only when a user imports a `.musicxml` / `.xml` / `.mxl`
 * score, keeping the initial bundle completely unaffected.
 *
 * Outputs standalone SVG pages normalized to staff-space units (1 unit = 1 staff space, matching
 * LilyPond's SVG coordinate system) and registers exact system + measure geometry with
 * `followScore.ts` so both `SheetMusicPanel` (五线谱) and `FollowScorePanel` (两行随奏谱) work
 * seamlessly on MusicXML imports.
 */
import { registerFollowScore, rowDrawings, type FollowScore } from './followScore';
import { embedMusicText, rowXml, svgXml } from './scoreSvg';

const OSMD_UNIT_IN_PIXELS = 10;
const RENDER_WIDTH_PX = 1080;
const ROW_PADDING = 2;
const FOLLOW_BLEED = 0.7; // Extra space above and below each FollowScorePanel image.

/**
 * Keep OSMD pickup bar number 0 distinct from bar 1 instead of falling back to `idx + 1`.
 */
export function resolveSourceMeasureNumber(
  measureNumber: number,
  isImplicit: boolean,
  index: number,
): number {
  if (measureNumber > 0) return measureNumber;
  if (measureNumber === 0 && isImplicit && index === 0) return 0;
  return index + 1;
}

function directChild(el: Element, tag: string): Element | undefined {
  for (let child = el.firstElementChild; child; child = child.nextElementSibling) {
    if (child.tagName === tag) return child;
  }
  return undefined;
}

function xmlDuration(el: Element): number {
  const dur = Number.parseInt(directChild(el, 'duration')?.textContent?.trim() ?? '0', 10);
  return Number.isFinite(dur) ? dur : 0;
}

function omitConverterWarnings(doc: Document): boolean {
  if (
    ![...doc.querySelectorAll('encoding > software')].some(
      (s) => s.textContent?.trim() === 'converter21',
    )
  ) {
    return false;
  }
  let changed = false;
  for (const words of doc.querySelectorAll('direction-type > words[color="#dc143c" i]')) {
    if (words.textContent?.trim() !== '⚠') continue;
    const type = words.parentElement!;
    const direction = type.parentElement!;
    words.remove();
    if (!type.childElementCount) type.remove();
    if (!direction.querySelector('direction-type, sound')) direction.remove();
    changed = true;
  }
  return changed;
}

// OSMD computes staff skylines and inter-staff distance from <rest><display-octave>
// even when print-object="no". MuseScore exports dragged/hidden rests with octaves
// like -1 or 14..42, blowing up vertical spacing by hundreds of pixels and shrinking
// two-row follow systems into a narrow strip.
function sanitizeRestPositions(doc: Document): boolean {
  let changed = false;
  for (const rest of doc.querySelectorAll('note > rest')) {
    const note = rest.parentElement;
    if (!note) continue;
    const stepEl = directChild(rest, 'display-step');
    const octEl = directChild(rest, 'display-octave');
    if (!stepEl && !octEl) continue;
    const hidden = note.getAttribute('print-object') === 'no';
    const oct = octEl ? Number.parseInt(octEl.textContent?.trim() ?? '', 10) : NaN;
    if (hidden) {
      stepEl?.remove();
      octEl?.remove();
      changed = true;
    } else if (Number.isFinite(oct) && (oct < 1 || oct > 7)) {
      stepEl?.remove();
      octEl?.remove();
      // Rests dragged 6+ octaves outside the 88-key piano are off-page MuseScore hide hacks.
      if (oct >= 10 || oct <= -2) note.setAttribute('print-object', 'no');
      changed = true;
    }
  }
  return changed;
}

// OSMD processes <wedge> elements in XML document order without pending stop tracking.
// In multi-voice measures, voice 1 can emit <wedge type="stop"> at a later tick before
// <backup> rewinds to voice 2's <wedge type="crescendo|diminuendo">. Reorder standalone
// same-measure stops to the matching tick inside the start voice so hairpins close cleanly.
function repairCrossVoiceWedges(doc: Document): boolean {
  let changed = false;
  for (const part of doc.querySelectorAll('part')) {
    const openWedges = new Set<string>();
    for (const measure of part.querySelectorAll('measure')) {
      let tick = 0;
      const strayStops: Array<{ key: string; tick: number; dir: Element }> = [];
      const children = [...measure.children];
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        const startTick = tick;
        if (child.tagName === 'note') {
          if (!directChild(child, 'chord') && !directChild(child, 'grace')) {
            tick += xmlDuration(child);
          }
        } else if (child.tagName === 'forward') {
          tick += xmlDuration(child);
        } else if (child.tagName === 'backup') {
          tick = Math.max(0, tick - xmlDuration(child));
        } else if (child.tagName === 'direction') {
          const staff = directChild(child, 'staff')?.textContent?.trim() || '1';
          const dirTypes = [...child.children].filter((el) => el.tagName === 'direction-type');
          for (const dt of dirTypes) {
            for (const wedge of [...dt.children].filter((el) => el.tagName === 'wedge')) {
              const type = wedge.getAttribute('type')?.trim().toLowerCase();
              const num = wedge.getAttribute('number')?.trim() || '1';
              const key = `${staff}:${num}`;
              if (type === 'crescendo' || type === 'diminuendo') {
                openWedges.add(key);
                const stopIdx = strayStops.findIndex((s) => s.key === key && s.tick > startTick);
                if (stopIdx < 0) continue;
                const stop = strayStops[stopIdx];
                let scanTick = startTick;
                let insertAfter: Element | null = null;
                for (let k = i + 1; k < children.length; k++) {
                  const el = children[k];
                  if (el.tagName === 'backup') break;
                  if (el.tagName === 'note') {
                    if (!directChild(el, 'chord') && !directChild(el, 'grace')) {
                      scanTick += xmlDuration(el);
                    }
                  } else if (el.tagName === 'forward') {
                    scanTick += xmlDuration(el);
                  }
                  if (scanTick === stop.tick) {
                    // Never split a chord: advance past immediately following <chord/> notes.
                    let last = k;
                    while (
                      last + 1 < children.length &&
                      children[last + 1].tagName === 'note' &&
                      directChild(children[last + 1], 'chord')
                    ) {
                      last++;
                    }
                    insertAfter = children[last];
                    break;
                  }
                  if (scanTick > stop.tick) break;
                }
                if (insertAfter) {
                  measure.insertBefore(stop.dir, insertAfter.nextSibling);
                  strayStops.splice(stopIdx, 1);
                  openWedges.delete(key);
                  changed = true;
                }
              } else if (type === 'stop') {
                if (openWedges.has(key)) {
                  openWedges.delete(key);
                } else if (
                  dirTypes.length === 1 &&
                  dirTypes[0].childElementCount === 1 &&
                  !directChild(child, 'sound') &&
                  !directChild(child, 'offset')
                ) {
                  strayStops.push({ key, tick: startTick, dir: child });
                }
              }
            }
          }
        }
      }
    }
  }
  return changed;
}

// MuseScore authors sometimes drag playback-only tempo marks far off the staff to
// simulate rubato while keeping <sound tempo>. OSMD ignores relative-y/default-y
// vertical offsets and stacks them into tall staircases above the system. Omit only
// clearly off-page tempo-sound markings for engraving; playback reads the raw XML.
function omitOffpageTempoDirections(doc: Document): boolean {
  let changed = false;
  for (const dir of [...doc.querySelectorAll('direction')]) {
    const children = [...dir.children];
    if (!children.some((el) => el.tagName === 'sound' && el.hasAttribute('tempo'))) continue;
    const types = children.filter((el) => el.tagName === 'direction-type');
    if (types.length !== 1 || types[0].childElementCount !== 1) continue;
    const mark = types[0].firstElementChild!;
    if (mark.tagName !== 'words' && mark.tagName !== 'metronome') continue;
    const ry = Math.abs(parseFloat(mark.getAttribute('relative-y') ?? '0'));
    const dy = Math.abs(parseFloat(mark.getAttribute('default-y') ?? '0'));
    const rx = Math.abs(parseFloat(mark.getAttribute('relative-x') ?? '0'));
    if (
      (Number.isFinite(ry) && ry >= 260) ||
      (Number.isFinite(dy) && dy >= 300) ||
      (Number.isFinite(rx) && Number.isFinite(ry) && rx >= 400 && ry >= 100)
    ) {
      dir.remove();
      changed = true;
    }
  }
  return changed;
}

// Prepare MusicXML strictly for OSMD visual engraving, preserving playback,
// sound data and the original file intact.
export function engravingSource(xml: string): string | Document {
  const needsCheck =
    (xml.includes('converter21') && xml.includes('⚠')) ||
    xml.includes('<display-octave') ||
    xml.includes('<wedge') ||
    xml.includes('tempo=');
  if (!needsCheck) return xml;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) return xml;
  const changed =
    Number(omitConverterWarnings(doc)) +
    Number(sanitizeRestPositions(doc)) +
    Number(repairCrossVoiceWedges(doc)) +
    Number(omitOffpageTempoDirections(doc));
  return changed > 0 ? doc : xml;
}

// OSMD centers titles and publisher credits without reserving space for
// adjacent labels. Fit only overflowing text, keeping the full credit in SVG.
function fitPageLabels(svg: SVGSVGElement) {
  const center = readSvgDimension(svg).width / 2;
  const margin = 2 * OSMD_UNIT_IN_PIXELS;
  const sideBoxes = [
    ...svg.querySelectorAll<SVGTextElement>('.osmd-composer text, .osmd-lyricist text'),
  ].map((label) => label.getBBox());
  // Batch all getBBox() reads before mutating attributes to avoid forced synchronous reflows.
  const titleWrites: Array<{ text: SVGTextElement; fontSize: string }> = [];
  for (const text of svg.querySelectorAll<SVGTextElement>(
    '.osmd-title text, .osmd-copyright text',
  )) {
    const box = text.getBBox();
    let halfWidth = center - margin;
    if (text.closest('.osmd-title')) {
      for (const other of sideBoxes) {
        if (other.y < box.y + box.height && other.y + other.height > box.y) {
          const gap = Math.max(other.x - center, center - other.x - other.width);
          if (gap > margin) halfWidth = Math.min(halfWidth, gap - margin);
        }
      }
    }
    if (box.width <= 2 * halfWidth || halfWidth <= 0) continue;
    const size = parseFloat(text.getAttribute('font-size') || '');
    if (!Number.isFinite(size)) continue;
    titleWrites.push({ text, fontSize: `${(size * 2 * halfWidth) / box.width}px` });
  }
  for (const { text, fontSize } of titleWrites) {
    text.setAttribute('font-size', fontSize);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('x', String(center));
  }

  // A long opening slur can rise through the movement subtitle. Use
  // spare space above the heading without changing the playable rows.
  const subtitle = svg.querySelector<SVGTextElement>('.osmd-subtitle text')?.getBBox();
  if (!subtitle) return;
  const heading = [
    ...svg.querySelectorAll<SVGTextElement>('.osmd-title text, .osmd-subtitle text'),
  ];
  const room = Math.min(...heading.map((t) => t.getBBox().y)) - 6;
  let lift = 0;
  for (const slur of svg.querySelectorAll<SVGGElement>('.osmd-staffline .osmd-slur')) {
    const box = slur.getBBox();
    if (box.x >= subtitle.x + subtitle.width || box.x + box.width <= subtitle.x) continue;
    lift = Math.max(lift, subtitle.y + subtitle.height + 4 - box.y);
  }
  if (lift > 0 && room > 0) {
    for (const t of heading) {
      const y = parseFloat(t.getAttribute('y') || '');
      if (Number.isFinite(y)) t.setAttribute('y', String(y - Math.min(lift, room)));
    }
  }
}

// VexFlow can give a mid-bar clef and grace notes the same x coordinate.
// Use the space already reserved for both, before the main chord.
export function separateGraceClefs(svg: SVGSVGElement) {
  const graceNotes = svg.querySelectorAll('.vf-modifiers > .vf-stavenote');
  const writes: Array<{ el: SVGGraphicsElement; transform: string }> = [];
  const claimed = new Set<SVGGraphicsElement>();

  // Phase 1: complete all getBBox() reads before mutating any transform attributes.
  for (const modifiers of new Set([...graceNotes].map((n) => n.parentElement!))) {
    const note = modifiers.parentElement?.querySelector<SVGGElement>(':scope > .vf-note');
    if (!note) continue;
    const grace = [...modifiers.querySelectorAll<SVGGElement>(':scope > .vf-stavenote')];
    const boxes = grace.map((n) => n.getBBox());
    const left = Math.min(...boxes.map((b) => b.x));
    const right = Math.max(...boxes.map((b) => b.x + b.width));
    const paths = [...modifiers.querySelectorAll<SVGPathElement>(':scope > path')].map((p) =>
      p.getBBox(),
    );
    const clef = paths.find(
      (p) => Math.abs(p.x - left) < 2 && p.width > 18 && p.width < 23 && p.height > 24,
    );
    if (!clef) continue;
    const ledgers = [...modifiers.querySelectorAll<SVGGElement>(':scope > .vf-ledgers')];
    const ink: SVGGraphicsElement[] = [...grace, ...ledgers];
    const minInkX = Math.min(left, ...ledgers.map((n) => n.getBBox().x));
    const dx = clef.x + clef.width + 4 - minInkX;
    const limit = Math.min(note.getBBox().x, ...paths.filter((p) => p !== clef).map((p) => p.x));
    if (right + dx + 2 > limit) continue;
    // Independently flagged grace notes carry their own stems inside the group.
    const flagged = grace.every(
      (n) =>
        n.querySelector(':scope > .vf-note > .vf-flag') &&
        n.querySelector(':scope > .vf-note > .vf-stem'),
    );
    if (grace.length > 1 && !flagged) {
      // Beamed grace stems and beams live directly under the measure.
      const measure = modifiers.closest('.vf-measure');
      if (!measure) continue;
      const strokes = [
        ...measure.querySelectorAll<SVGPathElement>(':scope > .vf-stem, :scope > .vf-beam'),
      ].filter((path) => {
        const box = path.getBBox();
        return box.x >= left - 1 && box.x + box.width <= right + 1;
      });
      if (strokes.filter((n) => n.matches('.vf-stem')).length !== grace.length) continue;
      ink.push(...strokes);
    }
    if (ink.some((n) => n.hasAttribute('transform') || claimed.has(n))) continue;
    const slur = modifiers.querySelector<SVGGElement>(':scope > .vf-stavetie');
    let slurTransform: string | null = null;
    if (slur) {
      // Move the left endpoint with the grace, keeping the other end fixed.
      const { x, width } = slur.getBBox();
      if (width <= dx || slur.hasAttribute('transform') || claimed.has(slur)) continue;
      slurTransform = `translate(${x + dx},0) scale(${1 - dx / width},1) translate(${-x},0)`;
    }
    if (slur && slurTransform !== null) {
      claimed.add(slur);
      writes.push({ el: slur, transform: slurTransform });
    }
    for (const n of ink) {
      claimed.add(n);
      writes.push({ el: n, transform: `translate(${dx},0)` });
    }
  }

  // Phase 2: apply all queued transform mutations in one write pass.
  for (const { el, transform } of writes) {
    el.setAttribute('transform', transform);
  }
}

interface BarFitPlan {
  index: number;
  bars: SVGGElement[];
  offset: number;
  scale: number;
  markUpdates: Array<{ mark: SVGGraphicsElement; transform: string }>;
  shift: (x: number) => number;
}

// Read phase for fitting a crowded measure without mutating the SVG DOM.
function measureBarFit(
  svg: SVGSVGElement,
  index: number,
  unit: number,
  claimedMarks: Set<SVGGraphicsElement>,
  markBoxes: Map<SVGGraphicsElement, DOMRect>,
): BarFitPlan | undefined {
  const bars = [...svg.querySelectorAll<SVGGElement>(`.vf-measure[id^="osmd-m${index}-"]`)];
  const stave = bars[0]?.querySelector<SVGPathElement>('.vf-stave path')?.getBBox();
  if (!stave?.width) return;
  const heads = bars.flatMap((bar) =>
    [
      ...bar.querySelectorAll<SVGGraphicsElement>(
        ':scope > .vf-stavenote > .vf-note > .vf-notehead',
      ),
    ].map((n) => n.getBBox()),
  );
  const left = Math.min(...heads.map((b) => b.x));
  const right = Math.max(...heads.map((b) => b.x + b.width));
  const limit = stave.x + stave.width - 2;
  if (right <= limit || right - left < 16) return;
  const scale = (limit - left) / (right - left);
  if (scale < 0.85) return;
  const offset = left * (1 - scale);
  const shift = (x: number) => (x > left && x <= right ? x * scale + offset : x);
  const markUpdates: Array<{ mark: SVGGraphicsElement; transform: string }> = [];
  const seenMarks = new Set<SVGGraphicsElement>();
  for (const bar of bars) {
    for (const mark of bar.parentElement?.querySelectorAll<SVGGraphicsElement>(
      ':scope > :is(.vf-curve, .vf-line, .vf-textbracket, .vf-vibratobracket, .vf-text, .vf-pedalmarking)',
    ) ?? []) {
      if (seenMarks.has(mark) || claimedMarks.has(mark) || mark.hasAttribute('transform')) continue;
      seenMarks.add(mark);
      let box = markBoxes.get(mark);
      if (!box) {
        box = mark.getBBox();
        markBoxes.set(mark, box);
      }
      const { x, width } = box;
      const dx = shift(x) - x;
      const end = x + width;
      const dw = mark.matches('.vf-text') ? 0 : shift(end) - end - dx;
      if ((!dx && !dw) || width + dw <= 0) continue;
      claimedMarks.add(mark);
      markUpdates.push({
        mark,
        transform: `translate(${x + dx},0) scale(${1 + dw / width},1) translate(${-x},0)`,
      });
    }
  }
  return {
    index,
    bars,
    offset,
    scale,
    markUpdates,
    // Invisible playback heads may lie past the last printed note. Keep
    // those anchors inside this bar too, in the same order as its ink.
    shift: (x: number) => shift(Math.min(right, x * unit)) / unit,
  };
}

// Write phase for fitting a crowded measure after all page-wide getBBox() reads finish.
function applyBarFit(plan: BarFitPlan) {
  for (const bar of plan.bars) {
    for (const ink of bar.querySelectorAll(
      ':scope > :is(.vf-stavenote, .vf-ledgers, .vf-stem, .vf-beam, .vf-tuplet, .vf-stavetie)',
    )) {
      // Beamed grace stems may already carry a mid-bar clef adjustment.
      const prior = ink.getAttribute('transform') || '';
      ink.setAttribute(
        'transform',
        `translate(${plan.offset},0) scale(${plan.scale},1) ${prior}`.trim(),
      );
    }
  }
  for (const { mark, transform } of plan.markUpdates) {
    mark.setAttribute('transform', transform);
  }
}

// In a dense run VexFlow can put the final head past the barline even
// after reflow. Keep the staff, key and meter fixed. Give the musical ink
// and its playback anchors the same small horizontal adjustment on both hands.
// Batch all crowded bars on a page into one read phase followed by one write phase.
export function fitBarsOnPage(
  svg: SVGSVGElement,
  indices: number[],
  unit: number,
): Map<number, (x: number) => number> {
  const plans: BarFitPlan[] = [];
  const shifts = new Map<number, (x: number) => number>();
  const claimedMarks = new Set<SVGGraphicsElement>();
  const markBoxes = new Map<SVGGraphicsElement, DOMRect>();
  for (const index of indices) {
    const plan = measureBarFit(svg, index, unit, claimedMarks, markBoxes);
    if (!plan) continue;
    plans.push(plan);
    shifts.set(index, plan.shift);
  }
  for (const plan of plans) {
    applyBarFit(plan);
  }
  return shifts;
}

export function fitBar(svg: SVGSVGElement, index: number, unit: number) {
  return fitBarsOnPage(svg, [index], unit).get(index);
}

function readSvgDimension(svg: SVGSVGElement): { width: number; height: number } {
  const attrW = parseFloat(svg.getAttribute('width') || '');
  const attrH = parseFloat(svg.getAttribute('height') || '');
  if (Number.isFinite(attrW) && attrW > 0 && Number.isFinite(attrH) && attrH > 0) {
    return { width: attrW, height: attrH };
  }
  const vb = (svg.getAttribute('viewBox') || '')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
    return { width: vb[2], height: vb[3] };
  }
  const rect = svg.getBoundingClientRect();
  return {
    width: rect.width > 0 ? rect.width : RENDER_WIDTH_PX,
    height: rect.height > 0 ? rect.height : Math.round(RENDER_WIDTH_PX * 1.414),
  };
}

/**
 * Normalizes an OSMD pixel-coordinate SVG into staff-space units (`viewBox="0 0 boxW boxH"`)
 * while preserving native pixel dimensions for crisp rendering inside both inline DOM and
 * `<image href="blob:...">` in FollowScorePanel.
 */
function serializeNormalizedSvg(
  svg: SVGSVGElement,
  unitPx: number,
): { source: string; box: [number, number, number, number] } {
  const { width: wPx, height: hPx } = readSvgDimension(svg);
  const boxW = wPx / unitPx;
  const boxH = hPx / unitPx;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('viewBox', `0 0 ${boxW.toFixed(3)} ${boxH.toFixed(3)}`);
  clone.setAttribute('width', String(Math.round(wPx)));
  clone.setAttribute('height', String(Math.round(hPx)));
  clone.removeAttribute('style');

  const wrapper = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  wrapper.setAttribute('transform', `scale(${(1 / unitPx).toFixed(6)})`);
  while (clone.firstChild) {
    wrapper.appendChild(clone.firstChild);
  }
  clone.appendChild(wrapper);

  const source = svgXml(clone);
  return { source, box: [0, 0, boxW, boxH] };
}

// OSMD draws each system as sibling staff groups, then its brace and bar
// numbers. Keep the complete group, before page credits, for the two-row view.
// Keep the groups in the original order so these layers survive saving.
export function systemInks(svg: SVGSVGElement, count: number, unitPx: number) {
  const children = [...svg.children];
  const index = children
    .find((child) => child.matches('.osmd-staffline'))
    ?.id.split('-')
    .at(-1);
  if (!index || !/^\d+$/.test(index)) return [];
  const firstStaff = '.osmd-staffline[id$="-' + index + '"]';
  if (children.filter((child) => child.matches(firstStaff)).length !== count) return [];

  // Phase 1: plan system groupings without mutating the live DOM.
  const plans: Array<{
    anchor: Element;
    group: SVGGElement;
    members: Element[];
    bassStaves: Element[];
  }> = [];
  for (const child of children) {
    if (child.matches(firstStaff)) {
      const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      group.setAttribute('data-row-ink', '');
      plans.push({ anchor: child, group, members: [], bassStaves: [] });
    } else if (child.matches('.osmd-staffline')) {
      plans.at(-1)?.bassStaves.push(child);
    }
    if (
      !child.matches(
        'defs,style,.osmd-title,.osmd-subtitle,.osmd-composer,.osmd-lyricist,.osmd-copyright',
      )
    ) {
      plans.at(-1)?.members.push(child);
    }
  }

  // Phase 2: batch all DOM reparenting across all systems before reading geometry.
  for (const { anchor, group, members, bassStaves } of plans) {
    for (const bass of bassStaves) bass.setAttribute('data-bass', '');
    anchor.before(group);
    group.append(...members);
  }

  // Phase 3: read all system bounding boxes in one pass once all groups are attached.
  const boxes = plans.map(({ group }) => group.getBBox());
  return plans.map(({ group }, i) => {
    const box = boxes[i];
    if (!(box.height > 0)) return undefined;
    return {
      top: box.y / unitPx,
      bottom: (box.y + box.height) / unitPx,
      ink: '<g transform="scale(' + 1 / unitPx + ')">' + rowXml(group, svg) + '</g>',
    };
  });
}

type StaffRange = { start: number; end: number; visible: boolean[] };

// Keep the full part in memory, including the timing and clef history of
// staves that enter later. Suppress a staff only on explicit system breaks
// and only when all it contains is invisible rests.
function pianoPassages(xml: string) {
  if (!xml.includes('<staff-details')) return;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const parts = doc.querySelectorAll('score-partwise > part');
  if (parts.length !== 1) return;
  const part = parts[0];
  const staves = part.querySelectorAll('attributes > staves');
  if (!staves.length || [...staves].some((s) => s.textContent !== staves[0].textContent)) return;
  const count = Number(staves[0].textContent);
  if (count !== 3 && count !== 4) return;

  const ranges: StaffRange[] = [];
  const visible = Array<boolean>(count).fill(true);
  const bars = [...part.querySelectorAll('measure')];
  for (const [i, bar] of bars.entries()) {
    for (const flag of bar.querySelectorAll('staff-details[print-object]')) {
      const index = Number(flag.getAttribute('number')) - 1;
      if (!Number.isInteger(index) || index < 0 || index >= count) return;
      visible[index] = flag.getAttribute('print-object') !== 'no';
    }
    if (visible.filter(Boolean).length < 2) return;
    const previous = ranges.at(-1);
    const movement =
      bar.getAttribute('number') === '1' && bar.querySelector('print[new-page="yes"]');
    if (
      previous &&
      !movement &&
      visible.every((value, index) => value === previous.visible[index])
    ) {
      previous.end = i;
    } else {
      if (i && !bar.querySelector('print[new-system="yes"], print[new-page="yes"]')) return;
      ranges.push({ start: i, end: i, visible: [...visible] });
    }
    if (!visible.includes(false)) continue;
    for (const child of bar.querySelectorAll('note, direction, harmony')) {
      const staff = Number(child.querySelector('staff')?.textContent ?? 1);
      if (visible[staff - 1]) continue;
      if (
        child.getAttribute('print-object') !== 'no' ||
        !child.matches('note') ||
        !child.querySelector('rest')
      )
        return;
    }
  }
  // Each range needs a layout pass. Bound the cost for scores with frequent switches.
  if (ranges.length <= 12 && ranges.some((r) => r.visible.includes(false))) return ranges;
}

export async function renderMusicXmlToSvgPages(
  xmlText: string,
  measureOrder?: number[],
  compact = false,
): Promise<string[]> {
  const { OpenSheetMusicDisplay } = await import('opensheetmusicdisplay');

  const host = document.createElement('div');
  const renderWidth = compact ? 640 : RENDER_WIDTH_PX;
  host.style.cssText =
    `position:fixed;left:-10000px;top:0;width:${renderWidth}px;` +
    'visibility:hidden;pointer-events:none;background:#ffffff;';
  document.body.appendChild(host);

  let osmd: InstanceType<typeof OpenSheetMusicDisplay> | null = null;
  try {
    osmd = new OpenSheetMusicDisplay(host, {
      backend: 'svg',
      autoResize: false,
      pageFormat: 'A4_P',
      drawTitle: true,
      drawSubtitle: true,
      drawComposer: true,
      drawCredits: true,
      drawPartNames: false,
      drawPartAbbreviations: false,
      drawMeasureNumbers: true,
      drawingParameters: 'compacttight',
    });

    // Keep the short vertical gaps of compacttight. Its horizontal factor
    // (0.65) can put the last notes of a tuplet on the following barline.
    osmd.EngravingRules.VoiceSpacingMultiplierVexflow = 0.8;
    // compacttight leaves no vertical margin on continuation pages.
    // Keep the ends of slurs and ties inside the SVG on both edges.
    osmd.EngravingRules.PageTopMarginNarrow = 0.5;
    osmd.EngravingRules.PageBottomMargin = 0.5;
    await osmd.load(engravingSource(xmlText));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const ranges = pianoPassages(xmlText);
    if (ranges) await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const { svgStrings, rows, measures, pages } = await drawPages(
      osmd,
      host,
      renderWidth,
      ranges?.[0],
    );
    for (const range of ranges?.slice(1) ?? []) {
      const rest = await drawPages(osmd, host, renderWidth, range);
      for (const row of rest.rows) row.page += pages.length;
      for (const measure of rest.measures) measure.row += rows.length;
      svgStrings.push(...rest.svgStrings);
      pages.push(...rest.pages);
      rows.push(...rest.rows);
      measures.push(...rest.measures);
    }
    registerFollowScore(svgStrings, { rows, measures, pages, repeats: '', measureOrder });
    return svgStrings;
  } finally {
    try {
      osmd?.clear();
    } catch {
      // Ignore OSMD teardown errors
    }
    host.remove();
  }
}

async function drawPages(
  osmd: import('opensheetmusicdisplay').OpenSheetMusicDisplay,
  host: HTMLElement,
  renderWidth: number,
  range?: StaffRange,
) {
  if (range) {
    const credits = range.start === 0;
    osmd.setOptions({
      drawTitle: credits,
      drawSubtitle: credits,
      drawComposer: credits,
      drawCredits: credits,
    });
    // Numeric bar labels can restart in a suite and skip a pickup.
    // Work with physical indices throughout, including the pickup.
    osmd.EngravingRules.MinMeasureToDrawIndex = range.start;
    osmd.EngravingRules.MaxMeasureToDrawIndex = range.end;
    osmd.Sheet.Instruments[0].Staves.forEach((staff, i) => {
      staff.Visible = range.visible[i];
    });
    host.style.width = `${renderWidth}px`;
  }
  osmd.render();

  // A long measure may already have a system to itself. Check both
  // staves of those systems as well as the final bar. Allow half a
  // notehead beyond the last anchor and bound the change in print size.
  const laidOut = osmd.GraphicSheet?.MusicPages ?? [];
  const finalBar = laidOut.at(-1)?.MusicSystems.at(-1)?.GraphicalMeasures.at(-1);
  const crowded = laidOut.some((page) =>
    page.MusicSystems.some((system) => {
      const columns = system.GraphicalMeasures;
      const last = columns.at(-1);
      return (
        (columns.length === 1 || last === finalBar) &&
        last?.some((measure) => {
          const pos = measure.PositionAndShape;
          const end = measure.staffEntries.at(-1)?.PositionAndShape.AbsolutePosition.x;
          return end !== undefined && end + 0.6 >= pos.AbsolutePosition.x + pos.BorderRight;
        })
      );
    }),
  );
  if (crowded) {
    // Reflow once before capturing both SVG and follow-score coordinates.
    host.style.width = `${Math.round(renderWidth * 1.15)}px`;
    renderDenseSystems(laidOut, () => osmd.render());
  }

  const unitPx = OSMD_UNIT_IN_PIXELS * (osmd.Zoom || 1);
  const svgElements = Array.from(host.querySelectorAll('svg'));
  if (!svgElements.length) {
    throw new LocalizedError('MusicXML 五线谱渲染未生成任何页面。');
  }
  const svgStrings: string[] = [];
  const pages: FollowScore['pages'] = [];
  const rows: FollowScore['rows'] = [];
  const measures: FollowScore['measures'] = [];

  const musicPages = osmd.GraphicSheet?.MusicPages ?? [];
  const yieldFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  await yieldFrame();
  await embedMusicText(svgElements);
  const fitted = new Map<number, (x: number) => number>();
  const drawings: Array<ReturnType<typeof systemInks>> = [];
  for (let page = 0; page < svgElements.length; page++) {
    // Yield between pages so multi-page engraving never freezes touch input or animations.
    if (page > 0) await yieldFrame();
    const svg = svgElements[page];
    fitPageLabels(svg);
    separateGraceClefs(svg);
    const crowdedIndices: number[] = [];
    for (const system of musicPages[page]?.MusicSystems ?? []) {
      for (const column of system.GraphicalMeasures) {
        const close = column.some((m) => {
          const end = m.staffEntries.at(-1)?.PositionAndShape.AbsolutePosition.x;
          const box = m.PositionAndShape;
          // Accidentals and opposing stems can push the last chord several
          // spaces past its anchor. Only fit bars whose ink really overflows.
          return end !== undefined && end + 6 >= box.AbsolutePosition.x + box.BorderRight;
        });
        if (!close) continue;
        crowdedIndices.push(column[0].parentSourceMeasure.measureListIndex);
      }
    }
    if (crowdedIndices.length) {
      for (const [index, shift] of fitBarsOnPage(svg, crowdedIndices, unitPx)) {
        fitted.set(index, shift);
      }
    }
    const inks = systemInks(svg, musicPages[page]?.MusicSystems.length ?? 0, unitPx);
    const { source, box } = serializeNormalizedSvg(svg, unitPx);
    svgStrings.push(source);
    pages.push({ box });
    drawings.push(inks);
  }
  // The engraved title block sits above the first system. Its text anchors
  // are baselines, so include the descender below each one.
  const headerBottom = Math.max(
    0,
    ...[
      ...svgElements[0].querySelectorAll<SVGTextElement>(
        '.osmd-title text, .osmd-subtitle text, .osmd-composer text, .osmd-lyricist text',
      ),
    ].map(
      (text) =>
        (parseFloat(text.getAttribute('y') ?? '0') +
          parseFloat(text.getAttribute('font-size') ?? '0') * 0.25) /
        unitPx,
    ),
  );

  for (let pageIdx = 0; pageIdx < musicPages.length && pageIdx < pages.length; pageIdx++) {
    const musicPage = musicPages[pageIdx];
    const pageBox = pages[pageIdx].box;

    const systems = musicPage.MusicSystems ?? [];
    const inks = drawings[pageIdx];
    for (const [index, system] of systems.entries()) {
      // Group GraphicalMeasures across all staves by measureListIndex so ordering is guaranteed
      // regardless of [staff][col] vs [col][staff] layout.
      const anchors = new Map<number, Map<number, { moment: number; x: number; rest: boolean }>>();
      const byMeasure = new Map<
        number,
        {
          number: number;
          moment: number;
          end: number;
          left: number;
          right: number;
          top: number;
          bottom: number;
        }
      >();

      for (const group of system.GraphicalMeasures ?? []) {
        for (const gm of group ?? []) {
          if (!gm || !gm.parentSourceMeasure || !gm.PositionAndShape) continue;
          const sm = gm.parentSourceMeasure;
          const idx = sm.measureListIndex;
          const points =
            anchors.get(idx) ?? new Map<number, { moment: number; x: number; rest: boolean }>();
          for (const entry of gm.staffEntries) {
            const time = entry.getAbsoluteTimestamp().RealValue;
            const anchor = entry.PositionAndShape.AbsolutePosition.x;
            const x = fitted.get(idx)?.(anchor) ?? anchor;
            const hasNote = entry.graphicalVoiceEntries.some((voice) =>
              voice.notes.some((note) => !note.sourceNote.isRest()),
            );
            if (Number.isFinite(x) && (hasNote || !points.has(time)))
              points.set(time, { moment: time, x, rest: !hasNote });
          }
          anchors.set(idx, points);
          const ps = gm.PositionAndShape;
          const abs = ps.AbsolutePosition;
          if (!abs) continue;

          const left = abs.x + (ps.BorderLeft ?? 0);
          const right = abs.x + (ps.BorderRight ?? 0);
          const top = abs.y + (ps.BorderTop ?? 0);
          const bottom = abs.y + (ps.BorderBottom ?? 0);
          const moment = sm.AbsoluteTimestamp?.RealValue ?? 0;
          const dur = sm.Duration?.RealValue || sm.ActiveTimeSignature?.RealValue || 1;
          const end = moment + Math.max(0.0625, dur);
          const num = resolveSourceMeasureNumber(
            sm.MeasureNumber,
            Boolean(sm.ImplicitMeasure || sm.ImplicitMeasureFromXml),
            idx,
          );

          const existing = byMeasure.get(idx);
          if (!existing) {
            byMeasure.set(idx, { number: num, moment, end, left, right, top, bottom });
          } else {
            existing.left = Math.min(existing.left, left);
            existing.right = Math.max(existing.right, right);
            existing.top = Math.min(existing.top, top);
            existing.bottom = Math.max(existing.bottom, bottom);
          }
        }
      }

      const ordered = [...byMeasure.entries()]
        .sort(([a], [b]) => a - b)
        .map(([idx, v]) => ({
          ...v,
          anchors: [...(anchors.get(idx)?.values() ?? [])].sort((a, b) => a.moment - b.moment),
        }));
      if (!ordered.length) continue;

      let sysTop = Infinity;
      let sysBottom = -Infinity;
      for (const sl of system.StaffLines ?? []) {
        const ps = sl?.PositionAndShape;
        const abs = ps?.AbsolutePosition;
        if (!abs) continue;
        sysTop = Math.min(sysTop, abs.y + (ps.BorderTop ?? 0));
        sysBottom = Math.max(sysBottom, abs.y + (ps.BorderBottom ?? 4));
      }
      if (!Number.isFinite(sysTop) || !Number.isFinite(sysBottom) || sysBottom <= sysTop) {
        sysTop = Math.min(...ordered.map((m) => m.top));
        sysBottom = Math.max(...ordered.map((m) => m.bottom));
      }

      // Clamp row bounds cleanly inside the page box with breathing room for tempo & volta marks
      const sysLeft = Math.max(0, Math.min(...ordered.map((m) => m.left)));
      const sysRight = Math.min(pageBox[2], Math.max(...ordered.map((m) => m.right)));
      const lastRow = rows.at(-1);
      const prevRow = lastRow?.page === pageIdx ? lastRow : undefined;
      const staff = system.StaffLines[0];
      const staffTop = staff?.PositionAndShape.AbsolutePosition.y ?? sysTop;
      const skyline = staff?.SkyBottomLineCalculator.getSkyLineMin();
      const inkTop = Math.min(sysTop, staffTop + (Number.isFinite(skyline) ? skyline : -4.2));
      // The two-line view adds its own label band. Cropping at the full-page
      // label position can cut off ledger lines, high notes and octave marks.
      const clearTop = prevRow
        ? Math.min(prevRow.bottom - ROW_PADDING + FOLLOW_BLEED, ...ordered.map((m) => m.top))
        : pageIdx === 0
          ? headerBottom + FOLLOW_BLEED
          : FOLLOW_BLEED;
      const drawing = inks[index];
      const top = drawing?.top ?? Math.max(FOLLOW_BLEED, clearTop, inkTop);
      const pageLabelTop = Math.max(
        prevRow ? prevRow.bottom + 2.6 : pageIdx === 0 ? headerBottom + 3.4 : 0.7,
        Math.min(staffTop - 4.2, top),
      );
      const bottom =
        drawing?.bottom ?? Math.min(pageBox[3] - FOLLOW_BLEED, sysBottom + ROW_PADDING);
      if (sysRight <= sysLeft || bottom <= top) continue;

      // Trim only the previous system's extra padding when systems are tight.
      if (prevRow && !rowDrawings.has(prevRow)) {
        prevRow.bottom = Math.min(
          prevRow.bottom,
          Math.max(prevRow.bottom - ROW_PADDING, top - 2 * FOLLOW_BLEED),
        );
      }
      const rowIndex = rows.length;
      rows.push({
        page: pageIdx,
        moment: ordered[0].moment,
        end: ordered[ordered.length - 1].end,
        left: sysLeft,
        right: sysRight,
        top,
        bottom,
        pageLabelTop,
      });

      if (drawing) rowDrawings.set(rows[rowIndex], drawing.ink);

      for (const m of ordered) {
        if (m.right > m.left && m.end > m.moment) {
          measures.push({
            row: rowIndex,
            anchors: m.anchors,
            moment: m.moment,
            end: m.end,
            number: m.number,
            left: m.left,
            right: m.right,
          });
        }
      }
    }
  }

  return { svgStrings, rows, measures, pages };
}
