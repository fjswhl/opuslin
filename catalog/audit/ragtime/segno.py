"""Import jumps in Chrome. Check exported score notes and the printed bar under the cursor."""
from collections import Counter
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path
import sys
import zipfile

import mido
from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
from control_actions import choose_option, midi_download

origin, folder, waltz = sys.argv[1:]
out = Path(folder)
out.mkdir(exist_ok=True, parents=True)
result = dict(origin=origin, scores={}, errors=[])


def example(name):
    if name == "waltz":
        if zipfile.is_zipfile(waltz):
            with zipfile.ZipFile(waltz) as z:
                return z.read("score.musicxml")
        return Path(waltz).read_bytes()
    measures = []
    for i, step in enumerate("CDEFGAB", 1):
        bar = [f'<measure number="{i}">']
        if i == 1:
            bar.append('<attributes><divisions>1</divisions><time><beats>2</beats>'
                       '<beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef>'
                       '</attributes><sound tempo="60"/>')
        if i == 2:
            bar.append('<barline location="left"><repeat direction="forward"/></barline>'
                       '<direction><direction-type><segno/></direction-type><sound segno="A"/></direction>')
        if i == 3 and name == "ambiguous":
            bar.append('<sound segno="A"/>')
        if i == 5 and name == "duplicateFine":
            bar.append('<sound fine="yes"/>')
        if i in (4, 5):
            bar.append(f'<barline location="left"><ending type="start" number="{i-3}"/></barline>')
        bar.append(f"<note><pitch><step>{step}</step><octave>4</octave></pitch>"
                   "<duration>2</duration><type>half</type></note>")
        if i == 4:
            bar.append('<barline location="right"><ending type="stop" number="1"/>'
                       '<repeat direction="backward"/></barline>')
        if i == 5:
            bar.append('<direction><direction-type><words>Fine</words></direction-type>'
                       '<sound fine="yes"/></direction>'
                       '<barline location="right"><ending type="stop" number="2"/></barline>')
        if i == 6 and name == "duplicateFine":
            bar.append('<sound fine="yes"/>')
        if i == 7:
            key = "B" if name == "mismatch" else "A"
            qualifier = ' time-only="2"' if name == "laterPass" else ""
            bar.append('<direction><direction-type><words>D.S.</words></direction-type>'
                       f'<sound dalsegno="{key}"{qualifier}/></direction>')
        measures.append("".join(bar) + "</measure>")
    return ('<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name>'
            '</score-part></part-list><part id="P1">' + "".join(measures) + "</part></score-partwise>").encode()


def check(browser, name):
    data = example(name)
    page = browser.new_page(locale="zh-CN", viewport={"width": 1280, "height": 970})
    page.on("pageerror", lambda err: result["errors"].append(str(err)))
    page.set_default_timeout(60000)
    try:
        page.goto(origin.rstrip("/") + "/#editor", wait_until="domcontentloaded")
        page.locator("#fileInput").set_input_files(
            {"name": name + ".musicxml", "mimeType": "application/xml", "buffer": data}
        )
        page.locator('#presetSelect[data-value="imported"]').wait_for(state="attached")
        page.locator("#renderBtn:enabled").wait_for(state="attached")
        version = page.locator("#listeningVersion")
        if version.get_attribute("data-value") != "score":
            choose_option(version, "score")
        layout = page.locator(".follow-systems")
        expect(layout).to_be_visible()
        with page.expect_download() as saved:
            midi_download(page).click()
        dest = out / (name + ".mid")
        saved.value.save_as(dest)
        mid = mido.MidiFile(dest)
        notes, tick = Counter(), 0
        for event in mido.merge_tracks(mid.tracks):
            tick += event.time
            if event.type == "note_on" and event.velocity:
                notes[(Fraction(tick, mid.ticks_per_beat), event.note)] += 1
        r = result["scores"][name] = dict(xmlSha256=sha256(data).hexdigest(),
                                         midiSha256=sha256(dest.read_bytes()).hexdigest(),
                                         attacks=notes.total(), follow=[])
        if name == "waltz":
            # Brigham's score has 8 bars of introduction and 288 waltz bars before D.S.
            # Replay 9 to 24 once, then 25 to 55 and the second ending (57).
            def span(start, length, offset):
                return Counter((q - start + offset, p) for q, p in notes.elements() if start <= q < start + length)

            wanted = span(80, 48, 0) + span(224, 96, 48)
            actual = span(896, 200, 0)
            assert wanted.total() > 500
            route = [(round(32 * 60 / 108 + (864 + 3 * i + .75) * 60 / 145, 1), bar)
                     for i, bar in [(-1, 162), (0, 9), (15, 24), (16, 25), (46, 55), (47, 57)]]
        else:
            visit = [1, 2, 3, 4, 2, 3, 5, 6, 7]
            if name == "matched":
                visit.extend([2, 3, 5])
            wanted = Counter((2 * i, [60, 62, 64, 65, 67, 69, 71][b - 1]) for i, b in enumerate(visit))
            actual = notes
            route = [(2 * i + .6, bar) for i, bar in enumerate(visit)]
        r.update(expected=wanted.total(), observed=actual.total(),
                 missing=(wanted - actual).total(), extra=(actual - wanted).total())
        print(name, r["observed"], "expected", r["expected"], "missing", r["missing"], "extra", r["extra"], flush=True)
        if wanted == actual:
            for pos, bar in route:
                page.locator("#seekSlider").fill(str(pos))
                expect(page.locator(".follow-highlight")).to_have_attribute("data-bar", str(bar), timeout=4000)
                r["follow"].append(bar)
                if name == "waltz" and bar in (9, 57):
                    layout.screenshot(path=out / f"waltz-{bar}.png")
    finally:
        page.close()


with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel="chrome")
    try:
        for case in ("matched", "mismatch", "ambiguous", "duplicateFine", "laterPass", "waltz"):
            check(chrome, case)
    finally:
        chrome.close()
        (out / "segno.json").write_text(json.dumps(result, indent=2) + "\n")
assert not result["errors"] and all(not r["extra"] and not r["missing"] for r in result["scores"].values())
