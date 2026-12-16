"""Verify legacy Songs Without Words links and local records with Chrome.
Run from the project root against a catalog-enabled build with restored runtime packs.
python3 scripts/verify-song-links.py http://127.0.0.1:4321 artifacts/song-links --playback
"""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from control_actions import choose_option

FIFTH = "lib_d9098b99da4711"
BOOK = "mendelssohn-ce8f9a2c55af"
ALIAS = "mendelssohn-470eee7307ff"
CYCLE = "mendelssohn-songs-without-words"
OLD = {
    BOOK: ["pdmx_4889297", "pdmx_5361920", "mutopia_1679"],
    ALIAS: [FIFTH],
    "mendelssohn-f8482b5ac5a4": ["pdmx_5911734", "mutopia_1741"],
    "mendelssohn-b4b91bc9af93": ["mutopia_592"],
    "mendelssohn-0790c35817f9": [
        "imslp_mendelssohn-songs-without-words-op62-1",
        "imslp_mendelssohn-songs-without-words-op62-2",
        "imslp_mendelssohn-songs-without-words-op62-3",
        "imslp_mendelssohn-songs-without-words-op62-4",
        "mendelssohn_op62_5",
        "imslp_mendelssohn-songs-without-words-op62-6",
    ],
    "mendelssohn-57c06588fc31": ["mutopia_1744"],
    "mendelssohn-a6b6f3246755": ["mutopia_589"],
}


def selected(page, origin, path, score, total=6):
    page.goto(origin + "/" + path, wait_until="domcontentloaded")
    expect(page.locator(".set-tracks li")).to_have_count(total)
    row = page.locator(".set-tracks .chosen")
    expect(row.locator(".stand-link")).to_have_attribute("href", "#stand/score/" + score)
    return row.get_attribute("id")


def verify_links(page, origin, report, out):
    # The original one-piece album had no query in shelf and composer links.
    paths = {"#albums/" + ALIAS: FIFTH}
    for slug, scores in OLD.items():
        for n, sid in enumerate(scores, start=1):
            paths[f"#albums/{slug}?track={n}"] = sid
    for path, sid in paths.items():
        row = selected(page, origin, path, sid)
        report["old"][path] = [sid, row]
        if path == "#albums/" + ALIAS:
            page.screenshot(path=out / "legacy-album.png", animations="disabled")

    page.goto(origin + "/#works/2671", wait_until="domcontentloaded")
    expect(page.locator("#set-track-5 .stand-link")).to_have_attribute("href", "#stand/score/" + FIFTH)
    expect(page.locator(".set-parent")).to_have_attribute("href", "#albums/" + CYCLE)
    selected(page, origin, "#albums/" + CYCLE + "?track=5", FIFTH, 48)
    page.goto(origin + "/#browse", wait_until="domcontentloaded")
    search = page.locator(".record-search input")
    expect(search).to_be_visible()
    search.fill("门德尔松 无词歌")
    section = page.locator(".browse-results")
    expect(section).to_have_attribute("data-query", "门德尔松 无词歌")
    section.get_by_role("button", name="加载更多", exact=True).click()
    links = section.locator(".browse-row[data-piece] a.browse-title")
    expect(links).to_have_count(48)
    current = links.evaluate_all("els => els.map(e => [e.parentElement.dataset.piece,e.getAttribute('href')])")
    assert len({sid for sid, _ in current}) == 48
    assert current[4][0] == FIFTH
    for i, (sid, path) in enumerate(current):
        assert path.endswith("?score=" + sid), (sid, path)
        row = selected(page, origin, path, sid)
        assert row == f"set-track-{i % 6 + 1}", (path, row)
        report["new"][path] = [sid, row]
        if (i + 1) % 12 == 0:
            print("Opened", i + 1, "score links", flush=True)
    print("Checked", len(paths), "old and", len(current), "new album URLs", flush=True)


def check_editor(page):
    expect(page.locator("#presetSelect")).to_have_attribute("data-value", FIFTH, timeout=90000)
    expect(page.locator(".piece-name h1")).to_contain_text("Op. 19b No. 5", timeout=90000)
    expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
    expect(page.locator(".piece-page .album-link").first).to_have_attribute("href", "#albums/" + BOOK)


