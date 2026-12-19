"""Run with python scripts/verify-browse.py ORIGIN OUTPUT. Uses real audio, catalogue and score rendering."""
import json
import os
from pathlib import Path
import re
import sys
from playwright.sync_api import expect, sync_playwright
from control_actions import choose_language, choose_option

base, target = sys.argv[1:3]
base = base.rstrip('/')
out = Path(target)
out.mkdir(parents=True, exist_ok=True)
report = {'origin': base, 'screens': [], 'plays': [], 'searches': {}, 'errors': []}

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER', 'chrome'))
    page = browser.new_page(viewport={'width': 1360, 'height': 920}, has_touch=True,
                            locale='zh-CN', reduced_motion='reduce', service_workers='block')
    page.set_default_timeout(20000)
    page.on('pageerror', lambda error: report['errors'].append(str(error)[:200]))
    page.add_init_script("""localStorage.setItem('pianora.locale','zh-CN');
      Object.defineProperty(navigator,'globalPrivacyControl',{value:true});
      window.attacks = 0;
      const send = MessagePort.prototype.postMessage;
      MessagePort.prototype.postMessage = function(...args) {
        if (args[0]?.type === 'noteOn') window.attacks++;
        return send.apply(this,args);
      }""")
    rows = page.locator('[data-piece]')
    tracks = page.locator('.set-tracks li')
    heading = page.locator('.set-cover h1')
    field = page.locator('.record-search input')
    picker = page.locator('#albumTrack')
    slider = page.locator('#seekSlider')

    def go(path):
        page.goto(base + ('/' if not path or path == 'library' else '/' + path), wait_until='domcontentloaded')

    def shot(name):
        page.evaluate('document.fonts.ready')
        size = page.evaluate('[innerWidth,document.documentElement.scrollWidth]')
        page.screenshot(path=out / (name + '.png'), animations='disabled')
        print(name, size, flush=True)
        assert size[1] <= size[0] + 1, size
        report['screens'].append([name, size[0]])

    def search(query):
        field.fill(query)
        expect(page.locator('.browse-results[aria-busy=false]')).to_have_attribute('data-query', query, timeout=30000)
        report['searches'][query] = rows.evaluate_all('rows => rows.map(row=>row.dataset.piece)')

    def playing(score):
        expect(picker).to_have_attribute('data-value', score, timeout=90000)
        expect(page.locator('.follow-system').first).to_be_visible(timeout=90000)
        page.wait_for_function("window.attacks > 0 && Number(document.querySelector('#seekSlider')?.value) > .35",
                               timeout=45000)
        report['plays'].append({'score':score, 'seconds':slider.input_value(), 'notes':page.evaluate('window.attacks')})
        print('playing', score, flush=True)

    try:
        go('library')
        expect(page.locator('.featured-record')).to_be_visible()
        nav = page.locator('.record-header nav')
        expect(nav.locator('[href="/works"],[href="/albums"]')).to_have_count(0)
        nav.locator('[href="/browse"]').press('Enter')
        expect(page.locator('#genre-nocturne')).to_be_visible()
        shot('desktop')
        page.set_viewport_size({'width':390, 'height':844})
        shot('mobile')
        page.locator('#genre-nocturne').tap()
        expect(page.locator('.browse-lead')).to_contain_text('降 E 大调夜曲')
        page.locator('.browse-lead button').first.tap()
        page.wait_for_function("[...document.querySelectorAll('audio')].some(a => !a.paused && a.currentTime > .2)",
                               timeout=40000)
        shot('nocturnes')
        page.locator('.browse-lead button').first.tap()
        page.locator('#set-chopin-nocturnes').press('Enter')
        expect(tracks).to_have_count(21)
        expect(page.locator('.set-group')).to_have_count(10)
        expect(tracks.nth(18).locator('.stand-link')).to_have_attribute('href','/stand/score/mutopia_509')
        expect(tracks.nth(19).locator('.stand-link')).to_have_attribute('href','/stand/score/chopin_nocturne_b49')
        expect(tracks.last.locator('.stand-link')).to_have_attribute('href','/stand/score/chopin_nocturne_b108')
        shot('chopin')
        choose_option(page.locator('.set-actions .choice-trigger'), '19')
        expect(tracks.nth(18)).to_be_in_viewport()
        expect(tracks.nth(18)).to_have_class('chosen')
        shot('posthumous')
        page.locator('.set-back').click()
        expect(page.locator('#set-chopin-nocturnes')).to_be_focused()
        page.locator('.set-back').click()
        page.locator('#set-beethoven-sonatas').tap()
        expect(tracks).to_have_count(102)
        expect(page.locator('.set-group')).to_have_count(32)
        expect(page.locator('.set-group').nth(13)).to_have_attribute('href','/albums/beethoven-moonlight')
        shot('beethoven')
        page.locator('.set-group').nth(13).tap()
        expect(tracks).to_have_count(3)
        expect(heading).to_contain_text('月光')
        detail = page.locator('.set-detail').inner_text()
        shot('moonlight')
        page.locator('.set-info > button').tap()
        expect(page.locator('.set-info aside')).to_contain_text('1802', timeout=25000)
        expect(page.locator('.set-info a').first).to_have_attribute('href',re.compile('https://imslp.org/wiki/'))
        go('works/1458')
        expect(page.locator('.page-works .set-tracks li')).to_have_count(3, timeout=25000)
        assert page.locator('.set-detail').inner_text() == detail
        report['sharedDetail'] = True
        go('browse')
        search('月光')
        expect(page.locator('[data-piece="clair_de_lune"]')).to_contain_text('第 3 首')
        expect(page.locator('a[href="/albums/beethoven-moonlight"]')).to_have_count(1)
        shot('search')
        search('月光第三乐章')
        expect(rows).to_have_count(1)
        expect(rows.first).to_have_attribute('data-piece','pdmx_1864481')
        rows.first.locator('.browse-title').press('Enter')
        expect(tracks.nth(2)).to_have_class('chosen')
        page.locator('.set-back').click()
        expect(field).to_have_value('月光第三乐章')
        expect(rows.first.locator('.browse-title')).to_be_focused(timeout=30000)
        search('肖邦夜曲')
        expect(rows).to_have_count(21)
        expect(rows.last).to_have_attribute('data-piece','chopin_nocturne_b108')
        rows.nth(1).get_by_role('button').tap()
        expect(page.locator('.listening-record')).to_be_visible()
        page.locator('.listen-nav a').first.tap()
        expect(field).to_have_value('肖邦夜曲')
        expect(rows).to_have_count(21, timeout=30000)
        search('ZZZ-unavailable-123456')
        expect(page.locator('.browse-results')).to_contain_text('暂无匹配')
        page.locator('.browse-tools a[href="/works"]').tap()
        expect(field).to_have_value('ZZZ-unavailable-123456')
        expect(page.get_by_text('暂无匹配作品',exact=True)).to_be_visible(timeout=30000)
        go('browse/all')
        filters = page.locator('.browse-filters .choice-trigger')
        choose_option(filters.nth(0),'nocturne')
        choose_option(filters.nth(1),'romantic')
        choose_option(filters.nth(2),'Chopin')
        expect(rows).to_have_count(21)
        assert rows.evaluate_all('rows=>rows.map(r=>r.dataset.piece)') == report['searches']['肖邦夜曲']
        shot('filters')
        rows.nth(16).locator('.browse-title').press('Enter')
        expect(heading).to_be_visible()
        page.go_back()
        expect(filters.nth(2)).to_have_attribute('data-value','Chopin')
        expect(rows.nth(16).locator('.browse-title')).to_be_focused()
        expect(rows.nth(16)).to_be_in_viewport()
        if '--catalog' in sys.argv:
            go('browse/scores')
            choose_option(page.locator('#catalogComposer'), 'Chopin')
            choose_option(page.get_by_role('combobox',name='体裁',exact=True), 'nocturne')
            cards = page.locator('.score-card')
            expect(cards).to_have_count(21, timeout=30000)
            expect(page.locator('.score-card[data-source=bundled]')).to_have_count(2)
            expect(cards.first).to_have_attribute('data-score','chopin_op9_1')
            report['scoreFilter'] = cards.evaluate_all('els=>els.map(e=>e.dataset.score)')
            assert report['scoreFilter'] == report['searches']['肖邦夜曲']
            shot('advanced')
        go('composers/Chopin')
        choose_option(page.locator('.composer-tracks .choice-trigger'), 'nocturne')
        page.locator('.composer-tracks .composer-more').tap()
        expect(page.locator('.composer-track')).to_have_count(21)
        shot('composer')
        go('browse/sets')
        expect(page.locator('.browse-rows').first.locator('.browse-row')).to_have_count(5)
        shot('sets')
        go('browse/periods')
        page.locator('#period-baroque').tap()
        expect(page.locator('.browse h1')).to_have_text('巴洛克时期')
        expect(rows.first).to_contain_text('巴赫')
        go('browse')
        page.set_viewport_size({'width':320,'height':760})
        choose_language(page, 'en')
        expect(page.locator('#genre-nocturne')).to_have_text(re.compile('Nocturne'))
        shot('english')
        page.locator('#set-beethoven-sonatas').tap()
        expect(tracks).to_have_count(102)
        shot('english-set')
        choose_language(page, 'zh-CN')
        page.set_viewport_size({'width':1280,'height':900})
        go('browse/genre/nocturne')
        page.locator('.browse-lead button').last.press('Enter')
        playing('chopin_op9_2')
        shot('follow')
        go('albums/chopin-nocturnes')
        page.evaluate('window.attacks=0')
        page.locator('.set-actions button').first.click()
        playing('chopin_op9_1')
        expect(page.get_by_text(re.compile('取消连播.*20'))).to_be_visible()
        choose_option(picker,'mutopia_509')
        page.evaluate('window.attacks=0')
        playing('mutopia_509')
        shot('continuous')
        slider.fill(str(round(float(slider.get_attribute('max')) - 1, 1)))
        page.evaluate('window.attacks=0')
        playing('chopin_nocturne_b49')
        report['autoAdvanced'] = True
        page.locator('#albumNext').press('Enter')
        playing('chopin_nocturne_b108')
        expect(page.locator('#albumNext')).to_be_disabled()
        assert not report['errors'], report['errors']
        report['passed'] = True
    finally:
        if not report.get('passed'):
            page.screenshot(path=out/'failure.png', animations='disabled')
        (out/'report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False))
        browser.close()
