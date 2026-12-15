"""Exercise real sheet rendering, page turns, offline reopening and the two playback clocks.

Run with Python Playwright + Chromium and WebKit against a production build with catalog access.
    python3 scripts/verify-stand.py http://127.0.0.1:4199 artifacts/stand

Uses isolated browser storage. No logins, saves to a server or feedback submissions.
"""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect
from control_actions import choose_option

origin, directory = sys.argv[1:3]
base = origin.rstrip('/') + '/'
out = Path(directory)
out.mkdir(exist_ok=True, parents=True)
report = {'url':base, 'checks':{}, 'errors':[]}
bach = 'bach_wtc1_prelude1'
route = '#stand/score/' + bach
label = 'start'


def log(name, value):
    report['checks'][name] = value
    print(name, str(value)[:160], flush=True)


def snap(page, name):
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(300)
    page.screenshot(path=out/(name+'.png'), animations='disabled')


def goto(page, path):
    page.goto(base + path, wait_until='domcontentloaded', timeout=60000)


def frame(page):
    page.locator('.stand-system image').first.wait_for(timeout=65000)
    page.wait_for_timeout(230)
    result = page.evaluate("""() => {
      const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();
        return [x,y,width,height].map(n=>Math.round(n*100)/100)};
      const all=sel=>Array.from(document.querySelectorAll(sel));
      const parts=all('.stand-part').map(p=>({first:+p.dataset.first,
        positions:[...p.querySelectorAll('.stand-system')].map(box)}));
      const visible=sel=>all(sel).filter(e=>e.offsetWidth&&getComputedStyle(e).visibility==='visible');
      const buttons=visible('.stand-page button:not(.stand-pick)');
      const head=visible('.stand-page header button,.stand-title,.stand-signature').map(box);
      return {parts, overflow:document.querySelector('.stand').scrollWidth-innerWidth,
        targets:Math.min(...buttons.map(b=>Math.min(b.offsetWidth,b.offsetHeight))),
        headers:head.every((a,i)=>head.every((b,j)=>i===j||a[0]+a[2]<=b[0]+1||b[0]+b[2]<=a[0]+1)),
        clipped:all('.stand-system').some(el=>{
          const a=el.getBoundingClientRect(), b=el.parentElement.getBoundingClientRect();
          return a.width<1||a.height<1||a.top<b.top-1||a.bottom>b.bottom+1
        }), loaded:all('.stand-system').every(el=>el.querySelector('image')?.getBoundingClientRect().height>0)}
    }""")
    assert result['loaded'] and result['overflow'] <= 1 and not result['clipped'],result
    assert result['headers'] and result['targets'] >= 44,result
    return result['parts']


def close(page):
    page.locator('.stand-page header > button').tap()
    page.locator('.stand-layer').wait_for(state='detached')


def inspect_sizes(page, browser):
    hits = []
    page.on('request', lambda r: hits.append(r.url) if any(s in r.url for s in ('/packs/','/performance-packs/','/recordings/','.take.bin')) else None)
    goto(page, route)
    a = frame(page)
    assert [p['first'] for p in a] == [1,10],a
    snap(page, browser+'-stand')
    page.touchscreen.tap(770,600)
    h = frame(page)
    assert h[1] == a[1] and h[0]['first'] == 19
    snap(page, browser+'-preturn')
    page.keyboard.press('PageDown')
    z = frame(page)
    assert z[0] == h[0] and z[1]['first'] == 28
    page.keyboard.press('PageUp')
    assert frame(page) == h
    page.keyboard.press('ArrowLeft')
    assert frame(page) == a
    page.locator('.stand-switch button').first.tap()
    page.keyboard.press('ArrowRight')
    assert frame(page) == z
    page.keyboard.press('Home')
    page.locator('.stand-switch button').last.tap()
    page.locator('.stand-controls button:has(.lucide-zoom-in)').tap()
    page.locator('.stand-part[data-first="10"]').wait_for(state='detached')
    big = frame(page)
    assert big[1]['first'] < a[1]['first']
    page.locator('.stand-controls button:has(.lucide-zoom-out)').tap()
    page.wait_for_selector('.stand-part[data-first="10"]')
    page.touchscreen.tap(417,540)
    expect(page.locator('.stand-page')).to_have_attribute('data-quiet','true')
    assert frame(page) == a
    snap(page,browser+'-fullscreen')
    page.touchscreen.tap(417,540)
    expect(page.locator('.stand-page')).to_have_attribute('data-quiet','false')
    log(browser+'-turns', {'stationary':True,'positions':[[p['first'] for p in r] for r in [a,h,z]]})
    widths = []
    for w,height in [(1194,834),(1024,768),(768,1024),(1366,768),(844,390),(390,844),(320,680),(375,812),(568,320)]:
        page.set_viewport_size(dict(width=w,height=height))
        page.wait_for_timeout(440)
        frame(page)
        if w in (1194,390,844):snap(page,f'{browser}-{w}')
        widths.append(w)
    assert not hits,hits[:2]
    log(browser+'-viewports',widths)
    log(browser+'-audio-downloads',len(hits))


