"""Exercise score, inferred and manually adjusted pedalling in a real Chrome player.
uv run --with playwright --with mido python scripts/verify-virtuoso-pedals.py http://127.0.0.1:4173 artifacts/pedals
"""
import json
import os
import sys
from pathlib import Path

import mido
from playwright.sync_api import expect, sync_playwright
from control_actions import choose_option

url, directory = sys.argv[1:]
root = Path(__file__).resolve().parents[1]
out = Path(directory)
out.mkdir(parents=True, exist_ok=True)
report = {"origin": url, "exports": {}, "errors": []}


def download(label, studio=False):
    if studio:
        page.get_by_role("button", name="音色与导出", exact=True).click()
    btn = page.locator("#dlMidiBtn") if studio else page.get_by_role("button", name="下载 MIDI", exact=True)
    with page.expect_download() as file:
        btn.click()
    path = out / (label + ".mid")
    file.value.save_as(path)
    notes, events, soft, spans = [], [], [], []
    start = None
    ticks, time, tempo = 0, 0, 500000
    # Additional controller events can change floating point summation of
    # delta seconds. Compare the actual encoded MIDI clock for every key.
    midi = mido.MidiFile(path)
    for msg in mido.merge_tracks(midi.tracks):
        ticks += msg.time
        time += mido.tick2second(msg.time, midi.ticks_per_beat, tempo)
        if msg.type == "set_tempo":
            tempo = msg.tempo
        if msg.type in ("note_on", "note_off"):
            notes.append((ticks, msg.type, msg.channel, msg.note, msg.velocity))
        if msg.type == "control_change" and msg.control == 67:
            soft.append((ticks, msg.value))
        if msg.type != "control_change" or msg.control != 64:
            continue
        events.append((time, msg.value))
        if msg.value >= 64 and start is None:
            start = time
        if msg.value < 64 and start is not None:
            spans.append(time - start)
            start = None
    stats = dict(notes=len(notes)//2, changes=len(events), releases=len(spans),
                 longest=round(max(spans, default=0), 3), downSeconds=round(sum(spans), 3))
    report["exports"][label] = stats
    print(label, stats, flush=True)
    assert start is None, label
    return notes, events, soft


def open_piece(path):
    page.goto(url.rstrip("/") + "/#editor", wait_until="domcontentloaded")
    page.locator("#fileInput").set_input_files(path)
    kind = "custom" if path.suffix == ".ly" else "imported"
    page.locator(f'#presetSelect[data-value="{kind}"]').wait_for(state="attached")
    expect(page.locator("#listeningVersion")).to_have_attribute("data-value", "virtuosonet", timeout=120000)
    page.locator(".follow-system").first.wait_for()
    expect(page.locator("#playBtn")).to_be_enabled(timeout=60000)


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    page = browser.new_page(viewport={"width": 1440, "height": 940}, locale="zh-CN")
    page.set_default_timeout(120000)
    page.on("pageerror", lambda error: report["errors"].append(str(error)))
    try:
        open_piece(root / "catalog/works/editions/chopin_op9_1.ly")
        notes, original, soft = download("op9-1")
        assert len(notes) == 3452 and len(original) == 276
        choose_option(page.locator("#listeningVersion"), "score")
        _, score, _ = download("written")
        assert [v for _, v in score] == [v for _, v in original]
        assert abs(original[0][0] - score[0][0]) > .05
        # Check the same 13 written changes on the performed clock after calibration.
        releases = [t for t,v in original if v==0]
        assert len(releases)==138 and all(b>a for a,b in zip(releases,releases[1:]))
        written_releases = [t for t,v in score if v==0]
        passage = [i for i,t in enumerate(written_releases) if 230 <= t < 250]
        assert len(passage) == 13
        for i in passage:
            gap = releases[i] - releases[i-1]
            written_gap = written_releases[i] - written_releases[i-1]
            assert .5 < gap/written_gap < 1.6, (i, gap, written_gap)
        choose_option(page.locator("#listeningVersion"), "virtuosonet")
        page.locator(".piece-options a[href='#studio']").click()
        page.locator("#seekSlider").fill(str(releases[passage[0]] - .5))
        page.locator("#playBtn").click()
        for value in [-40, -100, 60, 0]:
            page.get_by_role("button", name="调整演绎", exact=True).click()
            control = page.locator("#vn-studio-pedal")
            control.fill(str(value))
            expect(control).to_have_value(str(value))
            if value == -40:
                expect(page.locator(".player")).to_have_attribute("data-playing", "true")
                page.locator(".vn-style").screenshot(path=out / "live-control.png")
                page.locator("#playBtn").click()
            played, cc, cc67 = download("depth" + str(value), True)
            assert notes == played and soft == cc67
            if value == -100:
                assert all(v == 0 for _, v in cc)
            elif value == -40:
                assert any(0 < v < 127 for _, v in cc)
            elif value == 60:
                assert cc != original and sum(v == 0 for _, v in cc) == 138
            else:
                assert original == cc
        open_piece(root / "catalog/works/editions/chopin_op9_2.ly")
        _, inferred, _ = download("op9-2")
        assert 10 < len(inferred) < 1200 and any(0 < v < 127 for _, v in inferred)
        assert report["exports"]["op9-2"]["longest"] < 5
        fixture = out / "pedals.musicxml"
        fixture.write_text('<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano'
            '</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes>'
            '<divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>'
            + ''.join(f'<direction><direction-type><pedal type="{mark}"/></direction-type>{sound}</direction>'
                      f'<note><pitch><step>{pitch}</step><octave>4</octave></pitch><duration>1</duration>'
                      '<type>quarter</type></note>' for mark, pitch, sound in
                      [('start', 'C', '<sound damper-pedal="yes"/>'), ('change', 'E', ''),
                       ('continue', 'G', '<sound damper-pedal="50"/>'), ('stop', 'F', '')])
            + '</measure></part></score-partwise>')
        open_piece(fixture)
        _, xml, _ = download("musicxml")
        assert [v for _, v in xml] == [127, 0, 127, 64, 0], xml
        assert not report["errors"], report
    finally:
        (out / "report.json").write_text(json.dumps(report, indent=2) + "\n")
        browser.close()
