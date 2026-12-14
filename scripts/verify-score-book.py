"""Check Pianora's listening page on Chrome. Pass a preview URL and an artifact directory.

Watch for lost play position on resize, unreachable controls, clipped paper, broken
repeat seeks, a keybed that moves on turns, stale cursors and trapped fullscreen.
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(exist_ok=True, parents=True)
report = {"origin": origin, "frames": {}, "errors": []}

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--mute-audio"])
    page = browser.new_page(locale="zh-CN", has_touch=True, viewport={"width": 1420, "height": 950})
    page.set_default_timeout(18000)
    page.on("pageerror", lambda exc: report["errors"].append(str(exc)))
    page.add_init_script("""localStorage.setItem('pianora.lastPiece', JSON.stringify({id:'satie_gymnopedie_1'}))""")
    reader = page.locator(".desk-reader")
    rows = reader.locator(".follow-system")
    active = reader.locator(".follow-highlight")
    keys = reader.locator(".playback-keyboard")
    toggle = reader.get_by_role("button", name="琴键", exact=True)
    expand = reader.locator(".desk-expand")
    play = page.locator("#playBtn")

    def snapshot(name):
        page.evaluate("document.fonts.ready")
        page.evaluate("window.scrollTo(0,0)")
        expect(rows.first).to_be_visible()
        # Before the first repeat, the playback count and printed measure agree.
        expect(reader.locator(".page-turn b")).to_have_text(active.get_attribute("data-bar"))
        page.wait_for_function("""() => [...document.querySelectorAll('.follow-system image')]
            .every(i=>i.getBoundingClientRect().height>1)""")
        page.screenshot(path=out/(name+".png"), animations="disabled")
        stats = reader.evaluate("""el => {
          const bounds = select => document.querySelector(select).getBoundingClientRect();
          const controls = [...el.querySelectorAll('.desk-header button')].map(b=>b.getBoundingClientRect())
            .filter(b=>b.width);
          const lines = [...el.querySelectorAll('.follow-system')].map(r=>({
            row:r.dataset.row, bars:[...new Set([...r.querySelectorAll('[data-seek-bar]')].map(b=>b.dataset.seekBar))]
          }));
          const header=bounds('.desk-header'), paper=bounds('.score-book');
          const row=el.querySelector('.follow-highlight');
          const hits=row.querySelectorAll(`[data-seek-bar="${row.dataset.bar}"]`);
          const line=bounds('.follow-cue rect');
          return {lines, width:document.documentElement.scrollWidth, screen:innerWidth,
            cursor:line.left+line.width/2, paper:[paper.left,paper.right], height:header.height,
            measure:[hits[0].getBoundingClientRect().left,hits[hits.length-1].getBoundingClientRect().right],
            minButton:Math.min(...controls.map(b=>Math.min(b.width,b.height))),
            bottom:bounds('.playback-keyboard').bottom, player:bounds('.player').top,
            bar:el.querySelector('.follow-highlight').dataset.bar}
        }""")
        report["frames"][name] = stats
        print(name, stats, flush=True)
        assert stats["width"] <= stats["screen"]+1
        # Keep the playhead and sounding notes, with no fill behind the bar.
        assert not active.locator(".follow-system rect:not(.score-note-hit)").evaluate_all(
            "rects => rects.some(r => r.getBoundingClientRect().height > r.ownerSVGElement.getBoundingClientRect().height / 2)"
        )
        assert active.locator(".follow-cue rect").count() == 1
        expect(active.locator(".follow-cue rect")).to_be_visible()
        assert stats["measure"][0] <= stats["cursor"] <= stats["measure"][1]
        assert 0 <= stats["paper"][0] < stats["cursor"] < stats["paper"][1] <= stats["screen"]+1
        assert stats["bottom"] <= stats["player"]+1
        # The short landscape transport uses 38px controls. The stand remains a
        # separate, full-size touch target below the cover.
        assert stats["minButton"] >= (38 if name == "landscape" else 43)
        assert stats["height"] <= 60
        return stats

    try:
        page.goto(origin.rstrip("/")+"/#editor", wait_until="domcontentloaded")
        expect(page.locator("#listeningVersion")).to_have_attribute("data-value","virtuosonet",timeout=100000)
        expect(play).to_be_enabled(timeout=90000)
        expect(rows).to_have_count(2,timeout=90000)
        expect(reader.locator(".page-turn")).to_contain_text("78")
        expect(reader.locator(".score-book-title")).to_contain_text("Gymnopédie")
        expect(reader.get_by_role("button", name="上一小节")).to_be_disabled()
        reader.locator('[data-seek-bar="5"]').nth(1).press("Enter")
        expect(active).to_have_attribute("data-bar", "5")
        expect(active.locator(".follow-note image")).to_be_visible()
        expect(keys.locator("[data-hand]").first).to_be_visible()
        first = snapshot("desktop")
        toggle.press("Space")
        expect(keys).to_have_count(0)
        toggle.press("Space")
        expect(keys.locator("[data-hand]").first).to_be_visible()
        expect(active).to_have_attribute("data-bar", "5")
        play.click()
        expect(page.locator(".player")).to_have_attribute("data-playing","true")
        expand.click()
        expect(reader).to_have_attribute("data-expanded","true")
        expect(page.locator(".player")).to_have_attribute("data-playing","true")
        play.click()
        snapshot("expanded")
        # The shared menu must still be accessible over the expanded page.
        reader.locator("#listeningVersion").click()
        expect(page.get_by_role("listbox")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.get_by_role("listbox")).to_be_hidden()
        expect(reader).to_have_attribute("data-expanded","true")
        page.keyboard.press("Escape")
        expect(reader).to_have_attribute("data-expanded","false")
        at = active.get_attribute("data-bar")
        page.set_viewport_size({"width":390,"height":844})
        expect(reader.locator('.follow-score[data-compact="true"] .follow-system')).to_have_count(2,timeout=60000)
        expect(active).to_have_attribute("data-bar",at)
        mobile = snapshot("phone")
        assert len(mobile["lines"][0]["bars"]) < len(first["lines"][0]["bars"])
        second = mobile["lines"][1]["bars"][0]
        rows.last.locator("[data-seek-bar]").first.tap()
        expect(active).to_have_attribute("data-bar",second)
        turned = snapshot("turn")
        assert abs(mobile["bottom"] - turned["bottom"]) < 2
        expand.tap()
        expect(reader).to_have_attribute("data-expanded","true")
        snapshot("phone-expanded")
        expand.tap()
        expect(reader).to_have_attribute("data-expanded","false")
        page.set_viewport_size({"width":320,"height":700})
        snapshot("narrow")
        page.set_viewport_size({"width":375,"height":667})
        snapshot("short")
        page.evaluate("""() => {
            window.gaps = 0;
            window.watch = new MutationObserver(() => {
                if (!document.querySelector('.follow-highlight')) window.gaps++;
            });
            watch.observe(document.querySelector('.desk-reader'), {childList:true,subtree:true});
        }""")
        page.set_viewport_size({"width":844,"height":390})
        expect(reader.locator('.follow-score[data-compact="false"] .follow-system')).to_have_count(1,timeout=60000)
        report["rotationGaps"] = page.evaluate("() => { watch.disconnect(); return window.gaps; }")
        assert report["rotationGaps"] == 0
        expect(active).to_have_attribute("data-bar",second)
        snapshot("landscape")
        stand = page.locator(".piece-options .stand-link")
        assert stand.evaluate("e=>Math.min(e.offsetWidth,e.offsetHeight)>=44")
        stand.tap()
        expect(page.locator(".stand-cue")).to_have_attribute("data-bar",second)
        page.screenshot(path=out/"landscape-stand.png", animations="disabled")
        page.keyboard.press("Escape")
        expect(page.locator(".stand-layer")).to_have_count(0)
        expect(active).to_have_attribute("data-bar",second)
        page.locator("#seekSlider").press("End")
        expect(reader.get_by_role("button", name="下一小节")).to_be_disabled()
        assert not report["errors"]
        (out/"failure.png").unlink(missing_ok=True)
        report["passed"] = True
    finally:
        if not report.get("passed"):
            print(page.locator("body").inner_text()[:450])
            page.screenshot(path=out/"failure.png")
        (out/"score-book.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n")
        browser.close()
