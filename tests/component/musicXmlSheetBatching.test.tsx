import { describe, expect, it } from 'vitest';
import { fitBarsOnPage, separateGraceClefs, systemInks } from '@/engine/musicXmlSheet';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

function makeRect(x: number, y: number, width: number, height: number): DOMRect {
  return {
    x,
    y,
    width,
    height,
    top: y,
    left: x,
    right: x + width,
    bottom: y + height,
    toJSON: () => ({ x, y, width, height }),
  } as DOMRect;
}

function attachBox(el: Element, box: DOMRect, log?: string[], label?: string) {
  Object.defineProperty(el, 'getBBox', {
    configurable: true,
    value: () => {
      log?.push(`read:${label ?? el.tagName}`);
      return box;
    },
  });
}

function spyTransformWrite(el: Element, log: string[], label: string) {
  const orig = el.setAttribute.bind(el);
  el.setAttribute = ((name: string, value: string) => {
    if (name === 'transform') {
      log.push(`write:${label}`);
    }
    return orig(name, value);
  }) as typeof el.setAttribute;
}

describe('musicXmlSheet SVG read/write batching', () => {
  it('separateGraceClefs completes all getBBox() reads before any transform writes', () => {
    const svg = svgEl('svg', { width: '1080', height: '400' });
    const log: string[] = [];

    const buildGraceGroup = (id: string, baseX: number) => {
      const measure = svgEl('g', { class: 'vf-measure', id });
      const stavenote = svgEl('g', { class: 'vf-stavenote' });
      const modifiers = svgEl('g', { class: 'vf-modifiers' });

      const grace = svgEl('g', { class: 'vf-stavenote' });
      attachBox(grace, makeRect(baseX, 50, 10, 12), log, `${id}:grace`);
      spyTransformWrite(grace, log, `${id}:grace`);

      const clefPath = svgEl('path', { d: 'M0 0' });
      // Clef matches: |p.x - left| < 2, 18 < width < 23, height > 24
      attachBox(clefPath, makeRect(baseX, 40, 20, 30), log, `${id}:clef`);

      const ledgers = svgEl('g', { class: 'vf-ledgers' });
      attachBox(ledgers, makeRect(baseX - 1, 52, 12, 2), log, `${id}:ledgers`);
      spyTransformWrite(ledgers, log, `${id}:ledgers`);

      const slur = svgEl('g', { class: 'vf-stavetie' });
      attachBox(slur, makeRect(baseX + 2, 60, 40, 8), log, `${id}:slur`);
      spyTransformWrite(slur, log, `${id}:slur`);

      const mainNote = svgEl('g', { class: 'vf-note' });
      attachBox(mainNote, makeRect(baseX + 60, 50, 12, 12), log, `${id}:note`);

      modifiers.append(grace, clefPath, ledgers, slur);
      stavenote.append(modifiers, mainNote);
      measure.append(stavenote);
      svg.append(measure);
      return { grace, ledgers, slur };
    };

    const g1 = buildGraceGroup('m0', 100);
    const g2 = buildGraceGroup('m1', 300);

    separateGraceClefs(svg);

    const firstWriteIdx = log.findIndex((entry) => entry.startsWith('write:'));
    const lastReadIdx = log.reduce(
      (acc, entry, idx) => (entry.startsWith('read:') ? idx : acc),
      -1,
    );
    expect(firstWriteIdx).toBeGreaterThan(0);
    expect(lastReadIdx).toBeLessThan(firstWriteIdx);

    // dx = clef.x + clef.width + 4 - minInkX = (baseX + 20 + 4) - (baseX - 1) = 25
    expect(g1.grace.getAttribute('transform')).toBe('translate(25,0)');
    expect(g1.ledgers.getAttribute('transform')).toBe('translate(25,0)');
    expect(g1.slur.getAttribute('transform')).toBe(
      `translate(${102 + 25},0) scale(${1 - 25 / 40},1) translate(${-102},0)`,
    );
    expect(g2.grace.getAttribute('transform')).toBe('translate(25,0)');
    expect(g2.ledgers.getAttribute('transform')).toBe('translate(25,0)');
    expect(g2.slur.getAttribute('transform')).toBe(
      `translate(${302 + 25},0) scale(${1 - 25 / 40},1) translate(${-302},0)`,
    );
  });

  it('fitBarsOnPage reads all crowded bar bounding boxes before applying any transform writes and preserves FollowScore shift', () => {
    const svg = svgEl('svg', { width: '1080', height: '400' });
    const staffline = svgEl('g', { class: 'osmd-staffline', id: 'staff-0' });
    svg.append(staffline);
    const log: string[] = [];

    const buildCrowdedBar = (index: number, barX: number) => {
      const measure = svgEl('g', { class: 'vf-measure', id: `osmd-m${index}-0` });
      const stave = svgEl('g', { class: 'vf-stave' });
      const stavePath = svgEl('path', { d: 'M0 0' });
      // Stave width = 100 -> limit = barX + 98
      attachBox(stavePath, makeRect(barX, 50, 100, 40), log, `m${index}:stave`);
      stave.append(stavePath);

      const sn1 = svgEl('g', { class: 'vf-stavenote' });
      spyTransformWrite(sn1, log, `m${index}:sn1`);
      const n1 = svgEl('g', { class: 'vf-note' });
      const h1 = svgEl('g', { class: 'vf-notehead' });
      attachBox(h1, makeRect(barX + 10, 60, 10, 8), log, `m${index}:h1`);
      n1.append(h1);
      sn1.append(n1);

      const sn2 = svgEl('g', { class: 'vf-stavenote' });
      // Prior transform from separateGraceClefs must be preserved
      sn2.setAttribute('transform', 'translate(3,0)');
      spyTransformWrite(sn2, log, `m${index}:sn2`);
      const n2 = svgEl('g', { class: 'vf-note' });
      const h2 = svgEl('g', { class: 'vf-notehead' });
      // right = barX + 108 > limit (barX + 98), span = 98, scale = (98 - 10) / 98 = 88/98 ≈ 0.898 (>= 0.85)
      attachBox(h2, makeRect(barX + 98, 60, 10, 8), log, `m${index}:h2`);
      n2.append(h2);
      sn2.append(n2);

      measure.append(stave, sn1, sn2);
      staffline.append(measure);
      return { sn1, sn2 };
    };

    const bar0 = buildCrowdedBar(0, 100);
    const bar1 = buildCrowdedBar(1, 250);

    // Sibling slur spanning bar 0 into bar 1 — must be claimed by bar 0 and not rewritten by bar 1
    const sharedSlur = svgEl('path', { class: 'vf-curve', d: 'M0 0' });
    attachBox(sharedSlur, makeRect(150, 45, 130, 10), log, 'sharedSlur');
    spyTransformWrite(sharedSlur, log, 'sharedSlur');
    staffline.append(sharedSlur);

    const shifts = fitBarsOnPage(svg, [0, 1], 10);

    const firstWriteIdx = log.findIndex((entry) => entry.startsWith('write:'));
    const lastReadIdx = log.reduce(
      (acc, entry, idx) => (entry.startsWith('read:') ? idx : acc),
      -1,
    );
    expect(firstWriteIdx).toBeGreaterThan(0);
    expect(lastReadIdx).toBeLessThan(firstWriteIdx);

    // Verify exact transform math on bar 0
    const left0 = 110;
    const right0 = 208;
    const limit0 = 198;
    const scale0 = (limit0 - left0) / (right0 - left0);
    const offset0 = left0 * (1 - scale0);
    expect(bar0.sn1.getAttribute('transform')).toBe(`translate(${offset0},0) scale(${scale0},1)`);
    expect(bar0.sn2.getAttribute('transform')).toBe(
      `translate(${offset0},0) scale(${scale0},1) translate(3,0)`,
    );

    // Verify bar 1 also transformed
    const left1 = 260;
    const right1 = 358;
    const limit1 = 348;
    const scale1 = (limit1 - left1) / (right1 - left1);
    const offset1 = left1 * (1 - scale1);
    expect(bar1.sn1.getAttribute('transform')).toBe(`translate(${offset1},0) scale(${scale1},1)`);

    // Shared slur should have been written exactly once (by bar 0)
    expect(log.filter((entry) => entry === 'write:sharedSlur')).toHaveLength(1);
    expect(sharedSlur.getAttribute('transform')).toBeTruthy();

    // Verify FollowScore playback anchor shift function
    const shift0 = shifts.get(0)!;
    expect(shift0).toBeDefined();
    expect(shift0(11)).toBeCloseTo(11, 6); // left edge unchanged (110px / 10)
    expect(shift0(20.8)).toBeCloseTo(limit0 / 10, 6); // right edge pulled to limit (19.8)
    expect(shift0(22)).toBeCloseTo(limit0 / 10, 6); // invisible anchor past right edge clamped to limit
  });

  it('systemInks attaches all <g data-row-ink> groups before calling any group.getBBox()', () => {
    const svg = svgEl('svg', { width: '1080', height: '600' });
    const title = svgEl('g', { class: 'osmd-title' });
    const sys1Treble = svgEl('g', { class: 'osmd-staffline', id: 'staffline-0-0' });
    const sys1Bass = svgEl('g', { class: 'osmd-staffline', id: 'staffline-0-1' });
    const sys1Brace = svgEl('path', { class: 'vf-brace', d: 'M0 0' });
    const sys2Treble = svgEl('g', { class: 'osmd-staffline', id: 'staffline-1-0' });
    const sys2Bass = svgEl('g', { class: 'osmd-staffline', id: 'staffline-1-1' });
    const copyright = svgEl('g', { class: 'osmd-copyright' });
    svg.append(title, sys1Treble, sys1Bass, sys1Brace, sys2Treble, sys2Bass, copyright);

    let attachedGroupCountAtFirstRead = -1;
    let bassAttrCountAtFirstRead = -1;
    let readCount = 0;

    // Intercept document.createElementNS to attach getBBox spies on created <g> elements
    const origCreate = document.createElementNS.bind(document);
    let createdIndex = 0;
    const boxes = [makeRect(0, 100, 1000, 120), makeRect(0, 280, 1000, 130)];
    const spyCreate = ((ns: string | null, tag: string) => {
      const el = origCreate(ns, tag);
      if (tag === 'g') {
        const idx = createdIndex++;
        Object.defineProperty(el, 'getBBox', {
          configurable: true,
          value: () => {
            if (readCount === 0) {
              attachedGroupCountAtFirstRead = svg.querySelectorAll(
                ':scope > g[data-row-ink]',
              ).length;
              bassAttrCountAtFirstRead = svg.querySelectorAll('.osmd-staffline[data-bass]').length;
            }
            readCount++;
            return boxes[idx] ?? makeRect(0, 0, 0, 0);
          },
        });
      }
      return el;
    }) as typeof document.createElementNS;
    document.createElementNS = spyCreate;

    try {
      const inks = systemInks(svg, 2, 10);

      // All groups must already be attached and bass attributes set before the first getBBox() call
      expect(attachedGroupCountAtFirstRead).toBe(2);
      expect(bassAttrCountAtFirstRead).toBe(2);
      expect(readCount).toBe(2);

      expect(inks).toHaveLength(2);
      expect(inks[0]).toMatchObject({ top: 10, bottom: 22 });
      expect(inks[1]).toMatchObject({ top: 28, bottom: 41 });
      expect(inks[0]?.ink).toContain('data-row-ink');
      expect(inks[0]?.ink).toContain('data-bass');

      // Credits stay outside <g data-row-ink> in original order
      const topChildren = [...svg.children];
      expect(topChildren[0]).toBe(title);
      expect(topChildren[1].hasAttribute('data-row-ink')).toBe(true);
      expect(topChildren[2].hasAttribute('data-row-ink')).toBe(true);
      expect(topChildren[3]).toBe(copyright);
    } finally {
      document.createElementNS = origCreate;
    }
  });
});
