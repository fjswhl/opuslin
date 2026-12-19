"""Check navigation continuity in Chrome, or WebKit via PIANORA_BROWSER=webkit.
Usage: uv run --with playwright python scripts/verify-page-motion.py http://127.0.0.1:4173 artifacts/page-motion --video
Add --baseline against the build before the motion change.
"""
import argparse
import json
import os
import time
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("origin")
parser.add_argument("output", type=Path)
parser.add_argument("--video", action="store_true")
parser.add_argument("--baseline", action="store_true")
parser.add_argument("--quick", action="store_true")
parser.add_argument("--delay-studio", action="store_true", help="Hold studio modules for 650 ms")
args = parser.parse_args()
out = args.output
out.mkdir(exist_ok=True, parents=True)
origin = args.origin.rstrip("/")
report = dict(origin=origin, errors=[], scenes={})

probe = """
window.audioStarts = [];
window.AudioContext = class extends AudioContext {
  constructor(...args) {
    const event = { activeTransition: !!document.activeViewTransition };
    const before = performance.now();
    super(...args);
    event.duration = Math.round(performance.now() - before);
    audioStarts.push(event);
  }
};
window.moves = [];
window.startScene = () => {
  window.framesSeen = [];
  window.moves = [];
  window.start = performance.now();
};
window.startScene();
const native = document.startViewTransition?.bind(document);
if (native) document.startViewTransition = (...args) => {
  const item = {start:Math.round(performance.now()-start)};
  moves.push(item);
  const tr = native(...args);
  tr.ready.then(()=>{
    item.ready=Math.round(performance.now()-start);
    item.layers=[...new Set(document.getAnimations().map(a=>a.effect?.pseudoElement).filter(Boolean))];
  },e=>item.skipped=e.name);
  tr.finished.then(()=>item.end=Math.round(performance.now()-start));
  return tr;
};
function sample(t) {
  const main=document.querySelector('main');
  if (main && framesSeen.length<200) {
    const placeholder=!!main.querySelector(':scope > p[aria-busy=true],.piece-pending:not(:has(.score-book))');
    const active=document.documentElement.dataset.motion || [...(document.activeViewTransition?.types ?? [])].join(',');
    framesSeen.push([Math.round(t-start),location.pathname,active,placeholder,
        !main.querySelector(':scope > :not(input)'),Math.round(scrollY),!!document.querySelector(".player,.record-bar")]);
  }
  requestAnimationFrame(sample);
}
requestAnimationFrame(sample);
"""


def open_page(name, width=1360, height=870, reduced=False, fallback=False, video=False):
    opts = dict(locale='zh-CN', viewport={'width': width, 'height': height}, has_touch=width < 900,
                reduced_motion='reduce' if reduced else 'no-preference', service_workers='block')
    if video:
        opts.update(record_video_dir=out, record_video_size=opts['viewport'])
    page = browser.new_page(**opts)
    page.set_default_timeout(20000)
    page.on("pageerror", lambda e: report["errors"].append([name, str(e)[:260]]))
    page.add_init_script(("document.startViewTransition=undefined;" if fallback else "") + probe)
    page.goto(origin + '/', wait_until='domcontentloaded')
    page.locator('.featured-record').wait_for()
    page.evaluate('document.fonts.ready')
    return page


def nav(page, key):
    href = '/' if key == 'library' else '/' + key
    return page.locator('.record-header nav a[href="'+href+'"]')


