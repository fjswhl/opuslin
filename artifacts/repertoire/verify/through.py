"""Play complete scores in Chrome at normal speed, without seeking. Compare the live notes to both MIDI exports."""

from collections import Counter
import csv
from hashlib import sha256
import json
from pathlib import Path
import argparse
from tempfile import TemporaryDirectory

import mido

from playwright.sync_api import expect, sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument(
    "--exports-only", action="store_true", help="Compare the two MIDI exports after starting playback."
)
cli.add_argument("scope", type=Path)
cli.add_argument("origin")
cli.add_argument("destination")
cli.add_argument("ids", nargs="*")
args = cli.parse_args()
origin, destination, only = args.origin, args.destination, args.ids
out = Path(destination)
out.mkdir(exist_ok=True, parents=True)
base = args.scope
rows = {r["score_id"]: r for r in csv.DictReader((base / "catalogue.tsv").open(), delimiter="\t")}
scores = {r["id"]: r for r in map(json.loads, (base / "checks.jsonl").open())}
targets = [sid for sid, row in rows.items() if row["edition"] != "retained"]
assert rows.keys() == scores.keys() and set(only) <= rows.keys()
# Observe the same connections as verify.py. Do not change the playback clock.
observe = """
const connect = AudioNode.prototype.connect, post = MessagePort.prototype.postMessage;
let meter, buf, start;
AudioNode.prototype.connect = function(...args) {
  if (args[0] === this.context.destination) {
    meter = this.context.createAnalyser();
    buf = new Float32Array(meter.fftSize);
    connect.call(this, meter);
  }
  return connect.apply(this, args);
};
window.pitches = [];
const marks = new Set(), sound = new Set();
const run = window.run = {attacks: 0, seconds: 0, elapsed: 0, firstBar: null, lastBar: null, peak: 0};
MessagePort.prototype.postMessage = function(...args) {
  if (args[0]?.type === 'noteOn') {
    if (!run.attacks) start = performance.now();
    run.attacks++;
    window.pitches.push(args[0].midi);
  }
  return post.apply(this, args);
};
setInterval(() => {
  if (!run.attacks || !meter) return;
  const t = Number(document.querySelector('#seekSlider')?.value);
  if (!(t > 0) || t < run.seconds) return;
  run.elapsed = (performance.now() - start) / 1000;
  run.seconds = t;
  const bar = Number(document.querySelector('.follow-highlight')?.dataset.bar);
  if (bar > 0) {
    if (!run.firstBar) run.firstBar = bar;
    if (run.lastBar && bar < run.lastBar) (run.returns ||= []).push([run.lastBar, bar]);
    run.lastBar = bar;
    marks.add(bar);
    run.distinctBars = marks.size;
  }
  meter.getFloatTimeDomainData(buf);
  let peak = 0;
  for (const x of buf) peak = Math.max(peak, Math.abs(x));
  if (peak > .0001) sound.add(Math.floor(t / 10));
  run.audibleWindows = sound.size;
  run.peak = Math.max(run.peak, peak);
}, 100);
"""


def exported_pitches(page):
    with TemporaryDirectory() as folder:
        path = Path(folder) / "take.mid"
        menu = page.locator(".piece-options .key-export")
        expect(menu).to_be_visible()
        # A just-closed Radix dialog can remain mounted during its exit transition.
        expect(page.locator(".key-panel")).to_have_count(0)
        expect(menu).to_have_attribute("aria-expanded", "false")
        menu.press("Enter")
        expect(menu).to_have_attribute("aria-expanded", "true")
        action = page.get_by_role("button", name="下载 MIDI", exact=True)
        expect(action).to_be_visible(timeout=60000)
        with page.expect_download() as download:
            action.click()
        download.value.save_as(path)
        expect(menu).to_have_attribute("aria-expanded", "false")
        expect(page.locator(".key-panel")).to_have_count(0)
        return Counter(msg.note for msg in mido.MidiFile(path) if msg.type == "note_on" and msg.velocity)


