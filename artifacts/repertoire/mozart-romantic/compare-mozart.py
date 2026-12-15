"""Compare the 36 published MXL files with the pinned DCML notes and measure graph."""
from collections import Counter, defaultdict
import csv
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile


corpus, target = map(Path, sys.argv[1:])
catalog = Path('catalog')
scores = json.load(open(catalog / 'collections/mozart-romantic-nc.json'))['scores']
report = {}
# Exercise the real repeat reader on each delivered part, including alternate endings.
reader = """
import { build } from 'esbuild';
import { DOMParser } from 'linkedom';
import fs from 'node:fs';
const {outputFiles} = await build({entryPoints: ['src/engine/musicXmlRepeats.ts'],
  bundle: true, write: false, platform: 'node', format: 'esm'});
const {xmlMeasureOrder} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const folder = process.argv[1];
const results = {};
for (const name of fs.readdirSync(folder)) {
  const doc = new DOMParser().parseFromString(fs.readFileSync(folder+'/'+name,'utf8'),'text/xml');
  const parts = [...doc.querySelectorAll('part')].map(p => [...p.querySelectorAll('measure')]);
  results[name] = (xmlMeasureOrder(parts) ?? parts[0].map((_,i) => i)).map(i => i+1);
}
process.stdout.write(JSON.stringify(results));
"""


def table(name, key):
    with (corpus / name / f'{key}.{name}.tsv').open() as f:
        return list(csv.DictReader(f, delimiter='\t'))


def performance(bars):
    order, visits, index = [], Counter(), 1
    while index != -1:
        assert len(order) < 10000 and 1 <= index <= len(bars)
        order.append(index)
        steps = [int(v) for v in bars[index-1]['next'].split(',')]
        visits[index] += 1
        index = steps[min(visits[index], len(steps))-1]
    return order


def notes(rows):
    # DCML timestamps after-graces at their parent chord onset. MusicXML
    # places them after that chord. Use the duration of that voice only.
    def key(n):
        return n['mc'], n['staff'], n['voice'], n['mc_onset']

    held = {key(n): Fraction(n['duration']) for n in rows if n['midi'] and not n.get('gracenote')}
    events = defaultdict(list)
    after = 0
    for n in rows:
        if not n['midi']:
            continue
        grace = n.get('gracenote', '')
        onset = Fraction(n['mc_onset'])
        if grace.endswith('after'):
            onset += held[key(n)]
            after += 1
        events[int(n['mc']), int(n['midi']), bool(grace)].append((onset*4, Fraction(n['duration'])*4))
    return events, after


def compare(key, score, xml, order):
    bars = table('measures', key)
    expected, after = notes(table('notes', key))
    found = defaultdict(list)
    written = ET.fromstring(xml).findall('part/measure')
    extra = 34 if key == 'K282-2' else 0
    assert len(written) == len(bars) + extra, key
    indexes = list(range(1, len(bars)+1)) + list(range(1, extra+1))
    assert [indexes[i-1] for i in order] == performance(bars), key
    divisions = 0
    for i, m in enumerate(written):
        clock = start = end = 0
        index = indexes[i]
        for n in m:
            if n.tag == 'attributes':
                divisions = int(n.findtext('divisions', divisions))
            if n.tag not in ('note', 'backup', 'forward'):
                continue
            duration = Fraction(int(n.findtext('duration', '0')), divisions)
            if n.find('chord') is None:
                start = clock
                clock += -duration if n.tag == 'backup' else duration
                end = max(clock, end)
            pitch = n.find('pitch')
            if pitch is None:
                continue
            semitone = (0, 2, 4, 5, 7, 9, 11)['CDEFGAB'.index(pitch.findtext('step'))]
            midi = 12*(int(pitch.findtext('octave'))+1) + semitone + int(pitch.findtext('alter', '0'))
            found[i+1, midi, n.find('grace') is not None].append((start, duration))
        assert end == Fraction(bars[index-1]['act_dur'])*4, (key, index)
    source_notes = sum(map(len, expected.values()))
    for (index, pitch, grace), events in list(expected.items()):
        if index <= extra:
            expected[len(bars)+index, pitch, grace] = events
    assert found.keys() == expected.keys(), key
    max_error = 0
    for identity, reference in expected.items():
        actual = found[identity]
        assert len(actual) == len(reference), (key, identity)
        for (s, d), (onset, duration) in zip(sorted(actual), sorted(reference)):
            max_error = max(max_error, abs(s-onset), abs(d-duration))
            assert max_error == 0, (key, identity, float(max_error))
    return dict(id=score['id'], sourceMeasures=len(bars), writtenMeasures=len(written), playedMeasures=len(order),
                sourceNotes=source_notes, afterGraceNotes=after, maxQuarterError=float(max_error))


with tempfile.TemporaryDirectory() as directory:
    directory = Path(directory)
    entries = {}
    for score in scores:
        if score['sourceName'] != 'DCML':
            continue
        key = Path(score['sourceUrl']).stem
        assert sha256((corpus / 'MS3' / (key + '.mscx')).read_bytes()).hexdigest() == score['sourceSha256']
        file = catalog / 'editions' / score['file']
        assert sha256(file.read_bytes()).hexdigest() == score['sha256']
        with zipfile.ZipFile(file) as archive:
            (directory / key).write_bytes(archive.read('score.musicxml'))
        entries[key] = score
    orders = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', reader, str(directory)]))
    for key, score in entries.items():
        report[key] = compare(key, score, (directory / key).read_bytes(), orders[key])
assert len(report) == 36
print({k: sum(v[k] for v in report.values()) for k in
       ('sourceMeasures', 'writtenMeasures', 'playedMeasures', 'sourceNotes', 'afterGraceNotes')})
target.write_text(json.dumps(report, indent=2)+'\n')