def scene(page, label, action, selector, *, animate=True, cover=False):
    page.evaluate('startScene()')
    action()
    page.locator(selector).first.wait_for(timeout=55000)
    page.wait_for_timeout(545)
    data = page.evaluate("""() => ({frames:framesSeen,moves,path:location.pathname,
        supports:!!document.startViewTransition,
        overflow:document.documentElement.scrollWidth-innerWidth,
        lingering:!!document.documentElement.dataset.motion || !!document.activeViewTransition ||
          document.getAnimations().some(a=>a.effect?.pseudoElement?.startsWith('::view-transition'))})""")
    frames = data['frames']
    data['gaps'] = [b[0]-a[0] for a,b in zip(frames,frames[1:]) if a[0] >= 0]
    data['missingBar'] = sum(1 for f in frames if not f[6])
    data['empty'] = sum(1 for f in frames if f[4] and not f[2])
    data['plainLoading'] = sum(1 for f in frames if f[3] and not f[2])
    report['scenes'][label] = data
    print(label, data['path'], 'empty', data['empty'], 'plain', data['plainLoading'],
          'layers', [len(m.get('layers',[])) for m in data['moves']], flush=True)
    assert data['overflow'] <= 1 and not data['lingering'], label
    if args.baseline:
        return
    if animate and data['supports']:
        assert len(data['moves'])==1 and data['moves'][0].get('end'), data['moves']
        assert 'skipped' not in data['moves'][0], data['moves']
        if cover:
            assert any('cover' in layer for layer in data['moves'][0]['layers']), data['moves']
    else:
        assert not data['moves'], data['moves']
    assert not data['empty'], label
    if label in ('keep-playing','studio'):
        assert not data['missingBar'], data['missingBar']


def walkthrough():
    p = open_page('desktop',video=args.video)
    try:
        p.wait_for_timeout(550)
        scene(p, 'albums', nav(p,'albums').click, '.set-grid .set-card')
        scene(p, 'album', p.locator('.set-card[href="/albums/bach-wtc-1"]').click, '.set-cover h1', cover=True)
        scene(p, 'back', p.go_back, '.set-grid .set-card', cover=True)
        scene(p, 'composers', nav(p,'composers').click, '.composer-card')
        scene(p, 'composer', p.locator('.composer-card').first.click, '.composer-hero')
        scene(p, 'library', nav(p,'library').click, '.featured-record')
        scene(p, 'records', nav(p,'records').click, '.collection')
        scene(p, 'works', nav(p,'works').click, '.work-rows')
        scene(p, 'work', p.locator('.work-row').first.click, '.work-feature')
        scene(p, 'work-back', p.locator('.work-back').click, '.work-rows')
        scene(p, 'album-list', nav(p,'albums').click, '.set-grid .set-card')
        scene(p, 'return-album', p.locator('.set-card[href="/albums/bach-wtc-1"]').click, '.set-cover h1', cover=True)
        scene(p, 'play', p.locator('.set-tracks .set-play').first.click, '.music-desk:not(.piece-pending)', cover=True)
        p.locator('.follow-system image').first.wait_for(timeout=90000)
        p.locator('.piece-name .composer-link').wait_for()
        p.wait_for_timeout(450)
        p.screenshot(path=out/'desk.png')
        report['audioStarts'] = p.evaluate('audioStarts')
        if not args.baseline:
            assert not any(a['activeTransition'] for a in report['audioStarts'])
        if not args.quick:
            expect(p.locator('.player')).to_have_attribute('data-playing', 'true',timeout=90000)
            scene(p, 'keep-playing', p.locator('.piece-name .composer-link').click, '.composer-hero')
            expect(p.locator('.player')).to_have_attribute('data-playing','true')
            value = float(p.locator('#seekSlider').input_value())
            p.wait_for_timeout(370)
            assert float(p.locator('#seekSlider').input_value()) > value
            p.locator('#stopBtn').click()
            if args.delay_studio:
                def hold_module(route):
                    report['studioDelayMs'] = 650
                    time.sleep(.65)
                    route.continue_()
                p.route('**/assets/StudioPanel-*.js', hold_module)
            scene(p, 'studio', p.locator('.player-now').click, '.studio-session')
            expect(p.locator('.player')).to_have_count(1)
            if args.delay_studio:
                assert 'studioDelayMs' in report
    finally:
        video = p.video
        p.context.close()
        if video:
            video.save_as(out/'walkthrough.webm')
            video.delete()


