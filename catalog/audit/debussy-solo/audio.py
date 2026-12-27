"""Measure non-silent samples at Pianora's final Web Audio output in headless Chrome."""
from pathlib import Path
import json
import sys

from playwright.sync_api import sync_playwright, expect


origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
albums = json.loads(Path("catalog/works/albums.json").read_text())
scores = json.loads(Path("catalog/collections/debussy-solo.json").read_text())["scores"]
locations = {
    s[0]: (a["id"], i)
    for a in albums if a["composer"] == "Debussy"
    for i, t in enumerate(a["tracks"]) for s in t["scores"]
}
report = {"origin": origin, "samples": {}}
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(locale="zh-CN", viewport={"width": 1366, "height": 940})
    page.set_default_timeout(60000)
    page.add_init_script("""const connect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function(...args) {
          if (args[0] === this.context.destination) {
            const meter = this.context.createAnalyser();
            meter.fftSize = 4096;
            connect.call(this, meter);
            const buf = new Float32Array(meter.fftSize);
            window.readPeak = () => {
              meter.getFloatTimeDomainData(buf);
              return Math.max(...buf.map(Math.abs));
            };
          }
          return connect.apply(this, args);
        };""")
    try:
        for score in scores:
            sid = score["id"]
            slug, idx = locations[sid]
            # A fresh document prevents samples from a previous performance leaking into the meter.
            page.goto("about:blank")
            page.goto(origin + "/#albums/" + slug, wait_until="domcontentloaded")
            page.locator(".set-tracks li").nth(idx).locator(".set-play").press("Enter")
            expect(page.locator(".follow-system").first).to_be_visible(timeout=90000)
            title = page.locator(".piece-name h1").inner_text()
            assert "".join(title.split()) == "".join(score["name"].split())
            page.wait_for_function("window.readPeak && window.readPeak()>.0001")
            slider = page.locator("#seekSlider")
            target = round(float(slider.get_attribute("max")) * .52, 1)
            slider.fill(str(target))
            page.wait_for_function("""t => Number(document.querySelector('#seekSlider').value)>t+.4 &&
                Number(document.querySelector('.follow-highlight')?.dataset.bar)>1 &&
                (window.measuredPeak = window.readPeak())>.0001""", arg=target)
            result = dict(seconds=float(slider.input_value()),
                          bar=int(page.locator(".follow-highlight").get_attribute("data-bar")),
                          peak=round(page.evaluate("window.measuredPeak"), 6))
            report["samples"][sid] = result
            print(sid, result, flush=True)
        report["passed"] = True
    finally:
        (out / "audio.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        browser.close()
