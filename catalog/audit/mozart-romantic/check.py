"""Reconcile exact movement membership, source files, strict imports and Chrome reports."""
from collections import Counter, defaultdict
import csv
import gzip
from hashlib import sha256
import json
from pathlib import Path
import sys


base = Path(__file__).parent
catalog = Path('catalog')
works = catalog / 'works'
rows = list(csv.DictReader((base / 'catalogue.tsv').open(), delimiter='\t'))
digests = {r['score_id']: r['sha256'] for r in rows}
assert len(digests) == len(set(digests.values())) == len(rows) == 110
assert Counter(r['edition'] for r in rows) == dict(new=46, revised=3, retained=59, separate=2)
albums = {a['id']: a for a in json.load((works / 'albums.json').open())}
pages = {int(r['page']) for r in rows}
index = {w['id']: w for w in json.load(gzip.open(works / 'index.json.gz')) if w['id'] in pages}
positions = {r['score_id']: r['position'] for r in csv.DictReader((works / 'positions.tsv').open(), delimiter='\t')}
matches = {r['score_id']: r['page_id'] for r in csv.DictReader((works / 'pianora.csv').open(encoding='utf-8-sig'))}
coverage = {(r['page_id'], r['position']): r['score_ids'] for r in
            csv.DictReader((works / 'coverage.csv').open(encoding='utf-8-sig')) if int(r['page_id']) in pages}
assert len(index) == len(pages) == 26 and len(coverage) == 108
assert coverage == {(r['page'], r['position']): r['score_id'] for r in rows if r['cycle']}
expected, cycles = defaultdict(list), defaultdict(list)
for r in rows:
    sid, pos, slug = r['score_id'], r['position'], r['album']
    assert positions[sid] == pos and matches[sid] == r['page']
    page = index[int(r['page'])]
    album = albums[slug]
    assert album['tracked']
    if pos == 'excerpt':
        assert page['excerpt'] == [sid] == [e[0] for e in album['excerpt']]
        expected[slug + '-excerpt'].append(sid)
    else:
        i = int(pos)-1
        assert page['links'][i] == [sid] == [e[0] for e in album['tracks'][i]['scores']], sid
        expected[slug].append(sid)
    if r['cycle']:
        cycles[r['cycle']].append(sid)
assert index[5664]['links'] == [['pdmx_5045949'], ['pdmx_6177451'], [], [], []]
assert len(index[1836]['links']) == 3 and index[1846]['links'][0] == ['mozart_sonata_k331_1']
assert list(map(len, cycles.values())) == [54, 8, 24, 6, 4, 12]
for slug, sequence in cycles.items():
    if slug in expected:
        assert sequence == expected[slug]
        continue
    members = sorted((a for a in albums.values() if a.get('cycle', {}).get('id') == slug),
                     key=lambda a: a['cycle']['order'])
    assert [a['tracks'][m['position']-1]['scores'][0][0] for a in members for m in a['cycle']['members']] == sequence
    expected[slug] = sequence
assert len(expected) == 30 and sum(map(len, expected.values())) == 196
groups = ('mozart-romantic', 'mozart-romantic-nc')
changed = {s['id']: s for g in groups for s in json.load((catalog / 'collections' / (g+'.json')).open())['scores']}
assert set(changed) == {r['score_id'] for r in rows if r['edition'] in ('new', 'revised')}
assert Counter(s['license'] for s in changed.values()) == {'CC BY-NC-SA 4.0': 39, 'CC0 1.0': 8, 'CC BY-SA 4.0': 2}
for sid, score in changed.items():
    assert all(score[k] for k in ('license', 'licenseUrl', 'sourceUrl', 'transcriber', 'edition', 'changes', 'sourceSha256'))
    assert score['license'].startswith('CC BY-NC') == score['file'].startswith('mozart-romantic-nc/')
    assert score['sha256'] == digests[sid] == sha256((catalog / 'editions' / score['file']).read_bytes()).hexdigest()
