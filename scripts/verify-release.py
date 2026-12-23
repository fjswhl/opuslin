"""Check public help, privacy and contact links. This never submits a login or sends mail."""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("origin")
cli.add_argument("output", type=Path)
args = cli.parse_args()
base = args.origin.rstrip("/")
args.output.mkdir(parents=True, exist_ok=True)
report = []
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel=os.environ.get("PIANORA_BROWSER") or None)
    for lang, width in [("zh-CN", 320), ("en", 1280)]:
        mobile = width < 500
        page = browser.new_page(viewport={"width": width, "height": 820}, locale=lang,
                                is_mobile=mobile, has_touch=mobile, service_workers="block", reduced_motion="reduce")
        page.add_init_script(f"localStorage.setItem('pianora.locale','{lang}')")
        page.goto(base + "/", wait_until="domcontentloaded")
        menu = page.locator(".menu-trigger")
        menu.tap() if mobile else menu.press("Enter")
        link = page.get_by_role("link", name="联系与帮助" if mobile else "Help & contact", exact=True)
        expect(link).to_be_visible()
        assert link.bounding_box()["height"] >= 44
        link.scroll_into_view_if_needed()
        page.screenshot(path=args.output / f"menu-{lang}.png")
        with page.context.expect_page() as event:
            link.tap() if mobile else link.press("Enter")
        help_page = event.value
        help_page.wait_for_url(base + ("/help/" if mobile else "/help/en/"))
        expect(help_page.locator("h1")).to_be_visible()
        assert help_page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert help_page.locator('#contact a[href*="security/advisories/new"]').count()==1
        help_page.screenshot(path=args.output / f"help-{lang}.png")
        for anchor in ["privacy","terms","contact"]:
            help_page.locator(f'nav a[href="#{anchor}"]').click()
            expect(help_page.locator("#"+anchor+" h2")).to_be_in_viewport()
        mail = help_page.locator('a[href^="mailto:"]').count()
        help_page.close()
        if base == "https://opuslin.uk":
            page.goto(base+"/profile",wait_until="domcontentloaded")
            expect(page.locator(".profile-guest .policy-links a")).to_have_count(3,timeout=25000)
            page.locator(".profile-guest input:visible").first.wait_for(timeout=25000)
            page.screenshot(path=args.output / f"profile-{lang}.png")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        report.append(dict(origin=base, locale=lang, viewport=width, contact=True,
                           mail_links=mail, hosted_signin_rendered=base=="https://opuslin.uk"))
        page.context.close()
    browser.close()
(args.output/"public.json").write_text(json.dumps(report, indent=2)+"\n")
print(report)
