"""Verify public scores, positions, playback and continuous play using real Pianora pages."""
import hashlib
import json
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright


origin, folder = sys.argv[1:]
origin = origin.rstrip("/")
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
data = Path("catalog")
albums = {
    a["id"]: a for a in json.loads((data / "works/albums.json").read_text())
    if a["composer"] == "Debussy"
}
tracks = {
    s[0]: (slug, i, t.get("page"))
    for slug, a in albums.items() for i, t in enumerate(a["tracks"]) for s in t["scores"]
}
new = {r["id"]: r for r in json.loads((data / "collections/debussy-solo.json").read_text())["scores"]}
editions = {r["id"]: r for p in (data / "collections").glob("*.json")
            for r in json.loads(p.read_text())["scores"] if r["composer"] == "Debussy"}
books = ["debussy-preludes-1", "debussy-preludes-2"]
others = ["pdmx_29514", "pdmx_29546", "pdmx_29517", "pdmx_5715607", "pdmx_5835723", "pdmx_6168143"]
test_ids = list(dict.fromkeys([*new, *others, *(
    t["scores"][0][0] for slug in books for t in albums[slug]["tracks"]
)]))
report = dict(origin=origin, files={}, searches={}, playback=[], sequence={}, errors=[])


def clean(title):
    return "".join(title.split())


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    page = browser.new_page(viewport=dict(width=1320, height=900), has_touch=True, locale="zh-CN")
    page.set_default_timeout(30000)
    page.on("pageerror", lambda exc: report["errors"].append(str(exc)[:200]))
    page.add_init_script("""window.attacks=0; const post=MessagePort.prototype.postMessage;
        MessagePort.prototype.postMessage=function(...args) {
          if (args[0]?.type==='noteOn') window.attacks++;
          return post.apply(this,args);
        }""")
    heading = page.locator(".piece-name h1")
    slider = page.locator("#seekSlider")

    def snap(name):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=out / (name + ".png"), animations="disabled")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), name

    def playing(sid):
        expect(page.locator(".follow-system").first).to_be_visible(timeout=100000)
        page.wait_for_function(
            "window.attacks>0 && Number(document.querySelector('#seekSlider')?.value)>.35",
            timeout=60000,
        )
        title = heading.inner_text()
        r = metadata[sid]
        assert clean(title) in {clean(r[k]) for k in ("name", "nameEn", "title", "displayName", "displayNameEn")
                                if r.get(k)}, (sid, title)
        return dict(id=sid, title=title, duration=float(slider.get_attribute("max")),
                    attacks=page.evaluate("window.attacks"))

    def album(sid):
        slug, index, pid = tracks[sid]
        page.goto(f"{origin}/#albums/{slug}", wait_until="domcontentloaded")
        listing = page.locator(".set-tracks li")
        expect(listing).to_have_count(len(albums[slug]["tracks"]))
        expect(page.locator(f'.set-actions a[href="#works/{pid}"]')
               .or_(listing.nth(index).locator(f'a[href="#works/{pid}"]')).first).to_be_visible()
        for idx, track in enumerate(albums[slug]["tracks"]):
            expect(listing.nth(idx).locator(".set-play")).to_have_count(int(bool(track["scores"])))
        page.evaluate("window.attacks=0")
        return listing.nth(index).locator(".set-play")

    try:
        metadata = {}
        for sid in test_ids:
            response = page.request.get(origin + "/api/catalog/scores/" + sid)
            assert response.ok, (sid, response.status)
            row = metadata[sid] = response.json()
            edition = editions[sid]
            assert row["id"] == sid and row["file"] == edition["file"]
            if sid in new:
                assert all(row[k] == edition[k] for k in ("name", "collection", "license", "sha256"))
            asset = page.request.get(origin + row["url"])
            digest = hashlib.sha256(asset.body()).hexdigest()
            assert asset.ok and digest == edition["sha256"] and digest in row["url"], sid
            report["files"][sid] = digest
        assert len(set(report["files"].values())) == len(test_ids)
        page.goto(origin + "/#works", wait_until="domcontentloaded")
        for pid, term in [(2394, "德彪西 CD 125"), (2396, "德彪西 CD 131"),
                          (7052, "德彪西 竞赛小品"), (424981, "德彪西 悲歌")]:
            page.locator(".record-search input").fill(term)
            expect(page.locator(".work-rows")).to_have_attribute("data-query", term)
            expect(page.locator(f'.work-row[href="#works/{pid}"]')).to_be_visible()
            report["searches"][term] = pid

        for sid in [*new, *others]:
            mobile = sid in {"debussy_l138", "debussy_l123_08"}
            page.set_viewport_size(dict(width=390, height=844) if mobile else dict(width=1320, height=900))
            button = album(sid)
            if mobile:
                button.tap()
            else:
                button.press("Enter")
            record = playing(sid)
            report["playback"].append(record)
            target = round(record["duration"] * .78, 1)
            page.evaluate("window.attacks=0")
            slider.fill(str(target))
            page.wait_for_function("""target => window.attacks>0 &&
                Number(document.querySelector('#seekSlider')?.value)>target &&
                Number(document.querySelector('.follow-highlight')?.dataset.bar)>1""", arg=target)
            record.update(seek=slider.input_value(), bar=page.locator(".follow-highlight").get_attribute("data-bar"),
                          afterSeek=page.evaluate("window.attacks"))
            print("Playing", sid, record["bar"], flush=True)
            if sid in new:
                snap(sid)
            slider.fill(str(round(record["duration"] - 1, 1)))
            expect(page.locator("#playBtn")).to_have_attribute("title", "播放 (Space)", timeout=20000)
            record["ended"] = True

        page.set_viewport_size(dict(width=1320, height=900))
        for slug in books:
            songs = [track["scores"][0][0] for track in albums[slug]["tracks"]]
            assert len(songs) == len(set(songs)) == 12
            album(songs[0])
            snap(slug)
            page.get_by_role("button", name="顺序播放").press("Enter")
            sequence = report["sequence"][slug] = []
            for i, sid in enumerate(songs, 1):
                row = playing(sid)
                sequence.append(row)
                print(slug, i, sid, flush=True)
                slider.fill(str(round(row["duration"] - 1, 1)))
                if i < len(songs):
                    page.wait_for_function("s => document.querySelector('.piece-name h1')?.innerText !== s",
                                           arg=row["title"], timeout=90000)
                    page.evaluate("window.attacks=0")
            expect(page.locator("#playBtn")).to_have_attribute("title", "播放 (Space)")
        assert not report["errors"], report["errors"]
        report["passed"] = True
    except Exception:
        page.screenshot(path=out / "failure.png")
        raise
    finally:
        (out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        browser.close()
