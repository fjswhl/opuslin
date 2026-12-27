"""Check solo works, collaborators, movement numbers and Chinese album searches in Chrome."""
from pathlib import Path
import csv
import json
import sys
from playwright.sync_api import expect, sync_playwright

origin, target = sys.argv[1:]
out = Path(target)
out.mkdir(parents=True, exist_ok=True)
pages = {int(r["page"]): r["album"] for r in csv.DictReader(
    (Path(__file__).parent / "catalogue.tsv").open(), delimiter="\t")}
cases = [
    ("普莱斯 洗衣妇的一天", 1087323, 0),
    ("Price Washerwoman", 1087323, 0),
    ("普莱斯 洗衣盆边的遐想", 1087323, 2),
    ("普莱斯 暮影", 1087323, 4),
    ("乔普林 向日葵慢舞", 13254, 0),
    ("乔普林 枫叶拉格", 6700, 0),
    ("Joplin The Entertainer", 6701, 0),
    ("乔普林 斯怀普西", 205387, 0),
    ("Joplin Heliotrope Bouquet", 13278, 0),
    ("乔普林 和声俱乐部圆舞曲", 13295, 0),
    ("Joplin Pleasant Moments", 13283, 0),
    ("Joplin School of Ragtime", 13301, 0),
    ("乔普林 墨西哥小夜曲", 13284, 0),
]
works = [
    ("斯科特·海登 向日葵慢舞", 13254, 0),
    ("阿瑟·马歇尔", 205387, 0),
    ("Louis Chauvin", 13278, 0),
    ("路易斯·肖万", 13278, 0),
    ("乔普林 娱乐家", 6701, 0),
    ("乔普林 拉格泰姆学校", 13301, 0),
    ("普莱斯 洗衣妇的一天 第三首", 1087323, 3),
    ("普莱斯 洗衣妇的一天 第五首", 1087323, -1),
    ("乔普林 小夜曲", 13284, 0),
    ("拉赫玛尼诺夫 Op. 3 小夜曲", 5664, 5),
    ("德彪西 给洋娃娃的小夜曲", 2387, 3),
    ("德彪西 中断的小夜曲", 2394, 9),
    ("肖邦 Op. 9 第二夜曲", 2312, 2),
    ("乔普林 夜曲", 13284, -1),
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
    browser.close()
(out/"search.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n")
assert all(r["passed"] for r in report["results"]) and not report["errors"]
