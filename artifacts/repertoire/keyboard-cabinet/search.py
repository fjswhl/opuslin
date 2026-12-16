"""Verify keyboard repertoire, composers and multilingual aliases in Chrome."""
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
    ("杜塞克 简易奏鸣曲", 165508, 0),
    ("Dussek Op 46", 165508, 0),
    ("巴赫 H 291", 586215, 0),
    ("Bach Fantasia H 291", 586215, 0),
    ("赖歇 逆行和声", 652262, 0),
    ("Reicha Harmonie retrograde", 652262, 0),
    ("Bruckner WAB 119", 496104, 0),
    ("Bruckner WAB 122", 696232, 0),
    ("Hiller Reverie", 876037, 0),
    ("Arnold Mendelssohn Albumblatt", 149036, 0),
    ("Josephine Lang Apollo", 1011708, 0),
]
works = [
    ("杜西克 六首简易奏鸣曲", 165508, 0),
    ("CPE Bach Wq 61", 586215, 0),
    ("雷哈 音乐回文", 652262, 0),
    ("布鲁克纳 施蒂里亚舞曲", 696232, 0),
    ("希勒 遐想曲", 876037, 0),
    ("阿诺德 门德尔松 纪念册页", 149036, 0),
    ("朗 阿波罗进行曲", 1011708, 0),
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
