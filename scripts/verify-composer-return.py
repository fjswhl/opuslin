"""Run against a built preview. Use --baseline on a build with the old back link.

uv run --with playwright python scripts/verify-composer-return.py http://127.0.0.1:4512 artifacts/composer-return
"""
import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("origin")
parser.add_argument("output", type=Path)
parser.add_argument("--browser", choices=("chrome", "webkit"), default="chrome")
parser.add_argument("--baseline", action="store_true")
args = parser.parse_args()
origin = args.origin.rstrip("/")
out = args.output
out.mkdir(parents=True, exist_ok=True)
report = {"browser": args.browser, "origin": origin, "errors": [], "cases": {}}
composer = "/composers/Chopin"
album = "/albums/chopin-etudes-10"


def settle(page, selector):
    page.locator(selector).first.wait_for(timeout=25000)
    page.wait_for_function("!document.documentElement.dataset.motion && !document.activeViewTransition")
    page.evaluate("document.fonts.ready")


def position(page):
    return page.evaluate("""() => ({
        y: scrollY, x: document.querySelector('.composer-albums .set-grid')?.scrollLeft,
        count: document.querySelectorAll('.composer-albums .set-card').length,
        query: document.querySelector('.composer-search input')?.value
    })""")


def journey(browser, name, *, phone=False, keyboard=False, expanded=False, track=False):
    context = browser.new_context(
        locale="zh-CN", service_workers="block", has_touch=phone, reduced_motion="no-preference",
        viewport={"width": 390, "height": 844} if phone else {"width": 1360, "height": 820},
    )
    page = context.new_page()
    context.on("weberror", lambda err: report["errors"].append(str(err.error)))
    page.goto(origin + composer, wait_until="domcontentloaded")
    settle(page, ".composer-albums .set-card")
    if expanded:
        page.locator(".composer-albums .composer-heading button").click()
    if track:
        page.locator(".composer-search input").fill("Op. 10")
        item = page.locator(f'.composer-track a[href="{album}"]').first
    elif expanded:
        item = page.locator(".composer-albums .set-card").nth(11)
    else:
        item = page.locator(f'.composer-albums a[href="{album}"]')
    target = item.get_attribute("href")
    item.evaluate("el => el.scrollIntoView({block:'center', inline:'center'})")
    page.wait_for_timeout(180)
    before = position(page)
    page.evaluate("""() => {
        window.turns = [];
        const root = document.documentElement;
        new MutationObserver(() => { if (root.dataset.motion) turns.push(root.dataset.motion) })
            .observe(root, { attributes: true, attributeFilter: ['data-motion'] });
        const native = document.startViewTransition?.bind(document);
        if (native) document.startViewTransition = (...args) => {
            const types = args[0] && typeof args[0] === 'object' ? args[0].types : undefined;
            if (Array.isArray(types) && types.length) turns.push(types[0]);
            return native(...args);
        };
    }""")
    page.screenshot(path=out / (name + "-start.png"))
    if keyboard:
        item.press("Enter")
    elif phone:
        item.tap()
    else:
        item.click()
    settle(page, ".set-cover h1")
    expect(page).to_have_url(origin + target)
    back = page.locator(".set-back")
    data = report["cases"][name] = {"target": target, "before": before,
                                    "button": back.inner_text(), "href": back.get_attribute("href")}
    page.screenshot(path=out / (name + "-album.png"))
    if keyboard:
        back.press("Enter")
    elif phone:
        back.tap()
    else:
        back.click()
    page.wait_for_url(lambda url: url != origin + target)
    settle(page, ".set-card")
    data.update(returned=page.url, after=position(page), turns=page.evaluate("turns"))
    page.screenshot(path=out / (name + "-returned.png"))
    print(name, data, flush=True)
    if not args.baseline:
        assert data["button"] == "返回肖邦主页" and data["href"] == composer, data
        expect(page).to_have_url(origin + composer)
        expect(page.locator(".composer-hero h1")).to_have_text("肖邦")
        assert before == data["after"], data
        if page.evaluate("!!document.startViewTransition"):
            assert data["turns"] == ["open", "close"], data
        if keyboard:
            expect(item).to_be_focused()
        if name == "chopin":
            # Back should consume the original album entry, leaving Forward available.
            page.go_forward()
            settle(page, ".set-cover h1")
            expect(back).to_have_attribute("href", composer)
            page.reload(wait_until="domcontentloaded")
            settle(page, ".set-cover h1")
            expect(back).to_have_attribute("href", composer)
            page.go_back()
            settle(page, ".composer-hero h1")
            expect(page).to_have_url(origin + composer)
            assert before == position(page)
            # A new visit in the same tab must not reuse the earlier album entry.
            page.locator('.record-header nav a[href="/browse"]').click()
            settle(page, ".browse-tools")
            page.locator('.browse-tools a[href="/albums"]').click()
            settle(page, ".set-grid .set-card")
            page.locator(f'.set-card[href="{target}"]').click()
            settle(page, ".set-cover h1")
            expect(back).to_have_text("返回作品集")
            # A fresh copy of the identical public URL has no originating profile.
            direct = context.new_page()
            direct.goto(origin + target, wait_until="domcontentloaded")
            settle(direct, ".set-cover h1")
            expect(direct.locator(".set-back")).to_have_attribute("href", "/albums")
            direct.locator(".set-back").click()
            settle(direct, ".set-grid")
            expect(direct).to_have_url(origin + "/albums")
            data["forwardReloadBackAndDirect"] = True
    context.close()


with sync_playwright() as pw:
    browser = pw.webkit.launch() if args.browser == "webkit" else pw.chromium.launch(channel="chrome")
    try:
        journey(browser, "chopin")
        if not args.baseline:
            journey(browser, "phone", phone=True)
            journey(browser, "expanded", keyboard=True, expanded=True)
            journey(browser, "track", keyboard=True, track=True)
        assert not report["errors"], report["errors"]
    finally:
        (out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
        browser.close()
