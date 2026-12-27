"""Play seven complete tracks at the normal speed in Chrome, without seeking."""
import csv
import json
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright


origin, destination, *only = sys.argv[1:]
out = Path(destination)
out.mkdir(exist_ok=True, parents=True)
base = Path(__file__).parent
rows = {r['score_id']: r for r in csv.DictReader((base / 'catalogue.tsv').open(), delimiter='\t')}
scores = {r['id']: r for r in map(json.loads, (base / 'checks.jsonl').open())}
targets = ('mozart_sonata_k331_1', 'brahms_op10_4', 'schubert_d899_4', 'rachmaninoff_op16_06',
           'liszt_s139_12', 'liszt_s139_07', 'rachmaninoff_op23_07')
assert set(only) <= set(targets)

# Observe the same connections as verify.py. Do not change the playback clock.
observe = """
const connect = AudioNode.prototype.connect, post = MessagePort.prototype.postMessage;
let meter, buf, start;
AudioNode.prototype.connect = function(...args) {
  if (args[0] === this.context.destination) {
    meter = this.context.createAnalyser();
    buf = new Float32Array(meter.fftSize);
    connect.call(this, meter);
  }
  return connect.apply(this, args);
};
const marks = new Set(), sound = new Set();
const run = window.run = {attacks: 0, seconds: 0, elapsed: 0, firstBar: null, lastBar: null, peak: 0};
MessagePort.prototype.postMessage = function(...args) {
  if (args[0]?.type === 'noteOn') {
    if (!run.attacks) start = performance.now();
    run.attacks++;
  }
  return post.apply(this, args);
};
setInterval(() => {
  if (!run.attacks || !meter) return;
  const t = Number(document.querySelector('#seekSlider')?.value);
  if (!(t > 0) || t < run.seconds) return;
  run.elapsed = (performance.now() - start) / 1000;
  run.seconds = t;
  const bar = Number(document.querySelector('.follow-highlight')?.dataset.bar);
  if (bar > 0) {
    if (!run.firstBar) run.firstBar = bar;
    run.lastBar = bar;
    marks.add(bar);
    run.distinctBars = marks.size;
  }
  meter.getFloatTimeDomainData(buf);
  let peak = 0;
  for (const x of buf) peak = Math.max(peak, Math.abs(x));
  if (peak > .0001) sound.add(Math.floor(t / 10));
  run.audibleWindows = sound.size;
  run.peak = Math.max(run.peak, peak);
}, 100);
"""


def play(browser, sid):
    row, score = rows[sid], scores[sid]
    page = browser.new_page(locale='zh-CN', viewport={'width': 1320, 'height': 900})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script(observe)
    page.goto(origin + '/#albums/' + row['album'], wait_until='domcontentloaded')
    page.locator('.set-play').nth(int(row['position']) - 1).click()
    expect(page.locator('#sourceDownload')).to_have_attribute('download', score['file'], timeout=90000)
    page.wait_for_function('window.run.attacks > 0 && window.run.peak > .0001', timeout=90000)
    duration = float(page.locator('#seekSlider').get_attribute('max'))
    print(sid, 'playing', round(duration, 1), flush=True)
    expect(page.locator('#playBtn')).to_have_attribute('title', '播放 (Space)', timeout=int((duration+60)*1000))
    run = page.evaluate('window.run')
    page.close()
    data = dict(id=sid, origin=origin, browser=browser.version, sha256=score['sha256'], duration=duration,
                expectedAttacks=score['notes'] + score['ornamentCheck']['extraAttacks'], **run, errors=errors)
    (out / (sid+'.json')).write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')
    print(sid, run, flush=True)
    assert not errors and run['attacks'] == data['expectedAttacks'], data
    assert duration - 1 < run['seconds'] <= duration + 1 and abs(run['elapsed'] - duration) < 5, data
    assert run['audibleWindows'] >= int(duration / 10) and run['distinctBars'] > 20, data


with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel='chrome')
    for sid in only or targets:
        play(chrome, sid)
    chrome.close()
