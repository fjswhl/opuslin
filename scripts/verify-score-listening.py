"""Exercise the ordinary score player, saved recordings and studio on a seeded catalogue."""
import hashlib
import json
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from control_actions import midi_download, choose_language, choose_option

url = os.getenv("PIANORA_URL", "http://127.0.0.1:4899").rstrip("/")
out = Path(os.getenv("PIANORA_ARTIFACTS", "artifacts/score-listening"))
out.mkdir(exist_ok=True, parents=True)
report = {"url": url, "errors": [], "screens": [], "exports": {}}


def capture(page, name):
    page.evaluate("document.fonts.ready")
    expect(page.locator(".practice-tools,.compare-sheet,.ab-choices,.desk-reader .music-tabs,.study-clip,.practice-goals")).to_have_count(0)
    expect(page.locator("body")).not_to_contain_text(re.compile(
        "盲听对比|同一句，听听|练琴|分手练习|练习片段|练习目标|循环选段|使用这段|Compare by ear|Practice mode|Practice excerpts|practise hands"))
    if page.locator(".music-desk").count():
        expect(page.locator(".range-tools")).to_have_count(0)
        expect(page.locator("#seekSlider")).to_be_visible()
        expect(page.locator("#seekSlider")).to_be_enabled()
        expect(page.locator(".desk-header .page-turn button")).to_have_count(2)
        expect(page.locator(".playback-keyboard")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    page.screenshot(path=out / (name + ".png"), animations="disabled")
    report["screens"].append(name)
    print(name, flush=True)


def export(page, name, control):
    with page.expect_download() as result:
        control.click()
    path = out / (name + ".mid")
    result.value.save_as(path)
    content = path.read_bytes()
    assert content.startswith(b"MThd")
    report["exports"][name] = hashlib.sha256(content).hexdigest()


def button(page, label):
    return page.get_by_role("button", name=label, exact=True)


def watch(page):
    page.on("pageerror", lambda error: report["errors"].append(str(error)))
    page.set_default_timeout(30000)


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    report["browser"] = browser.version
    page = browser.new_page(locale="zh-CN", viewport={"width": 1440, "height": 940})
    watch(page)
    try:
        page.goto(url + "/#studio")
        expect(page.locator(".studio-empty")).to_be_visible()
        capture(page, "empty-studio")
        page.goto(url + "/#editor")
        page.locator("#renderBtn:enabled").wait_for(timeout=90000)
        choose_option(page.locator("#presetSelect"), "bach_wtc1_prelude1")
        expect(page.locator(".piece-name")).to_contain_text("35 小节", timeout=90000)
        page.locator(".piece-details .edition summary").click()
        expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
        expect(page.locator("#playBtn")).to_be_enabled(timeout=90000)
        page.evaluate("scrollTo({top:0,behavior:'instant'})")
        capture(page, "listen")
        expect(page.locator("#listeningVersion")).to_have_attribute("data-value", "virtuosonet")
        export(page, "performance", midi_download(page))
        button(page, "播放全曲").click()
        page.wait_for_function("Number(document.querySelector('#seekSlider').value) > 0.4")
        page.locator("#playBtn").click()
        hit = page.locator('[data-seek-bar="2"]').first
        hit.press("Enter")
        highlight = page.locator(".follow-highlight")
        expect(highlight).to_have_attribute("data-bar", "2")
        # The transport writes to the range input on the next animation frame.
        page.wait_for_function("Number(document.querySelector('#seekSlider').value) > 2")
        performed = page.locator("#seekSlider").input_value()
        assert float(performed) != 4, performed
        choose_option(page.locator("#listeningVersion"), "score")
        expect(page.locator("#seekSlider")).to_have_value("4")
        export(page, "original", midi_download(page))
        assert report["exports"]["performance"] != report["exports"]["original"]
        choose_option(page.locator("#listeningVersion"), "virtuosonet")
        expect(page.locator("#seekSlider")).to_have_value(performed)
        button(page, "下一小节").click()
        expect(highlight).to_have_attribute("data-bar", "3")
        button(page, "上一小节").click()
        expect(highlight).to_have_attribute("data-bar", "2")
        page.reload()
        expect(highlight).to_have_attribute("data-bar", "2", timeout=90000)
        expect(page.locator("#seekSlider")).to_have_value(performed)
        page.locator('.piece-options a[href="#studio"]').click()
        expect(page.locator(".studio-session .follow-system").first).to_be_visible(timeout=90000)
        capture(page, "studio")
        page.locator(".save-disc").click()
        button(page, "保存到本机").click()
        page.locator('.press-dialog a[href="#records"]').click()
        expect(page.locator(".music-group .disc-row")).to_have_count(1)
        page.reload()
        page.locator(".music-group .disc-row button").first.click()
        expect(page.locator(".studio-session .follow-system").first).to_be_visible(timeout=90000)
        expect(page.locator("#seekSlider")).to_be_enabled(timeout=90000)
        page.locator("#seekSlider").fill("0.8")
        expect(page.locator(".playback-keyboard [data-hand]").first).to_be_visible()
        assert page.locator(".follow-system image").first.evaluate(
            "async el => (await (await fetch(el.href.baseVal)).text()).includes('data-row-ink')")
        capture(page, "saved")
        button(page, "音色与导出").click()
        export(page, "reopened", page.locator("#dlMidiBtn"))
        assert report["exports"]["reopened"] == report["exports"]["performance"]
        button(page, "跟谱听").click()
        choose_language(page, "en")
        capture(page, "studio-en")
        page.goto(url + "/#library")
        expect(page.locator(".score-card").first).to_be_visible()
        expect(page.locator(".library-views")).to_have_count(0)
        page.locator(".catalog-toolbar").scroll_into_view_if_needed()
        capture(page, "library-en")
        assert not report["errors"], report
    except Exception:
        page.screenshot(path=out / "failure.png")
        raise
    finally:
        (out / "listening.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
        browser.close()
