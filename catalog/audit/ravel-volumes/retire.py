"""Open Sonatine on a production build. Retire the export chunk after playback starts."""
from pathlib import Path
import argparse
import csv
import json
import hashlib

import mido
from playwright.sync_api import expect, sync_playwright

args = argparse.ArgumentParser(description=__doc__)
args.add_argument("origin")
args.add_argument("result", type=Path)
args.add_argument("--baseline", action="store_true")
options = args.parse_args()
origin = options.origin.rstrip("/")
out = options.result
scope = Path(__file__).parent
row = next(x for x in csv.DictReader((scope / "catalogue.tsv").open(), delimiter="\t") if x["page"] == "4841")
out.parent.mkdir(exist_ok=True, parents=True)
retired = False
requests, errors = [], []


def chunk(route):
    requests.append(dict(asset=route.request.url.rsplit("/", 1)[1], retired=retired))
    if retired:
        route.fulfill(status=404, content_type="text/plain", body="Not Found")
    else:
        route.continue_()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    # Route the old build's requests directly, without a service worker cache.
    page = browser.new_page(locale="zh-CN", viewport={"width": 1320, "height": 900}, service_workers="block")
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/assets/ScoreExport-*.js", chunk)
    page.goto(origin + "/#albums/" + row["album"], wait_until="domcontentloaded")
    page.locator(".set-tracks li").nth(int(row["track"]) - 1).locator(".set-play").click(timeout=60000)
    expect(page.locator("#sourceDownload")).to_have_attribute("download", "5111461.mxl", timeout=90000)
    page.wait_for_function('Number(document.querySelector("#seekSlider")?.value) > 3', timeout=90000)
    assert not any(req["retired"] for req in requests)
    retired = True
    button = page.locator(".piece-options .key-export")
    export = page.get_by_role("button", name="下载 MIDI", exact=True)
    result = dict(origin=origin, browser=browser.version, score=row["score_id"], requests=requests)
    if options.baseline:
        with page.expect_response(lambda r: "/ScoreExport-" in r.url and r.status == 404, timeout=7000):
            button.press("Enter")
        assert requests and requests[-1]["retired"]
        expect(export).to_have_count(0)
        result.update(available=False)
    else:
        button.press("Enter")
        expect(export).to_be_visible(timeout=15000)
        with page.expect_download() as download:
            export.click()
        midi = download.value.path()
        pitches = sorted(m.note for m in mido.MidiFile(midi) if m.type == "note_on" and m.velocity)
        assert len(pitches) == 5645 and not errors
        assert len(requests) == 1 and not requests[0]["retired"]
        result.update(available=True, count=len(pitches), pitchCountsSha256=hashlib.sha256(bytes(pitches)).hexdigest())
    browser.close()
    out.write_text(json.dumps(result, indent=2) + "\n")
    print(result)
