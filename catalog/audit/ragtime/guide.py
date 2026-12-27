"""Check the silent guide, printed cue size and audible piano in the actual editor."""
from collections import Counter
from fractions import Fraction
from hashlib import sha256
import io
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
import zipfile

import mido
from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
from control_actions import choose_option, midi_download

origin, directory, school = sys.argv[1:]
out = Path(directory)
out.mkdir(parents=True, exist_ok=True)
result = {"origin": origin, "errors": [], "scores": {}}


def inline():
    # A silent chord takes up the middle two beats. Both outer notes
    # should sound, including a small note printed at cue size.
    buf = b"""<score-partwise version="4.0"><part-list>
      <score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
      <part id="P1"><measure number="1"><attributes>
      <divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>
      <clef><sign>G</sign><line>2</line></clef></attributes>
      <direction><direction-type><words>Adagio</words></direction-type><sound tempo="60"/></direction>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><type size="cue">quarter</type></note>
      <note dynamics="0"><cue/><pitch><step>E</step><octave>5</octave></pitch><duration>2</duration><type size="full">half</type></note>
      <note dynamics="0.00"><cue/><chord/><pitch><step>G</step><octave>5</octave></pitch><duration>2</duration><type>half</type></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>
      </measure></part></score-partwise>"""
    return buf, Counter([(0, 67), (3, 69)]), 2


def ragtime():
    data = Path(school).read_bytes()
    if data.startswith(b"PK"):
        data = zipfile.ZipFile(io.BytesIO(data)).read("score.musicxml")
    doc = ET.fromstring(data)
    guide, piano = doc.findall("part")
    silent = [n for n in guide.iter("note") if n.find("pitch") is not None]
    assert len(silent) == 345
    assert all(n.find("cue") is not None and float(n.get("dynamics")) == 0 for n in silent)
    measures = piano.findall("measure")
    assert len(measures) == len(guide.findall("measure")) == 33
    # Exercise one includes its own pickup. Repeat each example once.
    notes, at, unit = Counter(), Fraction(0), 1
    for start, end in [(0, 5), (5, 9), (9, 13), (13, 17), (17, 25), (25, 33)]:
        for m in measures[start:end] * 2:
            unit = int(m.findtext("attributes/divisions", str(unit)))
            cursor = end_at = at
            for n in m:
                if n.tag not in ("note", "backup", "forward"):
                    continue
                if n.find("chord") is None:
                    onset = cursor
                    cursor += Fraction(int(n.findtext("duration")), unit) * (-1 if n.tag == "backup" else 1)
                end_at = max(end_at, cursor)
                p = n.find("pitch")
                if p is None or n.find('tie[@type="stop"]') is not None:
                    continue
                pitch = 12 * (int(p.findtext("octave")) + 1)
                pitch += [0, 2, 4, 5, 7, 9, 11]["CDEFGAB".index(p.findtext("step"))]
                notes[(onset, pitch + int(p.findtext("alter", "0")))] += 1
            at = end_at
    assert notes.total() == 1008
    return data, notes, len(silent) * 2


def run(browser, name, example):
    data, wanted, silent = example()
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
        r = result["scores"][name] = {
            "xmlSha256": sha256(data).hexdigest(),
            "midiSha256": sha256(dest.read_bytes()).hexdigest(),
            "expected": wanted.total(),
            "silent": silent,
            "played": notes.total(),
            "missing": (wanted - notes).total(),
            "extra": (notes - wanted).total(),
            "follow": [],
        }
        print(name, r["played"], "played,", r["missing"], "missing,", r["extra"], "extra", flush=True)
        if name == "school":
            for n, position in enumerate((1.0, 17.5, 33.5, 49.5, 65.5, 97.5)):
                page.locator("#seekSlider").fill(str(position))
                expect(page.locator(".follow-highlight")).to_be_visible()
                page.wait_for_timeout(260)
                r["follow"].append(int(page.locator(".follow-highlight").get_attribute("data-bar")))
                layout.screenshot(path=out / f"school-{n+1}.png")
        else:
            layout.screenshot(path=out / "guide.png")
    finally:
        page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    try:
        run(browser, "guide", inline)
        run(browser, "school", ragtime)
    finally:
        browser.close()
        (out / "guides.json").write_text(json.dumps(result, indent=2) + "\n")
assert not result["errors"]
for key, r in result["scores"].items():
    assert not r["missing"] and not r["extra"], key
assert len(set(result["scores"]["school"]["follow"])) == 6