dcml = json.load((base / 'dcml.json').open())
assert {s['id'] for s in changed.values() if s['sourceName'] == 'DCML'} == {r['id'] for r in dcml.values()}
assert len(dcml) == 36 and all(r['maxQuarterError'] == 0 for r in dcml.values())
assert sum(r['sourceNotes'] for r in dcml.values()) == 72101 and sum(r['playedMeasures'] for r in dcml.values()) == 8648


def import_checks(folder):
    offline = {r['sha256']: r for r in map(json.loads, (folder / 'strict.jsonl').open())}
    engraved = json.load((folder / 'xml.json').open())
    engraved.update({r['id']: r for r in map(json.loads, (folder / 'ly.jsonl').open())})
    assert len(offline) == 110 and engraved.keys() == digests.keys()
    results = []
    for sid, digest in digests.items():
        parsed, chrome = offline[digest], engraved[sid]
        assert parsed['notes'] == chrome['notes'] > 0 and chrome['sha256'] == digest, sid
        assert not parsed['ornamentCheck']['issues'] and chrome['pages'] > 0, sid
        assert abs(chrome['seconds'] - parsed['seconds']) < .02, sid
        if not parsed['file'].endswith('.ly'):
            assert parsed['pitchHash'] == chrome['pitchHash'], sid
        results.append(dict(id=sid, pages=chrome['pages'], **parsed))
    return results


def playback(data):
    browser, runs = data['search'], data['playback']
    assert browser['passed'] and browser['englishTouch'] and not browser['errors']
    assert browser['composerSonatas'] == 18 and [a['position'] for a in browser['keyboard']] == [4, 5, 4]
    assert set(map(int, browser['pages'])) == pages and set(runs) == set(expected)
    for slug, ids in expected.items():
        run = runs[slug]
        assert run['origin'] == browser['origin'] and run['ended'] and not run['errors'] and 'failure' not in run, slug
        assert [r['id'] for r in run['sequence']] == ids, slug
        for r in run['sequence']:
            sid = r['id']
            assert r['peak'] > .0001 and r['attacks'] > 0 and r['bar'] > 1 and r['seek'] >= .77*r['duration'], r
            assert r.get('download', r.get('fileSha256')) == digests[sid], sid
            if sid in changed:
                assert r['license'] == changed[sid]['license'] and r['credit'] == changed[sid]['sourceName'], sid
    print(browser['origin'], '26 albums, 3 combined queues, 1 excerpt, 196 playbacks')


if len(sys.argv) > 1 and sys.argv[1] == 'imports':
    checks = import_checks(Path(sys.argv[2]))
else:
    checks = list(map(json.loads, (base / 'checks.jsonl').open()))
assert {r['id']: r['sha256'] for r in checks} == digests
assert len({r['eventHash'] for r in checks}) == len({r['pitchHash'] for r in checks}) == len(checks) == 110
assert all(not r['ornamentCheck']['issues'] and r['pages'] > 0 for r in checks)
assert sum(r['ornaments'] for r in checks) == 1000 and sum(r['notes'] for r in checks) == 324680
print('108 positions, 46 additions, 3 revisions, 110 strict imports,', sum(r['pages'] for r in checks), 'pages')
if len(sys.argv) > 1 and sys.argv[1] == 'imports':
    Path(sys.argv[3]).write_text(''.join(json.dumps(v, ensure_ascii=False) + '\n' for v in checks))
elif len(sys.argv) > 1 and sys.argv[1] == 'playback':
    player, browse, output = map(Path, sys.argv[2:])
    data = dict(search=json.load((browse / 'browse.json').open()),
                playback={slug: json.load((player / (slug+'.json')).open()) for slug in expected})
    playback(data)
    output.write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')
elif len(sys.argv) == 1:
    for name in ('local', 'production'):
        proof = base / (name + '.json')
        if proof.exists():
            playback(json.load(proof.open()))
