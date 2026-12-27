"""Verify discovery, source albums, complete queues and keyboard navigation in Chrome."""

from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import csv
import gzip
import json
import re
import sys

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
from control_actions import choose_language

origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
rows = defaultdict(list)
for row in csv.DictReader((Path(__file__).parent / "catalogue.tsv").open(), delimiter="\t"):
    rows[row["page"]].append(row)
albums = {a["id"]: a for a in json.load(open("catalog/works/albums.json"))}
artists = dict(
    Beethoven="贝多芬",
    Mussorgsky="穆索尔斯基",
    Clementi="克莱门蒂",
    Bach="巴赫",
    Scriabin="斯克里亚宾",
    Liszt="李斯特",
    Schumann="舒曼",
    Rachmaninoff="拉赫玛尼诺夫",
    Satie="萨蒂",
)
terms = {
    "3267": "二部创意曲",
    "3268": "三部创意曲",
    "180600": "六首小前奏曲",
    "4215": "Gymnopédies",
    "2187": "Op.3",
}
report = dict(origin=origin, pages={}, indexes={}, errors=[])
indexes = {}


def remember_index(response):
    for path, pattern in [
        ("albums.json", r"/assets/albums-[^/]+\.json$"),
        ("index.json.gz", r"/assets/index\.json-[^/]+\.gz$"),
    ]:
        if re.search(pattern, response.url) and response.ok:
            indexes[path] = response.url


def snap(page, name):
    page.evaluate("document.fonts.ready")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), name
    page.screenshot(path=out / (name + ".png"), animations="disabled")


def search(page, section, term, selector):
    page.locator(".record-search input").fill(term)
    grid = page.locator(".set-grid" if section == "albums" else ".work-rows")
    # A cold start downloads and decodes the complete work index.
    expect(grid).to_have_attribute("data-query", term, timeout=60000)
    expect(grid.locator(selector)).to_be_visible()


def browse(page):
    for section in ("albums", "works"):
        page.goto(origin + "/#" + section, wait_until="domcontentloaded")
        for pid, items in rows.items():
            album = albums[items[0]["album"]]
            artist = artists[album["composer"]]
            term = artist + " " + terms.get(pid, items[0]["catalogue"])
            selector = "#set-" + album["id"] if section == "albums" else f'.work-row[href="#works/{pid}"]'
            search(page, section, term, selector)
            report["pages"].setdefault(pid, {})[section] = term
        page.locator(".record-search input").fill("")
    for pid, items in rows.items():
        album = albums[items[0]["album"]]
        page.goto(origin + "/#works/" + pid, wait_until="domcontentloaded")
        expect(page.locator('.work-albums a[href="#albums/' + album["id"] + '"]').first).to_be_visible()
        expect(page.locator(".work-play")).to_have_count(len(items))
        gaps = {"2592": 6, "7506": 3}.get(pid, 0)
        state = "partial" if gaps else "complete"
        expect(page.locator(".movement")).to_have_count(len(items) + gaps)
        if gaps:
            actual = page.locator(".movement").evaluate_all(
                "items => items.map((el,i)=>el.querySelector('.work-play') ? i+1 : 0).filter(Boolean)"
            )
            assert actual == (list(range(7, 13)) if pid == "2592" else [1, 2, 3]), actual
        expect(page.locator(".work-feature .work-badge." + state)).to_be_visible()
        expect(page.locator(".movement .missing")).to_have_count(gaps)
        expect(page.get_by_role("heading", name="相关谱本")).to_have_count(0)
        report["pages"][pid].update(state=state, playable=len(items), gaps=gaps)
        if pid in ("3722", "2592", "7506", "2982", "6617"):
            snap(page, "work-" + pid)
    for pid, count in [(738107, 30), (738208, 1), (808961, 1), (1045426, 1)]:
        page.goto(origin + "/#works/" + str(pid), wait_until="domcontentloaded")
        expect(page.locator(".work-play")).to_have_count(count)
        if pid == 738107:
            for slug in ("bach-inventions", "bach-sinfonias"):
                expect(page.locator('.work-albums a[href="#albums/' + slug + '"]').first).to_be_visible()
        report.setdefault("related", {})[str(pid)] = count
    verified = 0
    for composer in artists:
        page.goto(origin + "/#composers/" + composer, wait_until="domcontentloaded")
        expect(page.locator(".composer-hero h1")).to_contain_text(artists[composer])
        shelf = page.locator(".composer-albums")
        expect(shelf).to_be_visible()
        more = shelf.get_by_role("button", name="更多作品集")
        for _ in range(10):
            if not more.count():
                break
            more.click()
        wanted = {
            items[0]["album"] for items in rows.values() if albums[items[0]["album"]]["composer"] == composer
        }
        visible = shelf.locator(".set-card").evaluate_all("cards => cards.map(c=>c.hash.split('/')[1])")
        assert wanted and wanted <= set(visible) and len(visible) == len(set(visible)), (
            composer,
            wanted - set(visible),
        )
        verified += len(wanted)
    report["composerAlbums"] = verified
    assert set(indexes) == {"albums.json", "index.json.gz"}
    for name, url in indexes.items():
        # Chrome can evict a large response body before all searches have completed.
        response = page.request.get(url, timeout=90000, max_retries=2)
        assert response.ok, url
        data = response.body()
        expected = (Path("catalog/works") / name).read_bytes()
        if name.endswith(".gz"):
            expected = gzip.decompress(expected)
            if data.startswith(b"\x1f\x8b"):
                data = gzip.decompress(data)
        assert data == expected, name
        report["indexes"][name] = dict(url=response.url, uncompressedSha256=sha256(data).hexdigest())