def verify_records(page, origin, report, out, playback):
    # Reproduce the public title on the old shelf in a fresh, disposable profile.
    page.evaluate("""id => localStorage.setItem('pianora.favoriteScores.v1', JSON.stringify([
      {id, name:'Inquiétude, Op. 19, No. 5', composer:'Mendelssohn'}
    ]))""", FIFTH)
    page.goto(origin + "/#records", wait_until="domcontentloaded")
    page.reload(wait_until="domcontentloaded")
    group = page.locator(".music-group")
    expect(group.locator(".music-caption h3")).to_contain_text("Op. 19b No. 5")
    expect(group.locator(".favorite")).to_have_attribute("aria-pressed", "true")
    expect(group.locator(".stand-link")).to_have_attribute("href", "#stand/score/" + FIFTH)
    group.locator(".stand-link").click()
    page.locator(".stand-system image").first.wait_for(timeout=90000)
    report["stand"] = page.url.split("/#")[-1]
    page.screenshot(path=out / "stand.png", animations="disabled")
    page.go_back()
    group.locator(".favorite-row").click()
    check_editor(page)
    report["favorite"] = page.locator(".piece-name h1").inner_text()
    page.goto(origin + "/#key/" + FIFTH + "/0", wait_until="domcontentloaded")
    page.wait_for_url("**/#editor")
    check_editor(page)
    report["key"] = page.url.split("/#")[-1]
    selected(page, origin, "#albums/" + ALIAS + "?track=1", FIFTH)
    page.locator(".set-actions").get_by_role("button", name="跟谱听", exact=True).click()
    check_editor(page)
    page.wait_for_function("Number(document.querySelector('#seekSlider')?.value) > .4", timeout=90000)
    report["player"] = [page.locator(".piece-name h1").inner_text(), page.locator("#seekSlider").input_value()]
    page.locator("#stopBtn").click()
    page.screenshot(path=out / "player.png", animations="disabled")
    if not playback:
        return
    choose_option(page.locator("#performanceModel"), "virtuosonet")
    page.locator("#renderBtn").click()
    page.wait_for_url("**/#studio", timeout=200000)
    page.locator(".save-disc").click(timeout=90000)
    disc = "无词歌第五首 · 个人演奏"
    page.locator(".press-dialog input").fill(disc)
    page.locator(".press-dialog button[type=submit]").click()
    page.locator('.press-dialog a[href="#records"]').click(timeout=60000)
    page.reload(wait_until="domcontentloaded")
    expect(group).to_have_count(1)
    expect(group.locator(".disc-row")).to_have_count(2)
    report["shelf"] = group.inner_text()
    page.screenshot(path=out / "shelf.png", animations="disabled")
    for label in [disc, "最近生成"]:
        group.locator(".disc-row").filter(has_text=label).locator("button").first.click()
        page.wait_for_url("**/#studio", timeout=30000)
        expect(page.locator(".studio-session .stand-link")).to_have_attribute("href", "#stand/track/" + FIFTH)
        expect(page.locator("#playBtn")).to_be_enabled(timeout=90000)
        page.locator("#playBtn").click()
        page.wait_for_function("Number(document.querySelector('#seekSlider')?.value) > .4", timeout=45000)
        page.locator("#stopBtn").click()
        report.setdefault("reopened", []).append(label)
        page.goto(origin + "/#records", wait_until="domcontentloaded")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin")
    parser.add_argument("output", type=Path)
    parser.add_argument("--playback", action="store_true", help="Generate, save and reopen a local performance.")
    args = parser.parse_args()
    origin = args.origin.rstrip("/")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.environ.get("PIANORA_BROWSER", "chrome"))
        for width in (390, 1280):
            out = args.output / str(width)
            out.mkdir(parents=True, exist_ok=True)
            ctx = browser.new_context(locale="zh-CN", viewport={"width": width, "height": 844}, has_touch=width < 500)
            page = ctx.new_page()
            page.set_default_timeout(18000)
            report = {"old": {}, "new": {}, "errors": []}
            page.on("pageerror", lambda e: report["errors"].append(str(e)))
            try:
                verify_links(page, origin, report, out)
                verify_records(page, origin, report, out, args.playback)
                assert not report["errors"], report["errors"]
                report["ok"] = True
            except Exception:
                page.screenshot(path=out / "failure.png", animations="disabled")
                print("Failure on", page.url, page.locator("main").inner_text()[:440], flush=True)
                raise
            finally:
                (out / "song-links.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
                ctx.close()
        browser.close()


if __name__ == "__main__":
    main()
