"""Public, independent-browser playback verification. No login or data upload.
python scripts/verify-listening.py https://opuslin.uk artifacts/listening [--webkit] [--full]
"""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

cli = argparse.ArgumentParser()
cli.add_argument('base')
cli.add_argument('out', type=Path)
cli.add_argument('--webkit', action='store_true')
cli.add_argument('--full', action='store_true', help='Play one whole track at normal speed')
cli.add_argument('--timing', action='store_true', help='Three new Chromium contexts with CDP network limits')
args = cli.parse_args()
out = args.out
out.mkdir(parents=True,exist_ok=True)
base = args.base.rstrip('/')
scores = list(json.loads(Path('src/assets/records/full/durations.json').read_text()))
report = dict(origin=base, tracks=[], errors=[], samples=[], metrics=[])
mobile = dict(viewport=dict(width=390, height=844),is_mobile=True,has_touch=True,
              reduced_motion='reduce',service_workers='block',locale='zh-CN')

def capture(page, name):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=out/(name+'.png'),animations='disabled')
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), name

def visit(browser, path, *, optout=False):
    page = browser.new_page(**mobile)
    page.set_default_timeout(25000)
    page.on('pageerror',lambda e:report['errors'].append(str(e)[:150]))
    def metric(route):
        req = route.request
        h = req.all_headers()
        value = h.get('x-opuslin-playback')
        report['metrics'].append(value)
        assert req.method == 'POST' and not req.post_data and not optout
        assert not any(key in h for key in ['cookie','referer','authorization'])
        assert value.split('/')[0] in ['score','record'] and value.split('/')[1] in ['fast','normal','delayed','slow','timeout','error']
        route.fulfill(status=204)
    page.route('**/api/playback',metric)
    if optout:
        page.add_init_script("Object.defineProperty(navigator, 'globalPrivacyControl', {value:true})")
    page.goto(base+path,wait_until='domcontentloaded')
    return page

def at(page, time):
    page.wait_for_function("""t=>{const a=document.querySelector('audio');
      return a && a.paused && !a.seeking && Math.abs(a.currentTime-t)<.65}""",arg=time)

def cards(browser):
    for score in ['','hub'] + scores:
        path = '/' if not score else '/listen/' if score=='hub' else '/listen/'+score+'/v1/'
        page = visit(browser,path)
        img = page.locator('meta[property="og:image"]').get_attribute('content')
        image = page.request.get(base+urlsplit(img).path)
        assert image.status == 200 and 'image/jpeg' in image.headers['content-type'] and image.body().startswith(b'\xff\xd8')
        assert page.locator('meta[property="og:url"]').get_attribute('content')=='https://opuslin.uk'+path
        if not score:
            page.locator('.picks-link').wait_for()
        elif score == 'hub':
            expect(page.locator('.picks li')).to_have_count(6)
            capture(page,'programme')
        else:
            expect(page.locator('.listening-record h1')).to_be_visible()
            title = page.locator('.listening-record h1').inner_text()
            assert title in page.locator('meta[property="og:title"]').get_attribute('content')
            assert page.url == base+'/listen/'+score+'/v1/'
            assert page.locator('audio').first.get_attribute('data-score') == score
            at(page,0)
            page.locator('.record-bar .sample-play').tap()
            page.wait_for_function("document.querySelector('audio').currentTime>.4")
            page.locator('.listening-view .follow-system').first.wait_for()
            report['tracks'].append(dict(score=score,title=title,card=img,playing=True,sheet=True))
        page.context.close()

def sharing(browser):
    page = visit(browser,'/listen/chopin_op9_2/v1/?t=45&ref=test')
    page.locator('.listening-record h1').wait_for()
    at(page,45)
    play = page.locator('.record-bar .sample-play')
    play.tap()
    page.wait_for_function("document.querySelector('audio').currentTime>46")
    play.tap()
    pos = page.locator('audio').first.evaluate('a=>a.currentTime')
    page.reload(wait_until='domcontentloaded')
    page.locator('.listening-record h1').wait_for()
    at(page,pos)
    page.locator('.share-record').press('Enter')
    link = page.locator('.record-share input')
    expect(link).to_have_value(base+'/listen/chopin_op9_2/v1/')
    page.locator('.record-share [role=checkbox]').press('Space')
    target = link.input_value()
    assert target == base+'/listen/chopin_op9_2/v1/?t='+str(int(pos)), (target,pos)
    capture(page,'share')
    page.locator('.record-share [role=status] button').click()
    expect(page.locator('.record-share [role=status]')).not_to_have_text('复制链接')
    page.keyboard.press('Escape')
    expect(page.locator('.share-record')).to_be_focused()
    other = visit(browser,target[len(base):])
    at(other,int(pos))
    other.set_viewport_size(dict(width=844,height=390))
    other.locator('.follow-system').first.wait_for()
    capture(other,'landscape')
    other.context.close()
    page.locator('.wordmark').click()
    page.locator('.resume-record').wait_for()
    capture(page,'resume')
    page.locator('.resume-record').tap()
    page.wait_for_function("t=>document.querySelector('audio').currentTime>t+.25",arg=pos)
    page.locator('.preview-controls button').last.click()
    page.wait_for_url('**/listen/clair_de_lune/v1/')
    page.locator('.listening-record h1').get_by_text('月光').wait_for()
    page.wait_for_function("document.querySelector('audio').currentTime>.25")
    play.click()
    page.locator('.stand-link').first.click()
    page.locator('.stand-layer').wait_for()
    page.go_back()
    page.wait_for_url('**/listen/clair_de_lune/v1/')
    page.locator('.listening-record h1').get_by_text('月光').wait_for()
    page.reload(wait_until='domcontentloaded')
    page.locator('.listening-record h1').get_by_text('月光').wait_for()
    report['share'] = dict(seconds=pos, newBrowser=target, reload=True, resume=True, nextAndStand=True)
    page.locator('.wordmark').click()
    page.locator('.recent-spin button').last.click()
    page.reload(wait_until='domcontentloaded')
    page.locator('.featured-intro').wait_for()
    expect(page.locator('.resume-record')).to_have_count(0)
    page.context.close()

