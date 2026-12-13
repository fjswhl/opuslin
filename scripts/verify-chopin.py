"""Exercise the three posthumous works in Chrome using the public catalogue and player."""
import hashlib
import json
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

origin, folder = sys.argv[1:]
origin = origin.rstrip('/')
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
scores = json.loads(Path('catalog/collections/chopin-posthumous.json').read_text())['scores']
report = dict(origin=origin, files={}, searches={}, playback=[], errors=[])

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER', 'chrome'))
    page = browser.new_page(viewport=dict(width=1320, height=900), has_touch=True)
    page.set_default_timeout(20000)
    page.on('pageerror', lambda exc: report['errors'].append(str(exc)[:200]))
    page.add_init_script("""window.attacks=0; const send=MessagePort.prototype.postMessage;
        MessagePort.prototype.postMessage=function(...args) {
          if (args[0]?.type==='noteOn') window.attacks++;
          return send.apply(this,args);
        }""")
    slider = page.locator('#seekSlider')

    def snap(name):
        page.evaluate('document.fonts.ready')
        page.screenshot(path=out/(name+'.png'), animations='disabled')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), name

    def search(term, pid):
        page.locator('.record-search input').fill(term)
        expect(page.locator('.work-rows')).to_have_attribute('data-query', term)
        result = page.locator(f'.work-row[href="#works/{pid}"]')
        expect(result).to_be_visible()
        report['searches'][term] = pid
        return result

    def play(number, fraction, bar):
        heading = page.locator('.piece-name h1')
        expect(heading).to_contain_text('B. '+str(number), timeout=90000)
        expect(page.locator('.follow-system').first).to_be_visible(timeout=90000)
        page.wait_for_function("window.attacks > 0 && Number(document.querySelector('#seekSlider')?.value) > .4",
                               timeout=45000)
        record = dict(title=heading.inner_text(), start=slider.input_value(), noteOn=page.evaluate('window.attacks'))
        report['playback'].append(record)
        duration = float(slider.get_attribute('max'))
        slider.fill(str(round(duration*fraction, 1)))
        page.evaluate('window.attacks=0')
        page.wait_for_function("""n => window.attacks > 0 &&
            Number(document.querySelector('.follow-highlight')?.dataset.bar) >= n""", arg=bar)
        record.update(seek=slider.input_value(), bar=page.locator('.follow-highlight').get_attribute('data-bar'),
                      attacksAfterSeek=page.evaluate('window.attacks'))
        print(record, flush=True)
        snap('b'+str(number))
        if float(slider.input_value()) < duration-1:
            slider.fill(str(round(duration-1, 1)))
        page.evaluate('window.attacks=0')

    try:
        for score in scores:
            response = page.request.get(origin+'/api/catalog/scores/'+score['id'])
            assert response.ok, (score['id'], response.status)
            data = response.json()
            assert all(data[key] == score[key] for key in ('id', 'name', 'file', 'collection', 'license', 'sha256'))
            asset = page.request.get(origin+data['url'])
            assert asset.ok and hashlib.sha256(asset.body()).hexdigest() == score['sha256']
            report['files'][score['id']] = score['sha256']
        page.goto(origin+'/#works', wait_until='domcontentloaded')
        search('Chopin Nocturne No. 20', 3848)
        search('肖邦第21夜曲', 41792)
        search('肖邦第20夜曲', 3848).press('Enter')
        page.locator('.work-albums .album-link').press('Enter')
        expect(page).to_have_url(origin+'/#albums/chopin-nocturnes-posthumous')
        tracks = page.locator('.set-tracks li')
        expect(tracks).to_have_count(2)
        expect(tracks.nth(0)).to_contain_text('B. 49')
        expect(tracks.nth(1)).to_contain_text('B. 108')
        snap('nocturnes')
        page.get_by_role('button', name='顺序播放').press('Enter')
        play(49, .90, 53)
        play(108, .978, 42)
        expect(page.locator('#playBtn')).to_have_attribute('title', '播放 (Space)')
        report['advancedAndStopped'] = True

        page.set_viewport_size(dict(width=390, height=844))
        page.goto(origin+'/#works', wait_until='domcontentloaded')
        search('肖邦 A小调圆舞曲', 113759).tap()
        expect(page.locator('.work-body')).to_be_visible()
        snap('waltz')
        page.evaluate('window.attacks=0')
        page.locator('.work-play').first.tap()
        play(150, .93, 70)
        expect(page.locator('#playBtn')).to_have_attribute('title', '播放 (Space)')
        page.set_viewport_size(dict(width=1320, height=900))
        page.get_by_role('link', name='演奏室', exact=True).click()
        page.get_by_role('button', name='音色与导出', exact=True).click()
        current = page.locator('[data-current-chord]')
        mark = page.locator('.follow-system .harmony-labels .current')
        report['harmony'] = []
        page.locator('#playBtn').click()
        for seconds in (1, 37, 90):
            slider.fill(str(seconds))
            page.wait_for_function("""seconds => {
              const t=Number(document.querySelector('#seekSlider')?.value);
              const chord=document.querySelector('[data-current-chord]')?.textContent;
              return t>seconds+.2 && chord && document.querySelector('.follow-system .harmony-labels .current')?.textContent.startsWith(chord);
            }""", arg=seconds)
            report['harmony'].append([slider.input_value(), current.inner_text(), mark.text_content()])
        assert len({entry[1] for entry in report['harmony']}) > 1
        snap('harmony')
        assert not report['errors'], report['errors']
        report['passed'] = True
    except Exception:
        page.screenshot(path=out/'failure.png')
        raise
    finally:
        (out/'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
        browser.close()
