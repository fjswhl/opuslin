"""Verify search of the digital editions and their IMSLP work pages in the published application."""
import csv
import json
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright


origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
rows = list(csv.DictReader((Path(__file__).parent / "catalogue.tsv").open(), delimiter="\t"))
catalog = Path("catalog")
scores = json.loads((catalog / "collections/debussy-dcml.json").read_text())["scores"]
albums = json.loads((catalog / "works/albums.json").read_text())
locations = {s[0]: a["id"] for a in albums for t in a["tracks"] for s in t["scores"]}
expected = {locations[s["id"]] for s in scores}
report = dict(origin=origin, pages={}, titles={})
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(locale="zh-CN", viewport=dict(width=1320, height=900))
    page.set_default_timeout(30000)
    field = page.locator(".record-search input")
    try:
        page.goto(origin + "/#albums", wait_until="domcontentloaded")
        field.fill("德彪西 DCML")
        grid = page.locator(".set-grid")
        expect(grid).to_have_attribute("data-query", "德彪西 DCML")
        ids = grid.locator(".set-card").evaluate_all("nodes => nodes.map(a=>a.id.slice(4))")
        assert set(ids) == expected, ids
        report["albums"] = ids
        page.evaluate("document.fonts.ready")
        page.screenshot(path=out / "albums.png", animations="disabled")
        for score in scores:
            title = score["name"]
            field.fill(title)
            expect(grid).to_have_attribute("data-query", title)
            slug = locations[score["id"]]
            expect(grid.locator("#set-" + slug)).to_be_visible()
            report["titles"][title] = slug
        field.fill("")
        page.goto(origin + "/#works", wait_until="domcontentloaded")
        for r in rows:
            if not r["page"] or r["page"] in report["pages"]:
                continue
            term = "德彪西 " + r["catalogue"]
            field.fill(term)
            expect(page.locator(".work-rows")).to_have_attribute("data-query", term)
            expect(page.locator('.work-row[href="#works/' + r["page"] + '"]')).to_be_visible()
            report["pages"][r["page"]] = term
        report["passed"] = True
        print(len(ids), "albums,", len(report["titles"]), "titles,", len(report["pages"]), "work pages")
    except Exception:
        print(field.input_value(), flush=True)
        page.screenshot(path=out / "browse-failure.png")
        raise
    finally:
        (out / "browse.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        browser.close()
