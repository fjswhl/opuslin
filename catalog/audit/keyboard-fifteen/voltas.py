"""Open MusicXML files in the editor, export MIDI and check repeats and shared notes."""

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

origin, outdir, *paths = sys.argv[1:]
out = Path(outdir)
out.mkdir(exist_ok=True, parents=True)
report = dict(origin=origin, scores={}, errors=[])


def sample(joined):
    root = ET.fromstring(
        '<score-partwise version="4.0"><part-list><score-part id="P1">'
        '<part-name>Piano</part-name></score-part></part-list><part id="P1"/></score-partwise>'
    )
    for i, step in enumerate("CDEFGA", 1):
        m = ET.SubElement(root[1], "measure", number=str(i))
        if i == 1:
            m.append(
                ET.fromstring(
                    "<attributes><divisions>1</divisions><time><beats>4</beats>"
                    "<beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>"
                )
            )
            m.append(
                ET.fromstring(
                    "<direction><direction-type><words>Allegro</words></direction-type>"
                    '<sound tempo="120"/></direction>'
                )
            )
        if i > 1:
            bar = ET.SubElement(m, "barline", location="left")
            if i != 4:
                ET.SubElement(bar, "ending", number="1" if i in (2, 5) else "2", type="start")
            if i == (3 if joined else 4):
                ET.SubElement(bar, "repeat", direction="forward")
        m.append(
            ET.fromstring(
                f"<note><pitch><step>{step}</step><octave>4</octave></pitch>"
                "<duration>4</duration><type>whole</type></note>"
            )
        )
        if i in (2, 3, 5, 6):
            bar = ET.SubElement(m, "barline", location="right")
            if i in (2, 5):
                ET.SubElement(bar, "ending", number="1", type="stop")
                ET.SubElement(bar, "repeat", direction="backward")
            else:
                ET.SubElement(bar, "ending", number="2", type="discontinue")
    dest = out / ("joined.musicxml" if joined else "separate.musicxml")
    ET.ElementTree(root).write(dest, encoding="utf-8", xml_declaration=True)
    return dest, [0, 1, 0, 2, 3, 4] + ([2] if joined else []) + [3, 5]


def unisons():
    # Pairs 1 and 2 reverse voice order. In 3 the sounding head is tied
    # across the barline. In 4 the shared E continues, then both stems
    # of the F last equally long. Controls
    # 5–9 differ by velocity, staff, pitch, onset or duration.
    root = ET.fromstring(
        '<score-partwise version="4.0"><part-list><score-part id="P1">'
        '<part-name>Piano</part-name></score-part></part-list><part id="P1"/></score-partwise>'
    )
    for i, step in enumerate("CDEFGABCD", 1):
        m = ET.SubElement(root[1], "measure", number=str(i))
        if i == 1:
            m.append(ET.fromstring(
                "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type>"
                '</time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef>'
                '<clef number="2"><sign>F</sign><line>4</line></clef></attributes>'
            ))
            m.append(ET.fromstring(
                '<direction><direction-type><words>Andante</words></direction-type>'
                '<sound tempo="96"/></direction>'
            ))
        for j, v in enumerate((2, 1) if i == 2 else (1, 2)):
            if j:
                m.append(ET.fromstring("<backup><duration>4</duration></backup>"))
            st = 2 if (v == 2 and i == 6) else 1
            shadow = v == 2 and i != 5
            pitch = "C" if i == 7 and v == 2 else step
            if i == 4 and v == 1:
                m.append(ET.fromstring(
                    '<note><pitch><step>E</step><octave>4</octave></pitch><duration>2</duration>'
                    '<tie type="stop"/><voice>1</voice><type>half</type><staff>1</staff>'
                    '<notations><tied type="stop"/></notations></note>'
                ))
            elif i == 4:
                m.append(ET.fromstring(
                    '<note dynamics="0"><pitch><step>E</step><octave>4</octave></pitch><duration>2</duration>'
                    '<voice>2</voice><type>half</type><staff>1</staff></note>'
                ))
            elif i == 8 and v == 2:
                m.append(ET.fromstring(
                    f"<note><rest/><duration>2</duration><voice>{v}</voice><type>half</type><staff>{st}</staff></note>"
                ))
            length = 2 if i in (4, 9) or v == 2 else 4
            if i == 9 and v == 2:
                length = 4
            n = ET.SubElement(m, "note", {"dynamics": "0.0"} if shadow else {})
            n.append(ET.fromstring(f"<pitch><step>{pitch}</step><octave>4</octave></pitch>"))
            ET.SubElement(n, "duration").text = str(length)
            tied = i == 3 and v == 1
            if tied:
                ET.SubElement(n, "tie", type="start")
            ET.SubElement(n, "voice").text = str(v)
            ET.SubElement(n, "type").text = "whole" if length == 4 else "half"
            ET.SubElement(n, "staff").text = str(st)
            if tied:
                ET.SubElement(ET.SubElement(n, "notations"), "tied", type="start")
            if length == 2 and i not in (4, 8):
                m.append(ET.fromstring(
                    f"<note><rest/><duration>2</duration><voice>{v}</voice><type>half</type><staff>{st}</staff></note>"
                ))
    dest = out / "unisons.musicxml"
    ET.ElementTree(root).write(dest, encoding="utf-8", xml_declaration=True)
    return dest, list(range(9))


