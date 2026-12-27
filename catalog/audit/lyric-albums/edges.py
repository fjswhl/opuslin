"""Inspect actual score SVGs in Chrome for both reading widths.
Measure the right gap to each barline, check that a grace group clears
any mid-bar clef, and check stems, beams and the left end of the slur.
Pass a directory prepared with verify/prepare.py or explicit score files.
Use --record to save the result for an older engraving implementation.
"""

import argparse
import base64
import hashlib
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

JS = r"""
async ([name, payload, modes]) => {
  const { parseDirectScoreFile } = await import('/src/engine/scoreImport.ts');
  const { renderMusicXmlToSvgPages } = await import('/src/engine/musicXmlSheet.ts');
  const bytes = Uint8Array.from(atob(payload), (x) => x.charCodeAt(0));
  const s = await parseDirectScoreFile(new File([bytes], name));
  const result = [];
  const div = document.createElement('div');
  div.style = 'position:fixed;left:0;top:0;visibility:hidden';
  document.body.append(div);
  for (const compact of modes) {
    const pages = await renderMusicXmlToSvgPages(s.musicXmlText, s.measureOrder, compact);

    let bars = [],
      right = [],
      pitchCount = 0,
      graces = [];
    for (const [page, svg] of pages.entries()) {
      div.innerHTML = svg;
      for (let measure of div.querySelectorAll('g.vf-measure')) {
        const stave = measure.querySelector('.vf-stave path');
        if (!stave) continue;
        const { x, width } = stave.getBBox();
        const toSvg = stave.getScreenCTM().inverse();
        if (!(width > 5)) continue;
        const heads = [...measure.querySelectorAll('.vf-notehead')]
          .map((h) => {
            const r = h.getBBox();
            const m = toSvg.multiply(h.getScreenCTM());
            return {
              x: m.a * r.x + m.e,
              y: m.d * r.y + m.f,
              width: m.a * r.width,
              height: m.d * r.height,
            };
          })
          .filter((b) => b.width > 4);
        if (!heads.length) continue;
        const end = Math.max(...heads.map((h) => h.x + h.width));
        const id = measure.id
          .slice(6)
          .split('-')
          .map((n) => +n + 1);
        const gap = x + width - end;
        right.push([+gap.toFixed(2), page + 1, ...id]);
        bars.push(id[0]);
        pitchCount += heads.length;
        for (let modifiers of measure.querySelectorAll('.vf-stavenote > .vf-modifiers')) {
          const small = [...modifiers.querySelectorAll(':scope > .vf-stavenote')];
          if (!small.length) continue;
          const raw = small[0].getBBox();
          const key = modifiers.parentElement.querySelector(':scope > .vf-note');
          if (!key) continue;
          const mid = [...modifiers.querySelectorAll(':scope > path')].filter((c) => {
            let b = c.getBBox();
            return Math.abs(b.x - raw.x) < 2 && b.width >= 16 && b.height > 22;
          });
          if (mid.length !== 1) continue;
          const box = (n) => {
            const m = toSvg.multiply(n.getScreenCTM());
            const r = n.getBBox();
            return { x: m.a * r.x + m.e, y: m.d * r.y + m.f, w: m.a * r.width, h: m.d * r.height };
          };
          const clef = box(mid[0]),
            main = box(key);
          const d = small.map(box),
            left = Math.min(...d.map((b) => b.x)),
            right = Math.max(...d.map((b) => b.x + b.w));
          const stems = [...measure.querySelectorAll('.vf-stem')].map(box);
          const beams = [...measure.querySelectorAll('.vf-beam')].map(box);
          let attached = small.map((n) => {
            const h = box(n.querySelector('.vf-notehead'));
            const stem = stems.find(
              (b) => b.x >= h.x - 0.1 && b.x <= h.x + h.w + 0.1 && b.y <= h.y + h.h && b.y + b.h >= h.y,
            );
            if (!stem) return false;
            const flag = n.querySelector(':scope > .vf-note > .vf-flag');
            if (flag) {
              const f = box(flag);
              return (
                stem.x >= f.x - 1 &&
                stem.x <= f.x + f.w + 1 &&
                stem.y <= f.y + f.h + 1 &&
                stem.y + stem.h >= f.y - 1
              );
            }
            return (
              small.length === 1 ||
              beams.some(
                (b) =>
                  b.x <= stem.x + 0.1 &&
                  b.x + b.w >= stem.x - 0.1 &&
                  b.y <= stem.y + stem.h + 0.1 &&
                  b.y + b.h >= stem.y - 0.1,
              )
            );
          });
          const arc = modifiers.querySelector('.vf-stavetie');
          if (arc) {
            const b = box(arc);
            attached.push(b.x >= left - 0.2 && b.x < right && b.x + b.w > main.x);
          }
          const row = {
            compact,
            page: page + 1,
            id,
            group: small.length,
            leftGap: Math.round((left - clef.x - clef.w) * 10) / 10,
            rightGap: Math.round((main.x - right) * 10) / 10,
            attached,
          };
          graces.push({
            bar: id[0],
            staff: id[1],
            count: small.length,
            clear: [row.leftGap, row.rightGap],
            joined: attached.every(Boolean),
          });
        }
      }
    }
    const cmp = (a, b) => a[0] - b[0];
    result.push({
      compact,
      pages: pages.length,
      bars: Math.max(...bars),
      heads: pitchCount,
      minGap: right.sort(cmp)[0],
      overruns: right.filter((x) => x[0] <= 0).length,
      graceGroups: graces.length,
      graceIssues: graces.filter((r) => !r.joined || r.clear[0] < 2 || r.clear[1] < 1),
    });
  }
  div.remove();
  return result;
}
"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("files", nargs="+", type=Path)
    parser.add_argument("--origin", default="http://127.0.0.1:5215")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--record", action="store_true")
    args = parser.parse_args()
    files = sorted(
        {
            q
            for f in args.files
            for q in ([f] if f.is_file() else f.rglob("*"))
            if q.suffix in {".musicxml", ".mxl", ".xml"}
        }
    )
    assert files, "no score files"
    results = {}
    bad = []
    with sync_playwright() as w:
        browser = w.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1280, "height": 1800})
        page.route(
            args.origin + "/check-engraving",
            lambda r: r.fulfill(content_type="text/html", body="<!DOCTYPE html><body></body>"),
        )
        page.goto(args.origin + "/check-engraving")
        for score in files:
            payload = score.read_bytes()
            tests = page.evaluate(JS, [score.name, base64.b64encode(payload).decode(), [False, True]])
            print(
                score.stem,
                [(t["pages"], t["overruns"], t["graceGroups"], len(t["graceIssues"])) for t in tests],
                flush=True,
            )
            assert all(t["heads"] and t["bars"] and t["pages"] for t in tests)
            if any(t["overruns"] or t["graceIssues"] for t in tests):
                bad.append(score.name)
            assert score.stem not in results
            results[score.stem] = {"sha256": hashlib.sha256(payload).hexdigest(), "modes": tests}
            args.output.write_text(json.dumps(results, indent=1, sort_keys=True) + "\n")
        browser.close()
    if bad:
        print("Review", *bad)
    return int(bool(bad) and not args.record)


if __name__ == "__main__":
    sys.exit(main())
