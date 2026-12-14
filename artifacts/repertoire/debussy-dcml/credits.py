"""Open the source disclosure and download an actual separately licensed score from the player."""
from pathlib import Path
import hashlib
import json
import sys

from playwright.sync_api import expect, sync_playwright

origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
items = json.loads(Path("catalog/collections/debussy-dcml.json").read_text())["scores"]
edition, = [row for row in items if row["id"] == "debussy_l136_11"]
report = {}
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    for lang, notice in [("zh", "仅限非商业用途"), ("en", "Noncommercial use only")]:
        mobile = lang == "en"
        size = dict(width=390, height=844) if mobile else dict(width=1320, height=900)
        page = browser.new_page(viewport=size, has_touch=mobile, accept_downloads=True)
        page.set_default_timeout(60000)
        if mobile:
            page.add_init_script("localStorage.setItem('pianora.locale','en')")
        page.goto(origin + "/#albums/debussy-etudes", wait_until="domcontentloaded")
        listing = page.locator(".set-tracks li").nth(10)
        expect(listing).to_contain_text(notice)
        button = listing.locator(".set-play")
        if mobile:
            button.tap()
        else:
            button.press("Enter")
        expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
        byline = page.locator(".piece-credits a")
        expect(byline.last).to_have_attribute("title", notice)
        if not mobile:
            byline.first.focus()
            for k in (1, 2):
                page.keyboard.press("Tab")
                expect(byline.nth(k)).to_be_focused()
                assert byline.nth(k).evaluate("a=>a.matches(':focus-visible')")
        summary = page.locator("details.edition summary")
        if mobile:
            summary.tap()
        else:
            summary.press("Enter")
        paragraph = page.locator(".source-meta")
        expect(paragraph).to_be_visible()
        expect(paragraph).to_contain_text(edition["transcriber"])
        expect(paragraph).to_contain_text(notice)
        paragraph.evaluate("p=>p.scrollIntoView({block:'center',behavior:'instant'})")
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        page.screenshot(path=out / ("credits-" + lang + ".png"), animations="disabled")
        with page.expect_download() as event:
            page.locator("#sourceDownload").click()
        file = event.value
        assert file.suggested_filename == Path(edition["file"]).name
        sha = hashlib.sha256(file.path().read_bytes()).hexdigest()
        assert sha == edition["sha256"]
        report[lang] = dict(filename=file.suggested_filename, sha256=sha, notice=notice, viewport=size)
        print(lang, file.suggested_filename, sha[:12], flush=True)
        page.close()
    browser.close()
(out / "credits.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
