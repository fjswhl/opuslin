"""Chrome E2E against a production preview with the catalogue proxy enabled.

uv run --with playwright python scripts/verify-composers.py http://127.0.0.1:4173 artifacts/composers
"""
import gzip
import json
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright
from control_actions import choose_language, choose_option

origin, directory = sys.argv[1:]
origin = origin.rstrip('/')
out = Path(directory)
out.mkdir(parents=True, exist_ok=True)
report = {'errors': [], 'played': [], 'screens': []}


def capture(name):
    page.evaluate('scrollTo(0,0)')
    page.screenshot(path=out/(name+'.png'), animations='disabled')
    metrics = page.evaluate("""() => ({
      width:innerWidth, scroll:document.documentElement.scrollWidth,
      targets:[...document.querySelectorAll('.album-skip, #albumTrack, .composer-link')].map(
        el=>[el.getBoundingClientRect().width, el.getBoundingClientRect().height]),
      keys:document.querySelector('.playback-keyboard')?.getBoundingClientRect().bottom,
      bar:document.querySelector('.player')?.getBoundingClientRect().top
    })""")
    report['screens'].append(dict(name=name, **metrics))
    assert metrics['scroll'] <= metrics['width']+1, metrics
    assert all(w>=44 and h>=44 for w,h in metrics['targets']), metrics


def route(path):
    page.goto(origin+'/#'+path, wait_until='domcontentloaded')


