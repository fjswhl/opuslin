"""Play both engravers through the public player and check their actual SVG ink and keys."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from control_actions import upload_score, choose_option

url = sys.argv[1].rstrip("/")
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
report = {"errors": [], "rows": {}}
ly = r"""\version "2.24.3"
\header { title = "Across the piano" composer = "Pianora" }
\score {
  \new PianoStaff <<
    \new Staff { \time 4/4 \tempo 4 = 60 <c' e' gis'>4 cis'' <e'''' g'''' c'''''>4-> r4 |
      \ottava #1 c'''''4( b''''8 a'''' g''''4) \ottava #0 g''4 | \break
      <g''' c''''>2-> <a''' e''''>2 | c'8 d' e' f' g' a' b' c'' | \break
      c'''''1\fermata | f'2 c'2 \bar "|." }
    \new Staff { \clef bass c,2 a,,,4 r4 | f,1 | a,,,2 c,2 | g,1 | a,,,1 | c1 }
  >> \layout {} \midi {}
}"""


# Inspect only our own trusted fixtures. Measure the rendered glyphs, including
# ledger lines, beams and slurs, independently of the app's engraving metadata.
inspect_rows = r"""async rows => {
  const results = [];
  for (const row of rows) {
    const clip = row.querySelector('svg').viewBox.baseVal;
    const source = await (await fetch(row.querySelector('image').href.baseVal)).text();
    const svg = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    svg.style.cssText = 'position:fixed;left:-20000px;visibility:hidden';
    document.body.append(svg);
    try {
      const ink = svg.querySelector('[data-row-ink]');
      const box = ink.getBBox();
      const local = svg.getScreenCTM().inverse().multiply(ink.getScreenCTM());
      const top = new DOMPoint(box.x,box.y).matrixTransform(local).y;
      const bottom = new DOMPoint(box.x,box.y+box.height).matrixTransform(local).y;
      results.push({row:row.dataset.row, layers:svg.querySelectorAll('[data-row-ink]').length,
        heads:ink.querySelectorAll('[data-onset],.vf-notehead').length,
        topGap:+(top-clip.y).toFixed(2), bottomGap:+(clip.y+clip.height-bottom).toFixed(2)});
    } finally { svg.remove(); }
  }
  return results;
}"""


def score_svg(page, name):
    systems = page.locator(".desk-reader .follow-system")
    expect(systems.first).to_be_visible(timeout=110000)
    page.evaluate("document.fonts.ready")
    results = systems.evaluate_all(inspect_rows)
    report["rows"][name] = results
    print(name, results, flush=True)
    page.locator(".desk-reader").screenshot(path=out / (name+".png"), animations="disabled")
    assert results and all(r["layers"] == 1 and r["heads"] > 0 and
                           min(r["topGap"], r["bottomGap"]) >= 0 for r in results), results


def check_whole_score(page, name):
    systems = page.locator(".desk-reader .follow-system")
    expect(systems).to_have_count(2, timeout=90000)
    results = []
    while True:
        active = systems.first
        result = systems.evaluate_all(inspect_rows)[0]
        assert result["row"] not in [r["row"] for r in results]
        results.append(result)
        if systems.count() == 1:
            break
        next_row = systems.last.get_attribute("data-row")
        systems.last.locator(".score-note-hit").first.press("Enter")
        expect(active).to_have_attribute("data-row", next_row)
    print(name, len(results), "rows", sum(r["heads"] for r in results), "heads", flush=True)
    report["rows"][name] = results
    return [r for r in results if r["layers"] != 1 or min(r["topGap"],r["bottomGap"]) < 0]


def check_keys(*pitches):
    page.wait_for_function("""expected => {
      const keys = document.querySelectorAll('.playback-keyboard [data-hand]');
      return [...keys].map(k=>k.dataset.pitch).join(',') === expected
    }""", arg=",".join(map(str, pitches)), timeout=4000)


def check_keybed(name):
    keyboard.screenshot(path=out / (name + ".png"), animations="disabled")
    stats = keyboard.evaluate("""el => {
        const keys = [...el.querySelectorAll('[data-pitch]')];
        const bounds = el.getBoundingClientRect();
        const rects = keys.map(key => key.getBoundingClientRect());
        const labels = keys.filter(key => key.textContent);
        const spills = labels.filter(key => {
            const box = key.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(key);
            return [...range.getClientRects()].some(r => r.left < box.left - .5 || r.right > box.right + .5);
        });
        return {keys:keys.length, labels:labels.length, spills:spills.map(k => k.textContent),
            contained:rects.every(r => r.left >= bounds.left && r.right <= bounds.right &&
              r.top >= bounds.top && r.bottom <= bounds.bottom)};
    }""")
    report[name] = stats
    assert stats == {"keys": 88, "labels": 7, "spills": [], "contained": True}, stats


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    page = browser.new_page(viewport={"width": 1440, "height": 940}, locale="zh-CN", has_touch=True)
    page.on("pageerror", lambda error: report["errors"].append(str(error)))
    page.set_default_timeout(30000)
    page.goto(url + "/#editor")
    page.locator("#renderBtn:enabled").wait_for(timeout=90000)
    upload_score(page, ly)
    # This fixture specifies exact notated seconds, independent of rubato.
    choose_option(page.locator('#listeningVersion'), 'score')
    expect(page.locator(".desk-reader .follow-system")).to_have_count(2, timeout=110000)
    keyboard = page.locator(".playback-keyboard")
    expect(keyboard).to_be_visible()
    seek = page.locator("#seekSlider")
    play = page.locator("#playBtn")
    expect(play).to_be_enabled(timeout=90000)
    seek.fill("2.15")
    check_keys(21, 100, 103, 108)
    score_svg(page, "extremes")
    expect(keyboard.locator('[data-pitch="21"]')).to_have_attribute("data-hand", "left")
    expect(keyboard.locator('[data-pitch="108"]')).to_have_attribute("data-hand", "right")
    seek.fill("3.2")
    check_keys()
    seek.fill("0.2")
    check_keys(36, 60, 64, 68)
    expect(keyboard.locator('button.black[data-pitch="68"]')).to_be_visible()
    check_keybed("keybed-chord")
    page.set_viewport_size({"width": 375, "height": 667})
    page.emulate_media(reduced_motion="reduce")
    check_keybed("keybed-small")
    page.set_viewport_size({"width": 1440, "height": 940})
    page.emulate_media(reduced_motion="no-preference")
    check_keys(36, 60, 64, 68)
    play.click()
    check_keys(36, 73)
    play.click()
    page.wait_for_timeout(240)
    check_keys(36, 73)
    seek.fill("16.1")
    check_keys(21, 108)
    expect(page.locator(".follow-system").first).to_have_attribute("data-row", "3")
    score_svg(page, "fermata")
    page.locator("#stopBtn").click()
    check_keys()
    report["attacks"] = "two staves, black keys, chord, silence, rewind, playback, pause, last row, stop"
    choose_option(page.locator('#presetSelect'), 'bach_wtc1_prelude1')
    expect(page.locator(".piece-name")).to_contain_text("35 小节", timeout=90000)
    seek.fill("0.85")
    score_svg(page, "bach")
    clipped = check_whole_score(page, "prelude")
    upload_score(page, Path("catalog/works/editions/chopin_op9_2.ly").read_text())
    clipped += check_whole_score(page, "nocturne-ly")
    page.locator("#fileInput").set_input_files("artifacts/repertoire/vision/Nocturne.mxl")
    page.locator('#presetSelect[data-value="imported"]').wait_for(state="attached")
    page.locator("#renderBtn:enabled").wait_for(timeout=90000)
    expect(page.locator(".desk-reader .follow-system")).to_have_count(2, timeout=90000)
    seek.fill("1.72")
    score_svg(page, "xml")
    page.set_viewport_size({"width": 390, "height": 844})
    page.locator(".piece-name h1").tap()
    page.evaluate("scrollTo(0,0)")
    score_svg(page, "xml-mobile")
    keyboard_bounds = keyboard.bounding_box()
    assert keyboard_bounds["y"] + keyboard_bounds["height"] <= page.locator(".player").first.bounding_box()["y"]
    page.screenshot(path=out/"phone.png", animations="disabled")
    clipped += check_whole_score(page, "nocturne-mxl")
    report["browser"] = browser.version
    (out / "keyboard.json").write_text(json.dumps(report, indent=2, ensure_ascii=False)+"\n")
    assert not clipped, clipped
    assert not report["errors"], report["errors"]
    browser.close()
