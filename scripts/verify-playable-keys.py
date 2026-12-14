"""Run against a build with Playwright Chrome and WebKit installed.
uv run --with playwright python scripts/verify-playable-keys.py http://127.0.0.1:4173 artifacts/playable-keys
"""
import json
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

url, out = sys.argv[1].rstrip("/") + "/", Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
report = {"url": url, "errors": []}

# Observe real audio, without replacing the instrument or the browser's destination.
# The featured recording is an HTMLMediaElement and does not feed this meter.
meter = """
// Unbundled Vite pages can request more modules than the default 250 entries.
performance.setResourceTimingBufferSize(2048);
window.attacks = [];
const connect = AudioNode.prototype.connect;
AudioNode.prototype.connect = function (node, ...args) {
  if (node === this.context.destination) {
    if (!window.meter) window.meter = this.context.createAnalyser();
    connect.call(this, window.meter);
  }
  return connect.call(this, node, ...args);
};
window.peak = () => {
  if (!window.meter) return 0;
  const data = new Float32Array(meter.fftSize);
  meter.getFloatTimeDomainData(data);
  return Math.max(...data.map(Math.abs));
};
for (const cls of [AudioBufferSourceNode, OscillatorNode]) {
  const start = cls.prototype.start;
  cls.prototype.start = function (...args) {
    attacks.push({channels: this.buffer?.numberOfChannels, seconds: this.buffer?.duration,
                  rate: this.playbackRate?.value, at: args[0] ?? this.context.currentTime});
    return start.apply(this, args);
  };
}
"""


def open_keys(browser, mobile=False, editor=False, offline=False):
    page = browser.new_page(viewport={"width": 375, "height": 812} if mobile else {"width": 1440, "height": 960},
                            has_touch=True, is_mobile=mobile, locale="zh-CN", service_workers="block")
    page.on("pageerror", lambda err: report["errors"].append(str(err)))
    page.add_init_script(meter)
    if offline:
        page.route("**/abbey-keys*.bin*", lambda r: r.abort() if r.request.resource_type == "fetch" else r.continue_())
    if editor:
        page.add_init_script("localStorage.setItem('pianora.lastPiece',JSON.stringify({id:'mozart_sonata_k545_1'}))")
        page.goto(url + "#editor", wait_until="domcontentloaded")
    else:
        page.goto(url, wait_until="domcontentloaded")
        page.locator('[data-recording="bach_wtc1_prelude1"]').press("Enter")
        page.locator(".sample-title a").click()
    keys = page.locator(".playback-keyboard")
    expect(keys).to_be_visible(timeout=60000)
    keys.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
    # During a route transition the browser still targets its snapshot, not the keys.
    page.wait_for_function("""() => {
        const key = document.querySelector('.playback-keyboard [data-pitch="60"]');
        const b = key.getBoundingClientRect();
        return document.elementFromPoint(b.x+b.width/2,b.y+b.height*.81) === key;
    }""")
    page.evaluate("""() => {
      window.sequence = [];
      new MutationObserver(changes => {
        for (const c of changes) if (c.oldValue === null) sequence.push(+c.target.dataset.pitch);
      }).observe(document.querySelector('.playback-keyboard'), {
        subtree:true, attributeFilter:['data-pressed'], attributeOldValue:true
      });
    }""")
    return page


def pos(page, pitch, top=False):
    b = page.locator(f'.playback-keyboard [data-pitch="{pitch}"]').bounding_box()
    # Behind the black keys, the exposed surface of C and F sits to the left.
    x = .3 if top and pitch % 12 in (0, 5) else .5
    return b['x'] + b['width'] * x, b['y'] + b['height'] * (.45 if top else .81)


def held(page, pitches):
    expect(page.locator(".playback-keyboard [data-pressed]")).to_have_count(len(pitches))
    assert page.locator(".playback-keyboard [data-pressed]").evaluate_all(
        "keys => keys.map(k=>+k.dataset.pitch)") == pitches


