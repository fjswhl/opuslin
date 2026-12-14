"""Check the live brand, responsive navigation and playback in a fresh Chromium profile.

python3 scripts/verify-opuslin.py https://opuslin.uk artifacts/opuslin-production
"""
import argparse
import datetime
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("origin")
cli.add_argument("output", type=Path)
args = cli.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
url = args.origin.rstrip("/") + "/"
report = {"url": url, "screens": [], "errors": []}
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    report["chromium"] = browser.version
    try:
        for mobile, language in [(False, "zh-CN"), (True, "zh-CN"), (False, "en"), (True, "en")]:
            name = ("phone" if mobile else "desktop") + "-" + language
            page = browser.new_page(locale=language, has_touch=mobile, is_mobile=mobile,
                                    reduced_motion="reduce", service_workers="block", timezone_id="Asia/Shanghai")
            page.on("pageerror", lambda error: report["errors"].append(str(error)[:300]))
            page.set_default_timeout(25000)
            page.add_init_script(f"localStorage.setItem('pianora.locale', '{language}')")
            page.goto(url, wait_until="domcontentloaded")
            page.locator(".record-bar").wait_for()
            page.locator(".single-sleeve img").first.wait_for()
            expect(page).to_have_title("Opuslin 谱林 · 看见音乐" if language == "zh-CN" else "Opuslin · See the Music")
            expect(page.locator(".wordmark img")).to_have_attribute("alt", "Opuslin")
            page.evaluate("document.fonts.ready")
            page.evaluate("Promise.all([...document.images].map(i => i.decode()))")
            widths = (320, 375, 430, 760, 393) if mobile else (761, 820, 970, 1024, 1161, 1280, 1440, 1360)
            for width in widths:
                page.set_viewport_size({"width": width, "height": 852 if mobile else 1024})
                page.wait_for_timeout(90)
                metrics = page.evaluate("""() => {
                    const boxes = sel => Array.from(document.querySelectorAll(sel))
                      .filter(el => el.offsetWidth).map(el => el.getBoundingClientRect());
                    const [brand] = boxes('.wordmark img');
                    const nav = boxes('.record-header nav a');
                    const actions = boxes('.featured-intro button');
                    const row = boxes('.wordmark, .record-header nav, .header-tools, .record-search');
                    const intersects = (a,b) => a.left<b.right-1 && b.left<a.right-1 &&
                      a.top<b.bottom-1 && b.top<a.bottom-1;
                    return {width: innerWidth, logo: Math.round(brand.width),
                      overflow: document.documentElement.scrollWidth - innerWidth,
                      overlap: row.some((a,i)=>row.slice(i+1).some(b=>intersects(a,b))),
                      navRows: new Set(nav.map(n=>n.y)).size,
                      target: Math.min(...nav.concat(actions).map(n=>Math.min(n.width,n.height))),
                      legacy: /pianora|琴境/i.test(document.body.innerText)};
                }""")
                report["screens"].append({"case": name, **metrics})
                if metrics["overflow"] or metrics["overlap"] or metrics["navRows"] != 1 or metrics["target"] < 44 or metrics["legacy"]:
                    page.screenshot(path=args.output / f"{name}-{width}-failure.png")
                    report["errors"].append([name, metrics])
            page.screenshot(path=args.output / f"{name}.png", animations="disabled")
            if mobile:
                toggle = page.locator(".search-toggle")
                toggle.tap()
                expect(page.locator(".record-search input")).to_be_visible()
                toggle.tap()
            else:
                page.keyboard.press("Tab")
                page.locator(".wordmark").focus()
                assert page.locator(".wordmark").evaluate("el=>el.matches(':focus-visible')")
                page.keyboard.press("Tab")
                expect(page.locator(".record-header nav a").first).to_be_focused()
            play = page.locator(".featured-intro button[data-recording]")
            if mobile:
                play.tap()
            else:
                play.press("Enter")
            page.wait_for_function("[...document.querySelectorAll('audio')].some(a=>!a.paused && a.currentTime>.12)")
            if mobile:
                play.tap()
            else:
                play.press("Enter")
            page.wait_for_function("[...document.querySelectorAll('audio')].every(a=>a.paused)")
            if language == "zh-CN":
                # Same daily selection as the approved A proof, without altering the production clock.
                page.clock.set_fixed_time(datetime.datetime.fromtimestamp(20790*86400+3600, datetime.timezone.utc))
                page.reload(wait_until="domcontentloaded")
                page.locator(".featured-record .single-sleeve img").wait_for()
                page.evaluate("Promise.all([document.fonts.ready, ...[...document.images].map(i=>i.decode())])")
                page.screenshot(path=args.output / f"{name}-bach.png", animations="disabled")
            print(name, "checked", flush=True)
            page.close()
    finally:
        (args.output / "browser.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
        browser.close()
assert not report["errors"], report["errors"]
