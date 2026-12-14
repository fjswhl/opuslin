"""Read both indexes through Pianora and verify the public Debussy files against this checkout."""
import csv
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys

from playwright.sync_api import expect, sync_playwright


origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
works = Path("catalog/works")
records = list(csv.DictReader((Path(__file__).parent / "catalogue.tsv").open(), delimiter="\t"))
editions = {r["score_id"]: r["sha256"] for r in records if r["score_id"]}
# Include separately licensed digital editions in public readback, keeping this batch's original snapshot.
dcml = Path("catalog/collections/debussy-dcml.json")
if dcml.exists():
    editions.update({r["id"]: r["sha256"] for r in json.loads(dcml.read_text())["scores"]})
report = {}


def plain(data):
    return gzip.decompress(data) if data.startswith(b"\x1f\x8b") else data


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(locale="zh-CN", viewport={"width": 1280, "height": 930})
    page.set_default_timeout(65000)
    for local, pattern, route in [
        ("albums.json", r"/assets/albums-[^/]+\.json$", "albums/debussy-preludes-2"),
        ("index.json.gz", r"/assets/index\.json-[^/]+\.gz$", "works/2394"),
    ]:
        with page.expect_response(re.compile(pattern)) as event:
            page.goto(origin + "/#" + route, wait_until="domcontentloaded")
        response = event.value
        assert response.ok
        body = plain(response.body())
        expected = plain((works / local).read_bytes())
        assert body == expected or json.loads(body) == json.loads(expected), response.url
        report[local] = dict(path=response.url[len(origin):], uncompressedSha256=hashlib.sha256(body).hexdigest())
        if local == "albums.json":
            expect(page.locator(".set-play")).to_have_count(12)
            for album in json.loads(body):
                if album["id"].startswith("debussy-preludes-"):
                    ids = [t["scores"][0][0] for t in album["tracks"]]
                    assert len(set(ids)) == len(ids) == 12
                    report[album["id"]] = ids
        else:
            by_id = {s["id"]: s for s in json.loads(body) if s["id"] in (2394, 2396)}
            for book, pid in enumerate((2394, 2396), 1):
                assert [q[0] for q in by_id[pid]["links"]] == report[f"debussy-preludes-{book}"]
            expect(page.get_by_text("分曲已齐", exact=True).first).to_be_visible()
            page.evaluate("document.fonts.ready")
            page.screenshot(path=out / "work-bk1.png", animations="disabled")

    # Verify the bytes at the URLs returned by the composer listing, including non-solo material.
    files = page.evaluate("""async () => {
        const result = {};
        let cursor;
        do {
            const params = new URLSearchParams({composer:'Debussy', limit:'32'});
            if (cursor) params.set('after', cursor);
            const response = await fetch('/api/catalog/scores?' + params, {cache:'no-store'});
            if (!response.ok) throw Error('Debussy listing');
            const {items, next} = await response.json();
            cursor = next;
            while (items.length) await Promise.all(items.splice(0, 4).map(async r => {
                const asset = await fetch(r.url, {cache:'no-store'});
                if (!asset.ok) throw Error('Missing file ' + r.id);
                const digest = await crypto.subtle.digest('SHA-256', await asset.arrayBuffer());
                const hex = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
                if (r.id in result || !r.url.includes(hex)) throw Error('Check ' + r.id);
                result[r.id] = hex;
            }));
        } while (cursor);
        return result;
    }""")
    assert editions.items() <= files.items()
    assert set(files) - editions.keys() == {
        "pdmx_5260998", "pdmx_5839988", "pdmx_5844653", "pdmx_5939903", "pdmx_5948357"
    }
    report["catalogue"] = dict(verified=len(files), solo=len(editions), other=len(files) - len(editions))
    report["files"] = dict(sorted(files.items()))
    (out / "deployed-index.json").write_text(json.dumps(report, indent=2) + "\n")
    print(report["catalogue"])
    browser.close()
