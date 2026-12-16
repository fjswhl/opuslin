"""Exercise tie transfers in the real editor, including the order after a backup."""
from collections import Counter
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

import mido
from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
from control_actions import choose_option, midi_download

origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(exist_ok=True, parents=True)

# Each row is a bar. Each string within it is one voice in document order.
# The last field of each note is its length in beats. + starts and - ends a tie.
# The sounding reference is independent of MusicXML reading order.
bars = [
    # Voice two starts the tie after the reader has seen its end in voice one.
    (["G5/2 E5-/2", "C4/1 E5+/1 D4/2"], [(0, 79, 2), (0, 60, 1), (1, 76, 3), (2, 62, 2)]),
    # A later C in the first voice must not erase the earlier one.
    (["C5+/1 G5/2 C5/1", "F4/1 C5-/2 B4/1"],
     [(0, 72, 3), (1, 79, 2), (3, 72, 1), (0, 65, 1), (3, 71, 1)]),
    # The same key passes through three voices in reverse order.
    (["A5/2 G4-/2", "D5/1 G4-+/1 C5/2", "G4+/1 E4/1 F4/2"],
     [(0, 81, 2), (0, 74, 1), (2, 72, 2), (0, 67, 4), (1, 64, 1), (2, 65, 2)]),
    # A rest between source and target breaks the connection.
    (["G5/2 F4-/2", "F4+/1 r/1 C4/2"], [(0, 79, 2), (2, 65, 2), (0, 65, 1), (2, 60, 2)]),
    # A different staff and different voice cannot supply the missing start.
    (["E5/2 C4-/2", "2:D3/1 C4+/1 G3/2"], [(0, 76, 2), (2, 60, 2), (0, 50, 1), (1, 60, 1), (2, 55, 2)]),
    # Two possible held keys make the transfer ambiguous.
    (["F5/2 D5-/2", "D5+/2 B4/2", "A4/1 D5+/1 E4/2"],
     [(0, 77, 2), (2, 74, 2), (0, 74, 2), (2, 71, 2), (0, 69, 1), (1, 74, 1), (2, 64, 2)]),
    # Plain notes meeting at the same time are separate attacks.
    (["E5/2 G4/2", "C4/1 G4/1 E4/2"], [(0, 76, 2), (2, 67, 2), (0, 60, 1), (1, 67, 1), (2, 64, 2)]),
    # An ordinary transfer in document order and a tied pitch in the bass.
    (["E5+/2 G5/2", "C4/2 E5-/2", "2:C3+/2 C3-/2"], [(0, 76, 4), (2, 79, 2), (0, 60, 2), (0, 48, 4)]),
]


def sample():
    root = ET.fromstring(
        '<score-partwise version="4.0"><part-list><score-part id="P1">'
        '<part-name>Piano</part-name></score-part></part-list><part id="P1"/></score-partwise>'
    )
    for i, (voices, _) in enumerate(bars, 1):
        m = ET.SubElement(root[1], "measure", number=str(i))
        if i == 1:
            m.append(ET.fromstring(
                "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>"
                '<staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef>'
                '<clef number="2"><sign>F</sign><line>4</line></clef></attributes>'
            ))
            m.append(ET.fromstring(
                "<direction><direction-type><words>Andante</words></direction-type>"
                '<sound tempo="90"/></direction>'
            ))
        if not any(v.startswith("2:") for v in voices):
            voices = [*voices, "2:r/4"]
        for v, melody in enumerate(voices, 1):
            staff = "2" if melody.startswith("2:") else "1"
            if v != 1:
                m.append(ET.fromstring("<backup><duration>4</duration></backup>"))
            for token in melody.removeprefix("2:").split():
                symbol, beats = token.split("/")
                note = ET.SubElement(m, "note")
                if symbol == "r":
                    ET.SubElement(note, "rest")
                else:
                    pitch = ET.SubElement(note, "pitch")
                    ET.SubElement(pitch, "step").text = symbol[0]
                    ET.SubElement(pitch, "octave").text = symbol[1]
                ET.SubElement(note, "duration").text = beats
                ties = [kind for sign, kind in [("-", "stop"), ("+", "start")] if sign in symbol]
                for kind in ties:
                    ET.SubElement(note, "tie", type=kind)
                ET.SubElement(note, "voice").text = str(v if staff == "1" else 5)
                ET.SubElement(note, "type").text = {"1": "quarter", "2": "half", "4": "whole"}[beats]
                ET.SubElement(note, "staff").text = staff
                if ties:
                    notations = ET.SubElement(note, "notations")
                    for kind in ties:
                        ET.SubElement(notations, "tied", type=kind)
    path = out / "voices.musicxml"
    ET.ElementTree(root).write(path, encoding="utf-8", xml_declaration=True)
    return path


def events(path):
    result = Counter()
    midi = mido.MidiFile(path)
    tick = 0
    for n in mido.merge_tracks(midi.tracks):
        tick += n.time
        if n.type in ("note_on", "note_off"):
            result[(Fraction(tick, midi.ticks_per_beat), n.note, n.type == "note_on" and n.velocity > 0)] += 1
    return result


source = sample()
expected = Counter()
for i, (_, targets) in enumerate(bars):
    for start, key, length in targets:
        expected[(4 * i + start, key, True)] += 1
        expected[(4 * i + start + length, key, False)] += 1
report = dict(origin=origin, xmlSha256=sha256(source.read_bytes()).hexdigest(), errors=[], follow=[])
with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel="chrome")
    try:
        page = chrome.new_page(locale="zh-CN", viewport={"width": 1360, "height": 980})
        page.on("pageerror", lambda err: report["errors"].append(str(err)))
        page.set_default_timeout(60000)
        page.goto(origin.rstrip("/") + "/#editor", wait_until="domcontentloaded")
        page.locator("#fileInput").set_input_files(source)
        page.locator('#presetSelect[data-value="imported"]').wait_for(state="attached")
        page.locator("#renderBtn:enabled").wait_for(state="attached")
        selector = page.locator("#listeningVersion")
        if selector.get_attribute("data-value") != "score":
            choose_option(selector, "score")
        systems = page.locator(".follow-systems")
        expect(systems).to_be_visible()
        with page.expect_download() as download:
            midi_download(page).click()
        path = out / "voices.mid"
        download.value.save_as(path)
        played = events(path)

        def details(delta):
            return [[str(pos), pitch, "on" if on else "off"] for pos, pitch, on in sorted(delta.elements())]

        report.update(midiSha256=sha256(path.read_bytes()).hexdigest(),
                      attacks=played.total() // 2, expected=expected.total() // 2,
                      extra=details(played - expected), missing=details(expected - played))
        print("Attacks", report["attacks"], "expected", report["expected"], "extra", report["extra"][:10])
        for i in range(len(bars)):
            page.locator("#seekSlider").fill(str(round((4 * i + 2.25) * 60 / 90, 1)))
            highlight = page.locator(".follow-highlight")
            expect(highlight).to_have_attribute("data-bar", str(i + 1))
            report["follow"].append(int(highlight.get_attribute("data-bar")))
            if i == 2:
                systems.screenshot(path=out / "voices.png")
    finally:
        chrome.close()
        (out / "voices.json").write_text(json.dumps(report, indent=2) + "\n")
assert not report["missing"] and not report["extra"] and not report["errors"]
