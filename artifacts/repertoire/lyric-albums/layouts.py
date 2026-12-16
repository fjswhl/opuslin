"""Browser check of piano staves, pitched content and follow-score context.
Checks both widths. Flag missing or extra systems, hidden audible notes,
a dropped measure or repeated prefix, row/page jumps, accidental time resets,
missing staves on return, discard of a visible note in a supposedly hidden
range, and slicing at a change which is not a system break.
"""

import argparse
import base64
import json
import sys
from hashlib import sha256
from pathlib import Path

from playwright.sync_api import sync_playwright

JS = r"""
async ([name, data, variant]) => {
  const { parseDirectScoreFile } = await import('/src/engine/scoreImport.ts');
  const { renderMusicXmlToSvgPages } = await import('/src/engine/musicXmlSheet.ts');
  const { readFollowScore } = await import('/src/engine/followScore.ts');
  const bytes = Uint8Array.from(atob(data), (x) => x.charCodeAt(0));
  const score = await parseDirectScoreFile(new File([bytes], name));
  const doc = new DOMParser().parseFromString(score.musicXmlText, 'application/xml');
  const bars = [...doc.querySelectorAll('part > measure')];
  let count = 3;
  const expected = bars.map((bar) => {
    const flag = bar.querySelector('staff-details[number="3"]')?.getAttribute('print-object');
    if (flag) count = flag === 'no' ? 2 : 3;
    return count;
  });
  let xml = score.musicXmlText;
  if (variant) {
    const bar = bars[expected.indexOf(2)];
    if (variant === 'no-break') bar.querySelector('print')?.remove();
    if (variant === 'note') {
      const n = [...bar.querySelectorAll('note')].find(
        (n) => n.querySelector('staff')?.textContent === '3',
      );
      n.removeAttribute('print-object');
      n.querySelector('rest').outerHTML = '<pitch><step>A</step><octave>1</octave></pitch>';
    }
    if (variant === 'anchor') {
      const dd = doc.createElement('direction');
      dd.innerHTML = '<direction-type><words>Visible pedal</words></direction-type><staff>3</staff>';
      bar.insertBefore(dd, bar.querySelector('note'));
    }
    expected.fill(3);
    xml = new XMLSerializer().serializeToString(doc);
  }
  const out = [];
  for (const compact of [false, true]) {
    const at = performance.now();
    const sources = await renderMusicXmlToSvgPages(xml, score.measureOrder, compact);
    const follow = readFollowScore(sources),
      { measures, rows } = follow;
    const found = bars.map(() => []);
    const heads = bars.map(() => [0, 0, 0]);
    for (const [page, svg] of sources.entries()) {
      const d = new DOMParser().parseFromString(svg, 'image/svg+xml');
      if (svg.includes('NaN') || d.querySelector('parsererror')) throw Error('Invalid SVG ' + page);
      for (const m of d.querySelectorAll('g.vf-measure')) {
        const [index, staff] = m.id.slice(6).split('-').map(Number);
        found[index].push(staff + 1);
        heads[index][staff] += m.querySelectorAll('g.vf-notehead > path').length;
      }
    }
    const fail = [];
    if (bars.length !== measures.length) fail.push(['bar count', bars.length, measures.length]);
    for (const [idx, a] of found.entries()) {
      if (a.join('') !== (expected[idx] === 3 ? '123' : '12'))
        fail.push([idx + 1, 'staves', a, expected[idx]]);
      if (expected[idx] === 3 && !a.includes(3)) fail.push([idx + 1, 'lost bass']);
      const m = measures[idx];
      const row = rows[m?.row];
      if (
        !m ||
        !row ||
        row.page >= sources.length ||
        m.right <= m.left ||
        m.end <= m.moment ||
        m.moment < row.moment - 0.0001 ||
        m.end > row.end + 0.0001 ||
        (idx && (m.moment <= measures[idx - 1].moment || row.page < rows[measures[idx - 1].row].page))
      )
        fail.push([idx + 1, 'timeline']);
    }
    const segments = (arr) =>
      arr.map((n, i) => (!i || n !== arr[i - 1] ? [i + 1, n] : null)).filter(Boolean);
    const hash = async (value) =>
      [
        ...new Uint8Array(
          await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value))),
        ),
      ]
        .map((n) => n.toString(16).padStart(2, '0'))
        .join('');
    out.push({
      compact,
      pages: sources.length,
      rows: rows.length,
      bars: measures.length,
      ms: Math.round(performance.now() - at),
      staves: segments(found.map((a) => a.length)),
      expected: segments(expected),
      heads: await hash(heads.map((a, i) => a.slice(0, expected[i]))),
      timeline: await hash(measures.map((m) => [m.number, m.moment, m.end])),
      failures: fail,
    });
  }
  return out;
}
"""


def main():
    a = argparse.ArgumentParser()
    a.add_argument("files", nargs="+", type=Path)
    a.add_argument("--origin", default="http://127.0.0.1:5215")
    a.add_argument("--output", required=True, type=Path)
    a.add_argument("--baseline", type=Path)
    args = a.parse_args()
    old = json.loads(args.baseline.read_text()) if args.baseline else {}
    results = {}
    with sync_playwright() as w:
        b = w.chromium.launch(channel="chrome")
        p = b.new_page()
        p.route(
            args.origin + "/check-engraving",
            lambda r: r.fulfill(content_type="text/html", body="<!DOCTYPE html><body></body>"),
        )
        p.goto(args.origin + "/check-engraving")
        for f in args.files:
            for key in ["", "note", "no-break", "anchor"] if "macdowell-op51-6" in f.stem else [""]:
                label = f.stem + ("-" + key if key else "")
                payload = f.read_bytes()
                out = p.evaluate(JS, [f.name, base64.b64encode(payload).decode(), key])
                if label in old:
                    for i, t in enumerate(out):
                        for what in ("heads", "timeline"):
                            if old[label]["modes"][i][what] != t[what]:
                                t["failures"].append([what, "drift"])
                print(
                    label,
                    [
                        (
                            o["staves"],
                            o["pages"],
                            o["bars"],
                            o["ms"],
                            len(o["failures"]),
                            o["failures"][:1],
                        )
                        for o in out
                    ],
                    flush=True,
                )
                results[label] = {"sha256": sha256(payload).hexdigest(), "modes": out}
                args.output.write_text(json.dumps(results, indent=1) + "\n")
        b.close()
    return int(any(t["failures"] for a in results.values() for t in a["modes"]))


if __name__ == "__main__":
    sys.exit(main())
