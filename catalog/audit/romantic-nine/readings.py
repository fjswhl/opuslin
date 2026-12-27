"""Check repeat paths, MusicXML note counts and the two pinned ASAP sources."""
from collections import Counter
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET
from zipfile import ZipFile

base = Path(__file__).parent
sources, output = map(Path, sys.argv[1:])
checks = {r['id']: r for r in map(json.loads, (base / 'checks.jsonl').open())}
scores = [r for group in ('romantic-nine', 'romantic-nine-nc')
          for r in json.load(open('catalog/collections/' + group + '.json'))['scores']]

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


def heads(part):
    """Exact quarter-note positions across split bars, including tied notes, chords and graces."""
    start = cursor = divisions = 0
    events = Counter()
    for bar in part.findall('measure'):
        end = cursor
        divisions = int(bar.findtext('attributes/divisions', divisions))
        for x in bar:
            if x.tag not in ('backup', 'forward', 'note'):
                continue
            duration = Fraction(int(x.findtext('duration', '0')), divisions)
            if x.find('chord') is None:
                start = cursor
                cursor += -duration if x.tag == 'backup' else duration
                end = max(end, cursor)
            if (p := x.find('pitch')) is not None:
                events[start, p.findtext('step'), int(p.findtext('alter', '0')),
                       int(p.findtext('octave')), duration, x.find('grace') is not None] += 1
        cursor = end
    return events


def original(row):
    source = sources / (row['id'] + '.musicxml')
    if not source.exists():
        url = row['sourceUrl'].replace('github.com/', 'raw.githubusercontent.com/').replace('/blob/', '/')
        assert url.startswith('https://raw.githubusercontent.com/fosfrancesco/asap-dataset/')
        data = subprocess.check_output(['curl', '-fsS', '--retry', '3', '--max-time', '60', url])
        assert sha256(data).hexdigest() == row['sourceSha256']
        source.parent.mkdir(exist_ok=True, parents=True)
        source.write_bytes(data)
    assert sha256(source.read_bytes()).hexdigest() == row['sourceSha256']
    return ET.parse(source).find('part')


with TemporaryDirectory() as folder:
    parts = {}
    for row in scores:
        sid = row['id']
        path = Path('catalog/editions') / row['file']
        assert sha256(path.read_bytes()).hexdigest() == row['sha256'] == checks[sid]['sha256']
        with ZipFile(path) as archive:
            data = archive.read('score.musicxml')
        (Path(folder) / sid).write_bytes(data)
        root = ET.fromstring(data)
        assert len(root.findall('part')) == 1
        rights = ' '.join(t.text for t in root.findall('identification/rights'))
        assert all(row[key] in rights for key in ('license', 'licenseUrl', 'sourceUrl', 'changes'))
        parts[sid] = root.find('part')
    orders = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', reader, folder]))

report = {}
for row in scores:
    sid = row['id']
    part, order = parts[sid], orders[sid]
    bars = part.findall('measure')
    assert len(bars) == row['bars'] and set(order) == set(range(1, len(bars)+1))
    attacks = sum(1 for i in order for n in bars[i-1].findall('note')
                  if n.find('pitch') is not None and n.find('tie[@type="stop"]') is None)
    assert attacks == checks[sid]['notes'], sid
    segments = []
    for i in order:
        if segments and segments[-1][1] == i-1:
            segments[-1][1] = i
        else:
            segments.append([i, i])
    entry = report[sid] = dict(measureElements=len(bars), visited=len(order),
                               segments=segments, writtenHeads=heads(part).total(), attacks=attacks)
    if row['sourceName'] == 'ASAP':
        ref = original(row)
        first, second = heads(ref), heads(part)
        assert first == second, (sid, first-second, second-first)
        entry['asapHeadsMatched'] = first.total()
        entry['tiePairsRemoved'] = len(ref.findall('.//tie[@type="start"]')) - len(part.findall('.//tie[@type="start"]'))
        assert entry['tiePairsRemoved'] == (32 if sid.endswith('_2') else 10)
assert report['schubert_d664_3']['segments'] == [[1, 85], [1, 218]]
assert sum(r['attacks'] for r in report.values()) == 34326 and len(report) == 13
output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print('13 scores, 34,326 attacks,', sum(r.get('asapHeadsMatched', 0) for r in report.values()), 'ASAP note heads matched')
