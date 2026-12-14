"""Measure the rendered cursor against the player clock and the display's frame timestamps.

uv run --with playwright python scripts/verify-score-cursor.py http://127.0.0.1:4173 artifacts/score-motion
"""
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from control_actions import choose_option, upload_score

url, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
report = {"url": url, "errors": [], "samples": {}}
fixture = r"""\version "2.24.3"
\header { title = "Legato" composer = "Pianora" }
\score {
  \new PianoStaff <<
    \new Staff { \time 4/4 \tempo 4 = 60
      <c' e' g'>2 r4 g'4 | a'8 b' c'' b' a' g' f' e' | \break
      d'1 | r1 | <c' e' g'>1 \bar "|." }
    \new Staff { \clef bass c2 r4 c4 | f2 c2 | g,1 | r1 | c1 }
  >> \layout {} \midi {}
}"""

# Use screen coordinates to include the browser's actual SVG and CSS transforms.
observe = """async end => {
    const slider = document.querySelector('#seekSlider');
    const samples = [];
    const t0 = performance.now();
    while (performance.now() - t0 < 13000) {
        const frameTime = await new Promise(requestAnimationFrame);
        const line = document.querySelector('.follow-cue');
        const t = parseFloat(slider.style.getPropertyValue('--played')) * Number(slider.max) / 100;
        const x = line?.getScreenCTM()?.e;
        const row = document.querySelector('.follow-system[data-current=true]');
        samples.push([+t.toFixed(4), x ?? null, Number(row?.dataset.row), frameTime]);
        if (t >= end) break;
    }
    return samples;
}"""


def sample(name, start, end, max_jitter=None):
    play = page.locator("#playBtn")
    seek.fill(str(start))
    play.click()
    frames = page.evaluate(observe, end)
    play.click()
    assert frames[-1][0] >= end, frames[-1]
    frames = [f for f in frames if start + .05 <= f[0] < end]
    pairs = [(a, b) for a, b in zip(frames, frames[1:])
             if a[1] is not None and b[1] is not None and a[2] == b[2] and b[3] > a[3]]
    report["samples"][name] = {
        "frames": len(frames),
        "missing": sum(f[1] is None for f in frames),
        "forward": sum(b[1] > a[1] for a, b in pairs),
        "backward": sum(b[1] < a[1] for a, b in pairs),
        "sameRowPairs": len(pairs),
        "rows": sorted(set(f[2] for f in frames)),
    }
    stats = report["samples"][name]
    if max_jitter is not None:
        # Measure the held chord before any new attack. On real recordings,
        # include changes of speed at noteheads and across measure boundaries.
        low, high = (.2, 1.85) if name == "held-rest-barline" else (start, end)
        speeds = [(b[1] - a[1]) / (b[3] - a[3]) for a, b in pairs
                  if low < a[0] and b[0] < high]
        jitter = sorted(2 * abs(a - b) / max(a + b, 1e-9) for a, b in zip(speeds, speeds[1:]))
        assert len(jitter) > 15
        stats["speedChangeP95"] = jitter[int(len(jitter) * .95)]
    print(name, stats, flush=True)
    (out / (name + ".json")).write_text(json.dumps(frames) + "\n")
    if max_jitter is not None:
        assert stats["speedChangeP95"] < max_jitter, stats
    assert len(pairs) >= 15 and not stats["missing"] and not stats["backward"], stats
    assert stats["forward"] >= len(pairs) * .98, stats
    # Even a mostly moving line must not race across a barline in one frame.
    # Use display time here. Two delayed slider updates can run back-to-back.
    for a, b in pairs:
        assert b[1] - a[1] < 4 + 250 * (b[3] - a[3]) / 1000, (a, b)
    return frames


def paused_position():
    # A paused reader should be static, even for clients that wait for all
    # animations to finish or fast-forward them when taking a screenshot.
    position = page.evaluate("""async () => {
        const frame = () => new Promise(requestAnimationFrame);
        await frame(); await frame();
        const x = () => document.querySelector('.follow-cue').getScreenCTM().e;
        const slider = document.querySelector('#seekSlider');
        const time = parseFloat(slider.style.getPropertyValue('--played')) * Number(slider.max) / 100;
        const start = x();
        for (let i = 0; i < 10; i++) await frame();
        return [time, start, x(), document.querySelector('.follow-cue').getAnimations().length];
    }""")
    assert position[1] == position[2] and position[3] == 0, position
    return position[:2]


