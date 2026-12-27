"""Verify discovery, source albums, complete queues and keyboard navigation in Chrome."""

from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import csv
import gzip
import json
import re
import sys

from playwright.sync_api import expect, sync_playwright


scope, origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
rows = defaultdict(list)
for row in csv.DictReader((Path(scope) / "catalogue.tsv").open(), delimiter="\t"):
    rows[row["page"]].append(row)
albums = {a["id"]: a for a in json.load(open("catalog/works/albums.json"))}
works = {
    str(w["id"]): w for w in json.load(gzip.open("catalog/works/index.json.gz"))
    if str(w["id"]) in rows
}
assert works.keys() == rows.keys()
report = dict(origin=origin, pages={}, indexes={}, errors=[])
indexes = {}


def remember_index(response):
    for path, pattern in [
        ("albums.json", r"/assets/albums-[^/]+\.json$"),
        ("index.json.gz", r"/assets/index\.json-[^/]+\.gz$"),
    ]:
        if re.search(pattern, response.url) and response.ok:
            indexes[path] = response.url


def snap(page, name):
    page.evaluate("document.fonts.ready")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), name
    page.screenshot(path=out / (name + ".png"), animations="disabled")


def search(page, section, term, selector):
    page.locator(".record-search input").fill(term)
    grid = page.locator(".set-grid" if section == "albums" else ".work-rows")
    # A cold start downloads and decodes the complete work index.
    expect(grid).to_have_attribute("data-query", term, timeout=60000)
    expect(grid.locator(selector)).to_be_visible()


def browse(page):
    for section in ("albums", "works"):
        page.goto(origin + "/#" + section, wait_until="domcontentloaded")
        for pid, items in rows.items():
            album = albums[items[0]["album"]]
            w = works[pid]
            term = w["zh"] + " " + (album["name"] if section == "albums" else w["cn"])
            selector = "#set-" + album["id"] if section == "albums" else f'.work-row[href="#works/{pid}"]'
            search(page, section, term, selector)
            report["pages"].setdefault(pid, {})[section] = term
        page.locator(".record-search input").fill("")
    for pid, items in rows.items():
        album = albums[items[0]["album"]]
        w = works[pid]
        page.goto(origin + "/#works/" + pid, wait_until="domcontentloaded")
        variants = [r["score_id"] for r in items]
        linked = not w["links"]
        if linked:
            assert [s[0] for s in w["scores"]] == variants
        else:
            assert [sid for pos in w["links"] for sid in pos] == variants
        # A hash change can leave the previous work visible while the index
        # resolves. Wait for this work before looking at its type of view.
        shared = f'.page-works .set-detail a[href="#stand/score/{variants[0]}"]'
        related = f'.work-albums a[href="#albums/{album["id"]}"]'
        page.locator(f"{shared}, {related}").first.wait_for(state="attached")
        if page.locator(".page-works .set-detail").count():
            missing = [i for i, ids in enumerate(w["links"], 1) if not ids]
            assert all(r.get("gaps", "-") == (",".join(map(str, missing)) or "-") for r in items)
            tracks = page.locator(".set-tracks li")
            expect(tracks).to_have_count(len(album["tracks"]))
            expect(page.locator(".set-gap")).to_have_count(len(missing))
            for row in items:
                if row["version"] == "1":
                    track = tracks.nth(int(row["track"]) - 1)
                    expect(track.locator('a[href="#stand/score/' + row["score_id"] + '"]')).to_have_count(1)
                    expect(track.locator(".set-play")).to_be_enabled()
            report["pages"][pid].update(positions=len(album["tracks"]) - len(missing),
                                        playable=len(items), sharedView=True)
            if missing:
                report["pages"][pid]["missing"] = missing
        else:
            expect(page.locator('.work-albums a[href="#albums/' + album["id"] + '"]').first).to_be_visible()
            if len(w["parts"]) > 32:
                page.get_by_role("button", name="展开全部分曲").press("Enter")
            expect(page.locator(".work-play")).to_have_count(len(items))
            positions = len(variants) if linked else len(w["parts"])
            # A continuous score can have several labelled tempo sections.
            # Keep those headings separate from the playable editions.
            headings = len(w["parts"]) if linked else 0
            expect(page.locator(".movement")).to_have_count(positions + headings)
            if headings:
                for i, title in enumerate(w["parts"]):
                    heading = page.locator(".movement").nth(i)
                    expected = w["partNames"][i] if i < len(w["partNames"]) else title
                    expect(heading).to_contain_text(expected)
                    expect(heading.locator(".work-play")).to_have_count(0)
                report["pages"][pid]["headings"] = w["parts"]
            missing = [i for i, ids in enumerate(w["links"], 1) if not ids]
            assert all(r.get("gaps", "-") == (",".join(map(str, missing)) or "-") for r in items)
            badge = "linked" if linked else "partial" if missing else "complete"
            expect(page.locator(".work-feature .work-badge." + badge)).to_be_visible()
            expect(page.locator(".movement .missing")).to_have_count(len(missing))
            for pos in missing:
                expect(page.locator(".movement").nth(pos - 1).locator(".missing")).to_be_visible()
            expect(page.get_by_role("heading", name="相关谱本")).to_have_count(int(linked and not w.get("whole")))
            report["pages"][pid].update(positions=positions - len(missing), playable=len(items))
            if missing:
                report["pages"][pid]["missing"] = missing
            if positions != len(items):
                expect(page.locator(".edition")).to_have_count(sum(len(x) for x in w["links"] if len(x) > 1))
        snap(page, "work-" + pid)
        page.goto(origin + "/#albums/" + album["id"], wait_until="domcontentloaded")
        gaps = [i for i, track in enumerate(album["tracks"], 1) if not track["scores"]]
        expect(page.locator(".set-play")).to_have_count(len(album["tracks"]) - len(gaps))
        expect(page.locator(".set-pos")).to_have_text([f"{i+1:02}" for i in range(len(album["tracks"]))])
        expect(page.locator(".set-gap")).to_have_count(len(gaps))
        if gaps:
            expect(page.locator(".set-gap .set-pos")).to_have_text([f"{i:02}" for i in gaps])
        for row in items:
            if row["version"] == "1":
                continue
            track = page.locator(".set-tracks li").nth(int(row["track"]) - 1)
            select = track.locator(".set-versions .choice-trigger")
            select.tap()
            page.locator('[role=option][data-value="' + row["score_id"] + '"]').tap()
            expect(select).to_have_attribute("data-value", row["score_id"])
            expect(track.locator(".set-controls a").first).to_have_attribute("href", re.compile(row["score_id"]))
            snap(page, "chosen-" + row["score_id"])
        print(pid, len(w["links"]), len(items), flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(locale="zh-CN", viewport=dict(width=390, height=844), has_touch=True)
    page.set_default_timeout(35000)
    page.on("pageerror", lambda exc: report["errors"].append(str(exc)[:240]))
    page.on("response", remember_index)
    try:
        browse(page)
        assert len(indexes) == 2 and not report["errors"]
        for name, url in indexes.items():
            response = page.request.get(url)
            assert response.ok
            data = response.body()
            local = (Path("catalog/works") / name).read_bytes()
            if name.endswith(".gz"):
                if data.startswith(b"\x1f\x8b"):
                    data = gzip.decompress(data)
                local = gzip.decompress(local)
            assert data == local, name
            report["indexes"][name] = sha256(data).hexdigest()
        (out / "views.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    except Exception:
        page.screenshot(path=out / "issue.png")
        raise
    finally:
        browser.close()
