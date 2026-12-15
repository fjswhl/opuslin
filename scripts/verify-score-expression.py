"""Chrome E2E for written expression, tempo calibration and live speed. Run from repo root."""
import json
import sys
from pathlib import Path

import mido
from control_actions import midi_download
from playwright.sync_api import expect, sync_playwright

url, out = sys.argv[1].rstrip('/'), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
report = {'errors': []}


def export(page, label, studio=False):
    if studio:
        page.get_by_role('button', name='音色与导出', exact=True).click()
    with page.expect_download() as dl:
        (page.locator('#dlMidiBtn') if studio else midi_download(page)).click()
    path = out / (label + '.mid')
    dl.value.save_as(path)
    clock, strikes = 0, {}
    for ev in mido.MidiFile(path):
        clock += ev.time
        if ev.type in ('note_on', 'note_off'):
            k = ('key', ev.note, ev.velocity if ev.type == 'note_on' else 0)
        elif ev.type == 'control_change' and ev.control in (64, 67):
            k = ('cc', ev.control, ev.value)
        else:
            continue
        strikes.setdefault(k, []).append(clock)
    report[label] = {'seconds': clock, 'events': sum(map(len, strikes.values()))}
    return strikes


def open_page(browser, path=None, width=1360):
    page = browser.new_page(locale='zh-CN', viewport=dict(width=width, height=960), has_touch=width < 500)
    page.set_default_timeout(90000)
    page.on('pageerror', lambda e: report['errors'].append(str(e)))
    if not path:
        page.add_init_script("localStorage.setItem('pianora.lastPiece',JSON.stringify({id:'mozart_sonata_k545_1'}))")
    page.add_init_script("""window.count=0;
      window.Worker=class extends Worker {
        postMessage(d,...rest){
          if(d?.model==='virtuosonet'){window.input=d.score.notes;window.count++}
          super.postMessage(d,...rest)
        }
      }""")
    page.goto(url + '/#editor', wait_until='domcontentloaded')
    if path:
        page.locator('#fileInput').set_input_files(path)
        kind = 'custom' if path.suffix == '.ly' else 'imported'
        page.locator(f'#presetSelect[data-value="{kind}"]').wait_for(state='attached')
    expect(page.locator('#listeningVersion')).to_have_attribute('data-value', 'virtuosonet', timeout=90000)
    expect(page.locator('#playBtn')).to_be_enabled()
    page.locator('.follow-system').first.wait_for()
    if path:
        # Every import opens in a fresh context. Its pages and take must never
        # enter the persistent listening cache reserved for public editions.
        assert not page.evaluate("caches.has('pianora-listening-v1')")
        report.setdefault('importsOutsideCatalogCache', []).append(path.name)
    return page


def endings(events):
    # The two visits to K.545 m.28 share three chords, then lead into
    # different downbeats. Find them from exported attacks, not wall time.
    def chord(bass, *others):
        times = {p: [t for (kind, note, v), ts in events.items() if kind=='key' and note==p and v for t in ts]
                 for p in (bass, *others)}
        clusters = ([min(ts, key=lambda s: abs(t-s)) for ts in times.values()] for t in times[bass])
        return sorted(min(c) for c in clusters if max(c)-min(c) < .07)

    first, second, third = chord(55,59,67), chord(43,55,74,83), chord(43,55,71,79)
    assert len(first)==len(second)==len(third)==2, (first,second,third)
    return [[first[i],second[i],third[i],next(t for t in restart if t > third[i]+.3)]
            for i,restart in enumerate([chord(60,72),chord(43,55,67)])]