def play(browser, sid):
    row, score = rows[sid], scores[sid]
    page = browser.new_page(locale="zh-CN", viewport={"width": 1320, "height": 900})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(observe)
    page.goto(origin + "/#albums/" + row["album"], wait_until="domcontentloaded")
    track = page.locator(".set-tracks li").nth(int(row["track"]) - 1)
    if row["version"] != "1":
        picker = track.locator(".set-versions .choice-trigger")
        picker.press("Enter")
        page.locator(f'[role=option][data-value="{sid}"]').press("Enter")
        expect(picker).to_have_attribute("data-value", sid)
    track.locator(".set-play").click(timeout=60000)
    expect(page.locator("#sourceDownload")).to_have_attribute("download", score["file"], timeout=90000)
    page.wait_for_function("window.run.attacks > 0 && window.run.peak > .0001", timeout=90000)
    digest = page.locator("#sourceDownload").evaluate("""async a => {
        const data = await (await fetch(a.href)).arrayBuffer();
        const hash = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('');
    }""")
    assert digest == score["sha256"] == row["sha256"], sid
    duration = float(page.locator("#seekSlider").get_attribute("max"))
    print(sid, "playing", round(duration, 1), flush=True)
    if args.exports_only:
        page.locator("#playBtn").click()
    expect(page.locator("#playBtn")).to_have_attribute(
        "title", "播放 (Space)", timeout=int((duration + 60) * 1000)
    )
    run = page.evaluate("window.run")
    sounding = Counter(page.evaluate("window.pitches"))
    version = page.locator("#listeningVersion")
    expect(version).to_have_attribute("data-value", "virtuosonet")
    take = exported_pitches(page)
    if not args.exports_only:
        assert sounding == take, (sid, take - sounding, sounding - take)
    else:
        assert sounding and sounding <= take, sid
    data = dict(
        id=sid,
        origin=origin,
        browser=browser.version,
        sha256=digest,
        duration=duration,
        expectedAttacks=take.total(),
        pitchCountsSha256=sha256(bytes(sorted(take.elements()))).hexdigest(),
        **run,
        errors=errors,
    )
    version.press("Enter")
    page.locator("[role=option][data-value=score]").click()
    expect(version).to_have_attribute("data-value", "score")
    # Let the version picker finish returning keyboard focus before opening
    # the export dialog. A late focus return would dismiss that dialog.
    expect(page.locator("[role=listbox]")).to_have_count(0)
    expect(version).to_be_focused()
    nominal = exported_pitches(page)
    data["scoreAttacks"] = nominal.total()
    data["scorePitchCountsSha256"] = sha256(bytes(sorted(nominal.elements()))).hexdigest()
    assert nominal.total() == score["notes"] + score["ornamentCheck"]["extraAttacks"], (
        sid,
        nominal.total(),
        score,
    )
    if take != nominal:
        # Trill lengths depend on the duration of their host in the take.
        assert score["ornaments"] and score["ornamentCheck"]["extraAttacks"] > 0, sid
        data["pitchDeltas"] = {
            k: take[k] - nominal[k] for k in sorted(take.keys() | nominal.keys()) if take[k] != nominal[k]
        }
    page.close()
    if args.exports_only:
        assert not errors, errors
        data = {key: value for key, value in data.items() if key not in run}
    (out / (sid + ".json")).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    if args.exports_only:
        return
    print(sid, run, flush=True)
    assert not errors and run["attacks"] == data["expectedAttacks"], data
    assert duration - 1 < run["seconds"] <= duration + 1 and abs(run["elapsed"] - duration) < 5, data
    assert run["audibleWindows"] >= int(duration / 10) and run["distinctBars"] >= 4, data


with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel="chrome")
    for sid in only or (rows if args.exports_only else targets):
        play(chrome, sid)
    chrome.close()
