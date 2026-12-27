"""Run from the repository root with Playwright and Chrome. Use an empty browser profile."""
import json
from pathlib import Path
import sys
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

origin, directory = sys.argv[1:3]
out = Path(directory)
out.mkdir(exist_ok=True, parents=True)
sid, album = "nifc_05ab2b3304e990", "badarzewska-3b36f3f72264"
zh, en = "少女的祈祷", "The Maiden's Prayer"
score = next(s for s in json.load(open("catalog/collections/nifc-piano.json"))["scores"] if s["id"] == sid)
report = dict(origin=origin, score=sid, queries=[], errors=[])
work = '.work-row[href="#works/29277"]'
shelf = f'.set-card[href="#albums/{album}"]'
stand = f'a[href="#stand/score/{sid}"]'


def visit(route):
    context = browser.new_context(locale="zh-CN", viewport=dict(width=390, height=844), has_touch=True)
    page = context.new_page()
    page.on("pageerror", lambda error: report["errors"].append(str(error)[:160]))
    page.goto(origin + "/#" + route, wait_until="domcontentloaded")
    field = page.locator(".record-search input")
    field.wait_for(state="attached")
    if not field.is_visible():
        page.locator(".search-toggle").tap()
    return page


def capture(page, name):
    page.wait_for_function("!document.documentElement.hasAttribute('data-motion')")
    page.evaluate("document.fonts.ready")
    page.screenshot(path=out / (name + ".png"), animations="disabled")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")


def seed_old_cache(page):
    # Only this disposable Chrome profile gets the previous empty result and French-only metadata.
    page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=60000)
    cached = dict(score, url="/api/catalog/files/" + score["sha256"] + ".mxl")
    page.evaluate("""async ({q, score}) => {
      const cache = await caches.open('pianora-pwa-catalog-v1');
      const put = (url, data) => cache.put(url, Response.json(data, {headers: {Date: new Date().toUTCString()}}));
      await put('/api/catalog/scores?' + new URLSearchParams({q}), {items: [], total: 0, next: null});
      await put('/api/catalog/scores/' + score.id, score);
    }""", dict(q=zh, score=cached))


def query(page, term):
    def score_search(response):
        url = urlsplit(response.url)
        params = parse_qs(url.query)
        return url.path == "/api/catalog/scores" and params.get("q") == [term] and "view" not in params

    with page.expect_response(score_search, timeout=45000) as response:
        page.locator(".record-search input").fill(term)
    data = response.value.json()
    if term == zh:
        assert response.value.from_service_worker
        report["searchRevision"] = parse_qs(urlsplit(response.value.url).query)["titles"][0]
    ids = [s["id"] for s in data["items"]]
    print(term, data["total"], sid in ids, flush=True)
    assert sid in ids
    if term in (zh, "少女的祈禱", "少女祈祷", "《少女的祈祷》"):
        assert ids == [sid] and data["total"] == 1
    expect(page.locator(".work-rows")).to_have_attribute("data-query", term, timeout=30000)
    expect(page.locator(".set-grid")).to_have_attribute("data-query", term, timeout=30000)
    expect(page.locator(work)).to_contain_text(zh)
    expect(page.locator(shelf)).to_contain_text("巴达捷夫斯卡")
    card = page.locator(".catalog-row").filter(has=page.locator(stand))
    expect(card.locator("h3")).to_have_text(zh)
    report["queries"].append(dict(term=term, total=data["total"], work=29277, album=album))


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = visit("library")
    seed_old_cache(page)
    for term in (zh, "少女的祈禱", "少女祈祷", "《少女的祈祷》", "巴达捷夫斯卡 少女的祈祷",
                 "巴达捷夫斯卡少女的祈祷", "少女祈禱", "La prière d'une vierge", en, "The Maiden’s Prayer", "少女的祈祷 Op. 4"):
        query(page, term)
        if term == zh:
            capture(page, "search")
    # A separate tab reads the saved metadata without the search tab's in-memory results.
    tab = page.context.new_page()
    tab.on("pageerror", lambda error: report["errors"].append(str(error)[:160]))
    tab.goto(origin + "/#stand/score/" + sid, wait_until="domcontentloaded")
    expect(tab.locator(".stand-title h1")).to_have_text(zh, timeout=45000)
    report["cachedStandTitle"] = tab.locator(".stand-title h1").inner_text()
    tab.close()
    page.context.close()

    page = visit("composers")
    page.locator(".record-search input").fill("巴达捷夫斯卡")
    expect(page.locator('[id="composer-Bądarzewska"]')).to_be_visible(timeout=30000)
    page.context.close()

    page = visit("records")
    # An old favourite still holds the French title from the published source.
    favorite = {k: score[k] for k in ("id", "name", "nameEn", "composer")}
    page.evaluate("f => localStorage.setItem('pianora.favoriteScores.v1', JSON.stringify([f]))", favorite)
    page.reload(wait_until="domcontentloaded")
    page.locator(".music-group .favorite").wait_for()
    if not page.locator(".record-search input").is_visible():
        page.locator(".search-toggle").tap()
    page.locator(".record-search input").fill(zh)
    expect(page.locator(".music-group").locator(stand)).to_have_count(1)
    expect(page.locator(".music-caption h3")).to_have_text(zh)
    page.context.close()

    page = visit("albums")
    page.locator(".record-search input").fill(zh)
    page.locator(shelf).tap(timeout=45000)
    tracks = page.locator(".set-tracks li")
    expect(tracks).to_have_count(7, timeout=30000)
    expect(tracks.first).to_contain_text(zh)
    expect(tracks.first.locator(stand)).to_have_count(1)
    expect(page.locator(".set-tracks").locator(stand)).to_have_count(1)
    capture(page, "album")
    page.context.close()

    page = visit("works")
    page.locator(".record-search input").fill(zh)
    page.locator(work).press("Enter", timeout=45000)
    expect(page.locator(".work-feature h1")).to_have_text(zh, timeout=30000)
    expect(page.locator(".work-music").locator(stand)).to_have_count(1)
    expect(page.locator(".work-feature")).not_to_contain_text("待补谱")
    capture(page, "work")
    page.locator(".work-music .work-play").tap()
    download = page.locator("#sourceDownload")
    expect(download).to_have_attribute("download", Path(score["file"]).name, timeout=90000)
    expect(page.locator(".piece-name h1")).to_have_text(zh)
    expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
    slider = page.locator("#seekSlider")
    page.wait_for_function("Number(document.querySelector('#seekSlider').value) > 0.5", timeout=60000)
    digest = download.evaluate("""async a => {
      const res = await fetch(a.href);
      if (!res.ok) throw Error(res.status);
      const hash = await crypto.subtle.digest('SHA-256', await res.arrayBuffer());
      return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('');
    }""")
    assert digest == score["sha256"]
    duration = float(slider.get_attribute("max"))
    target = round(duration - 9, 1)
    slider.fill(str(target))
    page.wait_for_function("""t => Number(document.querySelector('#seekSlider').value) > t + .4 &&
        Number(document.querySelector('.follow-highlight')?.dataset.bar) > 35""", arg=target)
    report.update(sha256=digest, duration=duration, seek=float(slider.input_value()),
                  bar=int(page.locator(".follow-highlight").get_attribute("data-bar")))
    capture(page, "play")
    page.locator("#playBtn").click()
    page.context.close()
    browser.close()
assert not report["errors"], report["errors"]
(out / "verified.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
