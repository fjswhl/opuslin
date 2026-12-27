"""Check written measure counts, switching sources and the held ending of Canope."""
from pathlib import Path
import json
import sys

from playwright.sync_api import expect, sync_playwright


origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
albums = json.loads(Path("catalog/works/albums.json").read_text())
scores = json.loads(Path("catalog/collections/debussy-solo.json").read_text())["scores"]
expected = {s["id"]: s["bars"] for s in scores}
tracks = {
    s[0]: (a["id"], i)
    for a in albums if a["composer"] == "Debussy"
    for i, t in enumerate(a["tracks"]) for s in t["scores"]
}
canope = "debussy_l123_10"
report = dict(origin=origin, opened=[], harmony=[], errors=[])
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(locale="zh-CN", viewport=dict(width=1320, height=920))
    page.set_default_timeout(60000)
    page.on("pageerror", lambda e: report["errors"].append(str(e)[:160]))
    slider = page.locator("#seekSlider")
    try:
        for sid in [canope, "debussy_l123_08", canope, "clair_de_lune", "debussy_l117_07", "debussy_l138"]:
            slug, idx = tracks[sid]
            page.goto(origin + "/#albums/" + slug, wait_until="domcontentloaded")
            page.locator(".set-tracks li").nth(idx).locator(".set-play").press("Enter")
            expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
            page.wait_for_function("Number(document.querySelector('#seekSlider').value)>.8")
            title = page.locator(".piece-name h1").inner_text()
            page.get_by_role("link", name="演奏室", exact=True).click()
            page.get_by_role("button", name="音色与导出", exact=True).click()
            badge = page.locator(".session-head .chips b").first
            if sid in expected:
                expect(badge).to_have_text(str(expected[sid]))
            bars = int(badge.inner_text())
            assert bars > 0 and (sid != "clair_de_lune" or (bars != 33 and "月光" in title))
            record = dict(id=sid, title=title, bars=bars)
            report["opened"].append(record)
            print(sid, bars, flush=True)
            if sid != canope or report["harmony"]:
                continue
            if page.locator("#playBtn").get_attribute("title") == "播放 (Space)":
                page.locator("#playBtn").click()
            for seconds in (10, 48, 111):
                slider.fill(str(seconds))
                page.wait_for_function("""t=>{
                    const now=Number(document.querySelector('#seekSlider')?.value);
                    const chord=document.querySelector('[data-current-chord]')?.textContent;
                    return now>t+.2 && chord &&
                        document.querySelector('.follow-system .harmony-labels .current')?.textContent.startsWith(chord);
                }""", arg=seconds)
                report["harmony"].append([slider.input_value(), page.locator("[data-current-chord]").inner_text(),
                                          page.locator(".follow-system .harmony-labels .current").text_content()])
            assert len({x[1] for x in report["harmony"]}) > 1
            page.screenshot(path=out / "canope.png", animations="disabled")
            end = float(slider.get_attribute("max"))
            slider.fill(str(round(end - 2.5, 1)))
            page.wait_for_function("""t=>Number(document.querySelector('#seekSlider').value)>t-2.3""", arg=end)
            record["endingBar"] = page.locator(".follow-highlight").get_attribute("data-bar")
            assert record["endingBar"] == str(expected[canope]), record
            page.screenshot(path=out / "ending.png", animations="disabled")
            expect(page.locator("#playBtn")).to_have_attribute("title", "播放 (Space)", timeout=15000)
        assert not report["errors"], report["errors"]
        report["passed"] = True
    except Exception:
        page.screenshot(path=out / "studio-failure.png")
        raise
    finally:
        (out / "studio.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        browser.close()
