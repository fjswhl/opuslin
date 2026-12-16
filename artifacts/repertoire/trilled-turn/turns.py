"""Import H. 286 in Chrome. Export the score MIDI and inspect both passes of each trilled turn."""
from hashlib import sha256
import json
from pathlib import Path
import sys

import mido
from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
from control_actions import choose_option, midi_download

origin, root, target = sys.argv[1:]
out = Path(target)
out.mkdir(exist_ok=True, parents=True)
report = dict(origin=origin, errors=[], movements=[], complete=True)
# Measure, unfolded quarter offset, principal note, upper and lower neighbour.
passages = [
    [(52, 107.5, 76, 78, 74), (52, 179.5, 76, 78, 74), (83, 219, 68, 69, 66)],
    [(18, 33.5, 65, 67, 64), (19, 35.5, 64, 65, 62)],
    [(12, 34.5, 76, 78, 74), (12, 109.5, 76, 78, 74), (41, 196.5, 73, 74, 71), (41, 283.5, 73, 74, 71)],
]
# Ordinary inverted mordents in the same files must still have three attacks.
controls = [[(13.5, 81, 83, 79)], [(1.5, 68, 69, 65)], []]


def inspect(browser, i):
    source = Path(root) / f"cpe-bach-sonata-h286-{i}.musicxml"
    page = browser.new_page(locale="zh-CN", viewport={"width": 1344, "height": 910})
    page.on("pageerror", lambda err: report["errors"].append(str(err)))
    page.set_default_timeout(60000)
    page.goto(origin.rstrip("/") + "/#editor", wait_until="domcontentloaded")
    page.locator("#fileInput").set_input_files(source)
    page.locator('#presetSelect[data-value="imported"]').wait_for(state="attached")
    page.locator("#renderBtn:enabled").wait_for(state="attached")
    version = page.locator("#listeningVersion")
    if version.get_attribute("data-value") != "score":
        choose_option(version, "score")
    expect(page.locator(".follow-systems")).to_be_visible(timeout=30000)
    with page.expect_download() as download:
        midi_download(page).click()
    path = out / f"movement-{i}.mid"
    download.value.save_as(path)
    page.close()
    midi = mido.MidiFile(path)
    events = []
    tick = 0
    for msg in mido.merge_tracks(midi.tracks):
        tick += msg.time
        if msg.type == "note_on" and msg.velocity:
            events.append((tick / midi.ticks_per_beat, msg.note))
    data = dict(file=source.name, sha256=sha256(source.read_bytes()).hexdigest(), attacks=len(events), passages=[])
    for bar, pos, p, up, low in passages[i-1] + [(None, *r) for r in controls[i-1]]:
        expected = [p, up, p, low, p] if bar else [p, up, p]
        duration = 1 if i == 3 or pos in (219, 13.5) else .5
        notes = [(t, n) for t, n in events if pos <= t < pos + duration and low <= n <= up]
        actual = [n for t, n in notes]
        ok = actual == expected and len(set(t for t, n in notes)) == len(notes)
        data["passages"].append(dict(bar=bar, beat=pos, expected=expected, actual=actual, ok=ok))
        report["complete"] &= ok
    report["movements"].append(data)
    print(i, len(events), [r["actual"] for r in data["passages"]], flush=True)


with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel="chrome")
    try:
        report["browser"] = chrome.version
        for index in (1, 2, 3):
            inspect(chrome, index)
    finally:
        chrome.close()
(out / "turns.json").write_text(json.dumps(report, indent=2) + "\n")
assert not report["errors"], report["errors"]
assert report["complete"], [p for m in report["movements"] for p in m["passages"] if not p["ok"]]
