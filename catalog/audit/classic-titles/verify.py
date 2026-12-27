"""End-to-end check for search, work links, albums, the reader and pre-existing favourites."""
import argparse
import csv
import json
from pathlib import Path
from time import monotonic, sleep
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("origin")
cli.add_argument("destination", type=Path)
cli.add_argument("--scope", type=Path, default=Path(__file__).resolve().parent)
cli.add_argument("--legacy", action="store_true", help="Run against the former three-column discovery view")
cli.add_argument("--maiden", action="store_true", help="Also check Chinese variants of The Maiden's Prayer")
cli.add_argument("--desktop", action="store_true")
cli.add_argument("--terms", nargs="*")
args = cli.parse_args()
out = args.destination
out.mkdir(parents=True, exist_ok=True)
base = args.scope
rows = list(csv.DictReader((base / "catalogue.tsv").open(), delimiter="\t"))
titles = json.loads(Path("catalog/score-titles.json").read_text())
song_ids = {s["id"] for s in json.loads(Path("catalog/collections/songs-without-words.json").read_text())["scores"]}
extra = {
    "雨滴": 1, "肖邦雨滴": 1, "Raindrop": 1, "离别练习曲": 2, "黑键": 3, "革命": 4,
    "小犬圆舞曲": 5, "一分钟圆舞曲": 5, "英雄波洛奈兹": 6, "军队波洛奈兹": 7,
    "冬风": 8, "肖邦 蝴蝶": 9, "Papillon Op 43": 10, "婚礼日": 11,
    "麦克道威尔 致野玫瑰": 12, "To a Wild Rose": 12, "水的嬉戏": 13, "Jeux d'eau": 13,
    "亡公主的帕凡舞曲": 14, "致爱丽丝": 15, "莫扎特土耳其进行曲": 16,
    "门德尔松 春之歌": 19, "演艺人": 20,
}
queries = {r["query"]: r for r in rows}
if (base / "aliases.json").exists():
    by_id = {r["score_id"]: r for r in rows}
    extra_terms = json.loads((base / "aliases.json").read_text())
    for sid, terms in extra_terms.items():
        for term in terms:
            queries[term] = by_id[sid]
else:
    queries.update({q: rows[i-1] for q, i in extra.items()})
if args.maiden:
    for q in ("少女的祈祷", "少女祈祷", "少女的祈禱", "少女祈禱", "The Maiden's Prayer"):
        queries[q] = dict(score_id="nifc_05ab2b3304e990", page=29277,
                          album="badarzewska-3b36f3f72264", track=1, position="")
if args.terms:
    queries = {term: queries[term] for term in args.terms}
result = dict(origin=args.origin, desktop=args.desktop, queries=[], links=[], errors=[])


def save():
    (out / "results.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")


def snap(page, name):
    page.wait_for_function("!document.documentElement.hasAttribute('data-motion')")
    page.evaluate("document.fonts.ready")
    page.screenshot(path=out / (name + ".png"), animations="disabled")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), name


def field(page):
    box = page.locator(".record-search input")
    box.wait_for(state="attached")
    if not box.is_visible():
        page.locator(".search-toggle").click()
    return box


def new_page(route):
    page = browser.new_page(locale="zh-CN", has_touch=not args.desktop,
                            viewport=dict(width=1340, height=900) if args.desktop else dict(width=390, height=844))
    page.on("pageerror", lambda e: result["errors"].append(str(e)[:150]))
    page.goto(args.origin + "/#" + route, wait_until="domcontentloaded")
    return page


def stand(row):
    return f'a[href="#stand/score/{row["score_id"]}"]'


def check_search(page, term, row):
    if not args.legacy:
        check_unified(page, term, row)
        return

    def match(response):
        u = urlsplit(response.url)
        params = parse_qs(u.query)
        return u.path == "/api/catalog/scores" and params.get("q") == [term] and "view" not in params

    with page.expect_response(match, timeout=45000) as response:
        field(page).fill(term)
    data = response.value.json()
    sid = row["score_id"]
    ids = [s["id"] for s in data["items"]]
    print(term, data["total"], sid in ids, flush=True)
    assert sid in ids, (term, ids[:6])
    expect(page.locator(".work-rows")).to_have_attribute("data-query", term, timeout=35000)
    expect(page.locator(".set-grid")).to_have_attribute("data-query", term, timeout=35000)
    work = page.locator(f'.work-row[href="#works/{row["page"]}"]')
    expect(work).to_be_visible()
    if row["position"]:
        expect(work.locator(".match")).to_contain_text(row["position"] + ".")
    expect(page.locator(f'.set-card[href="#albums/{row["album"]}"]')).to_be_visible()
    card = page.locator(".catalog-row").filter(has=page.locator(stand(row)))
    expect(card).to_be_visible()
    if term in ("离别曲", "黑键练习曲", "致野玫瑰", "春之歌", "纺织歌", "洋娃娃的梦与醒", "致春天"):
        snap(page, sid + "-search")
    result["queries"].append(dict(query=term, page=int(row["page"]), album=row["album"],
                                  id=sid, total=data["total"], position=row["position"]))
    save()


