"""Play all thirteen additions at the normal speed in Chrome, without seeking."""
from collections import Counter
import csv
from hashlib import sha256
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET
import zipfile

import mido

from playwright.sync_api import expect, sync_playwright


origin, destination, *only = sys.argv[1:]
out = Path(destination)
out.mkdir(exist_ok=True, parents=True)
base = Path(__file__).parent
rows = {r['score_id']: r for r in csv.DictReader((base / 'catalogue.tsv').open(), delimiter='\t')}
scores = {r['id']: r for r in map(json.loads, (base / 'checks.jsonl').open())}
targets = [sid for sid, row in rows.items() if row['edition'] == 'new']
assert len(targets) == 13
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
window.pitches = [];
const marks = new Set(), sound = new Set();
const run = window.run = {attacks: 0, seconds: 0, elapsed: 0, firstBar: null, lastBar: null, peak: 0};
MessagePort.prototype.postMessage = function(...args) {
  if (args[0]?.type === 'noteOn') {
    if (!run.attacks) start = performance.now();
    run.attacks++;
    window.pitches.push(args[0].midi);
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


def exported_pitches(page):
    with TemporaryDirectory() as folder:
        path = Path(folder) / 'take.mid'
        with page.expect_download() as download:
            page.get_by_role('button', name='下载 MIDI', exact=True).click()
        download.value.save_as(path)
        return Counter(msg.note for msg in mido.MidiFile(path) if msg.type == 'note_on' and msg.velocity)


def compare_trills(performed, nominal):
    path = Path('catalog/editions/romantic-nine/liszt_s141_5.mxl')
    with zipfile.ZipFile(path) as archive:
        part = ET.fromstring(archive.read('score.musicxml')).find('part')
    # This score is through-composed and has no repeat expansion.
    assert part.find('.//repeat') is None
    principal, hosts = Counter(), []
    for note in part.iter('note'):
        pitch = note.find('pitch')
        if pitch is None or note.find('tie[@type="stop"]') is not None:
            continue
        semitone = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)[pitch.findtext('step')]
        key = 12 * (1 + int(pitch.findtext('octave'))) + semitone + int(pitch.findtext('alter', '0'))
        principal[key] += 1
        if note.find('.//trill-mark') is not None:
            hosts.append(key)
    assert hosts == [93, 95, 96, 98] and principal.total() == 2048
    assert principal <= performed and principal <= nominal
    neighbours = [95, 96, 98, 100]
    # A trill replaces the single written head. On these four marks the take
    # uses principal-neighbour-principal. The score clock alternates eight times.
    assert performed == principal + Counter(hosts + neighbours)
    assert nominal == principal + Counter(hosts * 3 + neighbours * 4)
    return dict(principals=principal.total(), hosts=hosts, neighbours=neighbours,
                scoreEventsPerTrill=8, takeEventsPerTrill=3)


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
    digest = page.locator('#sourceDownload').evaluate("""async a => {
        const data = await (await fetch(a.href)).arrayBuffer();
        const hash = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('');
    }""")
    assert digest == score['sha256'] == row['sha256'], sid
    duration = float(page.locator('#seekSlider').get_attribute('max'))
    print(sid, 'playing', round(duration, 1), flush=True)
    expect(page.locator('#playBtn')).to_have_attribute('title', '播放 (Space)', timeout=int((duration+60)*1000))
    run = page.evaluate('window.run')
    sounding = Counter(page.evaluate('window.pitches'))
    version = page.locator('#listeningVersion')
    expect(version).to_have_attribute('data-value', 'virtuosonet')
    take = exported_pitches(page)
    assert sounding == take, (sid, take - sounding, sounding - take)
    data = dict(id=sid, origin=origin, browser=browser.version, sha256=digest, duration=duration,
                expectedAttacks=take.total(), pitchCountsSha256=sha256(bytes(sorted(take.elements()))).hexdigest(),
                **run, errors=errors)
    if score['ornaments']:
        version.press('Enter')
        page.locator('[role=option][data-value=score]').click()
        expect(version).to_have_attribute('data-value', 'score')
        nominal = exported_pitches(page)
        data['scoreAttacks'] = nominal.total()
        assert nominal.total() == score['notes'] + score['ornamentCheck']['extraAttacks']
        if sid == 'liszt_s141_5':
            data['trills'] = compare_trills(take, nominal)
        else:
            assert take == nominal, sid
    else:
        assert take.total() == score['notes'], sid
    page.close()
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