def paper_turns(page,engine):
    goto(page,route)
    original = frame(page)
    page.keyboard.press('PageDown')
    assert not page.locator('.stand-leaf[inert]').count()
    assert frame(page)[1] == original[1]
    page.keyboard.press('Home')
    page.emulate_media(reduced_motion='no-preference')
    # Freeze actual browser animations, including paper and shadow, at a repeatable instant.
    def freeze(progress,name):
        state = page.evaluate("""progress=>{
          const rack=document.querySelector('.stand-rack')
          const turns=rack.getAnimations({subtree:true})
          const duration=Math.max(...turns.map(a=>a.effect.getComputedTiming().endTime))
          for(const a of turns){a.pause(); a.currentTime=progress*duration}
          return [duration,rack.querySelectorAll('.stand-leaf[inert]').length,
            [...rack.querySelectorAll('.stand-leaf')].some(el=>getComputedStyle(el).transform.startsWith('matrix3d'))]
        }""",progress)
        assert 150 < state[0] <= 500 and state[1] and state[2], state
        page.wait_for_timeout(65)
        page.screenshot(path=out/(engine+'-'+name+'.png'))
    def finish():
        page.evaluate("document.querySelector('.stand-rack').getAnimations({subtree:true}).forEach(a=>a.finish())")
        page.locator('.stand-leaf[inert]').first.wait_for(state='detached',timeout=2000)
    page.touchscreen.tap(770,600)
    freeze(.56,'half-lift')
    assert page.locator('.stand-part[data-first="10"]').evaluate("e=>getComputedStyle(e.parentElement).transform")=='none'
    finish()
    assert frame(page)[1]==original[1]
    page.keyboard.press('ArrowLeft')
    freeze(.52,'half-back')
    finish()
    assert frame(page)==original
    page.locator('.stand-switch button').first.tap()
    page.touchscreen.tap(774,580)
    freeze(.66,'portrait-full')
    assert page.locator('.stand-leaf[inert] .stand-part').count()==2
    finish()
    page.keyboard.press('Home')
    page.set_viewport_size(dict(width=1194,height=834))
    spread=frame(page)
    page.keyboard.press('ArrowRight')
    freeze(.28,'spread-lift')
    freeze(.73,'spread-land')
    finish()
    assert frame(page)[0]['first']==19
    page.locator('.stand-back').tap()
    page.locator('.stand-leaf[inert]').first.wait_for(state='detached',timeout=1500)
    assert frame(page)==spread
    page.locator('.stand-switch button').last.tap()
    page.touchscreen.tap(1100,380)
    freeze(.36,'spread-half')
    assert page.locator('.stand-leaf[data-side=right][data-phase]').count()==0
    page.emulate_media(reduced_motion='reduce')
    page.locator('.stand-leaf[inert]').first.wait_for(state='detached',timeout=1500)
    assert frame(page)[1]==spread[1]
    page.keyboard.press('Home')
    page.emulate_media(reduced_motion='no-preference')
    for key in ['PageDown','PageDown','PageUp','PageUp']:
        page.keyboard.press(key)
    page.locator('.stand-leaf[inert]').first.wait_for(state='detached',timeout=1500)
    assert frame(page)==spread
    page.keyboard.press('PageDown')
    page.set_viewport_size(dict(width=834,height=1194))
    assert frame(page)[1]==original[1]
    assert not page.locator('.stand-leaf[inert]').count()
    log(engine+'-paper',dict(half=True,spread=True,reverse=True,rapid=True,rotation=True,reducedMotion=True))


