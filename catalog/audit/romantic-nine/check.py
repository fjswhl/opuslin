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
assert len(digests) == len(set(digests.values())) == len(rows) == 49
assert Counter(r['edition'] for r in rows) == dict(new=13, retained=36)
albums = {a['id']: a for a in json.load((works / 'albums.json').open())}
pages = {int(r['page']) for r in rows}
index = {w['id']: w for w in json.load(gzip.open(works / 'index.json.gz')) if w['id'] in pages}
positions = {r['score_id']: r['position'] for r in csv.DictReader((works / 'positions.tsv').open(), delimiter='\t')}
matches = {r['score_id']: r['page_id'] for r in csv.DictReader((works / 'pianora.csv').open(encoding='utf-8-sig'))}
coverage = {(r['page_id'], r['position']): r['score_ids'] for r in
            csv.DictReader((works / 'coverage.csv').open(encoding='utf-8-sig')) if int(r['page_id']) in pages}
assert len(index) == len(pages) == 9 and len(coverage) == 49
assert coverage == {(r['page'], r['position']): r['score_id'] for r in rows}
expected = defaultdict(list)
for r in rows:
    sid, pos, slug = r['score_id'], r['position'], r['album']
    assert positions[sid] == pos and matches[sid] == r['page']
    page = index[int(r['page'])]
    album = albums[slug]
    assert album['tracked']
    i = int(pos)-1
    assert page['links'][i] == [sid] == [e[0] for e in album['tracks'][i]['scores']], sid
    expected[slug].append(sid)
assert all(len(albums[slug]['tracks']) == len(group) for slug, group in expected.items())
assert index[2716]['links'][2] == ['pdmx_3462386']
assert index[2697]['links'][1] == ['mutopia_314']
assert len(expected) == 9 and list(map(len, expected.values())) == [6, 2, 3, 5, 3, 6, 12, 6, 6]
cycle = 'rachmaninoff-preludes'
members = sorted((a for a in albums.values() if a.get('cycle', {}).get('id') == cycle),
                 key=lambda a: a['cycle']['order'])
preludes = [a['tracks'][m['position']-1]['scores'][0][0] for a in members for m in a['cycle']['members']]
past = csv.DictReader((base.parent / 'mozart-romantic/catalogue.tsv').open(), delimiter='\t')
assert len(preludes) == 24 and preludes == [r['score_id'] for r in past if r['cycle'] == cycle]
assert set(preludes) & digests.keys() == {'pdmx_6177451'}
groups = ('romantic-nine', 'romantic-nine-nc')
changed = {s['id']: s for g in groups for s in json.load((catalog / 'collections' / (g+'.json')).open())['scores']}
assert set(changed) == {r['score_id'] for r in rows if r['edition'] == 'new'}
assert Counter(s['license'] for s in changed.values()) == {'CC BY-NC-SA 4.0': 2, 'CC0 1.0': 11}
for sid, score in changed.items():
    assert all(score[k] for k in ('license', 'licenseUrl', 'sourceUrl', 'transcriber', 'edition', 'changes', 'sourceSha256'))
    assert score['license'].startswith('CC BY-NC') == score['file'].startswith('romantic-nine-nc/')
    assert score['sha256'] == digests[sid] == sha256((catalog / 'editions' / score['file']).read_bytes()).hexdigest()


def import_checks(folder):
    offline = {r['sha256']: r for r in map(json.loads, (folder / 'strict.jsonl').open())}
    engraved = json.load((folder / 'xml.json').open())
    engraved.update({r['id']: r for r in map(json.loads, (folder / 'ly.jsonl').open())})
    assert len(offline) == 49 and engraved.keys() == digests.keys()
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
    assert browser['composerAlbums'] == 9 and [a['position'] for a in browser['keyboard']] == [2, 3, 4, 3]
    assert all(x['state'] == 'complete' and x['gaps'] == 0 for x in browser['pages'].values())
    assert browser['preludeCount'] == 24 and browser['months'][2] == '三月 · 云雀之歌'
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
    print(browser['origin'], '9 complete albums, 49 playbacks, 24 preludes preserved')


if len(sys.argv) > 1 and sys.argv[1] == 'imports':
    checks = import_checks(Path(sys.argv[2]))
else:
    checks = list(map(json.loads, (base / 'checks.jsonl').open()))
assert {r['id']: r['sha256'] for r in checks} == digests
assert len({r['eventHash'] for r in checks}) == len({r['pitchHash'] for r in checks}) == len(checks) == 49
assert all(not r['ornamentCheck']['issues'] and r['pages'] > 0 for r in checks)
assert sum(r['ornaments'] for r in checks) == 35 and sum(r['notes'] for r in checks) == 104780
print('49 positions, 13 additions, 36 retained, 49 strict imports,', sum(r['pages'] for r in checks), 'pages')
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
        playback(json.load(proof.open()))
    readings = json.load((base / 'readings.json').open())
    assert set(readings) == set(changed)
    assert sum(r.get('asapHeadsMatched', 0) for r in readings.values()) == 4882
    assert all(readings[r['id']]['attacks'] == r['notes'] for r in checks if r['id'] in changed)
    stands = json.load((base / 'stand.json').open())
    records = {f.stem: json.load(f.open()) for f in (base / 'through').glob('*.json')}
    assert stands.keys() == records.keys() == changed.keys()
    for sid, track in records.items():
        assert track['sha256'] == digests[sid] and track['id'] == sid and not track['errors']
        assert track['attacks'] == track['expectedAttacks'] >= readings[sid]['attacks']
        assert abs(track['elapsed'] - track['duration']) < 5 and abs(track['seconds'] - track['duration']) < 1
        assert track['peak'] > .0001 and track['distinctBars'] == track['lastBar'] > 20
        assert track['audibleWindows'] >= int(track['duration'] / 10) and len(track['pitchCountsSha256']) == 64
        stand = stands[sid]
        assert stand['origin'] == track['origin'] == 'https://opuslin.uk'
        assert stand['id'] == sid and stand['route'] == '#stand/score/' + sid
        assert stand['returned'] and not stand['errors']
        first, last = stand['first'], stand['last']
        assert all(p['visible'] and p['overflow'] <= 1 for p in (first, last))
        assert first['row'] == 0 and last['lastRow'] > first['lastRow']
        assert first['firstBar'] == track['firstBar'] == 1
        assert last['lastBar'] == track['lastBar'] > first['lastBar'], sid
    hunt = records['liszt_s141_5']
    assert (hunt['trills']['principals'], hunt['scoreAttacks'], hunt['attacks']) == (2048, 2076, 2056)
    print(len(records), 'full runs and stands,', sum(r['attacks'] for r in records.values()), 'performed attacks')