def playing(score):
    expect(page.locator('#presetSelect')).to_have_attribute('data-value', score, timeout=65000)
    expect(picker).to_have_attribute('data-value', score, timeout=90000)
    expect(page.locator('.player')).to_have_attribute('data-playing','true',timeout=60000)
    page.wait_for_function("Number(document.querySelector('#seekSlider').value)>.6 && window.attacks.length>0")
    page.locator('.follow-system').first.wait_for(timeout=60000)
    report['played'].append({'id':score,'title':page.locator('.piece-name h1').inner_text(),
                             'attacks':page.evaluate('window.attacks.length')})
    page.locator('#playBtn').click()
    page.evaluate('window.attacks=[]')


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER','chrome'))
    page = browser.new_page(viewport=dict(width=1440,height=920),locale='zh-CN',has_touch=True,
                            reduced_motion='reduce',service_workers='block')
    page.set_default_timeout(60000)
    page.on('pageerror',lambda err:report['errors'].append(str(err)))
    page.add_init_script("""window.attacks=[];
    localStorage.setItem('pianora.lastPiece',JSON.stringify({id:'bach_wtc1_prelude1'}));
    const send=MessagePort.prototype.postMessage;
    MessagePort.prototype.postMessage=function(...args){
      if(args[0]?.type==='noteOn') window.attacks.push(args[0].midi);
      return send.apply(this,args)
    }""")
    picker=page.locator('#albumTrack')
    prev=page.get_by_role('button',name='作品集上一首',exact=True)
    nxt=page.get_by_role('button',name='作品集下一首',exact=True)
    byline=page.locator('.piece-name .composer-link')
    try:
        route('editor')
        page.locator('.follow-system').first.wait_for(timeout=90000)
        expect(byline).to_have_attribute('href','#composers/Bach')
        expect(prev).to_be_disabled()
        expect(nxt).to_be_enabled()
        capture('player')
        picker.press('Enter')
        expect(page.get_by_role('option')).to_have_count(48)
        capture('track-list')
        page.keyboard.press('Escape')
        expect(picker).to_be_focused()
        nxt.press('Enter')
        playing('mutopia_4')
        expect(prev).to_be_enabled()
        prev.click()
        playing('bach_wtc1_prelude1')
        byline.press('Enter')
        expect(page).to_have_url(origin+'/#composers/Bach')
        heading=page.locator('.composer-page h1')
        expect(heading).to_contain_text('巴赫')
        expect(page.locator('.composer-page')).to_contain_text('Johann Sebastian Bach')
        expect(page.locator('.composer-page a[href="#albums/bach-wtc-1"]').first).to_be_visible()
        capture('bach')
        search=page.locator('.composer-search input')
        search.fill('BWV 847')
        expect(page.locator('.composer-track')).to_have_count(2)
        search.fill('')
        page.locator('.composer-intro').get_by_role('button',name='作品目录').click()
        rows=page.locator('.composer-page .work-row')
        expect(rows.first).to_be_visible(timeout=30000)
        with gzip.open('catalog/works/index.json.gz') as f:
            bach={str(w['id']) for w in json.load(f) if w['author']=='Bach, Johann Sebastian'}
        expect(page.locator('.composer-page .repertoire-heading small')).to_have_text(str(len(bach)))
        assert all(link.split('/')[-1] in bach for link in rows.evaluate_all('rs=>rs.map(r=>r.hash)'))
        report['bachWorks']=len(bach)
        page.reload(wait_until='domcontentloaded')
        page.locator('.composer-page a[href="#albums/bach-wtc-1"]').first.click()
        page.locator('.set-artist a').click()
        expect(heading).to_contain_text('巴赫')
        page.locator('.composer-back').click()
        expect(page.locator('.composer-card').first).to_be_visible()
        capture('directory')
        field=page.locator('.record-search input')
        field.fill('Frédéric Chopin')
        chopin=page.locator('a.composer-card[href="#composers/Chopin"]')
        expect(chopin).to_be_visible()
        field.fill('肖邦')
        chopin.press('Enter')
        expect(heading).to_contain_text('肖邦')
        for width,height in [(1024,768),(844,390),(375,812)]:
            page.set_viewport_size(dict(width=width,height=height))
            capture('chopin-'+str(width))
        page.locator('.composer-tracks button[data-score="chopin_op9_1"]').tap()
        playing('chopin_op9_1')
        capture('phone-player')
        assert report['screens'][-1]['keys'] <= report['screens'][-1]['bar']+1
        choose_option(picker,'mutopia_1955')
        playing('mutopia_1955')
        expect(nxt).to_be_disabled()
        byline.tap()
        choose_language(page,'en')
        expect(heading).to_contain_text('Chopin')
        capture('english')
        page.locator('.composer-albums .composer-heading button').tap()
        expect(page.locator('.composer-albums .set-card')).to_have_count(15)
        capture('expanded-albums')
        page.locator('.composer-back').tap()
        field.fill('Bach')
        page.set_viewport_size(dict(width=1260,height=800))
        expect(page.locator('a.composer-card[href="#composers/Bach"]')).to_be_visible()
        capture('directory-english')
        page.set_viewport_size(dict(width=320,height=740))
        expect(page.locator('a.composer-card[href="#composers/Bach"]')).to_be_visible()
        capture('directory-narrow')
        choose_language(page,'zh-CN')
        route('albums/debussy-preludes-1')
        page.locator('.set-play').nth(5).tap()
        playing('pdmx_86941')
        nxt.tap()
        playing('pdmx_5125937')
        picker.tap()
        expect(page.get_by_role('option')).to_have_count(9)
        page.keyboard.press('Escape')
        route('albums/bach-wtc-2')
        choose_option(page.locator('.set-versions .choice-trigger'),'wtc_prelude_893a')
        page.locator('.set-play').last.tap()
        playing('wtc_fugue_893')
        prev.tap()
        playing('wtc_prelude_893a')
        route('albums/chopin-nocturnes-op-9')
        page.get_by_role('button',name='顺序播放',exact=True).tap()
        playing('chopin_op9_1')
        nxt.tap()
        playing('chopin_op9_2')
        expect(page.locator('.cancel-queue')).to_contain_text('余 1 首')
        prev.tap()
        playing('chopin_op9_1')
        expect(page.locator('.cancel-queue')).to_contain_text('余 2 首')
        page.locator('.cancel-queue').tap()
        nxt.tap()
        playing('chopin_op9_2')
        expect(page.locator('.cancel-queue')).to_have_count(0)
        route('works/2312')
        page.locator('.work-byline a').click()
        expect(heading).to_contain_text('肖邦')
        route('composers/no-such-entry')
        expect(page.get_by_text('找不到这位作曲家。',exact=True)).to_be_visible(timeout=30000)
        assert not report['errors'],report
    except Exception:
        page.screenshot(path=out/'failure.png')
        raise
    finally:
        (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
        browser.close()