def check_alignment(frames, hit, touch=False):
    if touch:
        hit.tap()
    else:
        hit.press("Enter")
    time, x = paused_position()
    expect(page.locator(".follow-note")).to_be_visible()
    # Compare passing the same note in normal playback with jumping to it.
    i = next(i for i, frame in enumerate(frames) if frame[0] >= time)
    before, after = frames[i - 1], frames[i]
    played = before[1] + (after[1] - before[1]) * (time - before[0]) / (after[0] - before[0])
    error = abs(played - x)
    report.setdefault("alignment", []).append({"seconds": round(time, 4), "errorPx": round(error, 3)})
    assert error < 2, (time, x, played)


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    page = browser.new_page(locale="zh-CN", has_touch=True, viewport={"width": 1440, "height": 940})
    page.set_default_timeout(60000)
    page.on("pageerror", lambda e: report["errors"].append(str(e)))
    report["browser"] = browser.version
    try:
        page.add_init_script("""{
            let odd = false;
            function work() {
                requestAnimationFrame(work);
                if (!window.simulateLoad || !(odd = !odd)) return;
                const end = performance.now() + 5;
                while (performance.now() < end) {}
            }
            requestAnimationFrame(work);
        }""")
        page.goto(url.rstrip("/") + "/#editor", wait_until="domcontentloaded")
        page.locator('#renderBtn:enabled').wait_for()
        upload_score(page, fixture)
        version = page.locator("#listeningVersion")
        choose_option(version, "score")
        expect(page.locator(".follow-system")).to_have_count(2)
        expect(page.locator("#playBtn")).to_be_enabled()
        seek = page.locator("#seekSlider")
        page.evaluate("scrollTo({top:0,behavior:'instant'})")
        page.evaluate("window.simulateLoad = true")
        opening = sample("held-rest-barline", 0, 4.8, max_jitter=.08)
        page.evaluate("window.simulateLoad = false")
        paused_position()
        check_alignment(opening, page.locator('[data-seek-bar="1"]').last)
        check_alignment(opening, page.locator('[data-seek-bar="2"]').first)
        sample("turn", 6.9, 8.8)
        assert report["samples"]["turn"]["rows"] == [1, 2]
        sample("silent-bar", 11.7, 13.1)
        expect(page.locator(".follow-note")).to_have_count(0)
        page.locator("#stopBtn").click()
        assert paused_position()[0] == 0
        page.set_viewport_size({"width": 390, "height": 844})
        page.emulate_media(reduced_motion="reduce")
        page.locator("#fileInput").set_input_files("artifacts/repertoire/vision/Nocturne.mxl")
        page.locator('#presetSelect[data-value="imported"]').wait_for(state="attached")
        expect(version).to_have_attribute("data-value", "virtuosonet", timeout=90000)
        expect(page.locator(".follow-system")).to_have_count(2, timeout=90000)
        page.evaluate("scrollTo({top:0,behavior:'instant'})")
        mobile = sample("mobile-virtuoso", 1, 6)
        page.screenshot(path=out / "nocturne.png", animations="disabled")
        check_alignment(mobile, page.locator('.follow-system[data-current=true] [data-seek-bar]').nth(4), touch=True)
        # Compare slow chords and a fast run with irregular spacing on one row.
        for name, piece, start, end, limit in [
            ("gymnopedie", "satie_gymnopedie_1", 12.3, 18.9, .06),
            ("etude", "nifc_61bba5a378fc38", 5.2, 8.6, .20),
        ]:
            page.close()
            page = browser.new_page(viewport={"width": 1420, "height": 950}, device_scale_factor=2, locale="zh-CN")
            page.on("pageerror", lambda e: report["errors"].append(str(e)))
            page.add_init_script(f"localStorage.setItem('pianora.lastPiece', JSON.stringify({{id:'{piece}'}}))")
            page.goto(url.rstrip("/") + "/#editor", wait_until="domcontentloaded")
            expect(page.locator("#listeningVersion")).to_have_attribute("data-value", "virtuosonet", timeout=110000)
            expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
            expect(page.locator("#playBtn")).to_be_enabled(timeout=90000)
            seek = page.locator("#seekSlider")
            sample(name, start, end, max_jitter=limit)
            paused_position()
            page.locator(".follow-systems").screenshot(path=out / (name + ".png"))
        assert not report["errors"], report["errors"]
    finally:
        (out / "cursor.json").write_text(json.dumps(report, indent=2) + "\n")
        browser.close()
