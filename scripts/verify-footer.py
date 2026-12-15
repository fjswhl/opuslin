"""Verify the public footer, About and player in a signed-out browser.

python3 scripts/verify-footer.py https://opuslin.uk artifacts/footer
"""
import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("origin")
cli.add_argument("output", type=Path)
cli.add_argument("--webkit-touch", action="store_true", help="Run the touch flow in WebKit")
args = cli.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
url = args.origin.rstrip("/") + "/"
report = {"url": url, "layouts": [], "flows": [], "errors": []}


def check_footer(page, compact=False):
    footer = page.locator(".site-footer")
    expect(footer).to_have_attribute("data-compact", str(compact).lower())
    expect(footer.locator("nav a")).to_have_count(5)
    page.evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))")
    page.evaluate("document.fonts.ready")
    page.wait_for_function("""() => {
        scrollTo(0, document.scrollingElement.scrollHeight - innerHeight);
        return document.querySelector('.footer-body').getBoundingClientRect().bottom
            <= document.querySelector('.record-bar').getBoundingClientRect().top;
    }""", timeout=5000)
    metrics = footer.evaluate("""footer => {
      const controls = [...footer.querySelectorAll('a,button')].map(el=>el.getBoundingClientRect());
      const overlap = (a,b) => a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom;
      return {route:location.hash, lang:document.documentElement.lang, width:innerWidth,
        overflow:document.documentElement.scrollWidth-innerWidth,
        overlap:controls.some((a,i)=>controls.slice(i+1).some(b=>overlap(a,b))),
        hitSize:Math.min(...controls.map(box=>Math.min(box.width,box.height))),
        fixed:['fixed','sticky'].includes(getComputedStyle(footer).position)};
    }""")
    report["layouts"].append(metrics)
    if metrics["overflow"]:
        capture(page, "overflow")
    assert not (metrics["overflow"] or metrics["overlap"] or metrics["fixed"]), metrics
    assert metrics["hitSize"] >= 44, metrics


def capture(page, name):
    page.screenshot(path=args.output / (name + ".png"), animations="disabled")


