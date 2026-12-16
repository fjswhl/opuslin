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

// converter21 translates Humdrum layout-review comments into crimson
// warning signs. Omit only those editorial flags before OSMD joins adjacent
// words, preserving musical instructions, sound data and the original file.
function engravingSource(xml: string) {
  if (!xml.includes('converter21') || !xml.includes('⚠')) return xml;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (![...doc.querySelectorAll('encoding > software')].some(s => s.textContent?.trim() === 'converter21')) return xml;
  for (const words of doc.querySelectorAll('direction-type > words[color="#dc143c" i]')) {
    if (words.textContent?.trim() !== '⚠') continue;
    const type = words.parentElement!;
    const direction = type.parentElement!;
    words.remove();
    if (!type.childElementCount) type.remove();
    if (!direction.querySelector('direction-type, sound')) direction.remove();
  }
  return doc;
}

// OSMD centers titles and publisher credits without reserving space for
// adjacent labels. Fit only overflowing text, keeping the full credit in SVG.
function fitPageLabels(svg: SVGSVGElement) {
  const center = readSvgDimension(svg).width / 2;
  const margin = 2 * OSMD_UNIT_IN_PIXELS;
  for (const text of svg.querySelectorAll<SVGTextElement>('.osmd-title text, .osmd-copyright text')) {
    const box = text.getBBox();
    let halfWidth = center - margin;
    if (text.closest('.osmd-title')) {
      for (const label of svg.querySelectorAll<SVGTextElement>('.osmd-composer text, .osmd-lyricist text')) {
        const other = label.getBBox();
        if (other.y < box.y + box.height && other.y + other.height > box.y) {
          const gap = Math.max(other.x - center, center - other.x - other.width);
          if (gap > margin) halfWidth = Math.min(halfWidth, gap - margin);
        }
      }
    }
    if (box.width <= 2 * halfWidth || halfWidth <= 0) continue;
    const size = parseFloat(text.getAttribute('font-size') || '');
    if (!Number.isFinite(size)) continue;
    text.setAttribute('font-size', `${size * 2 * halfWidth / box.width}px`);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('x', String(center));
  }
}