def tied_return():
    # Winterzeit II holds D into the same repeat from two different bars.
    # E sustains only on first entry, A only on exit, and F always restrikes.
    root = ET.fromstring(
        '<score-partwise version="4.0"><part-list><score-part id="P1">'
        '<part-name>Piano</part-name></score-part></part-list><part id="P1"/></score-partwise>'
    )
    for i, tied in enumerate(("DE", "DE", "DA", "DA"), 1):
        m = ET.SubElement(root[1], "measure", number=str(i))
        if i == 1:
            m.append(ET.fromstring(
                "<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type>"
                "</time><clef><sign>G</sign><line>2</line></clef></attributes>"
            ))
        if i == 2:
            ET.SubElement(ET.SubElement(m, "barline", location="left"), "repeat", direction="forward")
        for chord in (("G", "DEFA") if i % 2 else ("DEFA", "G")):
            for j, step in enumerate(chord):
                n = ET.SubElement(m, "note")
                if j:
                    ET.SubElement(n, "chord")
                n.append(ET.fromstring(f"<pitch><step>{step}</step><octave>4</octave></pitch>"))
                ET.SubElement(n, "duration").text = "2"
                action = "start" if i % 2 else "stop"
                if step in tied:
                    ET.SubElement(n, "tie", type=action)
                ET.SubElement(n, "type").text = "half"
                if step in tied:
                    ET.SubElement(ET.SubElement(n, "notations"), "tied", type=action)
        if i == 3:
            ET.SubElement(ET.SubElement(m, "barline", location="right"), "repeat", direction="backward")
    dest = out / "tied-return.musicxml"
    ET.ElementTree(root).write(dest, encoding="utf-8", xml_declaration=True)
    return dest, [0, 1, 2, 1, 2, 3]


def reference(path, visits):
    # These piano scores have one part and no grace notes. Tied continuations
    # sustain their first attack. Compute bar lengths even for incomplete bars.
    measures = ET.parse(path).findall("part/measure")
    notes, offsets, releases = Counter(), [], set()
    cursor, unit = Fraction(), 1
    shared = 0
    for bar in visits:
        m = measures[bar]
        unit = int(m.findtext("attributes/divisions", unit))
        offsets.append(cursor)
        pos = end = cursor
        for n in m:
            if n.tag not in ("note", "backup", "forward"):
                continue
            if n.find("chord") is None:
                at = pos
                pos += Fraction(int(n.findtext("duration")), unit) * (-1 if n.tag == "backup" else 1)
            end = max(end, pos)
            if n.find("pitch") is None:
                continue
            if n.get("dynamics") in ("0", "0.0") and (path.stem != "unisons" or bar < 4):
                shared += 1
                continue
            p = n.find("pitch")
            pitch = (
                12 * (1 + int(p.findtext("octave")))
                + [0, 2, 4, 5, 7, 9, 11]["CDEFGAB".index(p.findtext("step"))]
            )
            pitch += int(p.findtext("alter", 0))
            # No. 5 enters bar 13 from two places. The first approach holds
            # E4 over the barline. On the return that voice comes from a rest.
            if n.find('tie[@type="stop"]') is None or (at, pitch) not in releases:
                notes[(at, pitch)] += 1
            if n.find('tie[@type="start"]') is not None:
                releases.add((at + Fraction(int(n.findtext("duration")), unit), pitch))
        cursor = end
    return notes, offsets, shared