def desktop(browser, label):
    page = open_keys(browser)
    keys = page.locator('.playback-keyboard')
    audio = page.locator('.shell > audio')
    expect(keys.locator('[tabindex="0"]')).to_have_count(1)
    page.wait_for_function("()=>document.querySelector('audio').currentTime > .1")
    page.locator('.record-bar .sample-play').click()
    # On a paused attack, releasing a manual unison must preserve the score light.
    audio.evaluate("a=>a.currentTime=.95")
    pitch = 60
    expect(keys.locator('[data-pitch="60"][data-hand]')).to_be_visible()
    before = audio.evaluate('a=>a.currentTime')
    page.mouse.move(*pos(page, pitch))
    page.mouse.down()
    held(page, [pitch])
    page.wait_for_function("peak() > .005", timeout=4000)
    level = page.evaluate("peak()")
    keys.screenshot(path=out / f'{label}-unison.png')
    page.mouse.up()
    held(page, [])
    expect(keys.locator(f'[data-pitch="{pitch}"][data-hand]')).to_be_visible()
    page.wait_for_function("peak() < .0002", timeout=2000)
    assert abs(audio.evaluate('a=>a.currentTime') - before) < .05
    page.locator('.record-bar .sample-play').click()
    page.mouse.move(*pos(page, 60))
    page.mouse.down()
    page.mouse.move(*pos(page, 61, True))
    held(page, [61])
    page.mouse.move(*pos(page, 62))
    held(page, [62])
    page.mouse.move(0, 0)
    held(page, [])
    page.mouse.up()
    page.wait_for_function("start=>!document.querySelector('audio').paused && document.querySelector('audio').currentTime>start+.15", arg=before)
    k = keys.locator('[data-pitch="60"]')
    k.focus()
    page.keyboard.press("ArrowRight")
    expect(keys.locator('[data-pitch="61"]')).to_be_focused()
    for code in ("Space", "Enter"):
        page.keyboard.down(code)
        held(page, [61])
        page.keyboard.up(code)
        held(page, [])
    assert audio.evaluate("a=>!a.paused")
    page.touchscreen.tap(*pos(page, 69))
    page.wait_for_function("sequence.at(-1)===69")
    held(page, [])
    data = page.evaluate("({sequence,attacks})")
    assert data["sequence"] == [60, 60, 61, 62, 61, 61, 69], data
    assert len(data["attacks"]) == len(data["sequence"]), data
    assert all(a.get("channels") == 2 for a in data["attacks"]), data
    # C4 uses the B3 sample in the Abbey Steinway's 55–61 zone.
    assert abs(data["attacks"][0]["rate"] - 2 ** (1/12)) < .0001
    page.wait_for_function("performance.getEntriesByType('resource').some(r=>r.initiatorType==='fetch' && r.name.includes('/abbey-keys'))")
    page.wait_for_timeout(250)
    page.mouse.click(*pos(page, 60))
    page.wait_for_function("attacks.at(-1)?.seconds > 3", timeout=3000)
    data["sustained"] = page.evaluate("attacks.at(-1)")
    report[label] = dict(data, peak=level)
    page.close()


def mobile(browser):
    page = open_keys(browser, mobile=True)
    page.locator('.record-bar .sample-play').click()
    cdp = page.context.new_cdp_session(page)
    def touch(kind, *notes):
        points = [dict(zip(("x", "y"), pos(page, pitch, top)), id=i) for i, pitch, top in notes]
        cdp.send('Input.dispatchTouchEvent', dict(type='touch'+kind, touchPoints=points))

    y = page.evaluate("scrollY")
    touch("Start", (1, 60, False))
    touch("Move", (1, 72, False))
    held(page, [72])
    touch("End")
    held(page, [])
    forward = page.evaluate("sequence.splice(0)")
    assert forward == [60, 62, 64, 65, 67, 69, 71, 72], forward
    touch("Start", (1, 72, False))
    touch("Move", (1, 60, False))
    held(page, [60])
    touch("End")
    assert page.evaluate("sequence.splice(0)") == forward[::-1]
    touch("Start", (1, 60, True))
    touch("Move", (1, 65, True))
    held(page, [65])
    touch("End")
    upper = page.evaluate("sequence.splice(0)")
    assert upper == list(range(60, 66)), upper
    touch("Start", (1, 60, False), (2, 64, False), (3, 68, True))
    held(page, [60, 64, 68])
    page.wait_for_function("peak() > .005", timeout=3000)
    page.screenshot(path=out / 'mobile-chord.png')
    touch("Move", (1, 64, False), (2, 64, False), (3, 68, True))
    held(page, [64, 68])
    touch("Move", (1, 60, False), (2, 64, False), (3, 68, True))
    held(page, [60, 64, 68])
    touch("Cancel")
    held(page, [])
    assert page.evaluate("scrollY") == y
    page.wait_for_timeout(450)
    assert page.evaluate("peak()") < .0002
    report["touch"] = dict(whites=forward, upper=upper, chord=page.evaluate("sequence"), attacks=page.evaluate("attacks"))
    page.close()


def without_long_samples(browser, label):
    page = open_keys(browser, offline=True)
    page.mouse.move(*pos(page, 60))
    page.mouse.down()
    page.wait_for_function("peak() > .004", timeout=3000)
    attack = page.evaluate("attacks[0]")
    assert attack["channels"] == 2 and .5 < attack["seconds"] < 1.5
    assert abs(attack["rate"] - 2 ** (1/12)) < .0001
    page.evaluate("location.hash='#library'")
    expect(page.locator('.playback-keyboard')).to_have_count(0)
    page.wait_for_timeout(450)
    assert page.evaluate("peak()") < .0002
    page.mouse.up()
    report[label]["fallback"] = dict(blocked="long samples", first=attack, exit="while holding")
    page.close()


with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel="chrome")
    desktop(chrome, "chrome")
    mobile(chrome)
    without_long_samples(chrome, 'chrome')
    page = open_keys(chrome, editor=True)
    page.mouse.move(*pos(page, 60))
    page.mouse.down()
    held(page, [60])
    page.wait_for_function("peak() > .005", timeout=4000)
    page.locator('.playback-keyboard').screenshot(path=out / 'editor.png')
    page.mouse.up()
    held(page, [])
    report["editor"] = page.evaluate("attacks.at(-1)")
    assert report["editor"]["channels"] == 2
    chrome.close()
    webkit = pw.webkit.launch()
    desktop(webkit, "webkit")
    without_long_samples(webkit, "webkit")
    webkit.close()
    (out / "results.json").write_text(json.dumps(report, indent=2) + "\n")
    assert not report["errors"], report
    print("Chrome, WebKit, editor, touch and offline checks passed", out, flush=True)