def rubato(page, baseline):
    stats = report['rubato'] = {}
    def inspect(label, events):
        bars = endings(events)
        stats[label] = {'attacks':bars, 'seconds':[b[-1]-b[0] for b in bars]}
        for i,b in enumerate(bars):
            page.locator('#seekSlider').fill(str(b[0]+.25))
            row = page.locator('.follow-system[data-current=true]')
            expect(page.locator('.follow-highlight')).to_have_attribute('data-bar','28')
            # Identical printed bars can remain mounted while the playhead
            # changes pass. Only the first visit previews the opening line.
            preview = page.locator('.follow-system[data-row="1"]')
            expect(preview).to_have_count(0 if i else 1)
            stats[label][str(i)] = row.locator('.pencil text').all_text_contents()
            if not i:
                stats[label]['repeat'] = preview.locator('.pencil text').all_text_contents()
            page.locator('.follow-systems').screenshot(path=out/f'{label}-{i+1}.png')

    stats['opening'] = page.locator('.follow-system[data-row="1"] .pencil text').all_text_contents()
    inspect('k545',baseline)
    page.locator(".piece-options a[href='#studio']").click()
    count = page.evaluate('window.count')
    for value,label in [(-100,'even'),(100,'full')]:
        page.get_by_role('button', name='调整演绎', exact=True).click()
        page.locator('#vn-studio-rubato').fill(str(value))
        # The playhead was just after the second cadence's first chord.
        # Changing the clock must keep it there, even across both extremes.
        cursor = page.locator('#seekSlider')
        events = export(page,label,True)
        assert {k:len(v) for k,v in events.items()} == {k:len(v) for k,v in baseline.items()}
        assert abs(float(cursor.input_value()) - endings(events)[1][0] - .25) < .13
        assert abs(report[label]['seconds'] - report['k545']['seconds']) < .1
        inspect(label,events)
    assert page.evaluate('window.count') == count
    assert not stats['opening'] and not stats['full']['repeat'], stats
    assert not stats['k545']['0'] and not stats['k545']['1'], stats
    assert stats['full']['0'] == ['rit. -35%'] and stats['full']['1'] == ['rit. -24%'], stats
    for i in range(2):
        even, natural, full = (stats[k]['seconds'][i] for k in ('even','k545','full'))
        assert 1.74 < even < 1.93 and even+.06 < natural < 2.16 and full > 2.3, stats
        a,b,c,d = stats['k545']['attacks'][i]
        assert .36 < b-a < .57 and .36 < c-b < .57 and .84 < d-c < 1.15, stats
    page.get_by_role('button', name='调整演绎', exact=True).click()
    page.get_by_role('button', name='恢复原演奏', exact=True).click()