function readSvgDimension(svg: SVGSVGElement): { width: number; height: number } {
  const attrW = parseFloat(svg.getAttribute('width') || '');
  const attrH = parseFloat(svg.getAttribute('height') || '');
  if (Number.isFinite(attrW) && attrW > 0 && Number.isFinite(attrH) && attrH > 0) {
    return { width: attrW, height: attrH };
  }
  const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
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
function systemInks(svg: SVGSVGElement, count: number, unitPx: number) {
  const groups: SVGGElement[] = [];
  const children = [...svg.children];
  const firstStaff = '.osmd-staffline[id$="-0"]';
  if (children.filter(child => child.matches(firstStaff)).length !== count) return [];
  for (const child of children) {
    if (child.matches(firstStaff)) {
      const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      group.setAttribute('data-row-ink', '');
      child.before(group);
      groups.push(group);
    } else if (child.matches('.osmd-staffline')) {
      child.setAttribute('data-bass', '');
    }
    if (!child.matches('defs,style,.osmd-title,.osmd-subtitle,.osmd-composer,.osmd-lyricist,.osmd-copyright'))
      groups.at(-1)?.append(child);
  }
  return groups.map(group => {
    const box = group.getBBox();
    if (!(box.height > 0)) return;
    return {
      top: box.y / unitPx,
      bottom: (box.y + box.height) / unitPx,
      ink: '<g transform="scale(' + 1 / unitPx + ')">' + rowXml(group, svg) + '</g>',
    };
  });
}

// OSMD fixes the staff count at load time. Some piano scores introduce an
// extra staff at a system break. Only shorten the engraving copy when the
// entire hidden staff consists of independent, invisible full-bar rests.
function twoStaffOpening(xml: string) {
  if (!xml.includes('<staff-details')) return;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const parts = doc.querySelectorAll('score-partwise > part');
  if (parts.length !== 1) return;
  const bars = [...parts[0].querySelectorAll('measure')];
  const staves = parts[0].querySelectorAll('attributes > staves');
  const changes = parts[0].querySelectorAll('staff-details[number="3"][print-object]');
  if (staves.length !== 1 || staves[0].textContent !== '3' || changes.length !== 2 ||
      changes[0].closest('measure') !== bars[0] || changes[0].getAttribute('print-object') !== 'no' ||
      changes[1].getAttribute('print-object') !== 'yes') return;
  const start = bars.findIndex(bar => bar.contains(changes[1]));
  if (start < 1 || !bars[start].querySelector('print[new-system="yes"], print[new-page="yes"]')) return;
  for (const bar of bars.slice(0, start)) {
    const third = [...bar.querySelectorAll('staff')].filter(s => s.textContent === '3');
    const rest = third[0]?.parentElement;
    const backup = rest?.previousElementSibling;
    if (third.length !== 1 || !rest?.matches('note[print-object="no"]') ||
        rest.nextElementSibling?.matches(':not(barline:last-child)') ||
        !rest.querySelector('rest[measure="yes"]') || !backup?.matches('backup') ||
        backup.querySelector('duration')?.textContent !== rest.querySelector('duration')?.textContent) return;
    rest.remove();
    backup.remove();
  }
  for (const bar of bars.slice(start)) bar.remove();
  staves[0].textContent = '2';
  for (const node of parts[0].querySelectorAll('clef[number="3"], staff-details[number="3"]')) node.remove();
  return { xml: new XMLSerializer().serializeToString(doc), start };
}

export async function renderMusicXmlToSvgPages(xmlText: string, measureOrder?: number[], compact = false): Promise<string[]> {
  const opening = twoStaffOpening(xmlText);
  const first = await engravePages(opening?.xml ?? xmlText, compact);
  if (opening) {
    // Render the continuation from the full document so clefs, absolute
    // timestamps, repeat positions and printed bar numbers keep their context.
    const rest = await engravePages(xmlText, compact, opening.start + 1);
    for (const row of rest.rows) row.page += first.pages.length;
    for (const measure of rest.measures) measure.row += first.rows.length;
    first.svgStrings.push(...rest.svgStrings);
    first.pages.push(...rest.pages);
    first.rows.push(...rest.rows);
    first.measures.push(...rest.measures);
  }
  const { svgStrings, rows, measures, pages } = first;
  registerFollowScore(svgStrings, { rows, measures, pages, repeats: '', measureOrder });
  return svgStrings;
}

async function engravePages(xmlText: string, compact: boolean, drawFromMeasureNumber = 1) {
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
      ...(drawFromMeasureNumber > 1 ? { drawFromMeasureNumber } : {}),
      drawTitle: drawFromMeasureNumber === 1,
      drawSubtitle: drawFromMeasureNumber === 1,
      drawComposer: drawFromMeasureNumber === 1,
      drawCredits: drawFromMeasureNumber === 1,
      drawPartNames: false,
      drawPartAbbreviations: false,
      drawMeasureNumbers: true,
      drawingParameters: 'compacttight',
    });

    await osmd.load(engravingSource(xmlText));
    osmd.render();

    // A dense tuplet can push the closing chord beyond the last barline.
    // Reflow once before capturing both SVG and follow-score coordinates.
    const last = osmd.GraphicSheet?.MusicPages.at(-1)?.MusicSystems.at(-1)?.GraphicalMeasures.at(-1);
    if (last?.some(measure => {
      const pos = measure.PositionAndShape;
      const end = measure.staffEntries.at(-1)?.PositionAndShape.AbsolutePosition.x;
      return end !== undefined && end >= pos.AbsolutePosition.x + pos.BorderRight;
    })) {
      host.style.width = `${Math.round(renderWidth * 1.05)}px`;
      osmd.render();
    }

    const unitPx = OSMD_UNIT_IN_PIXELS * (osmd.Zoom || 1);
    const svgElements = Array.from(host.querySelectorAll('svg'));
    if (!svgElements.length) {
      throw new LocalizedError("MusicXML 五线谱渲染未生成任何页面。");
    }
    const svgStrings: string[] = [];
    const pages: FollowScore['pages'] = [];
    const rows: FollowScore['rows'] = [];
    const measures: FollowScore['measures'] = [];

    const musicPages = osmd.GraphicSheet?.MusicPages ?? [];
    await embedMusicText(svgElements);
    const drawings = svgElements.map((svg, page) => {
      fitPageLabels(svg);
      const inks = systemInks(svg, musicPages[page]?.MusicSystems.length ?? 0, unitPx);
      const { source, box } = serializeNormalizedSvg(svg, unitPx);
      svgStrings.push(source);
      pages.push({ box });
      return inks;
    });
    // The engraved title block sits above the first system. Its text anchors
    // are baselines, so include the descender below each one.
    const headerBottom = Math.max(0, ...[...svgElements[0].querySelectorAll<SVGTextElement>(
      '.osmd-title text, .osmd-subtitle text, .osmd-composer text, .osmd-lyricist text')]
      .map((text) => (parseFloat(text.getAttribute('y') ?? '0') + parseFloat(text.getAttribute('font-size') ?? '0') * 0.25) / unitPx));

    for (let pageIdx = 0; pageIdx < musicPages.length && pageIdx < pages.length; pageIdx++) {
      const musicPage = musicPages[pageIdx];
      const pageBox = pages[pageIdx].box;

      const systems = musicPage.MusicSystems ?? [];
      const inks = drawings[pageIdx];
      for (const [index, system] of systems.entries()) {
        // Group GraphicalMeasures across all staves by measureListIndex so ordering is guaranteed
        // regardless of [staff][col] vs [col][staff] layout.
        const anchors = new Map<number, Map<number,{ moment: number; x: number; rest: boolean }>>();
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
            const points = anchors.get(idx) ?? new Map<number,{ moment: number; x: number; rest: boolean }>();
            for (const entry of gm.staffEntries) {
              const time = entry.getAbsoluteTimestamp().RealValue;
              const x = entry.PositionAndShape.AbsolutePosition.x;
              const hasNote = entry.graphicalVoiceEntries.some(voice => voice.notes.some(note => !note.sourceNote.isRest()));
              if (Number.isFinite(x) && (hasNote || !points.has(time))) points.set(time, { moment: time, x, rest: !hasNote });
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
            const num = sm.MeasureNumber > 0 ? sm.MeasureNumber : idx + 1;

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
          .map(([idx, v]) => ({ ...v, anchors: [...(anchors.get(idx)?.values() ?? [])].sort((a,b) => a.moment-b.moment) }));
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
          ? Math.min(prevRow.bottom - ROW_PADDING + FOLLOW_BLEED, ...ordered.map(m => m.top))
          : pageIdx === 0 ? headerBottom + FOLLOW_BLEED : FOLLOW_BLEED;
        const drawing = inks[index];
        const top = drawing?.top ?? Math.max(FOLLOW_BLEED, clearTop, inkTop);
        const pageLabelTop = Math.max(
          prevRow ? prevRow.bottom + 2.6 : pageIdx === 0 ? headerBottom + 3.4 : 0.7,
          Math.min(staffTop - 4.2, top),
        );
        const bottom = drawing?.bottom ?? Math.min(pageBox[3] - FOLLOW_BLEED, sysBottom + ROW_PADDING);
        if (sysRight <= sysLeft || bottom <= top) continue;

        // Trim only the previous system's extra padding when systems are tight.
        if (prevRow && !rowDrawings.has(prevRow)) {
          prevRow.bottom = Math.min(prevRow.bottom, Math.max(prevRow.bottom - ROW_PADDING, top - 2 * FOLLOW_BLEED));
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
              row: rowIndex, anchors: m.anchors,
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
  } finally {
    try {
      osmd?.clear();
    } catch {
      // Ignore OSMD teardown errors
    }
    host.remove();
  }
}