def skip(page):
    slug = rows["6617"][0]["album"]
    page.goto(origin + "/#albums/" + slug, wait_until="domcontentloaded")
    expect(page.locator(".set-play")).to_have_count(17)
    page.locator(".set-play").nth(1).press("Enter")
    report["keyboard"] = []
    for button, position, label in [
        ("", 2, "第二乐章"),
        ("albumNext", 3, "第三乐章"),
        ("albumNext", 4, "第一乐章"),
        ("albumPrevious", 3, "第三乐章"),
    ]:
        if button:
            page.locator("#" + button).press("Enter")
        expect(page.locator("#albumTrack")).to_have_text(f"{position:02} / 17", timeout=70000)
        expect(page.locator(".piece-album .album-link")).to_have_attribute("href", "#albums/" + slug)
        expect(page.locator(".follow-system").first).to_be_visible(timeout=70000)
        expect(page.locator("#albumNext")).to_be_enabled()
        title = page.locator(".piece-name h1").inner_text()
        assert label in title, title
        report["keyboard"].append(dict(position=position, title=title, sleeve=slug))
    page.locator(".piece-album .album-link").press("Enter")
    expect(page.locator(".set-play")).to_have_count(17)

    page.goto(origin + "/#albums/bach-goldberg", wait_until="domcontentloaded")
    expect(page.locator(".set-play")).to_have_count(31)
    page.locator(".set-actions").get_by_role("button", name="顺序播放", exact=True).press("Enter")
    picker = page.locator("#albumTrack")
    expect(picker).to_have_text("01 / 31", timeout=70000)
    picker.press("Enter")
    page.get_by_role("listbox").locator("[role=option]").last.click()
    expect(picker).to_have_text("31 / 31", timeout=70000)
    expect(page.locator(".cancel-queue")).to_contain_text("余 1 首")
    page.locator("#albumNext").press("Enter")
    expect(picker).to_have_text("01 / 31", timeout=70000)
    expect(page.locator(".cancel-queue")).to_have_count(0)
    expect(page.locator("#sourceDownload")).to_have_attribute("download", "bach_goldberg_aria_BWV988.ly")
    report["returnByKeyboard"] = True


def touch(page):
    slug = rows["3722"][0]["album"]
    page.goto(origin + "/#albums/" + slug, wait_until="domcontentloaded")
    choose_language(page, "en")
    expect(page.locator(".set-play")).to_have_count(16)
    labels = page.locator(".set-tracks .set-name")
    for i in (4, 10, 13):
        expect(labels.nth(i)).to_contain_text("Mutopia · CC BY-SA 4.0")
    snap(page, "mobile-pictures")
    page.locator(".set-play").nth(13).tap()
    expect(page.locator("#albumTrack")).to_have_text("14 / 16", timeout=70000)
    expect(page.locator(".follow-system").first).to_be_visible(timeout=70000)
    expect(page.locator(".piece-name h1")).to_contain_text("Cum mortuis")
    expect(page.locator(".source-meta")).to_contain_text("Knute Snortum")
    for name in ("Mutopia", "CC BY-SA 4.0"):
        page.locator(".piece-credits").get_by_role("link", name=name, exact=True).tap(trial=True)
    snap(page, "mobile-mortuis")
    report["englishTouch"] = True


def partial_works(page):
    report["mobilePlayable"] = {}
    for pid, slots in [("7506", [1, 2, 3]), ("2592", list(range(7, 13)))]:
        page.goto(origin + "/#works/" + pid, wait_until="domcontentloaded")
        expect(page.locator(".work-feature .work-badge.partial")).to_be_visible(timeout=60000)
        expect(page.locator(".movement .missing")).to_have_count(len(slots))
        active = page.locator(".movement").evaluate_all(
            "items => items.map((el,i)=>el.querySelector('.work-play') ? i+1 : 0).filter(Boolean)"
        )
        assert active == slots, (pid, active)
        report["mobilePlayable"][pid] = active
        slug = rows[pid][0]["album"]
        link = page.locator('.work-albums a[href="#albums/' + slug + '"]').first
        expect(link).to_be_visible(timeout=60000)
        snap(page, "mobile-work-" + pid)
        link.tap()
        expect(page.locator(".set-play")).to_have_count(len(slots))


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    report["browser"] = browser.version
    page = browser.new_page(locale="zh-CN", viewport=dict(width=1320, height=1024))
    page.set_default_timeout(25000)
    page.on("response", remember_index)
    page.on("pageerror", lambda exc: report["errors"].append(str(exc)[:200]))
    try:
        browse(page)
        skip(page)
        page.close()
        page = browser.new_page(locale="en-US", viewport=dict(width=390, height=844), has_touch=True)
        page.on("pageerror", lambda exc: report["errors"].append(str(exc)[:200]))
        touch(page)
        page.close()
        page = browser.new_page(locale="zh-CN", viewport=dict(width=375, height=812), has_touch=True)
        page.on("pageerror", lambda exc: report["errors"].append(str(exc)[:200]))
        partial_works(page)
        assert len(report["pages"]) == 20 and not report["errors"]
        report["passed"] = True
        print("20 work pages, 20 albums, 4 related pages, keyboard and mobile passed")
    except Exception:
        print(page.url, flush=True)
        page.screenshot(path=out / "browse-failure.png")
        raise
    finally:
        (out / "browse.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        browser.close()
