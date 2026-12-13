"""Chrome E2E on a built preview with catalog proxy. Usage: verify-held-notes.py URL output [--models ...].

Failure cases: the import splits a tie or joins independent voices/attacks, a model
releases early, a correction ignores the performance clock, extends staccato or
fills a rest, a pedal lift cuts held keys, MIDI and playback disagree, or a seek
drops sustained voices, replays the attack or restores the whole original length.
"""
import argparse
import json
import os
from pathlib import Path

import mido
from playwright.sync_api import expect, sync_playwright
from control_actions import choose_option, reveal

args = argparse.ArgumentParser()
args.add_argument("url")
args.add_argument("output", type=Path)
args.add_argument("--models", nargs="*", default=[])
opts = args.parse_args()
out = opts.output
out.mkdir(parents=True, exist_ok=True)
report = {"errors": [], "checks": {}}

# Both editions start with a tied chord, then a repeated pitch, an intra-bar
# tie, an ordinary half note, staccato and a written rest. Test ties within
# chords where MusicXML has only the printed sign on one pitch.
ly = r"""\version "2.24.3"
\score {
  \new Staff {
    \time 4/4 \tempo 4 = 112
    <c' e'>1~ | <c' e'>2 g'4 g' | a'4~ a' b'2 |
    c''2-. d''2 | e''2 r4 f''4 | g''4 a'' b'' c'''4 |
  }
  \layout {} \midi {}
}"""


def note(name, length=1, tie='', chord=False, staccato=False, printed=False):
    typ = {1: 'quarter', 2: 'half', 4: 'whole'}[length]
    pitch = f'<step>{name[0]}</step><octave>{name[1]}</octave>'
    sound = f'<tie type="{tie}"/>' if tie and not printed else ''
    sign = f'<tied type="{tie}"/>' if tie else ''
    if staccato:
        sign += '<articulations><staccato/></articulations>'
    return (f'<note>{"<chord/>" if chord else ""}<pitch>{pitch}</pitch><duration>{length}</duration>'
            f'{sound}<voice>1</voice><type>{typ}</type><notations>{sign}</notations></note>')


bars = [
    '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>'
    '<clef><sign>G</sign><line>2</line></clef></attributes><direction><sound tempo="112"/></direction>' +
    note('C4', 4, 'start') + note('E4', 4, 'start', True, printed=True),
    note('C4', 2, 'stop') + note('E4', 2, 'stop', True, printed=True) + note('G4') * 2,
    note('A4', tie='start') + note('A4', tie='stop') + note('B4', 2),
    note('C5', 2, staccato=True) + note('D5', 2),
    note('E5', 2) + '<note><rest/><duration>1</duration><voice>1</voice></note>' + note('F5'),
    ''.join(note(p) for p in ('G5','A5','B5','C6')),
]
xml = ('<score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Piano</part-name>'
       '</score-part></part-list><part id="P1">' +
       ''.join(f'<measure number="{i+1}">{m}</measure>' for i, m in enumerate(bars)) +
       '</part></score-partwise>')

for ext, text in [('ly', ly), ('musicxml', xml)]:
    (out / ('holds.'+ext)).write_text(text)


def capture(page, name, studio=False):
    if studio:
        page.get_by_role('button', name='音色与导出', exact=True).click()
    with page.expect_download() as dl:
        (page.locator('#dlMidiBtn') if studio else page.get_by_role('button', name='下载 MIDI', exact=True)).click()
    path = out / (name+'.mid')
    dl.value.save_as(path)
    on, off, pedal = {}, {}, []
    t = 0
    for m in mido.MidiFile(path):
        t += m.time
        if m.type in ('note_on','note_off'):
            target = on if m.type == 'note_on' and m.velocity else off
            target.setdefault(m.note, []).append(round(t, 5))
        if m.type == 'control_change' and m.control == 64 and t < 5:
            pedal.append([round(t,5),m.value])
    report['checks'][name] = {'attacks': {k:v[:4] for k,v in on.items()},
                              'releases': {k:v[:4] for k,v in off.items()}, 'pedal':pedal}
    return on, off, pedal


def open_piece(browser, path=None, stress=False):
    page = browser.new_page(viewport={'width':1440,'height':920}, locale='zh-CN',
                            reduced_motion='reduce', service_workers='block')
    page.set_default_timeout(90000)
    page.on('pageerror', lambda error: report['errors'].append(str(error)))
    # The stress run keeps real inference and timing, then injects an extreme
    # articulation prediction on the two short excerpts only.
    page.add_init_script('window.stress='+json.dumps(stress)+';' + """
      localStorage.setItem('pianora.lastPiece',JSON.stringify({id:'chopin_op66'}));
      window.keys=[]; window.sampleOffsets=[];
      window.Worker=class extends Worker{
        constructor(...args){
          super(...args);
          this.addEventListener('message',({data})=>{
            if(data?.status==='result' && data.output?.pedals && stress)
              for(const n of data.output.notes)n.d=.06;
          });
        }
        postMessage(d,...args){if(d?.model==='virtuosonet')window.written=d.score.notes;super.postMessage(d,...args)}
      };
      const send=MessagePort.prototype.postMessage;
      MessagePort.prototype.postMessage=function(e,...args){
        if(e?.type==='noteOn'||e?.type==='noteOff')keys.push([e.type,e.midi,performance.now(),e.vel]);
        return send.call(this,e,...args)
      };
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(!this.loop)sampleOffsets.push(args[1]||0);
        return start.apply(this,args)
      };
      window.pos=()=>Number(document.querySelector('#seekSlider').value);
      window.held=()=>Array.from(document.querySelectorAll('.playback-keyboard [data-hand]'),k=>+k.dataset.pitch);
    """)
    page.goto(opts.url.rstrip('/') + '/#editor', wait_until='domcontentloaded')
    if path:
        page.locator('#fileInput').set_input_files(path)
        kind = 'custom' if path.suffix == '.ly' else 'imported'
        page.locator(f'#presetSelect[data-value="{kind}"]').wait_for(state='attached')
    expect(page.locator('#listeningVersion')).to_have_attribute('data-value','virtuosonet',timeout=120000)
    expect(page.locator('#playBtn')).to_be_enabled()
    page.locator('.follow-system').first.wait_for()
    return page


