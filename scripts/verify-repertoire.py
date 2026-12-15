"""Exercise discovery, navigation, fallback and actual score playback in Chromium."""
import json
import os
from pathlib import Path
import re
import sys
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import expect, sync_playwright

from control_actions import choose_option, choose_language

origin = sys.argv[1].rstrip("/")
out = Path(sys.argv[2])
out.mkdir(exist_ok=True, parents=True)
report = {"search": {}, "played": [], "layouts": []}
source = json.loads(Path("catalog/works/sources.json").read_text())
index = re.compile(r"/index\.json(?:-[\w-]+)?\.gz(?:\?|$)")
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("PIANORA_BROWSER", "chrome"))
    report["browser"] = browser.version
    page = browser.new_page(viewport={"width": 1340, "height": 900}, has_touch=True)
    page.set_default_timeout(12000)
    fired, errors = [], []
    page.on("pageerror", lambda error: errors.append(str(error)[:250]))
    page.on("request", lambda r: fired.append(r.url) if index.search(r.url) and "import" not in r.url else None)
    page.add_init_script("""window.notes=0;
        Object.defineProperty(navigator, 'globalPrivacyControl', {value:true});
        const send=MessagePort.prototype.postMessage;
        MessagePort.prototype.postMessage=function(...a){ if(a[0]?.type==='noteOn') window.notes++;
        return send.apply(this,a) };""")
    field = page.locator(".record-search input")
    rows = page.locator(".work-row")
    def snap(name):
        page.evaluate("document.fonts.ready")
        width, content = page.evaluate("[innerWidth,document.documentElement.scrollWidth]")
        page.screenshot(path=out/(name+".png"), animations="disabled")
        assert content <= width + 1, (name, width, content)
        report["layouts"].append([name, width])
        print(name, flush=True)

    def lookup(query, pid):
        field.fill(query)
        expect(page.locator(".work-rows")).to_have_attribute("data-query", query, timeout=15000)
        expect(rows.first).to_have_attribute("href", "#works/"+pid, timeout=15000)
        report["search"][query] = page.locator(".repertoire-heading h2").inner_text()
    try:
        page.goto(origin+"/#library", wait_until="domcontentloaded")
        expect(page.locator(".library")).to_be_visible()
        assert not fired
        lookup("肖邦夜曲", "2312")
        snap("search")
        page.locator(".work-preview a[href='#works']").press("Enter")
        expect(page).to_have_url(origin+"/#works")
        lookup("肖邦 夜曲", "2312")
        assert report["search"]["肖邦夜曲"] == report["search"]["肖邦 夜曲"]
        lookup("Chopin Op.9/2", "2312")
        expect(rows).to_have_count(1)
        rows.first.press("Enter")
        expect(page.locator(".movement.chosen")).to_contain_text("第二夜曲")
        expect(page.locator(".movement").first).to_contain_text("第一夜曲")
        snap("nocturnes")
        page.locator(".work-back").click()
        lookup("月光", "1458")
        expect(page.locator(".work-row[href='#works/2397'] .match")).to_contain_text("月光")
        for q, pid in [("降E大调夜曲","2312"), ("肖邦第二夜曲","2312"), ("月光第三乐章","1458"),
                       ("Debussy Preludes","2394"), ("BWV893","786915"), ("Bethena","13269")]:
            lookup(q,pid)
        field.fill("Op.90")
        field.fill("no such work abcdefghi")
        expect(page.get_by_text("暂无匹配作品",exact=True)).to_be_visible()
        field.fill("")
        expect(page.locator(".repertoire-heading h2")).to_contain_text(f"{source['totals']['works']:,}")
        snap("desktop")
        first = rows.first.get_attribute("href")
        page.get_by_role("button",name="下一页").click()
        expect(rows.first).not_to_have_attribute("href",first)
        page.get_by_role("button",name="上一页").click()
        expect(rows.first).to_have_attribute("href",first)
        page.set_viewport_size({"width":390,"height":844})
        choose_option(page.get_by_role("combobox",name="收录状态"),"missing")
        choose_option(page.get_by_role("combobox",name="编制"),"钢琴独奏")
        expect(rows.first).to_contain_text("待补谱")
        rows.first.tap()
        expect(page.locator(".work-body")).to_be_visible()
        expect(page.locator(".work-play")).to_have_count(0)
        expect(page.locator(".work-related .movement button")).to_have_count(3)
        expect(page.locator(".work-body aside a").first).to_have_attribute("href", re.compile("https://imslp.org/wiki/"))
        snap("missing-mobile")
        page.locator(".work-back").tap()
        page.get_by_role("button",name="清除筛选").tap()
        lookup("德彪西前奏曲","2394")
        rows.first.tap()
        # All twelve preludes in Book I are available. Do not prefill a false gap.
        expect(page.locator(".movement .work-play")).to_have_count(12)
        expect(page.locator(".movement .missing")).to_have_count(0)
        issue = urlsplit(page.get_by_role("link",name="参与校谱").get_attribute("href"))
        assert issue.netloc == 'github.com' and issue.path == '/fjswhl/opuslin/issues/new'
        fields = parse_qs(issue.query)
        assert '2394' in fields['title'][0] and '待补谱' not in fields['body'][0]
        assert '分曲、乐章或小节位置' in fields['body'][0] and 'https://imslp.org/' in fields['body'][0]
        report["reviewURL"] = issue.path
        report["reviewDraft"] = fields
        snap("review-mobile")
        page.locator(".work-back").tap()
        page.set_viewport_size({"width":320,"height":700})
        choose_language(page,"en")
        expect(page.locator(".repertoire-heading h2")).to_contain_text("Work catalogue")
        lookup("Debussy Preludes","2394")
        snap("english-narrow")
        choose_language(page,"zh-CN")
        page.set_viewport_size({"width":1320,"height":880})
        for pid, item, expected in [('2312',0,'Op. 9'),('2312',1,'降 E 大调夜曲'),('786915',0,'893'),
                                    ('786915',1,'893'),('13269',0,'贝蒂娜'),('1458',1,'第二乐章')]:
            page.goto(origin+"/#works/"+pid, wait_until="domcontentloaded")
            expect(page.locator(".work-body")).to_be_visible()
            page.evaluate("window.notes=0")
            page.locator(".work-play").nth(item).click()
            if pid == "2312" and item == 1:
                expect(page.locator(".listening-record h1")).to_contain_text(expected)
                expect(page.locator(".listening-view .follow-system").first).to_be_visible(timeout=30000)
                page.wait_for_function("document.querySelector('audio').currentTime > .5")
                assert page.url.endswith("#listen/chopin_op9_2/v1")
                report["played"].append({"page":pid, "edition":item, "recording":"chopin_op9_2",
                    "clock":page.locator("audio").first.evaluate("e=>e.currentTime")})
                page.locator(".record-bar .sample-play").click()
                snap("play-"+pid+"-"+str(item))
                page.go_back()
                expect(page.locator(".work-body")).to_be_visible()
                continue
            expect(page.locator(".piece-name h1")).to_contain_text(expected,timeout=90000)
            expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
            page.wait_for_function("Number(document.querySelector('#seekSlider')?.value)>.5 && window.notes>0",timeout=45000)
            report["played"].append({"page":pid,"edition":item,"title":page.locator(".piece-name h1").inner_text(),
                                    "notes":page.evaluate("window.notes"),"clock":page.locator("#seekSlider").input_value()})
            page.locator("#playBtn").click()
            snap("play-"+pid+"-"+str(item))
            page.go_back()
            expect(page.locator(".work-body")).to_be_visible()
        # A warmed production service worker can satisfy the request out of cache.
        # Simulate a genuine first visit with a network failure on the index alone.
        page = browser.new_page(service_workers="block")
        page.on("pageerror", lambda error: errors.append(str(error)[:250]))
        def interrupt(route):
            if "import" in route.request.url:
                route.continue_()
            else:
                report["interrupted"] = urlsplit(route.request.url).path
                route.abort()
        page.context.route(index, interrupt)
        page.goto(origin+"/#works", wait_until="domcontentloaded")
        expect(page.get_by_role("alert").filter(has_text="作品目录加载失败")).to_be_visible(timeout=15000)
        assert report["interrupted"]
        snap("retry")
        page.context.unroute(index)
        page.locator(".repertoire").get_by_role("button",name="重试").click()
        expect(page.locator(".work-row").first).to_be_visible(timeout=20000)
        report["recovery"] = True
        assert not errors, errors
        (out/"failure.png").unlink(missing_ok=True)
    except Exception:
        page.screenshot(path=out/"failure.png")
        print(page.locator("body").inner_text()[:450], flush=True)
        raise
    finally:
        report["errors"] = errors
        (out/"walkthrough.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
        browser.close()
