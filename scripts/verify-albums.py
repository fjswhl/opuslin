"""Verify the album-to-score listening journey with real browser audio and the built catalogue."""
from collections import Counter
import json
import os
from pathlib import Path
import re
import sys
from playwright.sync_api import expect, sync_playwright

from control_actions import choose_language, choose_option

origin, target = sys.argv[1:]
origin = origin.rstrip('/')
out = Path(target)
out.mkdir(parents=True, exist_ok=True)
report = {"screens": [], "plays": [], "errors": []}
catalogue = re.compile(r"/albums(?:-[\w-]+)?\.json(?:\?|$)")
albums = json.loads(Path('catalog/works/albums.json').read_text())
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER', 'chrome'))
    page = browser.new_page(viewport={"width": 1340, "height": 900}, has_touch=True)
    page.set_default_timeout(16000)
    page.on("pageerror", lambda e: report["errors"].append(str(e)[:200]))
    fetched = []
    page.on('response', lambda r: fetched.append(r) if catalogue.search(r.url) and 'import' not in r.url else None)
    page.add_init_script("""window.attacks = 0; const send = MessagePort.prototype.postMessage;
      MessagePort.prototype.postMessage = function(...args) {
        if (args[0]?.type === 'noteOn') window.attacks++;
        return send.apply(this,args);
      }""")
    field = page.locator('.record-search input')
    cards = page.locator('.set-card')
    tracks = page.locator('.set-tracks li')
    heading = page.locator('.set-cover h1')
    slider = page.locator('#seekSlider')

    def shot(name):
        page.evaluate('document.fonts.ready')
        size = page.evaluate('[innerWidth,document.documentElement.scrollWidth]')
        page.screenshot(path=out/(name+'.png'), animations='disabled')
        print(name, size, flush=True)
        assert size[1] <= size[0]+1
        report["screens"].append([name, size[0]])

    def go(path):
        page.goto(origin+'/#'+path,wait_until='domcontentloaded')

    def search(term, slug):
        field.fill(term)
        expect(page.locator('.set-grid')).to_have_attribute('data-query',term)
        expect(cards.first).to_have_attribute('href','#albums/'+slug)

    def is_playing(text):
        expect(page.locator('.piece-name h1')).to_contain_text(text,timeout=90000)
        expect(page.locator('.follow-system').first).to_be_visible(timeout=90000)
        page.wait_for_function("window.attacks > 0 && Number(document.querySelector('#seekSlider')?.value) > .4",timeout=45000)
        report["plays"].append(dict(piece=page.locator('.piece-name h1').inner_text(),
                                     seconds=slider.input_value(),noteOn=page.evaluate('window.attacks')))

    try:
        go('library')
        expect(page.locator('.discover-browse')).to_be_visible()
        assert not fetched, "Initial home should not fetch the album index"
        page.locator('.record-header nav a[href="#browse"]').press('Enter')
        page.locator('.browse-tools a[href="#albums"]').press('Enter')
        expect(page.locator('.set-top :is(h1, h2)')).to_contain_text(str(len(albums)))
        expect(cards).to_have_count(20)
        assert len(fetched) == 1 and fetched[0].json() == albums
        expected = Counter()
        for file in [Path('catalog/seed/manifest.json'), *Path('catalog/collections').glob('*.json'),
                     Path('catalog/works/editions/manifest.json')]:
            for score in json.loads(file.read_text())['scores']:
                if score['collection'] not in ('原创钢琴小品','流行钢琴改编'):
                    expected[score['composer'], score['collection'], score['id']] += 1
        # Published album names can differ from a source collection. Whole-score
        # editions sit next to the track list and must also appear exactly once.
        collection = {sid: name for composer, name, sid in expected}
        actual = Counter()
        for album in albums:
            scores = [s for tr in album['tracks'] for s in tr['scores']] + album.get('whole', []) + album.get('excerpt', [])
            for sid, *_ in scores:
                assert collection[sid] in [album['name'], *album.get('collections', [])]
                actual[album['composer'],collection[sid],sid] += 1
        assert expected == actual and len({a['id'] for a in albums}) == len(albums)
        report.update(albums=len(albums), editions=len(actual), composers=len({a['composer'] for a in albums}))
        shot('albums')
        page.get_by_role('button',name='下一页').click()
        expect(cards.first).to_have_attribute('href','#albums/'+albums[20]['id'])
        search('肖邦夜曲','chopin-nocturnes')
        search('Chopin Op.9','chopin-nocturnes-op-9')
        expect(cards).to_have_count(1)
        cards.first.press('Enter')
        expect(heading).to_contain_text('夜曲')
        expect(tracks).to_have_count(3)
        for ix, part in enumerate(['第一夜曲','第二夜曲','第三夜曲']):
            expect(tracks.nth(ix)).to_contain_text(part)
        shot('nocturnes')
        page.go_back()
        expect(field).to_have_value('Chopin Op.9')
        expect(cards.first).to_be_focused()
        search('月光','beethoven-moonlight')
        expect(cards.filter(has_text='贝加马斯克')).to_have_count(1)
        search('Bach WTC 2','bach-wtc-2')
        search('平均律第二册','bach-wtc-2')
        field.fill('zzzz_miss_no_album')
        expect(page.get_by_text('暂无匹配作品集',exact=True)).to_be_visible()
        page.get_by_role('button',name='清除筛选').click()
        choose_option(page.get_by_role('combobox',name='作曲家',exact=True),'Debussy')
        expect(cards).to_have_count(sum(a['composer']=='Debussy' for a in albums))
        assert all('德彪西' in text for text in cards.all_inner_texts())
        page.set_viewport_size({'width':390,'height':844})
        page.locator('#set-debussy-preludes-1').tap()
        expect(tracks).to_have_count(12)
        debussy = next(a for a in albums if a['id']=='debussy-preludes-1')
        available = sum(bool(tr['scores']) for tr in debussy['tracks'])
        expect(page.locator('.set-gap')).to_have_count(12-available)
        expect(page.locator('.set-gap button,.set-gap .stand-link')).to_have_count(0)
        expect(page.locator('.set-play')).to_have_count(available)
        expect(tracks.locator('.stand-link')).to_have_count(available)
        shot('preludes-phone')
        page.locator('.set-back').tap()
        expect(page.get_by_role('combobox',name='作曲家',exact=True)).to_have_attribute('data-value','Debussy')
        page.get_by_role('button',name='清除筛选').tap()
        expect(cards).to_have_count(20)
        shot('albums-phone')
        page.locator('#set-bach-wtc-2').tap()
        expect(tracks).to_have_count(48)
        page.reload(wait_until='domcontentloaded')
        expect(tracks).to_have_count(48)
        expect(tracks.first).to_contain_text('BWV 870')
        expect(tracks.last).to_contain_text('BWV 893')
        choose_language(page,'en')
        page.set_viewport_size({'width':320,'height':720})
        expect(heading).to_contain_text('Well-Tempered')
        picker = page.locator('.set-versions .choice-trigger')
        picker.scroll_into_view_if_needed()
        choose_option(picker,'wtc_prelude_893a')
        expect(picker).to_have_attribute('data-value','wtc_prelude_893a')
        expect(tracks.nth(46).locator('.stand-link')).to_have_attribute('href','#stand/score/wtc_prelude_893a')
        shot('versions-narrow')
        page.set_viewport_size({'width':1300,'height':900})
        choose_language(page,'zh-CN')
        tracks.nth(46).get_by_role('button').click()
        is_playing('阿尔特尼科尔')
        page.locator('#playBtn').click()
        expect(page.get_by_text(re.compile('取消连播'))).to_have_count(0)
        page.locator('.piece-album .album-link').click()
        expect(page).to_have_url(origin+'/#albums/bach-wtc-2')
        go('works/2312')
        expect(tracks).to_have_count(3)
        expect(page.locator('.set-parent')).to_have_attribute('href','#albums/chopin-nocturnes')
        cover = page.locator('.set-cover .jacket').inner_html()
        page.evaluate('window.attacks=0')
        page.get_by_role('button',name='顺序播放').click()
        is_playing('Op. 9 No. 1')
        expect(page.locator('#listeningVersion')).to_have_attribute('data-value', 'virtuosonet')
        assert page.locator('.piece-art .jacket').inner_html() == cover
        assert page.locator('.player-now .jacket').inner_html() == cover
        page.locator('#playBtn').click()
        expect(page.locator('#playBtn')).to_have_attribute('title','播放 (Space)')
        expect(page.get_by_text('取消连播 · 余 2 首',exact=True)).to_be_visible()
        page.locator('#stopBtn').click()
        expect(page.locator('.piece-name h1')).to_contain_text('Op. 9 No. 1')
        page.locator('#playBtn').click()
        page.wait_for_function("Number(document.querySelector('#seekSlider')?.value)>.3")
        shot('continuous')
        slider.fill(str(round(float(slider.get_attribute('max'))-1,1)))
        page.evaluate('window.attacks=0')
        is_playing('降 E 大调夜曲')
        expect(page.locator('.piece-options .stand-link')).to_have_attribute('href','#stand/track/'+albums[0]['tracks'][1]['scores'][0][0])
        expect(page.locator('#listeningVersion')).to_have_attribute('data-value', 'virtuosonet')
        assert page.locator('.piece-art .jacket').inner_html() == cover
        page.get_by_text('取消连播 · 余 1 首',exact=True).click()
        expect(page.get_by_text(re.compile('取消连播'))).to_have_count(0)
        slider.fill(str(round(float(slider.get_attribute('max'))-1,1)))
        expect(page.locator('#playBtn')).to_have_attribute('title','播放 (Space)',timeout=12000)
        expect(page.locator('.piece-name h1')).to_contain_text('降 E 大调夜曲')
        report['advancedAndCancelled'] = True
        go('albums/unknown-id')
        expect(page.get_by_text('找不到这个作品集。',exact=True)).to_be_visible()
        page.locator('.set-back').click()
        expect(cards.first).to_be_visible()
        go('library')
        page.locator('.discover-browse a[href="#browse/scores"]').click()
        choose_option(page.locator('.shelf').get_by_role('combobox',name='作曲家',exact=True), 'Bach')
        choose_option(page.locator('.shelf').get_by_role('combobox',name='作品集',exact=True),'平均律钢琴曲集 I')
        page.locator('.shelf .album-link').click()
        expect(heading).to_have_text('平均律钢琴曲集 I')
        expect(tracks).to_have_count(48)
        go('library')
        field.fill('肖邦夜曲')
        expect(page.locator('.browse-results[aria-busy=false] [data-piece]')).to_have_count(21,timeout=20000)
        shot('search-preview')
        page.locator('#set-chopin-nocturnes').click()
        expect(heading).to_contain_text('夜曲')
        assert not report['errors'],report['errors']
        page = browser.new_page(service_workers='block')
        page.context.route(catalogue,lambda r:r.continue_() if 'import' in r.request.url else r.abort())
        go('albums')
        expect(page.get_by_role('alert').filter(has_text='作品集加载失败')).to_be_visible()
        page.context.unroute(catalogue)
        page.locator('.set-notice').get_by_role('button',name='重试').click()
        expect(page.locator('.set-card').first).to_be_visible()
        report['retry'] = True
        (out/'failure.png').unlink(missing_ok=True)
    except Exception:
        page.screenshot(path=out/'failure.png')
        print(page.url,page.locator('body').inner_text()[:340],flush=True)
        raise
    finally:
        (out/'walkthrough.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
        browser.close()
