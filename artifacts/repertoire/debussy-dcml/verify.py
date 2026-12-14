"""Play the solo catalogue in Chrome, verifying sound, follow-along and licence scope."""
from pathlib import Path
import csv
import hashlib
import json
import sys

from playwright.sync_api import expect, sync_playwright


origin, directory, *only = sys.argv[1:]
out = Path(directory)
out.mkdir(parents=True, exist_ok=True)
catalog = Path("catalog")
scores = {r["id"]: r for r in json.loads((catalog / "collections/debussy-dcml.json").read_text())["scores"]}
solo = {r["score_id"] for r in csv.DictReader((Path(__file__).parent / "catalogue.tsv").open(), delimiter="\t")}
albums = {a["id"]: [t["scores"][0][0] for t in a["tracks"]]
          for a in json.loads((catalog / "works/albums.json").read_text())
          if any(s[0] in solo for t in a["tracks"] for s in t["scores"])}
assert len(scores) == 35 and len(solo) == 82 and scores.keys() <= solo
assert sorted(sid for ids in albums.values() for sid in ids) == sorted(solo)
mobile = {"debussy-estampes", "debussy-9652de8287ce"}
# Listen at the last connection to the output, including samples after seeking.
meter = """
const connect = AudioNode.prototype.connect;
AudioNode.prototype.connect = function(...args) {
  if (args[0] === this.context.destination) {
    const analyser = this.context.createAnalyser();
    analyser.fftSize = 4096;
    connect.call(this, analyser);
    const buf = new Float32Array(analyser.fftSize);
    window.peak = () => {
      analyser.getFloatTimeDomainData(buf);
      return Math.max(...buf.map(Math.abs));
    };
  }
  return connect.apply(this, args);
};
const post = MessagePort.prototype.postMessage;
window.attacks = 0;
MessagePort.prototype.postMessage = function(...args) {
  if (args[0]?.type === 'noteOn') window.attacks++;
  return post.apply(this, args);
};
"""


def snap(name):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=out / (name + ".png"), animations="disabled")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), name


def clean(title):
    return "".join(title.split())


def verify(slug):
    items = albums[slug]
    page.goto(origin + "/#albums/" + slug, wait_until="domcontentloaded")
    listing = page.locator(".set-tracks li")
    expect(listing).to_have_count(len(items))
    expect(page.locator(".set-play")).to_have_count(len(items))
    metadata = {}
    for i, sid in enumerate(items):
        response = page.request.get(origin + "/api/catalog/scores/" + sid)
        assert response.ok, (sid, response.status)
        r = metadata[sid] = response.json()
        label = listing.nth(i).locator(".set-name").inner_text()
        assert ("CC BY-NC-SA" in label) == ("仅限非商业用途" in label) == (sid in scores), sid
        if sid in scores:
            assert all(r.get(k) == value for k, value in scores[sid].items()), sid
            assert "DCML" in label and r["license"] in label
    snap(slug)
    play = page.locator(".set-actions").get_by_role("button", name="顺序播放" if len(items) > 1 else "播放", exact=True)
    if slug in mobile:
        play.tap()
    else:
        play.press("Enter")
    slider = page.locator("#seekSlider")
    for i, sid in enumerate(items):
        r = metadata[sid]
        expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
        page.wait_for_function("""window.attacks && window.peak && window.peak()>.0001 &&
            Number(document.querySelector('#seekSlider')?.value)>.4""", timeout=70000)
        title = page.locator(".piece-name h1").inner_text()
        assert clean(title) in {clean(r[k]) for k in ("name", "displayName", "title", "nameEn") if r.get(k)}, (sid, title)
        credits = page.locator(".piece-credits")
        assert credits.count() == int(sid in scores)
        if sid in scores:
            expect(credits.locator("a").nth(1)).to_have_attribute("href", r["sourceUrl"])
            expect(credits.locator("a").last).to_have_attribute("href", r["licenseUrl"])
            expect(credits.locator("a").last).to_have_text(r["license"])
            meta = page.locator(".source-meta")
            expect(meta).to_contain_text(r["transcriber"])
            expect(meta).to_contain_text("仅限非商业用途")
            expect(meta.locator("#sourceDownload")).to_have_attribute("download", Path(r["file"]).name)
            digest = page.locator("#sourceDownload").evaluate("""async a => {
              const data = await (await fetch(a.href)).arrayBuffer();
              const hash = await crypto.subtle.digest('SHA-256', data);
              return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('');
            }""")
            assert digest == r["sha256"] == hashlib.sha256((catalog / "editions" / r["file"]).read_bytes()).hexdigest()
        duration = float(slider.get_attribute("max"))
        target = round(duration * (.73 if sid == "debussy_l100_02" else .78), 1)
        page.evaluate("window.attacks=0")
        slider.fill(str(target))
        page.wait_for_function("""t => window.attacks>0 && Number(document.querySelector('#seekSlider').value)>t+.4
            && Number(document.querySelector('.follow-highlight')?.dataset.bar)>1
            && (window.measured = window.peak())>.0001""", arg=target)
        bar = int(page.locator(".follow-highlight").get_attribute("data-bar"))
        entry = dict(id=sid, duration=duration, seek=float(slider.input_value()), bar=bar,
                     attacks=page.evaluate("window.attacks"), peak=round(page.evaluate("window.measured"), 6))
        if sid in scores:
            entry.update(download=digest, credit=r["sourceName"], license=r["license"])
        report["sequence"].append(entry)
        print(slug, i+1, sid, bar, entry["peak"], flush=True)
        if sid in {"debussy_l100_02", "debussy_l136_11", "debussy_l113_03", "debussy_l000_etude", "debussy_l106"}:
            snap(sid)
        slider.fill(str(round(duration - 1, 1)))
        if i+1 < len(items):
            page.wait_for_function("s => document.querySelector('.piece-name h1')?.innerText !== s", arg=title)
            page.evaluate("window.attacks=0")
    expect(page.locator("#playBtn")).to_have_attribute("title", "播放 (Space)")
    assert not report["errors"], report["errors"]
    report["ended"] = True


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    for slug in only or albums:
        size = dict(width=390, height=844) if slug in mobile else dict(width=1320, height=900)
        page = browser.new_page(locale="zh-CN", viewport=size, has_touch=True)
        page.set_default_timeout(45000)
        page.add_init_script(meter)
        report = dict(origin=origin, viewport=size, sequence=[], errors=[])
        page.on("pageerror", lambda exc: report["errors"].append(str(exc)[:200]))
        try:
            verify(slug)
        except Exception:
            page.screenshot(path=out / (slug + "-failure.png"))
            raise
        finally:
            (out / (slug + ".json")).write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
            page.close()
    browser.close()