def run(browser):
    page = open_page(browser)
    baseline = export(page, 'k545')
    assert 244 < report['k545']['seconds'] < 288, report
    page.screenshot(path=out / 'k545.png')
    rubato(page,baseline)
    page.locator('#seekSlider').fill('96')
    page.get_by_role('button', name='调整演绎', exact=True).click()
    speed = page.locator('#vn-studio-speed')
    expect(speed).to_have_value('100')
    count = page.evaluate('window.count')
    speed.press('ArrowLeft')
    expect(speed).to_have_value('99')
    speed.fill('80')
    page.wait_for_function("Math.abs(Number(document.querySelector('#seekSlider').value)-120)<.3")
    page.locator('#playBtn').click()
    page.wait_for_function("Number(document.querySelector('#seekSlider').value)>120.25")
    speed.fill('125')
    expect(page.locator('.player')).to_have_attribute('data-playing', 'true')
    page.wait_for_function("Math.abs(Number(document.querySelector('#seekSlider').value)-77)<2")
    page.locator('#playBtn').click()
    page.locator('.vn-style').screenshot(path=out / 'speed.png')
    assert page.evaluate('window.count') == count
    fast = export(page, 'fast', True)
    assert baseline.keys() == fast.keys()
    for k, times in baseline.items():
        assert len(times) == len(fast[k])
        assert max(abs(t/1.25-u) for t, u in zip(times, fast[k])) < .002, k
    page.get_by_role('button', name='调整演绎', exact=True).click()
    page.get_by_role('button', name='歌唱', exact=True).click()
    expect(speed).to_have_value('125')
    page.get_by_role('button', name='恢复原演奏', exact=True).click()
    assert baseline == export(page, 'reset', True)
    page.close()

    page = open_page(browser, Path('catalog/seed/files/mozart/mozart_sonata_k545_1.ly'))
    assert export(page, 'import') == baseline
    # The catalog take may already be prepared. Inspect the identical edition
    # imported from disk, where a real local model must read all the markings.
    ns = page.evaluate('window.input')
    assert len(ns) == 2576
    assert all(n['tempoWords'][0] > 0 and round(n['bpm']) == 132 for n in ns)
    assert len(set(n['dynamicStart'] for n in ns)) >= 32
    assert any(n['slurBeam'][1] for n in ns) and any(n['notation'][2] for n in ns)
    assert any(n.get('followingRest') for n in ns)
    page.close()
    # Text in a separate Dynamics line must survive compilation. Relative
    # words cannot become a permanent metronome mark (Clair de lune).
    path = out / 'dynamics.ly'
    path.write_text(r'''\version "2.24.0"
\score { \new PianoStaff <<
  \new Staff { \tempo "Andante" c'4 d' e'^"peu à peu, cresc. et animé" f' g'^"a tempo" a' b' c'' }
  \new Dynamics { s1\p s1\f }
>> \layout {} \midi {} }''')
    page = open_page(browser, path)
    ns = page.evaluate('window.input')
    assert [n['dynamic'] for n in ns] == [-.4]*4+[.4]*4, ns
    assert all(n['bpm']==80 for n in ns) and ns[2]['tempoWords'][2]>0 and ns[4]['tempoWords'][2]==0
    page.close()
    for dynamics in ['p', 'f']:
        path = out / (dynamics+'.ly')
        path.write_text(r'''\version "2.24.0"
\header { title = "Test" composer = "Mozart" }
\score { \new Staff { \time 4/4 \tempo "Allegro" 4 = 108
  c'4\DYNAMIC\< ( d' e' f' ) g'\! a'-> b' c'' } \layout {} \midi {} }'''.replace('DYNAMIC',dynamics))
        page = open_page(browser, path)
        n = page.evaluate('window.input')
        assert len(n)==8 and n[1]['slurBeam'][1] and n[5]['notation'][2]
        assert n[0]['dynamic'] == (-.4 if dynamics=='p' else .4)
        assert n[1]['dynamicShape'][0] > 0 and n[0]['tempoWords'][0] > 0
        export(page, dynamics)
        page.close()
    assert (out/'p.mid').read_bytes() != (out/'f.mid').read_bytes()

    path = out/'breath.ly'
    path.write_text(r'''\version "2.24.0"
\score { \new Staff { \time 4/4 \tempo 4 = 120
  c'4 d' e' f' | g'4 r2. | r1 | \tempo 4 = 60 a'4 b' c'' d'' |
  e''4^"rit." f'' g''\fermata r4 | a''^"a tempo" b'' c''4 d'' |
} \layout {} \midi {} }''')
    page = open_page(browser,path)
    ns = page.evaluate('window.input')
    assert any(n['notation'][4] for n in ns)
    assert ns[9]['tempoWords'][2]<0 and ns[12]['tempoWords'][2]==0
    strikes = export(page,'breath')
    onsets = sorted(t for (kind,_,v),ts in strikes.items() if kind=='key' and v for t in ts)
    assert len(onsets)==16 and 3.65 < onsets[5]-onsets[4] < 4.35, onsets
    assert .42 < (onsets[4]-onsets[0])/4 < .59 and .84 < (onsets[9]-onsets[5])/4 < 1.19, onsets
    assert onsets[12]-onsets[11] > 2.35, onsets  # Fermata and a written rest
    page.close()

    path = out/'voices.musicxml'
    def voice(v):
        mark = 'accent' if v==1 else 'tenuto'
        # A continuous second voice crosses to the top staff for one note.
        def slur(p):
            return {'C':'<slur type="start"/>', 'B':'<slur type="stop"/>'}.get(p, '') if v == 2 else ''
        return ''.join(f'<note><pitch><step>{p}</step><octave>4</octave></pitch><duration>1</duration>'
                       f'<voice>{v}</voice><type>quarter</type><staff>{1 if p=="G" else v}</staff>'
                       f'<notations>{slur(p)}<articulations><{mark}/></articulations></notations></note>'
                       for p in ('CDEF' if v==1 else 'CGAB'))
    path.write_text('''<score-partwise version="4.0"><part-list><score-part id="P"><part-name>Piano</part-name>
      </score-part></part-list><part id="P"><measure number="1"><attributes><divisions>1</divisions>
      <time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves></attributes>
      <direction><direction-type><words>Andante</words></direction-type><sound tempo="85"/></direction>
      <direction><direction-type><dynamics><ff/></dynamics></direction-type><offset sound="yes">2</offset>
      <staff>1</staff><sound tempo="110"/></direction>
      <direction><direction-type><wedge type="crescendo"/></direction-type><staff>1</staff></direction>'''
      +voice(1)+'''<direction><direction-type><wedge type="stop"/></direction-type><staff>1</staff></direction>
      <backup><duration>4</duration></backup>'''+voice(2)+'</measure></part></score-partwise>')
    page = open_page(browser, path, 390)
    ns = page.evaluate('window.input')
    assert len(ns)==8 and len({n['voice'] for n in ns[:2]})==2
    assert {tuple(n['notation'][1:3]) for n in ns[:2]}=={(1,0),(0,1)}
    assert all(n['dynamicStart']<=n['quarter'] and n['bpm']==(85 if n['quarter']<2 else 110) for n in ns)
    assert sum(n['dynamic']>.5 for n in ns)==2
    lower = [n for n in ns if n['notation'][1]]
    assert len({n['voice'] for n in lower})==1
    assert [n['slurBeam'][1] for n in lower]==[0,1,1,0]
    assert ns[0]['tempoWords'][0] < 0
    assert any(n['dynamicShape'][0] > 0 for n in ns)
    page.locator(".piece-options a[href='#studio']").click()
    page.get_by_role('button', name='调整演绎', exact=True).tap()
    speed=page.locator('#vn-studio-speed')
    speed.tap(position={'x':40,'y':15})
    assert int(speed.input_value())<100
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    page.locator('.vn-style').screenshot(path=out/'mobile.png')
    page.close()
    assert not report['errors']


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    try:
        run(browser)
    finally:
        (out/'report.json').write_text(json.dumps(report,indent=2))
        browser.close()