def slow_navigation():
    page = open_page('slow')
    pending = []
    page.route('**/assets/AlbumBrowser-*.js', lambda route: pending.append(route))
    nav(page,'albums').click()
    expect(nav(page,'albums')).to_have_attribute('aria-current','page')
    page.wait_for_timeout(440)
    assert pending and page.locator('main > [aria-busy=true]').is_visible()
    page.screenshot(path=out/'slow.png')
    nav(page,'library').click()
    expect(page.locator('.featured-record')).to_be_visible()
    for route in pending:
        route.continue_()
    page.wait_for_timeout(540)
    expect(nav(page,'library')).to_have_attribute('aria-current','page')
    expect(page.locator('.set-card')).to_have_count(0)
    scene(page,'after-delay',nav(page,'albums').click,'.set-card')
    page.context.close()

    page = open_page('unavailable')
    # Browsers can retry after a failed modulepreload. Keep the module
    # unavailable for the entire visit, then restore it before reloading.
    page.route('**/assets/AlbumBrowser-*.js', lambda route: route.abort())
    nav(page, 'albums').click()
    expect(page.locator('.route-unavailable')).to_be_visible()
    page.unroute('**/assets/AlbumBrowser-*.js')
    page.locator('.route-unavailable button').click()
    expect(page.locator('.set-card').first).to_be_visible(timeout=20000)
    report['recovered'] = True
    page.context.close()


def variants():
    p = open_page('phone',375,812)
    scene(p,'touch',nav(p,'albums').tap,'.set-card')
    card=p.locator('.set-card').nth(8)
    card.evaluate("el=>el.scrollIntoView({block:'center'})")
    y=p.evaluate('scrollY')
    scene(p,'deep',card.tap,'.set-cover h1',cover=True)
    scene(p,'return-scroll',p.locator('.set-back').tap,'.set-card',cover=True)
    report['scroll']=[y,p.evaluate('scrollY')]
    if not args.baseline:
        assert abs(y-report['scroll'][1])<3,report['scroll']
    p.screenshot(path=out/'phone.png')
    p.evaluate('scrollTo(0,0)')
    p.set_viewport_size({'width': 844, 'height':390})
    scene(p,'landscape',nav(p,'library').tap,'.featured-record')
    p.context.close()
    p = open_page('keyboard')
    scene(p,'enter',lambda:nav(p,'albums').press('Enter'),'.set-card')
    card = p.locator('.set-card').first
    scene(p,'details',lambda:card.press('Enter'),'.set-cover h1',cover=True)
    scene(p,'return-focus',lambda:p.locator('.set-back').press('Enter'),'.set-card',cover=True)
    expect(card).to_be_focused()
    p.evaluate("""async()=>{startScene();for(const hash of ['#works','#albums','#composers','#records','#library']){
        location.hash=hash; await new Promise(r=>setTimeout(r,45)) }}""")
    p.wait_for_timeout(600)
    expect(p.locator('.featured-record')).to_be_visible()
    expect(nav(p,'library')).to_have_attribute("aria-current","page")
    report['rapid']=p.evaluate('moves')
    assert not p.evaluate("document.documentElement.dataset.motion || !!document.activeViewTransition || document.getAnimations().some(a=>a.effect?.pseudoElement?.startsWith('::view-transition'))")
    scene(p, 'transcribe', nav(p,'transcribe').click, '.tx-dropzone')
    assert p.locator('.tx-dropzone').evaluate("el=>getComputedStyle(el).display") == 'grid'
    p.context.close()
    for mode in ('reduced','fallback'):
        p=open_page(mode,reduced=mode=='reduced',fallback=mode=='fallback')
        scene(p, mode,nav(p,'albums').click,'.set-card',animate=False)
        p.context.close()


with sync_playwright() as pw:
    engine = os.environ.get("PIANORA_BROWSER", "chrome")
    browser = pw.webkit.launch() if engine == 'webkit' else pw.chromium.launch(channel='chrome',args=['--mute-audio'])
    report.update(engine=engine,browser=browser.version)
    try:
        walkthrough()
        if not args.quick:
            variants()
            if not args.baseline:
                slow_navigation()
        assert not report['errors'],report['errors']
    finally:
        (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
        browser.close()
