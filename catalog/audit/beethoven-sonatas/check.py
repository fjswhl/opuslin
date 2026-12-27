"""Reconcile browser playback reports, catalogue links, local scores and the direct-score checks."""
from collections import defaultdict
import csv
from hashlib import sha256
import json
from pathlib import Path
import sys


base = Path(__file__).parent
root = Path('catalog')
rows = list(csv.DictReader((base/'catalogue.tsv').open(), delimiter='\t'))
expected = defaultdict(list)
for row in rows:
    suffix = '-whole' if row['position'] == 'whole' else ''
    expected[row['album']+suffix].append(row['score_id'])
assert len(expected) == 39 and len(rows) == len({r['score_id'] for r in rows}) == 145
assert sum(r['work'].isnumeric() and r['position'] != 'whole' for r in rows) == 102
groups = ('beethoven-nc', 'piano-completions')
new = {s['id']: s for g in groups for s in json.load(open(root/'collections'/(g+'.json')))['scores']}
browser = {k: v for g in groups for k,v in json.load(open(base/(g+'-browser.json'))).items()}
offline = {Path(v['file']).stem: v for v in map(json.loads, open(base/'offline.jsonl'))}
assert len(new) == 70 and new.keys() == browser.keys() == offline.keys()
assert {r['score_id'] for r in rows if r['new']=='1'} == new.keys()
legacy = {v['id']: v for v in map(json.loads, open(base/'legacy-musicxml.jsonl'))}
prior = {r['score_id']: r['sha256'] for r in rows if r['new']=='0'}
assert len(legacy) == 23 and all(v['sha256'] == prior[sid] for sid, v in legacy.items())
assert {sid for sid,v in legacy.items() if v['ornamentCheck']['issues']} == {
    'pdmx_1864481', 'pdmx_5942666', 'pdmx_5185876'
}
for sid,s in new.items():
    assert all(s[k] for k in ('license','licenseUrl','sourceUrl','transcriber','changes','sourceSha256'))
    assert s['license'].startswith('CC BY-NC') == s['file'].startswith('beethoven-nc/')
    a,b = offline[sid],browser[sid]
    assert s['sha256'] == a['sha256'] == b['sha256'] == sha256((root/'editions'/s['file']).read_bytes()).hexdigest()
    assert b['pages'] > 0 and a['notes'] == b['notes'] and a['pitchHash'] == b['pitchHash']
    assert not a['ornamentCheck']['issues']
# Cross-voice and rest endpoints previously spread trills across hundreds of unrelated notes.
for suffix, count in {'16_2': 29, '21_3': 27, '28_2': 13, '29_4': 217, '31_1': 15}.items():
    assert offline['beethoven_sonata_' + suffix]['ornaments'] == count, suffix
print('70 strict imports and engravings,',sum(x['pages'] for x in browser.values()),'pages')
if len(sys.argv) > 1:
    folder = Path(sys.argv[1])
    reports = {}
    digests = {row['score_id']: row['sha256'] for row in rows}
    for name, ids in expected.items():
        r = json.load(open(folder/(name+'.json')))
        assert r.get('ended') and not r['errors'] and not r.get('failure'), name
        assert [x['id'] for x in r['sequence']] == ids, name
        for x in r['sequence']:
            assert x['peak'] > .0001 and x['attacks'] > 0 and x['bar']>1, x
            assert x.get('download', x.get('fileSha256')) == digests[x['id']], x['id']
            if x['id'] in new:
                s = new[x['id']]
                assert x['download'] == s['sha256'] and x['license'] == s['license'] and x['credit'] == s['sourceName']
        reports[name] = r
    browse = json.load(open(folder/'browse.json'))
    assert browse.get('passed') and len(browse['pages']) == 34 and browse['composerSonatas'] == 32
    assert len(browse['aliases']) == 2 and set(browse['indexes']) == {'albums.json', 'index.json.gz'}
    assert all(r['origin'] == browse['origin'] for r in reports.values())
    print('34 albums and 5 separate full scores, 145 playable scores')
    if len(sys.argv) > 2:
        Path(sys.argv[2]).write_text(json.dumps(dict(search=browse,playback=reports),ensure_ascii=False,indent=2)+'\n')