def check(path, visits):
    expected, offsets, shared = reference(path, visits)
    label = path.stem
    r = report["scores"][label] = dict(
        sha256=sha256(path.read_bytes()).hexdigest(), visits=visits, shared=shared, expected=expected.total(), follow=[]
    )
    page = browser.new_page(locale="zh-CN", viewport={"width": 1420, "height": 972})
    page.add_init_script(
        "localStorage.setItem('pianora.lastPiece', JSON.stringify({id:'beethoven_fur_elise'}))"
    )
    page.on("pageerror", lambda err: report["errors"].append(str(err)))
    page.set_default_timeout(60000)
    try:
        page.goto(origin.rstrip("/") + "/#editor", wait_until="domcontentloaded")
        page.locator("#fileInput").set_input_files(path)
        page.locator('#presetSelect[data-value="imported"]').wait_for(state="attached")
        page.locator("#renderBtn:enabled").wait_for(state="attached")
        version = page.locator("#listeningVersion")
        if version.get_attribute("data-value") != "score":
            choose_option(version, "score")
        page.locator(".follow-systems").wait_for()
        with page.expect_download() as file:
            midi_download(page).click()
        dest = out / (label + ".mid")
        file.value.save_as(dest)
        mid = mido.MidiFile(dest)
        notes = Counter()
        tick, seconds, tempo = 0, 0, 500000
        timeline, releases = {}, set()
        for event in mido.merge_tracks(mid.tracks):
            seconds += mido.tick2second(event.time, mid.ticks_per_beat, tempo)
            tick += event.time
            if event.type == "set_tempo":
                tempo = event.tempo
            if event.type == "note_off" or (event.type == "note_on" and not event.velocity):
                releases.add((Fraction(tick, mid.ticks_per_beat), event.note))
            if event.type == "note_on" and event.velocity:
                at = Fraction(tick, mid.ticks_per_beat)
                notes[(at, event.note)] += 1
                timeline[at] = seconds
        r.update(
            attacks=notes.total(),
            seconds=round(seconds, 3),
            missing=(expected - notes).total(),
            extra=(notes - expected).total(),
            midi=sha256(dest.read_bytes()).hexdigest(),
        )
        print(label, r["attacks"], "attacks", r["seconds"], "seconds", flush=True)
        assert notes == expected, (
            label,
            (expected - notes).most_common(5),
            (notes - expected).most_common(5),
        )
        if label == "unisons":
            assert shared == 5 and expected.total() == 14
            assert {(4, 60), (8, 62), (14, 64), (16, 65)} <= releases, releases
        if label == "tied-return":
            assert expected.total() == 25
            assert {at for at, key in releases if key == 62} == {6, 14, 22}
            assert {at for at, key in releases if key == 64} == {6, 12, 14, 20, 22}
            assert {at for at, key in releases if key == 69} == {4, 6, 12, 14, 22}
        numbers = [max(1, int(m.get("number"))) for m in ET.parse(path).findall("part/measure")]
        for i, bar in enumerate(visits):
            if len(visits) > 10 and not (
                i == 0 or (shared and numbers[bar] in (25, 33, 37, 60))
                or i == len(visits) - 1 or visits[i - 1] + 1 != bar or visits[i + 1] != bar + 1
            ):
                continue
            t = round(timeline[min(p for p in timeline if p >= offsets[i])] + 0.16, 1)
            page.locator("#seekSlider").fill(str(t))
            expect(page.locator(".follow-highlight")).to_have_attribute(
                "data-bar", str(numbers[bar]), timeout=3000
            )
            r["follow"].append([i, t, numbers[bar]])
            if (i and visits[i - 1] + 1 != bar) or (shared and numbers[bar] in (2, 25, 33, 37, 60)):
                page.locator(".follow-systems").screenshot(path=out / f"{label}-{i}.png")
    except Exception:
        page.screenshot(path=out / f"{label}-failure.png")
        raise
    finally:
        page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    try:
        check(*tied_return())
        check(*unisons())
        check(*sample(False))
        check(*sample(True))
        # Brahms Op. 116 No. 5 shares both a start-repeat and a second
        # ending at written measure 13. Each section has two distinct exits.
        for path in paths:
            if Path(path).stem == "brahms_op116_5":
                check(Path(path), [*range(13), *range(11), *range(13, 39), *range(13, 37), *range(39, 44)])
            elif Path(path).stem == "joplin-elite-syncopations":
                # The last return, 87 to 72 in the print, sustains both B-flats.
                check(Path(path), [
                    *range(20), *range(4, 19), *range(20, 37), *range(21, 36), *range(37, 70),
                    *range(54, 69), *range(70, 87), *range(71, 86), 87,
                ])
            else:
                check(Path(path), list(range(len(ET.parse(path).findall("part/measure")))))
        assert not report["errors"], report["errors"]
    finally:
        browser.close()
        (out / "voltas.json").write_text(json.dumps(report, indent=2) + "\n")
