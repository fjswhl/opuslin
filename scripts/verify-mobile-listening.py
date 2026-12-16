"""Navigate the real mobile UI and record layout, touch and playback evidence in Chrome."""
import json
import os
from pathlib import Path
import sys
from playwright.sync_api import expect, sync_playwright
from control_actions import choose_language

origin = sys.argv[1].rstrip('/')
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
report = {"screens": [], "errors": [], "overflow": []}
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER','chrome'))
    page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(18000)
    page.on('pageerror',lambda e: report['errors'].append(str(e)[:160]))
    report['browser'] = browser.version
    header = page.locator('.record-header')
    top = lambda: page.evaluate("scrollTo({top:0,behavior:'instant'})")

    def resize(width, height):
        page.set_viewport_size({'width':width,'height':height})
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        top()

    def go(path, selector):
        page.goto(origin+'/#'+path,wait_until="domcontentloaded")
        page.locator(selector).first.wait_for()
        top()

    def shot(name, save=True):
        page.evaluate('document.fonts.ready')
        metrics = page.evaluate("""() => {
            const $ = s => document.querySelector(s);
            const bounds = el => el && el.getBoundingClientRect();
            const bar = bounds($('.record-bar, .player'));
            const sheet = bounds($('.follow-system'));
            const nav = [...document.querySelectorAll('.record-header nav a')].map(bounds).filter(r=>r.width>0);
            const elements = [...document.querySelectorAll('button,a,input,[role=combobox],h1,h2')];
            const overflow = elements.filter(el=>{
              const rect=bounds(el);
              return el.checkVisibility() && rect.width>0 && (rect.left < -1 || rect.right>document.documentElement.clientWidth+1) &&
                 !el.closest('.themes,.work-suggestions,[data-radix-popper-content-wrapper]');
            }).map(el=>el.className?.toString().slice(0,50));
            return {viewport:innerWidth,width:document.documentElement.scrollWidth,
              nav:nav.map(r=>[Math.round(r.width),Math.round(r.height)]),overflow,
              bar:bar?.top, sheet:sheet?.top, keys:bounds($('.playback-keyboard'))?.bottom};
        }""")
        width = page.viewport_size["width"]
        report["screens"].append(dict(name=name,requested=width,**metrics))
        if save:
            page.screenshot(path=out/(name+'.png'),animations='disabled')
        if metrics['width']>width+1 or metrics['overflow']:
            report['overflow'].append(name)
        print(name, metrics['width'], metrics['overflow'][:3], flush=True)
        return metrics

    try:
        go('library','.discover-browse')
        first = shot('home')
        assert len(first["nav"])==4 and min(h for _,h in first['nav'])>=44
        page.locator('.discover-browse a[href="#browse/scores"]').tap()
        page.locator('.score-card').first.wait_for()
        shot('catalogue-filters')
        top()
        header.locator('a[href="#browse"]').tap()
        page.locator('#genre-nocturne').wait_for()
        shot('browse')
        page.locator('.browse-tools a[href="#works"]').tap()
        page.locator('.work-row').first.wait_for()
        shot('works')
        page.locator('.work-row[href="#works/2312"]').tap()
        expect(page.locator('.set-tracks li')).to_have_count(3)
        shot('work')
        page.locator('.set-parent').tap()
        expect(page.locator('.set-tracks li')).to_have_count(21)
        shot('cycle')
        go('albums','.set-card')
        top()
        shot('albums')
        header.locator('a[href="#records"]').tap()
        page.locator('.my-performances .shelf-heading').wait_for()
        shot('saved')
        header.locator('nav a[href="#library"]').tap()
        header.locator('.search-toggle').tap()
        field = header.locator('input')
        field.fill('肖邦夜曲')
        expect(page.locator('.browse-results[aria-busy=false] [data-piece]')).to_have_count(21,timeout=20000)
        shot('search')
        header.locator('.search-toggle').tap()
        expect(field).to_be_hidden()
        page.locator('.sample-title a').first.tap()
        page.locator('.listening-record').wait_for()
        shot('listening')
        go('transcribe','.tx-studio')
        shot('transcribe')
        go('albums/chopin-nocturnes-op-9','.set-cover')
        page.locator('.set-actions button').first.tap()
        page.locator('.follow-system').first.wait_for(timeout=90000)
        page.wait_for_function("Number(document.querySelector('#seekSlider')?.value)>.3",timeout=45000)
        page.locator('#playBtn').tap()
        top()
        player = shot('follow')
        assert player['sheet']+100 < player['keys'] <= player['bar']
        expect(page.locator('.practice-tools,.compare-sheet,.music-desk .range-tools')).to_have_count(0)
        page.get_by_role('button', name='下一小节', exact=True).tap()
        expect(page.get_by_role('button', name='上一小节', exact=True)).to_be_enabled()
        page.get_by_role('button', name='上一小节', exact=True).tap()
        top()
        resize(320, 700)
        choose_language(page,'en')
        top()
        narrow = shot('follow-en')
        assert narrow['sheet']+65 < narrow['keys'] <= narrow['bar']
        page.locator('.piece-details .edition summary').tap()
        page.locator('#presetSelect').scroll_into_view_if_needed()
        shot('sources-en')
        page.locator('.piece-details .edition summary').tap()
        resize(844,390)
        landscape = shot('landscape-player')
        assert landscape['sheet']+80 < landscape['keys'] <= landscape['bar']
        resize(390,844)
        choose_language(page,'zh-CN')
        page.locator('.piece-options a[href="#studio"]').tap()
        page.locator('.studio-session').wait_for()
        top()
        expect(page.locator('.studio-views')).not_to_contain_text('练琴')
        expect(page.locator('.studio-session .follow-system').first).to_be_visible(timeout=90000)
        expect(page.locator('.practice-tools,.compare-sheet')).to_have_count(0)
        shot('studio')
        go('library','.discover-browse')
        header.locator('.menu-trigger').tap()
        expect(page.locator('.menu-language')).to_be_visible()
        shot('menu')
        page.locator('.menu-language').tap()
        expect(page.locator('html')).to_have_attribute('lang','en')
        for width,height in [(320,700),(375,812),(430,932),(844,390)]:
            resize(width,height)
            go('library','.featured-record')
            shot('home-en-'+str(width),width in (320,430))
            go('browse','.genre-links')
            shot('browse-en-'+str(width),width==320)
            go('albums','.set-card')
            shot('albums-en-'+str(width),width==320)
            go('albums/bach-wtc-2','.set-tracks')
            page.locator('.set-versions button').first.scroll_into_view_if_needed()
            shot('versions-en-'+str(width),width==320)
            go('works','.work-row')
            shot('works-en-'+str(width),width==320)
            go('listen','.listening-record')
            page.locator('.stage-paper .playback-keyboard').wait_for()
            page.locator('.stage-paper .follow-system image').first.wait_for()
            expect(page.locator('.listening-view .stand-link span')).to_be_visible()
            sample = shot('listen-en-'+str(width),width in (320,844))
            assert sample['keys'] <= sample['bar'], sample
            go('transcribe','.tx-studio')
            shot('transcribe-en-'+str(width),width==320)
        assert not report['errors'],report['errors']
        assert not report['overflow'],report['overflow']
        (out/'failure.png').unlink(missing_ok=True)
    except Exception:
        page.screenshot(path=out/'failure.png')
        print(page.url,page.locator('body').inner_text()[:180])
        raise
    finally:
        (out/'walkthrough.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        browser.close()
