"""Check K. numbers with subdivisions, ordinary movement searches and Chinese titles in a real browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import sys, gzip, csv, json

origin, output = sys.argv[1:3]
out = Path(output)
out.mkdir(parents=True, exist_ok=True)
pages = {int(r["page"]) for r in csv.DictReader((Path(__file__).parent/"catalogue.tsv").open(), delimiter="\t")}
works = {w["id"]: w for w in json.load(gzip.open("catalog/works/index.json.gz")) if w["id"] in pages}
cases = [(w["zh"]+" "+w["cn"], str(w["id"])) for w in works.values()]
cases.extend([
    ("K.626b/16", "1081363"),
    ("K.626b/16/1", "1081363"),
    ("莫扎特 K 626b / 16", "1081363"),
    ("Mozart K.626b/16/2", "!1081363"),
    ("Mozart KV 626b/16", "1081363"),
    ("K.626b/17", "!1081363"),
    ("K.626b/1", "!1081363"),
    ("K.626b/160", "!1081363"),
    ("K.545/2", "k545"),
    ("肖邦 Op.9/2", "2312"),
    ("BWV893", "786915"),
    ("肖邦第二夜曲", "2312"),
    ("月光第三乐章", "1458"),
])
k545 = next(w for w in json.load(gzip.open("catalog/works/index.json.gz"))
            if w["author"].startswith("Mozart, Wolf") and "K.545" in w["title"] and "Sonata" in w["title"])
report = {}
with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel="chrome")
    page = chrome.new_page(locale="zh-CN", viewport=dict(width=390, height=844))
    page.goto(origin + "/#works", wait_until="domcontentloaded")
    field = page.locator(".record-search input")
    expect(page.locator(".work-row").first).to_be_visible(timeout=45000)
    for i, (term, pid) in enumerate(cases):
        if pid == "k545":
            pid = str(k545["id"])
        grid = page.locator(".work-rows")
        field.fill("")
        expect(grid).to_have_attribute("data-query", "", timeout=10000)
        field.fill(term)
        page.wait_for_function("""q => document.querySelector('.work-rows')?.dataset.query === q ||
                                    document.querySelector('.repertoire-heading h2')?.textContent.trim().endsWith(' 0') ||
                                    document.querySelector('[role="status"]')?.textContent === '暂无匹配作品'""",
                               arg=term, timeout=12000)
        ids = page.locator(".work-row").evaluate_all("rows=>rows.map(r=>r.hash.split('/')[1])")
        expected = pid.lstrip("!")
        ok = (expected in ids) == (not pid.startswith("!"))
        if ok and term in ("K.545/2","肖邦 Op.9/2","月光第三乐章"):
            part = 3 if term == "月光第三乐章" else 2
            result = page.locator('.work-row[href="#works/'+pid+'"] .match')
            ok = bool(result.count()) and str(part) in result.inner_text()
        report[term] = dict(target=pid, first=ids[:3], passed=ok)
        if not ok or term=="K.626b/16":
            page.screenshot(path=out/f"case-{i}.png")
        print(term, pid, ok, ids[:2], flush=True)
    chrome.close()
(out/"search.json").write_text(json.dumps(report, indent=2, ensure_ascii=False)+"\n")
assert all(r["passed"] for r in report.values())