def recover(browser):
    page=visit(browser,'/#listen')
    page.locator('.listening-record h1').wait_for()
    assert '/listen/' in page.url and '#' not in page.url
    page.route('**/recordings/*.mp3', lambda route:route.abort())
    play=page.locator('.record-bar .sample-play')
    play.click()
    page.locator('.sample-error').wait_for()
    capture(page,'retry')
    page.unroute('**/recordings/*.mp3')
    page.locator('.sample-error button').click()
    page.wait_for_function("document.querySelector('audio').currentTime>.4")
    expect(page.locator('.sample-error')).to_have_count(0)
    page.context.close()
    before = len(report['metrics'])
    page=visit(browser,'/listen/bach_wtc1_prelude1/v1/?t=99999',optout=True)
    page.locator('.listening-record h1').wait_for()
    at(page,0)
    page.locator('.record-bar .sample-play').tap()
    page.wait_for_function("document.querySelector('audio').currentTime>.6")
    assert len(report['metrics'])==before
    page.context.close()
    report.update(retry=True,legacy=True,privacyControl=True)

def timing(browser):
    for i in range(3):
        page=browser.new_page(**mobile)
        cdp=page.context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions',dict(offline=False,latency=80,
            downloadThroughput=1250000,uploadThroughput=250000,connectionType='cellular4g'))
        page.add_init_script("""window.startup={};
          document.addEventListener('click',e=>{if(e.target.closest('.browse-row button')) startup.tap=performance.now()},true);
          document.addEventListener('playing',e=>{if(e.target.tagName==='AUDIO') startup.playing??=performance.now()},true);
          Object.defineProperty(navigator, 'globalPrivacyControl', {value:true})""")
        packs=[]
        page.on('request', lambda r:packs.append(r.url) if '/packs/' in r.url or '/soundfonts/' in r.url else None)
        page.goto(base+'/',wait_until='domcontentloaded')
        page.locator('.search-toggle').tap()
        page.locator('.record-search input').fill('肖邦夜曲')
        row=page.locator('.browse-results [data-piece="chopin_op9_2"]')
        expect(row).to_be_visible(timeout=30000)
        row.get_by_role('button').tap()
        page.wait_for_function("startup.playing && document.querySelector('audio').currentTime>.35")
        page.locator('.listening-view .follow-system').first.wait_for()
        assert not packs and page.url.endswith('/listen/chopin_op9_2/v1/')
        report['samples'].append(page.evaluate("Math.round(startup.playing-startup.tap)"))
        if i==0:
            capture(page,'work')
            page.locator('.listen-nav a').first.click()
            expect(page.locator('.record-search input')).to_have_value('肖邦夜曲')
            expect(row).to_be_visible(timeout=30000)
        page.context.close()
    report['timing'] = dict(downloadMbps=10,uploadMbps=2,latencyMs=80,medianMs=sorted(report['samples'])[1],
                            milestone='click to HTMLAudioElement playing, no service worker')
    assert report['timing']['medianMs'] < 3000, report['samples']

def full(browser):
    page=visit(browser,'/listen/ks_chopin_etude_op25_no1/v1/')
    page.locator('.record-bar .sample-play').tap()
    page.locator('.follow-system').first.wait_for()
    page.wait_for_function("document.querySelector('audio').ended", timeout=165000)
    report['full'] = page.locator('audio').first.evaluate("a=>({duration:a.duration,rate:a.playbackRate,played:a.played.end(0)-a.played.start(0)})")
    assert report['full']['played']>114 and report['full']['rate']==1
    capture(page,'complete')
    page.context.close()

with sync_playwright() as pw:
    browser = (pw.webkit if args.webkit else pw.chromium).launch()
    report['browser'] = (browser.browser_type.name, browser.version)
    try:
        if args.timing: timing(browser)
        cards(browser)
        sharing(browser)
        recover(browser)
        if args.full: full(browser)
        assert not report['errors'] and 'record/error' in report['metrics'], report
        report['passed']=True
    finally:
        (out/'listening.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        print(report['browser'],report['samples'],len(report['tracks']),report.get('passed', False),flush=True)
        browser.close()