def recording(page):
    goto(page,'#library')
    page.locator(f'[data-recording="{bach}"]').first.tap()
    page.wait_for_function("document.querySelector('audio')?.currentTime>.12")
    page.locator(".record-bar a[href^='#listen/']").first.click()
    page.locator('.listening-view .follow-system').first.wait_for()
    page.locator('.sample-progress input').first.fill('86')
    page.wait_for_function("Number(document.querySelector('.listening-view .follow-highlight')?.dataset.bar)>=19")
    snap(page,'listening')
    for w,h in [(1024,768),(844,390),(568,320),(390,844),(320,700),(834,1194)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(300)
        link=page.locator('.listening-view .stand-link')
        expect(link.locator('span')).to_be_visible()
        assert link.evaluate("""el=>{
          const b=el.getBoundingClientRect(), r=el.parentElement.getBoundingClientRect();
          return b.width>=44 && b.height>=44 && r.height<60 &&
            b.bottom <= document.querySelector('.record-bar').getBoundingClientRect().top
        }"""),(w,h)
        if w==844:snap(page,'listening-phone')
    page.locator('.sample-progress input').first.fill('86')
    page.wait_for_function("Number(document.querySelector('.listening-view .follow-highlight')?.dataset.bar)>=19")
    page.locator('.listening-view .stand-link').click()
    a=frame(page)
    assert a[0]['first']==19,a
    expect(page.locator('.stand-cue')).to_have_attribute('data-bar',page.locator('.listening-view .follow-highlight').first.get_attribute('data-bar'))
    snap(page,'from-listening')
    position = page.locator('audio').first.evaluate('a=>a.currentTime')
    assert page.locator('audio').first.evaluate('a=>a.paused')
    page.keyboard.press('Home')
    page.keyboard.press('Space')
    h=frame(page)
    assert h[1]['first']==10 and page.locator('audio').first.evaluate('a=>a.paused')
    close(page)
    assert page.url.endswith('#listen/' + page.locator('audio').first.get_attribute('data-score') + '/v1')
    assert abs(page.locator('audio').first.evaluate('a=>a.currentTime')-position)<.1
    page.locator('.listening-view .stand-link').click()
    assert frame(page)==a
    page.keyboard.press('Home')
    page.locator('.stand-listen').tap()
    snap(page,'choose-bar')
    page.locator('.stand-pick').nth(9).tap()
    page.wait_for_function("!document.querySelector('audio').paused && document.querySelector('.listening-view .follow-highlight')?.dataset.bar==='10'")
    at = page.locator('audio').first.evaluate('a=>a.currentTime')
    assert 5<at<position-5
    log('recording',dict(retained=position,fromBar10=at))


def buffered_seek(page):
    # The browser can quantize a pending seek when the MP3 metadata arrives.
    # Hold the real response until the listener is already back on the stand.
    pending = []
    pattern = '**/recordings/*.mp3'
    def delay(route):
        pending.append(route)
        page.wait_for_function("document.querySelector('audio').paused && !!document.querySelector('.stand-cue')")
        route.continue_()
    page.route(pattern, delay, times=1)
    goto(page, '#stand/record/' + bach)
    frame(page)
    page.locator('.stand-listen').tap()
    page.locator('.stand-pick').nth(5).tap()
    page.locator('.listening-view .stand-link').wait_for()
    audio = page.locator('audio').first
    expect(page.locator('.listening-view .follow-highlight')).to_have_attribute('data-bar', '6', timeout=20000)
    requested = audio.evaluate('a=>a.currentTime')
    assert pending and 20 < requested < 21
    page.locator('.listening-view .stand-link').tap()
    frame(page)
    assert audio.evaluate('a=>a.paused')
    page.wait_for_function("document.querySelector('audio').readyState >= 1 && !document.querySelector('audio').seeking",timeout=40000)
    actual = audio.evaluate('a=>a.currentTime')
    assert abs(actual - requested) < .001, (requested,actual)
    print('buffered seek', requested, actual, flush=True)
    expect(page.locator('.listening-view .follow-highlight')).to_have_attribute('data-bar','6')
    page.locator('.stand-controls button:has(.lucide-zoom-in)').tap()
    page.locator('.stand-part[data-first="10"]').wait_for(state='detached')
    expect(page.locator('.stand-cue')).to_have_attribute('data-bar','6')
    snap(page,'buffered-return')
    log('buffered',dict(requested=requested,actual=actual,printed=6))


def queue(page):
    goto(page,'#albums/bach-wtc-1')
    first=page.locator('.set-tracks li').first
    first.locator('.stand-link').click()
    assert frame(page)[0]['first']==1
    page.keyboard.press('End')
    assert frame(page)[0]['first']==19
    page.go_back()
    page.locator('.stand-layer').wait_for(state='detached')
    first.locator('.stand-link').click()
    assert frame(page)[0]['first']==19
    close(page)
    page.locator('.set-actions button').first.click()
    page.locator('#playBtn:enabled').wait_for(timeout=120000)
    expect(page.locator('.player')).to_have_attribute('data-playing','true',timeout=30000)
    page.locator('#playBtn').click()
    choose_option(page.locator('#listeningVersion'),'score')
    page.locator('#seekSlider').fill('90')
    page.wait_for_function("Number(document.querySelector('.page-turn b')?.innerText)>=19")
    before=page.locator('.cancel-queue').inner_text()
    snap(page,'editor')
    page.locator('.piece-options .stand-link').tap()
    assert frame(page)[0]['first']==19
    page.keyboard.press('Home')
    page.keyboard.press('Escape')
    page.locator('.stand-layer').wait_for(state='detached')
    expect(page.locator('.cancel-queue')).to_have_text(before)
    expect(page.locator('#listeningVersion')).to_have_attribute('data-value','score')
    assert abs(float(page.locator('#seekSlider').input_value())-90)<.3
    page.locator('.piece-options .stand-link').click()
    frame(page)
    page.keyboard.press('Home')
    page.locator('.stand-listen').tap()
    page.locator('.stand-pick').nth(3).tap()
    expect(page.locator('.player')).to_have_attribute('data-playing','true')
    expect(page.locator('.page-turn b')).to_have_text('4')
    expect(page.locator('.cancel-queue')).to_have_text(before)
    log('album',dict(queue=before,fromBar=4,track='score'))
    page.locator('#playBtn').click()
    page.locator(".piece-options a[href='#studio']").click()
    page.locator('.studio-session .stand-link').first.tap()
    frame(page)
    close(page)
    assert page.url.endswith('#studio')
    log('studio',True)


def repeats(page):
    page.add_init_script("localStorage.setItem('pianora.lastPiece',JSON.stringify({id:'mozart_sonata_k331_tema'}))")
    goto(page,'#editor')
    page.locator('#playBtn:enabled').wait_for(timeout=120000)
    choose_option(page.locator('#listeningVersion'),'score')
    # K.331 theme has two repeated sections. Printed bar 11 is played as 19 and 29.
    bar_seconds = 6 * 60 / 112
    slider = page.locator('#seekSlider')
    slider.fill(str(round(29.3*bar_seconds,1)))
    expect(page.locator('.music-desk .follow-highlight').first).to_have_attribute('data-bar','12')
    page.locator('.piece-options .stand-link').press('Enter')
    frame(page)
    page.locator('.stand-listen').tap()
    snap(page,'mozart-repeat')
    page.locator('.stand-pick').filter(has_text='11').first.tap()
    expect(page.locator('.player')).to_have_attribute('data-playing','true')
    expect(page.locator('.page-turn b')).to_have_text('29')
    expect(page.locator('.music-desk .follow-highlight').first).to_have_attribute('data-bar','11')
    seconds=float(slider.input_value())
    assert 28*bar_seconds-.2 <= seconds < 29*bar_seconds, seconds
    log('repeat',dict(printed=11,played=29,seconds=seconds))


def catalog(page):
    goto(page,'#works/533917')
    link=page.locator(f'.work-actions [href="{route}"]').first
    link.press('Enter')
    frame(page)
    page.keyboard.press('Escape')
    expect(link).to_be_focused()
    goto(page,'#library')
    link=page.locator('.catalog-row .stand-link').first
    link.scroll_into_view_if_needed()
    path=link.get_attribute('href')
    pos=page.evaluate('window.scrollY')
    link.click()
    frame(page)
    assert page.url.endswith(path)
    close(page)
    assert abs(page.evaluate('window.scrollY')-pos)<3
    goto(page,'#stand/score/pdmx_5300478')
    first=frame(page)
    page.keyboard.press('End')
    last=frame(page)
    assert last[0]['first']>first[0]['first']
    snap(page,'musicxml-end')
    log('catalog',dict(library=path,work='533917',musicxmlLastPage=last[0]['first']))
    goto(page,route)
    frame(page)
    page.keyboard.press('End')
    page.locator('.stand-listen').tap()
    page.locator('.stand-pick').first.tap()
    page.locator('#playBtn:enabled').wait_for(timeout=120000)
    expect(page.locator('.player')).to_have_attribute('data-playing','true',timeout=30000)
    expect(page.locator('.page-turn b')).to_have_text('19')
    log('direct',dict(fromBar=19,version=page.locator('#listeningVersion').get_attribute('data-value')))


def cold(page):
    goto(page,route)
    frame(page)
    page.wait_for_function("navigator.serviceWorker.controller?.state==='activated'",timeout=65000)
    page.wait_for_timeout(1800)
    page.context.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    page.locator('.stand-system').first.wait_for(timeout=9500)
    assert frame(page)[0]['first']==1
    log('coldOffline',True)


def offline(page):
    goto(page,'#library')
    page.wait_for_function("navigator.serviceWorker.controller?.state==='activated'",timeout=65000)
    goto(page,route)
    frame(page)
    page.keyboard.press('End')
    final = frame(page)
    page.wait_for_timeout(550)
    page.context.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    page.locator('.stand-system').first.wait_for(timeout=9500)
    assert frame(page)==final
    page.keyboard.press('Home')
    assert frame(page)[0]['first']==1
    snap(page,'offline')
    log('offline',True)


def run(pw, engine, name, test, locale='zh-CN'):
    browser = getattr(pw,engine).launch()
    page=browser.new_page(locale=locale, viewport={'width':834,'height':1194},has_touch=True,
        reduced_motion='reduce',service_workers='allow' if name in ('cold','offline') else 'block')
    if locale == 'en':
        page.add_init_script("localStorage.setItem('pianora.locale','en')")
    page.set_default_timeout(30000)
    page.on('pageerror',lambda error:report['errors'].append([name,str(error)[:150]]))
    try:
        test(page)
        (out/('failure-'+name+'.png')).unlink(missing_ok=True)
    except Exception:
        print('Failed',name,page.url, page.locator('body').inner_text()[-200:],flush=True)
        snap(page,'failure-'+name)
        raise
    finally:
        (out/(name+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2))
        browser.close()


with sync_playwright() as pw:
    tests = {
        'layout':('chromium',lambda page:inspect_sizes(page,'chromium'),'zh-CN'),
        'webkit':('webkit',lambda page:inspect_sizes(page,'webkit'),'en'),
        'paper':('chromium',lambda page:paper_turns(page,'chromium'),'zh-CN'),
        'paper-webkit':('webkit',lambda page:paper_turns(page,'webkit'),'en'),
        'record':('chromium',recording,'zh-CN'),
        'buffered':('chromium',buffered_seek,'zh-CN'),
        'queue':('chromium',queue,'zh-CN'),
        'repeat':('chromium',repeats,'zh-CN'),
        'catalog':('chromium',catalog,'zh-CN'),
        'cold':('chromium',cold,'zh-CN'),
        'offline':('chromium',offline,'zh-CN'),
    }
    for name in (sys.argv[3:] or list(tests)):
        engine,test,locale=tests[name]
        run(pw,engine,name,test,locale)
assert not report['errors'], report['errors']
