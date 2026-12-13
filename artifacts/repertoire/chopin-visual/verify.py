"""Exercise the public album paths, trusted files, playback, seeks and transitions in Chrome."""

import hashlib
import json
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

origin, folder, first = sys.argv[1:]
origin = origin.rstrip("/")
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
scores = json.loads(Path("catalog/collections/chopin-solo.json").read_text())["scores"]
scores = scores[int(first):]
albums = json.loads(Path("catalog/works/albums.json").read_text())
tracks = {
    sid: (a["id"], i, len(a["tracks"]), t["page"])
    for a in albums
    if a["composer"] == "Chopin"
    for i, t in enumerate(a["tracks"])
    for sid, *_ in t["scores"]
    if "page" in t
}
report = dict(origin=origin, files={}, searches={}, playback=[], errors=[])

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    page = browser.new_page(viewport=dict(width=1320, height=900), has_touch=True)
    page.set_default_timeout(30000)
    page.on("pageerror", lambda exc: report["errors"].append(str(exc)[:200]))
    page.add_init_script("""window.attacks=0; const send=MessagePort.prototype.postMessage;
        MessagePort.prototype.postMessage=function(...args) {
          if (args[0]?.type==='noteOn') window.attacks++;
          return send.apply(this,args);
        }""")
    slider = page.locator("#seekSlider")
    heading = page.locator(".piece-name h1")

    def snap(name):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=out / (name + ".png"), animations="disabled")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (
            name
        )

    def playing():
        expect(page.locator(".follow-system").first).to_be_visible(timeout=100000)
        page.wait_for_function(
            "window.attacks > 0 && Number(document.querySelector('#seekSlider')?.value) > .35",
            timeout=60000,
        )

    def album(sid):
        slug, index, count, pid = tracks[sid]
        page.goto(f"{origin}/#albums/{slug}", wait_until="domcontentloaded")
        listing = page.locator(".set-tracks li")
        expect(listing).to_have_count(count)
        expect(
            page.locator(f'.set-actions a[href="#works/{pid}"]')
            .or_(listing.nth(index).locator(f'a[href="#works/{pid}"]'))
            .first
        ).to_be_visible()
        page.evaluate("window.attacks=0")
        return listing.nth(index).locator(".set-play")

    try:
        for score in scores:
            sid = score["id"]
            response = page.request.get(origin + "/api/catalog/scores/" + sid)
            assert response.ok, (sid, response.status)
            data = response.json()
            assert all(
                data[key] == score[key]
                for key in ("id", "name", "file", "collection", "license", "sha256")
            )
            asset = page.request.get(origin + data["url"])
            assert (
                asset.ok and hashlib.sha256(asset.body()).hexdigest() == score["sha256"]
            )
            report["files"][sid] = score["sha256"]

        page.goto(origin + "/#works", wait_until="domcontentloaded")
        for work in scores:
            pid=tracks[work["id"]][3]
            term="肖邦 "+work["name"].split(" · ")[0].split("（")[0]
            if pid == 2332:
                term = "肖邦 Op.71"
            if term in report["searches"]:
                assert report["searches"][term] == pid
                continue
            page.locator(".record-search input").fill(term)
            expect(page.locator(".work-rows")).to_have_attribute("data-query", term)
            expect(page.locator(f'.work-row[href="#works/{pid}"]')).to_be_visible()
            report["searches"][term] = pid
        for score in scores:
            sid = score["id"]
            mobile = sid == scores[-1]["id"]
            page.set_viewport_size(
                dict(width=390, height=844) if mobile else dict(width=1320, height=900)
            )
            button = album(sid)
            print("Opening", sid, flush=True)
            if sid == scores[0]["id"]:
                snap(sid + "-album")
            if mobile:
                button.tap()
            else:
                button.press("Enter")
            playing()
            expect(heading).to_have_text(score["name"])
            duration = float(slider.get_attribute("max"))
            record = dict(
                id=sid,
                title=heading.inner_text(),
                duration=duration,
                attacks=page.evaluate("window.attacks"),
            )
            report["playback"].append(record)
            target = round(duration * (0.84 if duration > 30 else 0.63), 1)
            page.evaluate("window.attacks=0")
            slider.fill(str(target))
            page.wait_for_function(
                """target => window.attacks > 0 &&
                Number(document.querySelector('#seekSlider')?.value) > target &&
                Number(document.querySelector('.follow-highlight')?.dataset.bar) > 1""",
                arg=target,
            )
            record.update(
                seek=slider.input_value(),
                bar=page.locator(".follow-highlight").get_attribute("data-bar"),
                afterSeek=page.evaluate("window.attacks"),
            )
            print(record, flush=True)
            snap(sid)
            slider.fill(str(round(duration - 1, 1)))
            expect(page.locator("#playBtn")).to_have_attribute(
                "title", "播放 (Space)", timeout=20000
            )
            record["ended"] = True
        page.set_viewport_size(dict(width=1320, height=900))
        if "chopin_op71_2" in report["files"]:
            album("chopin_op71_2")
            snap("op71-sequence")
            page.get_by_role("button", name="顺序播放").press("Enter")
            report["sequence"] = []
            for i in range(3):
                playing()
                title = heading.inner_text()
                assert title not in report["sequence"], title
                report["sequence"].append(title)
                slider.fill(str(round(float(slider.get_attribute("max")) - 1, 1)))
                if i < 2:
                    page.wait_for_function(
                        "s => document.querySelector('.piece-name h1')?.innerText !== s",
                        arg=title,
                        timeout=90000,
                    )
                    page.evaluate("window.attacks=0")
            expect(page.locator("#playBtn")).to_have_attribute("title", "播放 (Space)")
            assert report["sequence"] == [f"波洛奈兹 · Op. 71 No. {i}" for i in (1, 2, 3)]
            page.get_by_role("link", name="演奏室", exact=True).click()
            page.get_by_role("button", name="音色与导出", exact=True).click()
            current = page.locator("[data-current-chord]")
            mark = page.locator(".follow-system .harmony-labels .current")
            report["harmony"] = []
            page.locator("#playBtn").click()
            for seconds in (30, 106, 198):
                slider.fill(str(seconds))
                page.wait_for_function(
                    """seconds => {
                  const t=Number(document.querySelector('#seekSlider')?.value);
                  const chord=document.querySelector('[data-current-chord]')?.textContent;
                  return t>seconds+.2 && chord && document.querySelector('.follow-system .harmony-labels .current')?.textContent.startsWith(chord);
                }""",
                    arg=seconds,
                )
                report["harmony"].append(
                    [slider.input_value(), current.inner_text(), mark.text_content()]
                )
            assert len({entry[1] for entry in report["harmony"]}) > 1
            snap("harmony")
        assert not report["errors"], report["errors"]
        report["passed"] = True
    except Exception:
        page.screenshot(path=out / "failure.png")
        raise
    finally:
        (out / "report.json").write_text(
            json.dumps(report, indent=2, ensure_ascii=False) + "\n"
        )
        browser.close()
