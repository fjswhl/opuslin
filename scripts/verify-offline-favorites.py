"""Run after npm run build, from the repository root.

python3 scripts/verify-offline-favorites.py --output artifacts/offline-favorites
"""
import argparse
import functools
import json
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from control_actions import choose_language


# Old local favorites have stable IDs but predate today's names and aliases.
# No matching terms may come from these stored names or a catalog response.
SAVED = [
    ("pdmx_4889297", "Felix Mendelssohn"),
    ("mendelssohn_op67_4", "Felix Mendelssohn"),
    ("mendelssohn_op102_5", "Felix Mendelssohn"),
    ("nifc_05ab2b3304e990", "Tekla Bądarzewska"),
    ("ellmenreich_op14_4", "Albert Ellmenreich"),
    ("ks_chopin_etude_op25_no12", "Frédéric Chopin"),
]
CASES = {
    "甜蜜的回忆": [0],
    "蜜蜂的婚礼": [1],
    "门德尔松 童年的回忆": [2],
    "MWV U 194": [2],
    "少女的祈祷": [3],
    "纺织歌": [1, 4],
    "大海练习曲": [5],
    "海洋練習曲": [5],
    "Ocean Etude": [5],
    "不存在的曲名": [],
    "": list(range(len(SAVED))),
}


class Site(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    request_queue_size = 64


def install(context):
    """Install the actual worker without opening My music or serving a catalog."""
    with Server(("127.0.0.1", 0), functools.partial(Site, directory="dist")) as server:
        origin = f"http://127.0.0.1:{server.server_port}"
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            page = context.new_page()
            page.goto(origin + "/#library", wait_until="domcontentloaded")
            page.wait_for_function("navigator.serviceWorker.controller?.state === 'activated'")
            items = [
                {"id": key, "name": f"Legacy favorite {i}", "composer": composer}
                for i, (key, composer) in enumerate(SAVED)
            ]
            page.evaluate("rows => localStorage.setItem('pianora.favoriteScores.v1', JSON.stringify(rows))", items)
            context.set_offline(True)
            page.close()
        finally:
            server.shutdown()
    return origin


def main():
    parser = argparse.ArgumentParser(description="Check saved favorites after a cold, offline PWA launch.")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if not Path("dist/sw.js").is_file():
        parser.error("Run npm run build first.")
    args.output.mkdir(parents=True, exist_ok=True)
    titles = json.loads(Path("catalog/score-titles.json").read_text(encoding="utf-8"))
    report = {"results": [], "errors": []}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=os.environ.get("PIANORA_BROWSER", "chromium"))
        context = browser.new_context(locale="zh-CN", has_touch=True)
        context.on("weberror", lambda error: report["errors"].append(str(error.error)))
        origin = install(context)
        for locale, heading, width in [("zh-CN", "我的音乐", 390), ("en", "My music", 1280)]:
            page = context.new_page()
            page.set_viewport_size({"width": width, "height": 844})
            response = page.goto(origin + "/#records", wait_until="domcontentloaded")
            assert response and response.from_service_worker and not page.evaluate("navigator.onLine")
            expect(page.locator(".collection h1")).to_have_text(heading)
            results = page.locator(".music-group .music-caption h3")
            expect(results).to_have_count(len(SAVED))
            search = page.locator(".record-search input")
            if not search.is_visible():
                page.locator(".search-toggle").click()
            for query, indices in CASES.items():
                search.fill(query)
                expected = [titles[SAVED[i][0]]["nameEn" if locale == "en" else "name"] for i in indices]
                expect(results).to_have_count(len(indices))
                for name in expected:
                    expect(page.get_by_role("heading", level=3, name=name, exact=True)).to_be_visible()
                report["results"].append({"locale": locale, "query": query, "matches": results.all_text_contents()})
                if query == "蜜蜂的婚礼":
                    page.screenshot(path=args.output / f"favorites-{locale}.png")
            if locale == "zh-CN":
                choose_language(page, "en")
                expect(page.locator(".collection h1")).to_have_text("My music")
            page.close()
        browser.close()
    path = args.output / "offline-favorites.json"
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    assert not report["errors"], report["errors"]
    print(f"{len(report['results'])} offline searches passed. See {path}")


if __name__ == "__main__":
    main()
