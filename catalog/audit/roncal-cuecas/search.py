"""Check bilingual search, the printed running order and four related work pages in Chrome."""
from pathlib import Path
import csv
import re
import json
import sys
from playwright.sync_api import expect, sync_playwright

origin, target = sys.argv[1:]
out = Path(target)
out.mkdir(parents=True, exist_ok=True)
pages = {int(r["page"]): r["album"] for r in csv.DictReader(
    (Path(__file__).parent / "catalogue.tsv").open(), delimiter="\t")}
cases = [
    ("龙卡尔 库埃卡", 1380445, 0),
    ("Roncal Cuecas", 1380445, 0),
    ("龙卡尔 钢琴课", 1380445, 8),
    ("龙卡尔 暴风雨之夜", 1380445, 4),
    ("Roncal Leccion de Piano", 1380445, 8),
    ("Roncal Soledad", 1380445, 20),
    ("龙卡尔 小西梅翁", 1380445, 10),
    ("龙卡尔 泪水", 1380445, 12),
]
works = [
    ("玻利维亚民族音乐", 1380445, 0),
    ("龙卡尔 库埃卡 第十六首", 1380445, 16),
    ("龙卡尔 库埃卡 第二十首", 1380445, 20),
    ("龙卡尔 库埃卡 第二十一首", 1380445, -1),
    ("龙卡尔 离别", 1110244, 0),
    ("龙卡尔 微风", 1116025, 0),
    ("龙卡尔 胡莉娅", 1125971, 0),
    ("Roncal Noche Tempestuosa", 1137740, 0),
]
report = dict(origin=origin, results=[], errors=[])
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(locale="zh-CN", viewport=dict(width=390, height=844), has_touch=True)
    page.on("pageerror", lambda exc: report["errors"].append(str(exc)[:180]))
    for section in ("albums", "works"):
        album = section == "albums"
        page.goto(origin + "/#" + section, wait_until="domcontentloaded")
        field = page.locator(".record-search input")
        grid = page.locator(".set-grid" if album else ".work-rows")
        expect(page.locator(".set-card" if album else ".work-row").first).to_be_visible(timeout=60000)
        for i, (term, pid, pos) in enumerate(cases if album else cases + works):
            field.fill("")
            expect(grid).to_have_attribute("data-query", "", timeout=15000)
            field.fill(term)
            if album:
                expect(grid).to_have_attribute("data-query", term)
            else:
                page.wait_for_function("""q => document.querySelector('.work-rows')?.dataset.query === q ||
                    document.querySelector('[role="status"]')?.textContent === '暂无匹配作品'""", arg=term, timeout=8000)
            row = grid.locator("#set-" + pages[pid] if album else f'.work-row[href="#works/{pid}"]')
            match = row.locator(".match").all_text_contents()
            found = row.count() == 1
            ok = found == (pos >= 0) and (album or pos <= 0 or len(match) == 1 and match[0].startswith(f"{pos}. "))
            report["results"].append(dict(section=section, query=term, page=pid,
                                          position=pos, found=found, match=match, passed=ok))
            if not ok or i in (0, 4, 12, 15):
                page.screenshot(animations="disabled", path=out/f"{section}-{i}.png")
            print(section, term, ok, str(match)[:65], flush=True)
        field.fill("")
    report["individual"] = {}
    for pos, pid in enumerate((1110244, 1116025, 1125971, 1137740), 1):
        sid = f"roncal_cueca_{pos:02}"
        page.goto(origin + "/#works/" + str(pid), wait_until="domcontentloaded")
        expect(page.locator('.work-albums a[href="#albums/' + pages[1380445] + '"]').first).to_be_visible(timeout=45000)
        expect(page.locator(".movement")).to_have_count(1)
        expect(page.locator(".work-actions a")).to_have_attribute("href", re.compile(sid))
        expect(page.locator(".work-play")).to_be_enabled()
        report["individual"][str(pid)] = sid
        page.screenshot(path=out/f"work-{pid}.png", animations="disabled")
    browser.close()
(out/"search.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n")
assert all(r["passed"] for r in report["results"]) and not report["errors"]
