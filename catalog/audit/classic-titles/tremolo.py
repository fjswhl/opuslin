"""Check the two Ravel passages against the MIDI actually downloaded from the player.

An importer can lose a pair at a staff change, confuse parallel voices, drop
a chord tone when the sizes differ, collapse the two chords, split simultaneous
tones, keep a hidden duplicate attack, or repeat a chord beyond the written end. Verify the exact attack groups
in score mode and the pitch inventory of both exports.
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path

import mido
from playwright.sync_api import expect, sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("origin")
cli.add_argument("out", type=Path)
args = cli.parse_args()
args.out.mkdir(exist_ok=True, parents=True)
sid = "pdmx_6323707"
album = next(a for a in json.load(open("catalog/works/albums.json"))
             if any(s[0] == sid for t in a["tracks"] for s in t["scores"]))
patterns = [
    (26, (79, 86), (87, 91), 8),
    (48, (80, 82, 85), (87, 90, 92, 94), 16),
]


def download(page, mode):
    menu = page.locator(".piece-options .key-export")
    expect(page.locator(".key-panel")).to_have_count(0)
    menu.press("Enter")
    action = page.get_by_role("button", name="下载 MIDI", exact=True)
    expect(action).to_be_visible(timeout=45000)
    with page.expect_download() as take:
        action.click()
    f = args.out / (mode + ".mid")
    take.value.save_as(f)
    expect(page.locator(".key-panel")).to_have_count(0)
    midi = mido.MidiFile(f)
    clock = 0
    groups = defaultdict(Counter)
    for note in mido.merge_tracks(midi.tracks):
        clock += note.time
        if note.type == "note_on" and note.velocity:
            groups[clock][note.note] += 1
    return groups, midi.ticks_per_beat


def check(groups, ppq):
    result = {}
    for bar, left, right, strokes in patterns:
        # Both measures contain 32 successive strokes. Other voices may sound concurrently.
        for first, notes in groups.items():
            if not Counter(left) <= notes:
                continue
            if all(any(Counter(right if i % 2 else left) <= groups.get(t, Counter())
                       for t in range(round(first + i * ppq / strokes)-1, round(first + i * ppq / strokes)+2))
                   for i in range(32)):
                result[bar] = dict(start=first/ppq, strokes=32, pitches=[left, right])
                break
        assert bar in result, (bar, result)
    assert result[26]["start"] < result[48]["start"]
    return result


with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome")
    p = b.new_page(locale="zh-CN", viewport=dict(width=1340, height=890))
    p.goto(args.origin + "/#albums/" + album["id"], wait_until="domcontentloaded")
    track = p.locator(".set-tracks li").filter(has=p.locator(f'a[href="#stand/score/{sid}"]'))
    track.locator(".set-play").click(timeout=45000)
    expect(p.locator("#sourceDownload")).to_have_attribute("download", "6323707.mxl", timeout=90000)
    p.wait_for_function("Number(document.querySelector('#seekSlider')?.value) > .2", timeout=90000)
    p.locator("#playBtn").click()
    take, _ = download(p, "performance")
    version = p.locator("#listeningVersion")
    version.press("Enter")
    p.locator("[role=option][data-value=score]").click()
    expect(version).to_have_attribute("data-value", "score")
    expect(version).to_be_focused()
    score, ppq = download(p, "written")
    b.close()
    beats = check(score, ppq)
    a, b = (sum(g.values(), Counter()) for g in (score, take))
    assert a == b and a.total() == 4317 - 8 + 161, (a.total(), b.total(), a-b, b-a)
    report = dict(id=sid, origin=args.origin, measures=beats, scoreAttacks=a.total(),
                  performedAttacks=b.total(), hiddenDuplicates=8, added=161)
    (args.out / "tremolos.json").write_text(json.dumps(report, indent=2) + "\n")
    print(report)
