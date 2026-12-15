"""Chrome E2E. Run with a local build, e.g. uv run --with playwright --with mido python
scripts/verify-score-repeats.py http://127.0.0.1:4173 artifacts/score-repeats
"""
import json
import os
import sys
from pathlib import Path

import mido
from playwright.sync_api import expect, sync_playwright
from control_actions import choose_option, upload_score

origin, directory = sys.argv[1:]
out = Path(directory)
out.mkdir(parents=True, exist_ok=True)
report = {"origin": origin, "exports": {}, "jumps": {}, "errors": []}
root = Path(__file__).resolve().parents[1]


def download(label):
    with page.expect_download() as file:
        page.get_by_role("button", name="下载 MIDI", exact=True).click()
    path = out / (label + ".mid")
    file.value.save_as(path)
    mid = mido.MidiFile(path)
    notes, t = [], 0
    for event in mid:
        t += event.time
        if event.type == "note_on" and event.velocity:
            notes.append((t, event.note))
    report["exports"][label] = {"notes": len(notes), "seconds": round(mid.length, 3)}
    return notes


def seek_to(t):
    seek.fill(f"{t:.1f}")
    page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")


def check_jump(label, time, before, after):
    seek_to(time - .42)
    systems.screenshot(path=out / (label + "-before.png"))
    page.locator("#playBtn").click()
    trace = page.evaluate("""async stop => {
        const t0 = performance.now(), changes = [];
        const seek = document.querySelector('#seekSlider');
        while (performance.now() - t0 < 5000) {
            await new Promise(requestAnimationFrame);
            const t = parseFloat(seek.style.getPropertyValue('--played')) * Number(seek.max) / 100;
            const onset = document.querySelector('.follow-note')?.dataset.onset;
            const row = document.querySelector('.follow-system[data-current=true]')?.dataset.row;
            if (onset && onset !== changes.at(-1)?.onset) changes.push({t, row, onset});
            if (t >= stop) break;
        }
        return changes;
    }""", time + .35)
    page.locator("#playBtn").click()
    systems.screenshot(path=out / (label + "-after.png"))
    report["jumps"][label] = trace
    values = [float(change["onset"]) for change in trace]
    assert any(before(a) and after(b) for a, b in zip(values, values[1:])), (label, values)
    assert all(a["t"] <= b["t"] for a, b in zip(trace, trace[1:])), trace


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    page = browser.new_page(locale="zh-CN", viewport={"width": 1440, "height": 940}, has_touch=True)
    page.set_default_timeout(90000)
    page.on("pageerror", lambda error: report["errors"].append(str(error)))
    page.add_init_script("localStorage.setItem('pianora.lastPiece', JSON.stringify({id:'beethoven_fur_elise'}))")
    version, seek = page.locator("#listeningVersion"), page.locator("#seekSlider")
    systems = page.locator(".follow-systems")
    try:
        page.goto(origin.rstrip("/") + "/#editor", wait_until="domcontentloaded")
        expect(version).to_have_attribute("data-value", "virtuosonet", timeout=90000)
        systems.wait_for()
        auto = download("elise-virtuosonet")
        choose_option(version, "score")
        score = download("elise-score")
        # Each note is played once per visit. Match the pickup on the second pass,
        # the continuation in ending 2 and the second independent repeat group.
        assert len(auto) == len(score) == 1041, report
        def passage(start, end):
            return [(round(t-start, 3), pitch) for t, pitch in score if start-.001 <= t < end-.001]
        assert passage(0, 55/6) == passage(10, 10+55/6)
        assert passage(122.5/6, 220/6) == passage(227.5/6, 325/6)
        assert [p for t, p in passage(10, 11.5)][:8] == [76, 75, 76, 75, 76, 71, 74, 72]
        assert [p for t, p in passage(19.7, 20.4)] == [71, 72, 74]
        assert [p for t, p in auto[53:61]] == [76, 75, 76, 75, 76, 71, 74, 72]
        check_jump("pickup", 10, lambda a: 2.75 <= a < 3, lambda b: b == 0)
        check_jump("second-ending", 115/6, lambda a: a < 2.75, lambda b: b == 3)
        check_jump("return", 227.5/6, lambda a: 8.25 <= a < 8.625, lambda b: b == 3.375)
        check_jump("last-ending", 325/6, lambda a: a < 8.25, lambda b: b == 8.625)
        choose_option(version, "virtuosonet")
        page.set_viewport_size({"width": 390, "height": 844})
        check_jump("virtuosonet-mobile", auto[53][0], lambda a: 2.75 <= a < 3, lambda b: b == 0)
        # The performance clock differs from the metronomic one. The ordered
        # attacks in the two exports still identify the same section boundaries.
        for label, boundary, before, after in [
            ("first-skip", 115/6, lambda a: a < 2.75, lambda b: b == 3),
            ("second-jump", 227.5/6, lambda a: 8.25 <= a < 8.625, lambda b: b == 3.375),
            ("second-skip", 325/6, lambda a: a < 8.25, lambda b: b == 8.625),
        ]:
            index = next(i for i, (t, _) in enumerate(score) if t >= boundary - .001)
            check_jump("virtuosonet-" + label, auto[index][0], before, after)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        page.set_viewport_size({"width": 1440, "height": 940})
        # The uploaded file goes through browser compilation, bypassing bundled MIDI.
        upload_score(page, (root / "catalog/seed/files/beethoven/beethoven_fur_elise_WoO59.ly").read_text())
        expect(version).to_have_attribute("data-value", "virtuosonet", timeout=90000)
        choose_option(version, "score")
        assert download("elise-browser") == score
        # The Aria adds 168 realized attacks to its 836 performed noteheads,
        # including eight directional signs on the two repeated halves.
        for piece, count in [("mozart_sonata_k331_tema", 480), ("bach_goldberg_aria", 1004)]:
            choose_option(page.locator("#presetSelect"), piece)
            expect(version).to_have_attribute("data-value", "virtuosonet", timeout=90000)
            choose_option(version, "score")
            notes = download(piece)
            assert len(notes) == count, (piece, len(notes))
            if piece == "bach_goldberg_aria":
                # Only the treble staff carries repeat signs. Both staves (including
                # ornament realizations) must play each 16-bar section twice.
                midi = mido.MidiFile(out / (piece + ".mid"))
                for hand in midi.tracks[1:]:
                    quarters = [[], [], [], []]
                    tick = 0
                    for msg in hand:
                        tick += msg.time
                        if msg.type == "note_on" and msg.velocity:
                            quarters[tick // (48 * midi.ticks_per_beat)].append(msg.note)
                    assert quarters[0] == quarters[1] and quarters[2] == quarters[3] and all(quarters)

        # Standard XML barlines, including an implicit return to the beginning,
        # first/second endings and an explicit three-pass repeat.
        xml = '<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name>' \
              '</score-part></part-list><part id="P1">'
        for i, step in enumerate("CDEFG"):
            xml += f'<measure number="{i+1}">'
            if i == 0:
                xml += '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type>' \
                       '</time><clef><sign>G</sign><line>2</line></clef></attributes><direction><direction-type><words>Allegro</words></direction-type><sound tempo="120"/></direction>'
            if i in (1, 2):
                xml += f'<barline location="left"><ending number="{i}" type="start"/></barline>'
            if i == 1:
                xml += '<sound tempo="60"/>'
            if i == 3:
                xml += '<barline location="left"><repeat direction="forward"/></barline>'
            xml += f'<note><pitch><step>{step}</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note>'
            if i == 1:
                xml += '<barline location="right"><ending number="1" type="stop"/><repeat direction="backward"/></barline>'
            if i == 2:
                xml += '<barline location="right"><ending number="2" type="discontinue"/></barline>'
            if i == 4:
                xml += '<barline location="right"><repeat direction="backward" times="3"/></barline>'
            xml += '</measure>'
        fixture = out / "endings.musicxml"
        fixture.write_text(xml + '</part></score-partwise>')
        page.locator("#fileInput").set_input_files(fixture)
        expect(version).to_have_attribute("data-value", "virtuosonet", timeout=90000)
        choose_option(version, "score")
        xml_notes = download("musicxml")
        assert [t for t, _ in xml_notes] == [0, 2, 6, 8, 10, 12, 14, 16, 18, 20], xml_notes
        assert [n for _, n in xml_notes] == [60, 62, 60, 64, 65, 67, 65, 67, 65, 67]
        for time, bar in [(2.5, 2), (6.5, 1), (8.5, 3), (14.5, 4), (20.5, 5)]:
            seek_to(time)
            expect(page.locator(".follow-highlight")).to_have_attribute("data-bar", str(bar))
        systems.screenshot(path=out / "musicxml.png")
        assert not report["errors"], report["errors"]
    finally:
        (out / "repeats.json").write_text(json.dumps(report, indent=2) + "\n")
        browser.close()
