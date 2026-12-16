"""Verify the selected public collection filters and download one score from each in a phone viewport."""

from collections import defaultdict
import csv
import json
from pathlib import Path
import sys
from urllib.parse import urlencode

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
from control_actions import choose_option

scope, origin, directory, *only = sys.argv[1:]
out = Path(directory)
out.mkdir(exist_ok=True, parents=True)
base = Path(scope)
albums = defaultdict(list)
bundled = {r["id"] for r in json.load(open("catalog/works/editions/manifest.json"))["scores"]}
for row in csv.DictReader((base / "catalogue.tsv").open(), delimiter="\t"):
    if row["score_id"] in bundled:
        continue
    albums[row["album"]].append(row)
scores = {
    r["score_id"]: r for r in csv.DictReader(Path("catalog/works/pianora.csv").open(encoding="utf-8-sig"))
}
assert albums and set(only) <= albums.keys()
tracks = {a["id"]: a["tracks"] for a in json.load(open("catalog/works/albums.json"))}


def pages(context, endpoint, **params):
    items = []
    while True:
        r = context.request.get(origin + "/api/catalog/" + endpoint + "?" + urlencode(params))
        assert r.ok, (endpoint, params, r.status)
        page = r.json()
        items.extend(page["items"])
        if page["next"] is None:
            return items
        params["after"] = page["next"]


def inspect(context, slug):
    rows = albums[slug]
    keys = {(scores[r["score_id"]]["composer"], scores[r["score_id"]]["collection"]) for r in rows}
    ((composer, collection),) = keys
    if composer not in groups:
        groups[composer] = pages(context, "collections", composer=composer)
    (group,) = [r for r in groups[composer] if r["collection"] == collection]
    items = pages(context, "scores", composer=composer, collection=collection, limit=64)
    expected = {s[0] for t in tracks[slug] for s in t["scores"]} - bundled
    assert group["pieces"] == len(items) == len(expected), slug
    nums = {r["id"]: f"{r['number']:03}" for r in items}
    assert set(nums) == expected and {r["score_id"] for r in rows} <= expected, slug
    sample = next((r for r in rows if r["edition"] != "retained"), rows[min(2, len(rows) - 1)])
    sid = sample["score_id"]
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:160]))
    page.set_default_timeout(60000)
    try:
        page.goto(origin + "/#browse/scores", wait_until="domcontentloaded")
        composer_box = page.locator("#catalogComposer")
        expect(composer_box).to_be_enabled(timeout=35000)
        choose_option(composer_box, composer)
        menu = page.get_by_label("作品集", exact=True)
        expect(menu).to_be_enabled(timeout=35000)
        choose_option(menu, collection)
        cards = page.locator(".score-card")
        expect(cards).to_have_count(len(expected), timeout=35000)
        labels = cards.locator(".catalogue-no").all_inner_texts()
        assert set(labels) == set(nums.values()), (slug, labels)
        cards.nth(labels.index(nums[sid])).tap()
        expect(page.locator("#presetSelect")).to_have_attribute("data-value", sid, timeout=90000)
        expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
        digest = page.locator("#sourceDownload").evaluate("""async a=>{
          const response = await fetch(a.href);
          if (!response.ok) throw Error(String(response.status));
          const bytes = await response.arrayBuffer();
          const hash = await crypto.subtle.digest('SHA-256', bytes);
          return Array.from(new Uint8Array(hash), x=>x.toString(16).padStart(2,'0')).join('');
        }""")
        assert digest == sample["sha256"] and not errors, (sid, errors)
        proof = dict(
            album=slug,
            page=int(rows[0]["page"]),
            composer=composer,
            collection=collection,
            numbers=nums,
            pieces=len(expected),
            opened=sid,
            sha256=digest,
            origin=origin,
        )
        (out / (slug + ".json")).write_text(json.dumps(proof, ensure_ascii=False, indent=2) + "\n")
        print(slug, len(nums), sid, digest[:12], flush=True)
    except Exception:
        page.screenshot(path=out / (slug + "-issue.png"))
        raise
    finally:
        page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    ctx = browser.new_context(locale="zh-CN", has_touch=True, viewport=dict(width=390, height=844))
    groups = {}
    for album in only or albums:
        inspect(ctx, album)
    browser.close()
