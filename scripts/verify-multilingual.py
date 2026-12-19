"""End-to-end verification of Opuslin's 7-locale i18n, auto-detection, search, music key labels, and responsive layouts."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
out = Path(os.getenv("PIANORA_ARTIFACTS", root / "artifacts" / "multilingual"))
out.mkdir(parents=True, exist_ok=True)
base = os.getenv("PIANORA_URL", "http://127.0.0.1:4173")

AUTO_CASES = [
    ("en-US", "en", "Opuslin · See the Music", "Discover", "Bach"),
    ("es-ES", "en", "Opuslin · See the Music", "Discover", "Bach"),
    ("zh-CN", "zh-CN", "Opuslin 谱林 · 看见音乐", "发现", "巴赫"),
    ("zh-TW", "zh-TW", "Opuslin 譜林 · 看見音樂", "發現", "巴哈"),
    ("ja-JP", "ja", "Opuslin · 音楽を見る", "見つける", "バッハ"),
    ("ko-KR", "ko", "Opuslin · 음악을 보다", "둘러보기", "바흐"),
    ("de-DE", "de", "Opuslin · Musik sehen", "Entdecken", "Bach"),
    ("fr-FR", "fr", "Opuslin · Voir la musique", "Découvrir", "Bach"),
]

HELP_PATHS = [
    ("/help/", "zh-CN"),
    ("/help/zh-tw/", "zh-TW"),
    ("/help/en/", "en"),
    ("/help/ja/", "ja"),
    ("/help/ko/", "ko"),
    ("/help/de/", "de"),
    ("/help/fr/", "fr"),
]


def assert_no_overflow(page, label: str):
    dims = page.evaluate(
        "() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })"
    )
    assert dims["sw"] <= dims["iw"], f"Horizontal overflow on {label}: {dims}"
    return dims


def main():
    report = {
        "autoDetection": [],
        "mobileLayouts": [],
        "searches": [],
        "keyLabels": {},
        "helpPages": [],
        "persistence": {},
        "pageErrors": [],
    }

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))

        # 1. Browser auto-detection + desktop layout screenshots
        for browser_locale, expected_lang, expected_title, expected_nav, expected_composer in AUTO_CASES:
            ctx = browser.new_context(
                locale=browser_locale,
                viewport={"width": 1280, "height": 840},
            )
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.goto(base, wait_until="networkidle")
            expect(page.locator("html")).to_have_attribute("lang", expected_lang, timeout=10000)
            expect(page).to_have_title(expected_title, timeout=10000)
            nav_link = page.locator(".record-header nav a").first
            expect(nav_link).to_be_visible()
            # Ensure DiscoverShowcase rendered localized composer card
            page.locator(".cabinet-card").first.wait_for(timeout=10000)
            cabinet_text = page.locator(".cabinet-grid").inner_text()
            assert expected_composer in cabinet_text, (
                f"{browser_locale}: expected composer {expected_composer!r} in {cabinet_text!r}"
            )
            dims = assert_no_overflow(page, f"desktop-{browser_locale}")
            if browser_locale != "es-ES":
                page.screenshot(path=out / f"desktop-{expected_lang}.png")
            assert not errors, f"Page errors on {browser_locale}: {errors}"
            report["autoDetection"].append({
                "browserLocale": browser_locale,
                "resolved": expected_lang,
                "title": page.title(),
                "navFirst": nav_link.inner_text(),
                "dims": dims,
            })
            ctx.close()

        # 2. Mobile 390px & 320px responsive layout + overflow menu language switching + keyboard nav
        for width, height in [(390, 844), (320, 568)]:
            ctx = browser.new_context(locale="en-US", viewport={"width": width, "height": height})
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.goto(base, wait_until="networkidle")
            expect(page.locator("html")).to_have_attribute("lang", "en")

            for loc in ["ja", "ko", "de", "fr", "zh-TW", "zh-CN", "en"]:
                page.locator(".menu-trigger").click()
                lang_btn = page.locator(f'.menu-language [data-locale="{loc}"]')
                expect(lang_btn).to_be_visible()
                lang_btn.click()
                expect(page.locator("html")).to_have_attribute("lang", loc, timeout=10000)
                page.wait_for_timeout(150)
                dims = assert_no_overflow(page, f"mobile-{width}-{loc}")
                if width == 390 and loc in ("ja", "ko", "de", "fr", "zh-TW"):
                    page.screenshot(path=out / f"mobile390-{loc}.png")
                if width == 320 and loc in ("de", "fr", "ja"):
                    page.screenshot(path=out / f"mobile320-{loc}.png")
                report["mobileLayouts"].append({"width": width, "locale": loc, "dims": dims})

            # Verify reload persistence
            page.locator(".menu-trigger").click()
            page.locator('.menu-language [data-locale="ja"]').click()
            expect(page.locator("html")).to_have_attribute("lang", "ja")
            page.reload(wait_until="networkidle")
            expect(page.locator("html")).to_have_attribute("lang", "ja")
            assert not errors, f"Mobile {width} errors: {errors}"
            ctx.close()

        # 3. Desktop header + footer Select keyboard interaction & persistence
        ctx = browser.new_context(locale="en-US", viewport={"width": 1280, "height": 840})
        page = ctx.new_page()
        page.goto(base, wait_until="networkidle")
        trigger = page.locator(".locale-select")
        trigger.focus()
        page.keyboard.press("Enter")
        page.locator('[role="option"][data-value="de"]').click()
        expect(page.locator("html")).to_have_attribute("lang", "de")
        # Switch via footer Select
        footer_select = page.locator(".footer-locale-select")
        footer_select.scroll_into_view_if_needed()
        footer_select.click()
        page.locator('[role="option"][data-value="fr"]').click()
        expect(page.locator("html")).to_have_attribute("lang", "fr")
        page.reload(wait_until="networkidle")
        expect(page.locator("html")).to_have_attribute("lang", "fr")
        report["persistence"] = {"headerSwitch": "de", "footerSwitch": "fr", "afterReload": "fr"}
        ctx.close()

        # 4. Multilingual search checks on /browse
        search_cases = [
            ("ja-JP", "ショパン ノクターン", "ショパン"),
            ("ko-KR", "쇼팽 녹턴", "쇼팽"),
            ("zh-TW", "蕭邦夜曲", "蕭邦"),
            ("de-DE", "Mondschein", "Moonlight"),
            ("fr-FR", "Clair de lune", "Clair de lune"),
        ]
        for browser_locale, term, expected_substring in search_cases:
            ctx = browser.new_context(locale=browser_locale, viewport={"width": 1280, "height": 840})
            page = ctx.new_page()
            page.goto(base + "/browse", wait_until="networkidle")
            search_input = page.locator(".record-search input")
            search_input.wait_for(timeout=10000)
            search_input.fill(term)
            results = page.locator(".browse-results .browse-row")
            results.first.wait_for(timeout=15000)
            count = results.count()
            first_text = results.first.inner_text()
            all_text = page.locator(".browse-results").inner_text()
            assert count > 0, f"No results for {term!r} ({browser_locale})"
            matched = expected_substring.lower() in all_text.lower()
            assert matched, f"Expected {expected_substring!r} in results for {term!r} ({browser_locale}): {first_text!r}"
            report["searches"].append({
                "locale": browser_locale,
                "term": term,
                "count": count,
                "firstResult": first_text.replace("\n", " | "),
                "matchedExpected": matched,
            })
            ctx.close()

        # 5. Music theory key labels on Transpose tool (using offline-bundled chopin_op9_2 in E♭ major)
        for loc, expected_eb, expected_b, expected_bb in [
            ("de", "Es-Dur", "H-Dur", "B-Dur"),
            ("fr", "Mi♭ majeur", "Si majeur", "Si♭ majeur"),
            ("ja", "変ホ長調", "ロ長調", "変ロ長調"),
            ("ko", "E♭ 장조", "B 장조", "B♭ 장조"),
            ("zh-TW", "E♭ 大調", "B 大調", "B♭ 大調"),
        ]:
            ctx = browser.new_context(locale="en-US", viewport={"width": 1280, "height": 840})
            page = ctx.new_page()
            page.add_init_script(f"localStorage.setItem('pianora.locale', {json.dumps(loc)});")
            page.goto(base + "/listen/chopin_op9_2/v1/", wait_until="networkidle")
            page.locator(".record-key").click()
            page.locator(".record-key-box .key-actions button").last.click()
            page.locator(".key-console").wait_for(timeout=60000)

            plates = page.locator(".specimen-plate .plate-key")
            expect(plates.first).to_have_text(expected_eb, timeout=30000)
            orig_key = plates.first.inner_text().replace("\n", "")
            # Step down 4 semitones (E♭ -> B natural) and 1 more (B -> B♭)
            step_down = page.locator(".tonic-step").first
            for _ in range(4):
                step_down.click()
            expect(plates.nth(1)).to_have_text(expected_b, timeout=5000)
            key_b = plates.nth(1).inner_text().replace("\n", "")
            step_down.click()
            expect(plates.nth(1)).to_have_text(expected_bb, timeout=5000)
            key_bb = plates.nth(1).inner_text().replace("\n", "")
            report["keyLabels"][loc] = {
                "orig": orig_key,
                "bNatural": key_b,
                "bFlat": key_bb,
                "expected": [expected_eb, expected_b, expected_bb],
            }
            if loc in ("de", "fr", "ja"):
                page.screenshot(path=out / f"transpose-{loc}.png")
            ctx.close()

        # 6. Static help pages for all 7 locales
        ctx = browser.new_context()
        page = ctx.new_page()
        for path, expected_lang in HELP_PATHS:
            resp = page.goto(base + path, wait_until="domcontentloaded")
            assert resp is not None and resp.status == 200, f"Help page {path} failed: {resp and resp.status}"
            expect(page.locator("html")).to_have_attribute("lang", expected_lang)
            report["helpPages"].append({"path": path, "lang": expected_lang, "title": page.title()})
        ctx.close()

        browser.close()

    (out / "report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))
    print("ALL MULTILINGUAL E2E CHECKS PASSED!")


if __name__ == "__main__":
    main()