def check_unified(page, term, row):
    sid = row["score_id"]
    field(page).fill(term)
    results = page.locator(".browse-results[aria-busy=false]")
    expect(results).to_have_attribute("data-query", term, timeout=45000)
    target = results.locator(f'[data-piece="{sid}"] .browse-title')
    param = f'score={sid}' if sid in song_ids else f'track={row["track"]}'
    href = f'#albums/{row["album"]}?{param}'
    expect(target).to_have_attribute("href", href)
    expect(target).to_be_visible()
    url = args.origin + "/api/catalog/scores"
    params = {"q": term, "limit": 64}
    response = page.request.get(url, params=params)
    if response.status in (429, 502, 503, 504):
        delay = int(response.headers.get("retry-after", "60" if response.status == 429 else "5"))
        result.setdefault("retried", []).append(dict(query=term, status=response.status, wait=delay))
        save()
        sleep(delay)
        response = page.request.get(url, params=params)
    assert response.ok, (term, response.status, response.headers.get("cf-ray"))
    data = response.json()
    ids = [s["id"] for s in data["items"]]
    print(term, data["total"], sid in ids, flush=True)
    assert sid in ids, (term, ids[:6])
    if term in ("幽默曲", "孤独的旅人", "致野玫瑰", "少女的祈祷", "纺织歌", "洋娃娃的梦与醒", "致春天", "春之歌"):
        snap(page, sid + "-search")
    if term in (row.get("query"), "幽默曲", "少女的祈祷"):
        if args.desktop:
            target.press("Enter")
        else:
            target.tap()
        track = page.locator(".set-tracks li.chosen")
        expect(track.locator(stand(row))).to_have_count(1, timeout=30000)
        expect(track).to_have_attribute("id", "set-track-" + str(row["track"]))
        page.locator(".set-back").click()
        expect(page.locator(".record-search input")).to_have_value(term, timeout=30000)
        expect(target).to_have_attribute("href", href, timeout=30000)
    result["queries"].append(dict(query=term, page=int(row["page"]), album=row["album"],
                                  id=sid, total=data["total"], position=row["position"], href=href))
    save()


def check_details(page, row):
    sid, query = row["score_id"], row["query"]
    field(page).fill(query)
    expect(page.locator(".work-rows")).to_have_attribute("data-query", query, timeout=30000)
    page.locator(f'.work-row[href="#works/{row["page"]}"]').press("Enter")
    page.locator(".page-works .set-detail, .work-feature").first.wait_for()
    if page.locator(".page-works .set-detail").count():
        target = page.locator(".set-tracks li.chosen" if row["position"] else ".set-tracks li")
    else:
        target = page.locator(".movement.chosen") if row["position"] else page.locator(".work-music")
    expect(target.locator(stand(row))).to_have_count(1)
    if query in ("雨滴前奏曲", "水之嬉戏", "致野玫瑰", "第七首幽默曲", "明亮的花园"):
        target.locator(stand(row)).scroll_into_view_if_needed()
        snap(page, sid + "-work")
    page.go_back()
    expect(page.locator(".work-rows")).to_be_visible(timeout=30000)
    result["links"].append(sid)
    save()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    result["browser"] = browser.version
    try:
        page = new_page("library")
        # Large cycles exercise the public score API once per query. Leave
        # room in the public read quota for the catalogue and the player.
        ready = monotonic()
        for q, row in queries.items():
            if len(queries) > 100:
                sleep(max(0, ready - monotonic()))
                ready = monotonic() + 0.7
            check_search(page, q, row)
        page.context.close()
        if not args.terms:
            page = new_page("works")
            for row in rows:
                check_details(page, row)
            page.context.close()
            page = new_page("records")
            favourites = [dict(id=r["score_id"], name=r["old_title"], composer=r["artist"]) for r in rows]
            page.evaluate("f => localStorage.setItem('pianora.favoriteScores.v1', JSON.stringify(f))", favourites)
            page.reload(wait_until="domcontentloaded")
            page.locator(".music-group .favorite").first.wait_for()
            for r in rows:
                q = r["query"].split()[-1]
                field(page).fill(q)
                expect(page.locator(".music-group").locator(stand(r))).to_have_count(1)
            result["favourites"] = len(rows)
            page.context.close()
            if base == Path(__file__).resolve().parent:
                page = new_page("albums/" + rows[11]["album"])
                tracks = page.locator(".set-tracks li")
                expect(tracks.nth(0).locator(stand(rows[11]))).to_have_count(1, timeout=30000)
                expect(tracks.nth(7).locator('a[href="#stand/score/pdmx_881876"]')).to_have_count(1)
                snap(page, "woodland")
                page.context.close()
                page = new_page("stand/score/" + rows[1]["score_id"])
                expect(page.locator(".stand-title h1")).to_contain_text("离别曲", timeout=60000)
                expect(page.locator(".stand-system").first).to_be_visible(timeout=60000)
                snap(page, "stand")
                page.context.close()
        assert not result["errors"], result["errors"]
        result["passed"] = True
    except Exception:
        if not page.is_closed():
            page.screenshot(path=out / "failure.png")
        raise
    finally:
        save()
        browser.close()