def chopin(page):
    on, off, pedal = capture(page,'op66')
    assert page.evaluate('written.slice(0,2).map(n=>n.length)') == [8,8]
    end = min(on[37][0],on[49][0])
    lift = next(t for t,value in pedal if value == 0)
    play = page.locator('#playBtn')
    play.click()
    page.wait_for_function('time=>pos()>time',arg=lift+.35)
    page.screenshot(path=out/'second-bar.png')
    report['heldInBarTwo'] = page.evaluate('held()')
    assert all(abs(off[p][0]-end)<.03 and off[p][0]>lift+1 for p in (44,56)), (end,lift,off[44][:1],off[56][:1])
    assert set(report['heldInBarTwo']) == {44,56}
    assert page.evaluate("keys.filter(k=>k[0]==='noteOn').length===2 && keys.every(k=>k[0]!=='noteOff')")
    play.click()
    for mode, position in [('resume',None),('seek',2.7)]:
        page.evaluate('keys=[]; sampleOffsets=[]')
        if position is None:
            play.click()
        else:
            page.locator('#seekSlider').fill(str(position))
        page.wait_for_function('keys.some(e=>e[0]==="noteOn")',timeout=5000)
        page.wait_for_function('time=>pos()>time',arg=end+.4)
        keys, offsets = page.evaluate('[keys,sampleOffsets]')
        report[mode] = {'events':keys[:12], 'samples':offsets[:4]}
        assert sorted(e[1] for e in keys[:2]) == [44,56], keys[:5]
        # The default SoundFont cannot seek into a sample. Its resumed
        # voices should be quieter than the first attack and end on time.
        assert all(0<e[3]<50 for e in keys[:2]), keys[:2]
        assert any(e[0]=='noteOff' and e[1]==56 for e in keys), keys
        assert sum(e[0]=='noteOn' and e[1]==44 for e in keys)==1
    page.locator('#stopBtn').click()
    choose_option(page.locator('#listeningVersion'),'score')
    on, off, _ = capture(page,'original')
    assert abs(off[44][0]-on[37][0]) < .01
    play.click()
    page.locator('#seekSlider').fill('1.9')
    page.wait_for_function('pos()>2.2')
    assert set(page.evaluate('held()')) == {44,56}
    page.locator('#stopBtn').click()
    page.locator(".piece-options a[href='#studio']").click()
    page.get_by_role('button',name='音色与导出',exact=True).click()
    choose_option(page.locator('#timbreSelect'),'salamander_c5_multi')
    expect(page.locator('#playBtn')).to_be_enabled(timeout=120000)
    page.locator('#seekSlider').fill('1.5')
    page.evaluate('keys=[]; sampleOffsets=[]')
    play.click()
    page.wait_for_function('sampleOffsets.length>=2',timeout=8000)
    offsets = page.evaluate('sampleOffsets.slice(0,2)')
    report['sampleOffsets'] = offsets
    assert all(t>.65 for t in offsets), offsets
    page.locator('#stopBtn').click()


def excerpt(page, label, model=None):
    if model:
        choose_option(page.locator('#performanceModel'),model)
        choose_option(page.locator('#batchCount'),'1')
        reveal(page.locator('#renderBtn'))
        page.locator('#renderBtn').click()
        page.wait_for_url('**/#studio',timeout=360000)
    on, off, _ = capture(page,label,studio=bool(model))
    for pitch in (60,64):
        assert len(on[pitch])==1 and off[pitch][0]>=on[67][0]-.035,(pitch,off[pitch],on[67])
    assert len(on[67])==2 and len(on[69])==1
    assert off[69][0]>=on[71][0]-.035
    if not model:
        assert abs(off[69][0]-on[71][0])<.035
        assert off[71][0]-on[71][0] >= .79*(on[72][0]-on[71][0])
        assert abs(off[72][0]-on[72][0]-.06)<.01
        assert off[76][0] < on[77][0]-.15
        assert all(abs(end-start-.06)<.01 for start,end in zip(on[67],off[67]))
    page.screenshot(path=out/(label+'.png'))


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER','chrome'))
    try:
        page = open_piece(browser)
        chopin(page)
        page.close()
        for ext in ('musicxml','ly'):
            page = open_piece(browser,out/('holds.'+ext),stress=True)
            excerpt(page,ext)
            page.close()
        for model in opts.models:
            page = open_piece(browser,out/'holds.musicxml')
            excerpt(page,model,model)
            page.close()
        assert not report['errors'],report['errors']
        print('Passed',list(report['checks']))
    except Exception:
        if browser.contexts:
            browser.contexts[-1].pages[-1].screenshot(path=out/'failure.png')
        raise
    finally:
        (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
        browser.close()
