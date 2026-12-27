"""Compare the first results of 100 repertoire searches in an installed Google Chrome."""
import argparse
from collections import Counter
import csv
import json
from pathlib import Path
import time
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("origin", help="Site origin, including scheme")
cli.add_argument("out", type=Path, help="Directory for the JSON report and screenshots")
cli.add_argument("--api", action="store_true", help="Also search the live score list, at most one catalogue request per second")
cli.add_argument("--exact", action="store_true", help="Also fail on additions to the snapshot")
args = cli.parse_args()
origin = args.origin.rstrip("/")
site = urlsplit(origin)
if site.scheme not in ("http", "https") or not site.hostname or site.username or site.path or site.query or site.fragment:
    cli.error("Use an HTTP(S) origin without a path, query, fragment or credentials")
args.out.mkdir(parents=True, exist_ok=True)
with Path(__file__).with_name("search-100.tsv").open(encoding="utf-8", newline="") as f:
    cases = list(csv.DictReader(f, delimiter="\t"))
if [int(row["no"]) for row in cases] != list(range(1, 101)) or len({r["query"] for r in cases}) != 100:
    cli.error("Expected 100 distinct numbered terms")
builtins = {"chopin_op9_1", "chopin_op9_2", "wtc_prelude_893a", "wtc_prelude_893b", "joplin_bethena"}
caps = {"browse": 24, "works": 24, "albums": 20}
report = dict(origin=origin, api=args.api, exact=args.exact, errors=[], differences=[], checks={}, requests=[])
start = time.monotonic()


def ids(row, key):
    return [] if row[key] == "-" else row[key].split(",")


