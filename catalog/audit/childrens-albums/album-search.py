"""Check the numbered pieces, the separate supplement and Chinese movement queries on a phone layout."""
from pathlib import Path
import json
import sys
from playwright.sync_api import expect, sync_playwright

origin, target = sys.argv[1:3]
out = Path(target)
out.mkdir(parents=True, exist_ok=True)
cases = [
    ("舒曼 Op. 68 第四十三首", 2707, 43),
    ("舒曼 Op. 68 第十九首", 2707, 19),
    ("舒曼 少年曲集 第十首", 2707, 10),
    ("舒曼 Op. 68 第二十首", 2707, 20),
    ("舒曼 Op. 68 第1首", 2707, 1),
    ("舒曼 Op. 68 第十八首", 2707, 18),
    ("Schumann Op. 68/32", 2707, 32),
    ("舒曼 Op. 68/44", 2707, -1),
    ("舒曼 小赋格", 2707, 40),
    ("舒曼 除夕之歌", 2707, 43),
    ("Schumann Bärentanz", 2707, 0),
    ("柴可夫斯基 儿童曲集 第二十四首", 19418, 24),
    ("柴可夫斯基 Op. 39 第二十二首", 19418, 22),
    ("Tchaikovsky Op. 39 No. 3", 19418, 3),
    ("Tchaikovsky Op. 39/25", 19418, -1),
    ("柴可夫斯基 云雀之歌", 19418, 22),
    ("柴可夫斯基 古老的法国歌曲", 19418, 16),
    ("月光第三乐章", 1458, 3),
    ("肖邦 Op. 9/2", 2312, 2),
    ("K.626b/16", 1081363, 0),
]
report = {"origin": origin, "results": [], "errors": []}
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(locale="zh-CN", viewport=dict(width=390, height=844), has_touch=True)
    page.on("pageerror", lambda e: report["errors"].append(str(e)[:120]))
    page.goto(origin + "/#works", wait_until="domcontentloaded")
    field = page.locator(".record-search input")
    grid = page.locator(".work-rows")
    expect(page.locator(".work-row").first).to_be_visible(timeout=60000)
    for i, (term, pid, pos) in enumerate(cases):
        field.fill("")
        expect(grid).to_have_attribute("data-query", "", timeout=15000)
        field.fill(term)
        page.wait_for_function("""q => document.querySelector('.work-rows')?.dataset.query === q ||
                                       document.querySelector('.repertoire-heading h2')?.textContent.trim().endsWith(' 0') ||
                                       document.querySelector('[role="status"]')?.textContent === '暂无匹配作品'""",
                               arg=term, timeout=12000)
        row = page.locator(f'.work-row[href="#works/{pid}"]')
        match = row.locator(".match").all_text_contents()
        found = row.count() == 1
        ok = found == (pos >= 0) and (pos <= 0 or len(match) == 1 and match[0].startswith(f"{pos}. "))
        report["results"].append(dict(query=term, page=pid, position=pos, found=found, match=match, passed=ok))
        if not ok or i in (0, 12):
            page.screenshot(animations="disabled", path=out/f"search-{i}.png")
        print(term, ok, str(match)[:55], flush=True)
    if "search-only" not in sys.argv:
        page.goto(origin + "/#works/2707", wait_until="domcontentloaded")
        show = page.get_by_role("button", name="展开全部分曲")
        expect(show).to_be_visible(timeout=30000)
        expect(page.locator(".movement")).to_have_count(32)
        show.focus()
        show.press("Enter")
        expect(page.locator(".movement")).to_have_count(43)
        expect(page.locator(".work-supplement li")).to_have_count(30)
        expect(page.locator(".work-supplement a, .work-supplement button")).to_have_count(0)
        expect(page.locator(".movement").nth(18)).to_contain_text("小浪漫曲")
        expect(page.locator(".movement").last).to_contain_text("除夕之歌")
        page.locator(".movement").last.evaluate("el => el.scrollIntoView({block: 'center'})")
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        page.screenshot(animations="disabled", path=out/"supplement.png")
        report["supplement"] = page.locator(".work-supplement li").all_text_contents()
        assert report["supplement"][0] == "Auf der Gondel" and "Mendelssohn" in report["supplement"][-1]
    browser.close()
(out/"album-search.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n")
assert all(r["passed"] for r in report["results"]) and not report["errors"]
