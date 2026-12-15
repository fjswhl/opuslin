"""Exercise the actual model, score, studio, controls and exported MIDI on a local preview."""
import argparse
import hashlib
import json
from pathlib import Path

import mido
from playwright.sync_api import expect, sync_playwright
from control_actions import choose_option, reveal

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url')
parser.add_argument('output', type=Path)
args = parser.parse_args()
args.output.mkdir(exist_ok=True, parents=True)
report = {}


def export(page, name):
    page.get_by_role('button', name='音色与导出', exact=True).click()
    with page.expect_download() as file:
        page.locator('#dlMidiBtn').click()
    path = args.output / (name + '.mid')
    file.value.save_as(path)
    time = 0
    notes = []
    for msg in mido.MidiFile(path):
        time += msg.time
        if msg.type == 'note_on' and msg.velocity:
            notes.append((round(time, 4), msg.note, msg.velocity))
    report[name] = dict(notes=len(notes), sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    return notes


def verify_performed_keys(page, name):
    # CC64 keeps the strings sounding after the pianist lifts a finger.
    # Compare the keyboard with the exported key releases, even on a long pedal.
    page.get_by_role('button', name='跟谱听', exact=True).click()
    clock = 0
    events = []
    for msg in mido.MidiFile(args.output / (name + '.mid')):
        clock += msg.time
        if msg.type in ('note_on', 'note_off'):
            events.append((clock, msg.note, msg.type == 'note_on' and msg.velocity > 0))
    frames = {}
    for sec in [76.3, 76.4, 76.5, 76.7, 76.9, 77.0, 7.6, 7.7, 7.8, 7.9, 9.5]:
        if any(abs(sec - s) < 0.005 for s, _, _ in events):
            continue  # MIDI export and the transport use different clock resolutions.
        expected = set()
        for s, pitch, down in events:
            if s > sec:
                break
            if down:
                expected.add(pitch)
            else:
                expected.discard(pitch)
        page.locator('#seekSlider').fill(str(sec))
        page.wait_for_function("""pitches => [...document.querySelectorAll('.playback-keyboard [data-hand]')]
            .map(k => k.dataset.pitch).join(',') === pitches""",
            arg=','.join(map(str, sorted(expected))), timeout=4000)
        frames[sec] = sorted(expected)
    assert len(frames) >= 5
    report[name]['pressedKeys'] = frames
    original = page.viewport_size
    for width, height in [(1366, 768), (1440, 940)]:
        page.set_viewport_size(dict(width=width, height=height))
        page.evaluate("scrollTo({top:0,behavior:'instant'})")
        assert page.locator('.session-head .vinyl').bounding_box()['width'] > 180
        keys = page.locator('.playback-keyboard').bounding_box()
        page.screenshot(path=args.output / f"keyboard-{width}.png", animations="disabled")
        assert keys['y'] + keys['height'] <= page.locator('.player').bounding_box()['y'], keys
    page.set_viewport_size(original)
    page.locator('#stopBtn').click()


def shape(page):
    page.get_by_role('button', name='调整演绎', exact=True).click()
    return page.locator('.vn-style')


def open_score(page, path):
    page.goto(args.url.rstrip('/') + '/#editor')
    page.locator('#fileInput').set_input_files(path)
    kind = 'custom' if path.endswith('.ly') else 'imported'
    page.locator(f'#presetSelect[data-value="{kind}"]').wait_for(state='attached')
    page.locator('#renderBtn:enabled').wait_for(timeout=120000)
    model = page.locator('#performanceModel')
    reveal(model)
    expect(model).to_have_attribute('data-value', 'virtuosonet')
    return model


def verify_direct_play(browser):
    context = browser.new_context(locale='zh-CN')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    origin = args.url.rstrip('/')
    page.goto(origin + '/#editor')
    page.locator('#renderBtn:enabled').wait_for(timeout=90000)
    choose_option(page.locator('#presetSelect'), 'bach_goldberg_aria')
    page.locator('#renderBtn:enabled').wait_for(timeout=90000)
    choose_option(page.locator('#listeningVersion'), 'score')
    page.goto(origin + '/#studio')
    bach = export(page, 'bach-bundled')
    assert len(bach) > 418
    assert [(m.channel, m.program) for m in mido.MidiFile(args.output/'bach-bundled.mid')
            if m.type == 'program_change'] == [(0, 6), (1, 6)]
    for name in ['chopin-cold', 'chopin-cached']:
        page.goto(origin + '/#works/2312')
        if name == 'chopin-cached':
            page.reload()
        page.locator('.work-play').nth(1).click()
        expect(page.locator('.listening-record h1')).to_be_visible()
        page.locator('.open-edition').click()
        expect(page.locator('.piece-name h1')).to_contain_text('Op. 9 No. 2', timeout=90000)
        page.locator('#renderBtn:enabled').wait_for(timeout=90000)
        choose_option(page.locator('#listeningVersion'), 'score')
        page.goto(origin + '/#studio')
        notes = export(page, name)
        assert [n for s,n,v in notes if 6.8 < s < 7.25 and n >= 71] == [73,72,71,72]
        keys = {m.key for m in mido.MidiFile(args.output/(name+'.mid')) if m.type == 'key_signature'}
        assert keys == {'Eb'}, keys
        report[name]['key'] = 'Eb'
        if name == 'chopin-cached':
            assert page.evaluate('performance.getEntriesByName("pianora:score-ready").length') == 0
    assert report['chopin-cold'] == report['chopin-cached']
    assert not errors, errors
    context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    report['browser'] = browser.version
    verify_direct_play(browser)
    for width in (1280, 390):
        context = browser.new_context(locale='zh-CN', viewport=dict(width=width, height=900), has_touch=width < 500)
        page = context.new_page()
        page.set_default_timeout(30000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        model = open_score(page, 'catalog/works/editions/chopin_op9_2.ly' if width > 500 else 'artifacts/repertoire/vision/Nocturne.mxl')
        name = 'library' if width > 500 else 'xml'
        expect(page.locator('#listeningVersion')).to_have_attribute('data-value', 'virtuosonet')
        with page.expect_download() as direct:
            page.get_by_role('button', name='下载 MIDI', exact=True).click()
        auto_midi = args.output / (name + '-auto.mid')
        direct.value.save_as(auto_midi)
        choose_option(model, 'pianoflow')
        expect(page.locator('#cfmSteps')).to_be_visible()
        choose_option(model, 'virtuosonet')
        expect(page.locator('#cfmSteps')).to_have_count(0)
        if width > 500:
            choose_option(page.locator('#batchCount'), 2)
        page.locator('#renderBtn').click()
        page.wait_for_url('**/#studio', timeout=180000)
        notes = export(page, name)
        assert auto_midi.read_bytes() == (args.output / (name + '.mid')).read_bytes(), name
        report[name]['automaticMatchesManual'] = True
        expect(page.locator('#takesBar [aria-pressed=true]')).to_contain_text('VirtuosoNet')
        assert len(notes) > 1250
        if width > 500:
            # The LilyPond edition prints the chromatic turn and middle trill as markup.
            # Follow the actual attacks as the model's tempo changes.
            def pattern(low, high, minimum, pitches):
                seq = [(s,n) for s,n,_ in notes if low<s<high and n>=minimum]
                for i in range(len(seq)-len(pitches)+1):
                    if [n for _,n in seq[i:i+len(pitches)]] == pitches and seq[i+len(pitches)-1][0]-seq[i][0]<1.25:
                        return pitches
                return []
            turn = pattern(4,14,71,[73,72,71,72])
            trill = pattern(55,110,77,[77,79,77,79,77])
            assert turn == [73,72,71,72], turn
            assert len(trill) >= 5 and all(n == (77,79)[i%2] for i,n in enumerate(trill)), trill
            report['library'].update(turn=turn, trill=trill)
            verify_performed_keys(page, name)
        else:
            score = page.get_by_role('button', name='原谱演奏', exact=True)
            score.click()
            original = export(page, 'xml-score')
            for q in [72.5,120.5]:
                attacks = [(s,n) for s,n,_ in original if q-0.3 < s*1.1 < q-0.001 and n >= 67]
                assert [n for _,n in attacks] == [67,70,75] and len(set(s for s,_ in attacks)) == 3, attacks
            page.get_by_role('button', name='琶音还原版', exact=True).click()
        panel = shape(page)
        expect(panel.get_by_role('slider')).to_have_count(8)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.locator('#playBtn:enabled').click()
        page.wait_for_function("Number(document.querySelector('#seekSlider').value) > 0.3")
        before = float(page.locator('#seekSlider').input_value())
        if width < 500:
            panel.get_by_role('button', name='歌唱', exact=True).tap()
        else:
            for control in panel.get_by_role('slider').all():
                control.press('End')
                expect(control).to_have_value('150' if control.get_attribute('id')=='vn-studio-speed' else '100')
        page.wait_for_function("t => Number(document.querySelector('#seekSlider').value) > t + 0.2", arg=before)
        page.locator('#playBtn').click()
        if width > 500:
            assert export(page, 'all-max') != notes
            for key in ['freedom', 'rubato', 'touch', 'melody', 'legato', 'pedal', 'ornaments']:
                panel = shape(page)
                panel.get_by_role('button', name='恢复原演奏', exact=True).click()
                panel.locator('#vn-studio-' + key).press('Home' if key == 'pedal' else 'End')
                export(page, 'only-' + key)
                assert report['only-' + key]['sha256'] != report[name]['sha256'], key
            panel = shape(page)
            panel.get_by_role('button', name='明晰', exact=True).click()
        page.set_viewport_size({'width':width, 'height':1550 if width < 500 else 1100})
        panel.evaluate("el => el.scrollIntoView({block:'center'})")
        panel.screenshot(path=args.output/(name+'-controls.png'), animations='disabled')
        panel.get_by_role('button', name='保存到生成记录', exact=True).click()
        expect(panel.get_by_text('已存入生成记录')).to_be_visible()
        changed = export(page, name+'-adjusted')
        assert changed != notes
        shape(page).get_by_role('button', name='恢复原演奏', exact=True).click()
        assert export(page, name+'-reset') == notes
        assert report[name+'-reset']['sha256'] == report[name]['sha256']
        page.reload()
        page.locator('.recent-generations li button').first.click()
        assert export(page, name+'-reopened') == changed
        assert report[name+'-reopened'] == report[name+'-adjusted']
        expect(shape(page).get_by_role('slider').nth(2)).not_to_have_value('0')
        if width > 500:
            # A preset chosen before inference must produce the same performance
            # as the identical preset applied live to the same seed.
            open_score(page, 'catalog/works/editions/chopin_op9_2.ly')
            page.locator('.vn-style').get_by_role('button', name='明晰', exact=True).click()
            page.locator('#renderBtn').click()
            page.wait_for_url('**/#studio', timeout=180000)
            assert export(page, 'preset-before-generation') == changed
            assert report['preset-before-generation'] == report[name+'-adjusted']
        assert not errors, errors
        context.close()
    browser.close()
(args.output/'results.json').write_text(json.dumps(report, indent=2)+'\n')
print(json.dumps(report, indent=2))
