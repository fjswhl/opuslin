"""Check each movement, staff visibility and follow-score position in desktop and compact Chrome."""
import argparse
import base64
import json
from hashlib import sha256
from pathlib import Path

from playwright.sync_api import sync_playwright


RENDER = r"""async ([name, data, info]) => {
  const {parseDirectScoreFile} = await import('/src/engine/scoreImport.ts');
  const {renderMusicXmlToSvgPages} = await import('/src/engine/musicXmlSheet.ts');
  const {readFollowScore, rowDrawings} = await import('/src/engine/followScore.ts');
  const file = new File([Uint8Array.from(atob(data), c => c.charCodeAt(0))], name);
  const score = await parseDirectScoreFile(file);
  const doc = new DOMParser().parseFromString(score.musicXmlText, 'application/xml');
  const bars = [...doc.querySelectorAll('part > measure')];
  const visible = Array(Number(doc.querySelector('staves').textContent)).fill(true);
  const expected = bars.map(bar => {
    for (const flag of bar.querySelectorAll('staff-details[print-object]'))
      visible[Number(flag.getAttribute('number')) - 1] = flag.getAttribute('print-object') !== 'no';
    return visible.flatMap((on, index) => on ? [index + 1] : []).join('');
  });
  const result = [];
  for (const compact of [false, true]) {
    const sources = await renderMusicXmlToSvgPages(score.musicXmlText, score.measureOrder, compact);
    const {rows, measures} = readFollowScore(sources);
    const found = bars.map(() => []);
    const pages = [];
    const errors = [];
    const labels = [];
    for (const [page, source] of sources.entries()) {
      const d = new DOMParser().parseFromString(source, 'image/svg+xml');
      if (source.includes('NaN') || d.querySelector('parsererror')) throw Error('Invalid SVG');
      for (const staff of d.querySelectorAll('.vf-measure')) {
        // End-of-system courtesy signatures use a separate, unnumbered fragment.
        if (/x-/.test(staff.id) && !staff.querySelector('.vf-notehead')) continue;
        const [index, n] = staff.id.slice(6).split('-').map(Number);
        found[index].push(n + 1);
        pages[index] = page;
      }
      for (const text of d.querySelectorAll('text')) {
        if (/^(I{1,3}|IV|VI?)\. /.test(text.textContent)) labels.push([page + 1, text.textContent]);
      }
    }
    if (measures.length !== bars.length) errors.push(['bar count', bars.length, measures.length]);
    const cursorOutside = [];
    for (const [i,m] of measures.entries()) {
      if (expected[i] !== found[i].join('')) errors.push(['staff', i+1, expected[i], found[i]]);
      const row = rows[m.row];
      if (!row || row.page !== pages[i] || m.left >= m.right || m.moment >= m.end ||
          m.moment < row.moment - 0.0001 || m.end > row.end + 0.0001 ||
          (i && (m.moment <= measures[i-1].moment || row.page < rows[measures[i-1].row].page)))
        errors.push(['timeline', i+1]);
      if (m.anchors?.some(a => !Number.isFinite(a.x) || !Number.isFinite(a.moment)))
        errors.push(['coordinate', i+1]);
      if (m.anchors?.some(a => !a.rest && (a.x < m.left - .1 || a.x > m.right + .1)))
        cursorOutside.push(i+1);
    }
    const openings = [];
    for (const m of info.movement) {
      const i = m.written[0] - 1;
      const page = pages[i] + 1;
      if (!labels.some(([p, text]) => p === page && text.includes(m.en))) errors.push(['title', page, m.en]);
      if (bars[i].getAttribute('number') !== '1') errors.push(['number', i+1]);
      openings.push({movement: m.en, page, bar:i+1, row:measures[i].row+1});
    }
    const segments = expected.flatMap((v, i) => v === expected[i-1] ? [] : [[i+1, v]]);
    const timeline = JSON.stringify(measures.map(m => [m.number, m.moment, m.end]));
    const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(timeline));
    result.push({compact, pages:sources.length, systems:rows.length, bars:bars.length, segments, openings,
      timeline: Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,'0')).join(''),
      fragments:rows.filter(row=>rowDrawings.has(row)).length, cursorOutside, errors});
  }
  return result;
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("prepared", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--origin", default="http://127.0.0.1:5215")
    args = parser.parse_args()
    source = Path(__file__).parent
    info = json.loads((source / "movements.json").read_text())
    scores = json.loads((args.prepared / "xml-all.json").read_text())["scores"]
    results = {}
    with sync_playwright() as w:
        chrome = w.chromium.launch(channel="chrome")
        page = chrome.new_page(viewport={"width": 1340, "height": 1800})
        page.goto(args.origin, wait_until="domcontentloaded")
        for score in scores:
            f = args.prepared / "release" / score["file"]
            payload = f.read_bytes()
            sid = score["id"]
            assert sha256(payload).hexdigest() == score["sha256"]
            modes = page.evaluate(RENDER, [f.name, base64.b64encode(payload).decode(), info[sid]])
            results[sid] = {"sha256": score["sha256"], "modes": modes}
            print(sid, [(len(m["errors"]), m["errors"][:2], m["fragments"], m["systems"],
                         len(m["cursorOutside"])) for m in modes], flush=True)
            args.output.write_text(json.dumps(results, indent=2, ensure_ascii=False) + "\n")
        chrome.close()
    assert results.keys() == info.keys()
    for score in results.values():
        assert score["modes"][0]["timeline"] == score["modes"][1]["timeline"]
        for m in score["modes"]:
            assert not m["errors"] and m["fragments"] == m["systems"] and not m["cursorOutside"]


if __name__ == "__main__":
    main()