def save():
    report["states"] = dict(Counter(c["status"] for c in report["checks"].values()))
    report["seconds"] = round(time.monotonic() - start, 2)
    (args.out / "results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def check(row, scope, actual):
    term = row["query"]
    entry = report["checks"].setdefault(term, dict(no=int(row["no"]), coverage=row["coverage"], views={}))
    expected = ids(row, scope)
    entry["views"][scope] = actual
    status = "exact"
    if actual != expected:
        # New works can push the end of an already full page out of view.
        found = [v for v in actual if v in expected]
        added = [v for v in actual if v not in expected]
        full = len(expected) == len(actual) == caps.get(scope)
        old_order = found == expected or (full and found and found == expected[:len(found)])
        status = "expanded" if added and old_order and len(actual) == len(set(actual)) else "regression"
        report["differences"].append(dict(query=term, scope=scope, status=status, expected=expected, actual=actual))
    if entry.get("status") != "regression" and (status != "exact" or "status" not in entry):
        entry["status"] = status


def guard(route):
    request = route.request
    url = urlsplit(request.url)
    if request.method != "GET" or (url.scheme, url.netloc) != (site.scheme, site.netloc):
        return route.abort()
    if url.path.startswith("/api/"):
        if not args.api or url.path not in ("/api/catalog/scores", "/api/catalog/composers"):
            return route.abort()
        calls = report["requests"]
        if calls:
            time.sleep(max(0, 1.05 - (time.monotonic() - start - calls[-1]["at"])))
        calls.append(dict(at=round(time.monotonic() - start, 3), endpoint=url.path, query=parse_qs(url.query).get("q", [""])[0]))
    route.continue_()


def first_page(page, field, scope, term):
    # Empty work lists have no data-query. Clear any prior empty state first.
    if scope == "works" and page.locator(".work-quiet").filter(has_text="暂无匹配作品").count():
        field.fill("")
        expect(page.locator(".work-rows")).to_have_attribute("data-query", "")
    field.fill(term)
    if scope == "browse":
        rows = page.locator(".browse-results")
        expect(rows).to_have_attribute("data-query", term)
        expect(rows).to_have_attribute("aria-busy", "false")
        return rows.locator(".browse-row[data-piece]").evaluate_all("els => els.map(e => e.dataset.piece)")
    if scope == "albums":
        expect(page.locator(".set-grid")).to_have_attribute("data-query", term)
        return page.locator(".set-card").evaluate_all("els => els.map(e => e.hash.slice(8))")
    page.wait_for_function("""q => document.querySelector('.work-rows')?.dataset.query === q ||
        document.querySelector('.work-quiet')?.textContent === '暂无匹配作品'""", arg=term)
    return page.locator(".work-row").evaluate_all("""els => els.map(e => {
        const part = e.querySelector('.match')?.textContent.split('.')[0]
        return e.id.slice(5) + (part ? '/' + part : '')
    })""")


def read_scores(page, row):
    term = row["query"] if row else ""
    after, online = None, []
    grid = page.locator(".score-grid")
    while True:
        def matches(response):
            url = urlsplit(response.url)
            params = parse_qs(url.query)
            return (url.path == "/api/catalog/scores" and params.get("q", [""])[0] == term
                    and params.get("after", [None])[0] == after)

        with page.expect_response(matches) as response:
            if after is not None:
                page.locator(".shelf-more button").click()
            elif row:
                page.locator(".record-search input").fill(term)
            else:
                page.goto(origin + "/#browse/scores", wait_until="domcontentloaded")
        reply = response.value
        if not reply.ok:
            raise RuntimeError(f"Catalogue HTTP {reply.status} for {term!r}")
        data = reply.json()
        online.extend(s["id"] for s in data["items"])
        expect(grid).to_have_attribute("aria-busy", "false")
        expect(grid.locator('[data-source="online"]')).to_have_count(len(online))
        if not row or data["next"] is None:
            break
        if int(data["next"]) <= int(after or 0):
            raise RuntimeError(f"Non-increasing cursor for {term!r}")
        after = str(data["next"])
    cards = grid.locator("[data-source][data-score]").evaluate_all("els => els.map(e => e.dataset)")
    shown = [c["score"] for c in cards if c["source"] == "online"]
    local = sorted(c["score"] for c in cards if c["source"] == "bundled")
    if shown != online or len(set(online)) != len(online) or set(online) & set(local):
        raise RuntimeError(f"Online IDs or source labels disagree for {term!r}")
    if not row:
        report["builtins"] = local
        if not builtins <= set(local) or (args.exact and set(local) != builtins):
            report["errors"].append(f"Bundled inventory changed: {local}")
        return
    if data["total"] != len(online):
        raise RuntimeError(f"Partial catalogue response for {term!r}")
    check(row, "online", sorted(online))
    check(row, "bundled", local)
    missing = set(ids(row, "target_scores")) - set(online) - set(local)
    if missing:
        report["errors"].append(f"{term} missing target scores {sorted(missing)}")


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    report["chrome"] = browser.version
    ctx = browser.new_context(locale="zh-CN", viewport=dict(width=390, height=844), has_touch=True,
                              reduced_motion="reduce", service_workers="block")
    ctx.route("**/*", guard)
    ctx.on("weberror", lambda e: report["errors"].append(str(e.error)[:200]))
    ctx.set_default_timeout(35000)
    expect.set_options(timeout=20000)
    page = ctx.new_page()
    try:
        for scope in caps:
            page.goto(origin + "/#" + scope, wait_until="domcontentloaded")
            field = page.locator(".record-search input")
            field.wait_for(state="visible")
            for row in cases:
                term = row["query"]
                check(row, scope, first_page(page, field, scope, term))
                if row["no"] in ("1", "81", "92", "93", "97") and scope in ("browse", "works"):
                    page.screenshot(path=args.out / f"{scope}-{row['no']}.png", animations="disabled")
            print(scope, len(cases), "queries", flush=True)
            save()
        if args.api:
            page.close()
            page = ctx.new_page()
            read_scores(page, None)
            for row in cases:
                read_scores(page, row)
                if row["no"] in ("57", "92"):
                    page.screenshot(path=args.out / f"scores-{row['no']}.png", animations="disabled")
                if int(row["no"]) % 10 == 0:
                    print("scores", row["no"], flush=True)
                    save()
        report["coverage"] = dict(Counter(
            "needs-review" if c["status"] != "exact" else c["coverage"] for c in report["checks"].values()))
    except Exception as exc:
        report["errors"].append(str(exc)[:400])
        if not page.is_closed():
            page.screenshot(path=args.out / "failure.png")
        raise
    finally:
        save()
        browser.close()

print(report["states"], report["coverage"], args.out / "results.json")
if report["errors"] or "regression" in report["states"] or (args.exact and report["differences"]):
    raise SystemExit("Search results changed. Check results.json.")
