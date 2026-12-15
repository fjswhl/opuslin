"""Check the public source offer from a built app. Run from the repository root."""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("origin")
parser.add_argument("output", type=Path)
parser.add_argument("--revision", default="main", help="Full release SHA, or main for local builds")
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
origin = args.origin.rstrip("/")
report = {"origin": origin, "revision": args.revision, "screens": [], "files": {}}

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    report["chromium"] = browser.version
    for mobile, locale in [(False, "en"), (True, "zh-CN")]:
        name = "touch" if mobile else "keyboard"
        context = browser.new_context(
            viewport={"width": 320 if mobile else 1280, "height": 640 if mobile else 900},
            is_mobile=mobile, has_touch=mobile, service_workers="block", reduced_motion="reduce",
        )
        context.set_default_timeout(15000)
        page = context.new_page()
        page.add_init_script(f"localStorage.setItem('pianora.locale', '{locale}')")
        page.goto(origin + "/", wait_until="domcontentloaded")
        trigger = page.locator(".menu-trigger")
        if mobile:
            trigger.tap()
        else:
            trigger.press("Enter")
        link = page.get_by_role("link", name="源代码与许可证" if mobile else "Source & licenses", exact=True)
        expect(link).to_be_visible()
        expect(link).to_have_attribute("href", "/licenses/")
        if not mobile:
            for _ in range(15):
                if link.evaluate("el => el === document.activeElement"):
                    break
                page.keyboard.press("Tab")
            expect(link).to_be_focused()
        link.scroll_into_view_if_needed()
        expect(link).to_be_in_viewport(ratio=0.95)
        assert link.bounding_box()["height"] >= 44
        page.screenshot(path=args.output / f"menu-{name}.png")
        with context.expect_page() as opened:
            if mobile:
                link.tap()
            else:
                page.keyboard.press("Enter")
        legal = opened.value
        legal.wait_for_url(origin + "/licenses/")
        expect(legal.get_by_role("heading", name="Source & licenses", exact=True)).to_be_visible()
        expect(legal.get_by_text("Rights review required.", exact=True)).to_be_visible()
        expect(legal.locator("article")).to_contain_text("LilyPond and its corresponding source")
        assert legal.evaluate("document.documentElement.scrollWidth <= innerWidth")
        archive = legal.get_by_role("link", name="Download source").get_attribute("href")
        source = legal.get_by_role("link", name="Browse " + args.revision[:12]).get_attribute("href")
        assert source.startswith("https://github.com/") and source.endswith("/tree/" + args.revision)
        ref = "refs/heads/main" if args.revision == "main" else args.revision
        assert archive == source.split("/tree/")[0] + "/archive/" + ref + ".zip"
        report.update(archive=archive, source=source)
        report["screens"].append(name)
        legal.screenshot(path=args.output / f"licenses-{name}.png")
        if not mobile:
            hrefs = legal.locator("a").evaluate_all("els => els.map(el => el.href)")
            paths = {urlsplit(href).path for href in hrefs if href.startswith(origin + "/")}
            assert {"/licenses/AGPL-3.0.txt", "/notices/npm.txt", "/notices/scores.txt", "/irs/license.txt"} <= paths
            for path in sorted(paths - {"/"}):
                response = context.request.get(origin + path)
                if path == '/help/en/':
                    assert response.status == 200 and b'Privacy policy' in response.body()
                    continue
                assert response.status == 200 and "text/plain" in response.headers["content-type"], path
                body = response.body()
                if path == "/notices/npm.txt":
                    index = body.decode().split("=" * 78)[0]
                    packages = json.loads(Path("package-lock.json").read_text())["packages"]
                    runtime = [d.split("node_modules/")[-1] + "@" + pkg["version"]
                               for d, pkg in packages.items() if d and not pkg.get("dev")]
                    assert all(package + "  |" in index for package in runtime)
                    assert b"licenses/THIRD-PARTY-NOTICES.txt" in body and b"GNU GENERAL PUBLIC LICENSE" in body
                    report["runtime_packages"] = len(runtime)
                elif path == "/notices/scores.txt":
                    manifests = [*Path("catalog/collections").glob("*.json"),
                                 Path("catalog/works/editions/manifest.json"), Path("catalog/seed/manifest.json")]
                    scores = [s for file in manifests for s in json.loads(file.read_text())["scores"]]
                    ids = {line.split(" • ")[0] for line in body.decode().splitlines() if " • " in line}
                    assert all(score["id"] in ids for score in scores)
                    assert b"CC BY-NC-SA 4.0" in body
                    report["score_entries"] = len(scores)
                else:
                    expected = Path("LICENSE") if path == "/licenses/AGPL-3.0.txt" else Path("public" + path)
                    assert body == expected.read_bytes(), path
                report["files"][path] = hashlib.sha256(body).hexdigest()
        context.close()
    browser.close()

(args.output / "licenses.json").write_text(json.dumps(report, indent=2) + "\n")
print(report["source"], report["runtime_packages"], "runtime packages,", report["score_entries"], "scores,",
      len(report["files"]), "files verified")