def check_flow(browser, mobile):
    name = "touch" if mobile else "keyboard"
    page = browser.new_page(is_mobile=mobile, has_touch=mobile, service_workers="block",
                            reduced_motion="reduce", viewport={"width": 390 if mobile else 1440,
                                                               "height": 844 if mobile else 900})
    page.set_default_timeout(20000)
    page.on("pageerror", lambda e: report["errors"].append(str(e)[:200]))
    page.goto(url, wait_until="domcontentloaded")
    page.locator(".featured-intro").wait_for()
    page.locator('.score-grid[aria-busy=false]').wait_for()
    footer = page.locator(".site-footer")
    about = footer.locator('a[href="#about"]')
    check_footer(page)
    capture(page, name + "-discover")
    stand = page.locator(".score-grid .stand-link").last
    expect(stand).to_be_in_viewport()
    before_stand = page.evaluate("scrollY")
    stand.tap() if mobile else stand.press("Enter")
    expect(page.locator(".stand")).to_be_visible()
    # Keep the page mounted to preserve the scroll position behind the modal reader.
    expect(page.locator(".shell[inert] .site-footer")).to_have_count(1)
    assert about.evaluate("""el => {
        const {x, y} = el.getBoundingClientRect();
        return !!document.elementFromPoint(x + 8, y + 8)?.closest('.stand-layer');
    }""")
    page.go_back()
    expect(page.locator(".stand-layer")).to_have_count(0)
    assert abs(page.evaluate("scrollY") - before_stand) < 2
    if mobile:
        page.locator(".menu-trigger").tap()
        page.locator('.record-menu a[href="#about"]').tap()
    else:
        page.locator(".featured-intro button[data-recording]").press("Enter")
        audio = page.locator("audio")
        page.wait_for_function("document.querySelector('audio').currentTime > .15")
        before = audio.evaluate("el => [el.currentSrc,el.currentTime]")
        about.press("Enter")
        expect(page.locator("#about-heading")).to_be_focused()
        page.keyboard.press("Tab")
        expect(page.locator(".about-prelude")).to_be_focused()
        assert audio.evaluate("(el,[src,t])=>!el.paused && el.currentSrc===src && el.currentTime>=t", before)
        page.locator(".record-bar .sample-play").press("Enter")
    expect(page).to_have_title("关于谱林")
    expect(page.locator(".about-title")).to_be_in_viewport()
    capture(page, name + "-about-zh")
    prelude = page.locator(".about-prelude")
    prelude.tap() if mobile else prelude.press("Enter")
    page.wait_for_function("""() => {
      const active = [...document.querySelectorAll('audio')].filter(a=>!a.paused);
      return active.length===1 && active[0].dataset.score==='bach_wtc1_prelude1' && active[0].currentTime>.1;
    }""")
    page.locator('.record-bar .sample-title a[href="#listen/bach_wtc1_prelude1/v1"]').click()
    back = page.locator('.listen-nav a[href="#about"]')
    expect(back).to_be_visible()
    expect(footer).to_have_count(0)
    back.click()
    prelude.click()
    page.wait_for_function("document.querySelector('audio').paused")
    for lang in ("zh-CN", "en"):
        if lang == "en":
            footer.locator('button[lang=en]').click()
            page.reload(wait_until="domcontentloaded")
            expect(page).to_have_title("About Opuslin")
            page.locator(".about-hills").wait_for()
            capture(page, name + "-about-en")
        expect(footer.locator('[aria-pressed=true]')).to_have_attribute("lang", lang)
        root = "/help/" if lang == "zh-CN" else "/help/en/"
        links = footer.locator("nav a").evaluate_all("els=>els.map(a=>a.getAttribute('href'))")
        assert links == ["#about", root + "#contact", root + "#privacy", root + "#terms", "/licenses/"], links
        expect(page.locator('.about-page a[href*="github.com"]')).to_have_count(0)
        expect(page.locator('.about-page a[href="/licenses/"]')).to_be_visible()
        with page.expect_popup() as opened:
            footer.locator('[href$="#contact"]').click()
        help_page = opened.value
        expect(help_page.locator("#contact")).to_be_in_viewport()
        for section in ("privacy", "terms"):
            expect(help_page.locator("#" + section)).to_be_visible()
        help_page.close()
        for width in ([320, 390, 760] if mobile else [761, 768, 1000, 1001, 1024, 1080, 1440]):
            page.set_viewport_size({"width": width, "height": 844 if mobile else 900})
            check_footer(page)
            if width in (320, 390, 1440):
                capture(page, f"footer-{width}-{lang}")
    if not mobile:
        about.focus()
        for control in footer.locator("nav a, button").all()[1:]:
            page.keyboard.press("Tab")
            expect(control).to_be_focused()
            assert page.evaluate("""() => {
                const el = document.activeElement;
                return el.closest('.site-footer') && el.matches(':focus-visible') &&
                    el.getBoundingClientRect().bottom<=document.querySelector('.record-bar').getBoundingClientRect().top;
            }""")
    page.goto(url + "#library")
    if mobile:
        page.locator(".search-toggle").tap()
    search = page.locator(".record-search input")
    search.fill("Bach")
    check_footer(page, compact=True)
    search.clear()
    check_footer(page)
    for route in ("records", "profile", "works", "albums", "composers"):
        page.goto(url + "#" + route)
        page.locator(".page-" + route).wait_for()
        check_footer(page, compact=route not in ("records", "profile"))
    for width in ([320, 390] if mobile else [761, 1000, 1001, 1024, 1080, 1440]):
        page.set_viewport_size({"width": width, "height": 844 if mobile else 900})
        check_footer(page, compact=True)
    capture(page, name + "-compact")
    for route in ("transcribe", "studio", "editor", "stand"):
        page.goto(url + "#" + route)
        page.locator(".stand-layer" if route == "stand" else ".page-" + route).wait_for()
        expect(footer).to_have_count(0)
    report["flows"].append(name)
    page.close()


with sync_playwright() as pw:
    engine = pw.webkit if args.webkit_touch else pw.chromium
    browser = engine.launch()
    report[engine.name] = browser.version
    try:
        for mobile in ((True,) if args.webkit_touch else (False, True)):
            check_flow(browser, mobile)
    finally:
        (args.output / "footer.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
        browser.close()
assert not report["errors"], report["errors"]
print(len(report["layouts"]), "layouts verified", report["flows"])
