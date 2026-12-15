"""Run only against a throwaway local Worker with the built site.
python scripts/verify-shared-network.py http://127.0.0.1:8791 artifacts/shared-network
"""
from collections import Counter
from pathlib import Path
import json
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1].rstrip('/')
assert urlsplit(base).hostname == '127.0.0.1' and base.startswith('http://127.0.0.1:')
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
scores = list(json.loads(Path('src/assets/records/full/durations.json').read_text()))
pack = next(iter(sorted(Path('dist/packs').glob('*.pack'))), None)
counts = Counter()
errors = []
report = {'localOnly': True, 'sessions':len(scores), 'identityProvider':'unused', 'messagesSent':0}
def record(res):
    path = urlsplit(res.url).path
    if path.startswith(('/packs/', '/recordings/','/api/playback')):
        counts[path.split('/')[1]+'-'+str(res.status)] += 1
        if res.status >= 400: errors.append((path.split('/')[1], res.status))
    if res.status==429: errors.append(('limited',429))
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    pages = []
    try:
        for i,score in enumerate(scores):
            page = browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
                                    service_workers='block',reduced_motion='reduce')
            page.on('response',record)
            page.on('pageerror',lambda error:errors.append(str(error)[:140]))
            page.goto(base+'/listen/'+score+'/v1/',wait_until='domcontentloaded')
            page.locator('.record-bar .sample-play').tap()
            pages.append(page)
        for i,page in enumerate(pages):
            page.wait_for_function("document.querySelector('audio').currentTime>.3")
            page.locator('.follow-system').first.wait_for()
            page.locator('.sample-progress input').press('End')
            page.locator('.sample-progress input').press('Home')
            page.locator('audio').first.evaluate("a=>{a.currentTime=a.duration*.66}")
            if page.locator('audio').first.evaluate('a=>a.paused'):
                page.locator('.record-bar .sample-play').tap()
            page.wait_for_function("""()=>{const a=document.querySelector('audio')
              return !a.seeking && a.currentTime>a.duration*.66+.2}""")
            assert page.locator('audio').first.get_attribute('data-score')==scores[i]
            page.locator('.preview-controls button').last.click()
            page.wait_for_url('**/#listen/'+scores[(i+1)%len(scores)]+'/v1')
        chunks = []
        for i,page in enumerate(pages):
            page.wait_for_function("document.querySelector('audio').currentTime>.2")
            if i==0: page.screenshot(path=out/'shared.png')
            # Validate two disjoint ranges, plus the real compressed pack when available.
            statuses = page.evaluate("""async pack=>{
              const url=document.querySelector('audio').currentSrc;
              const results=await Promise.all(['bytes=0-31','bytes=2000-2031'].map(async range=>{
                const r=await fetch(url,{headers:{Range:range}});
                return [r.status,(await r.arrayBuffer()).byteLength]
              }));
              if(pack){const r=await fetch(pack);results.push([r.status,(await r.arrayBuffer()).byteLength])}
              return results;
            }""", '/packs/'+pack.name if pack else None)
            assert statuses[:2]==[[206,32],[206,32]], statuses
            if pack: assert statuses[-1]==[200,pack.stat().st_size]
            chunks.append(statuses)
        report['bytesBySession']=chunks
        report['responseCounts']=dict(counts)
        assert not errors and counts['api-204']>=12, (errors,counts)
        # A quota line is local to a browser profile, even on a shared network.
        pages[0].evaluate("localStorage.setItem('opuslin.guest.render',Math.floor(Date.now()/86400000)+'/3')")
        assert all(p.evaluate("localStorage.getItem('opuslin.guest.render')===null") for p in pages[1:])
        report['guestStorageIsolated']=True
        for page in pages: page.context.close()
        page = browser.new_page(service_workers='block')
        page.goto(base+'/listen/',wait_until='domcontentloaded')
        api = page.request
        def send(label,**kwargs):
            return api.post(base+'/api/playback',headers={'Origin':base,'X-Opuslin-Playback':label},**kwargs).status
        statuses = [send('score/error'),send('score/other'),send('score/fast',data='unexpected'),
                    api.get(base+'/api/playback').status,api.post(base+'/api/playback').status]
        assert statuses == [204,400,400,405,403], statuses
        report['validation']=statuses
        report['passed']=True
    finally:
        browser.close()
        report['errors']=errors
        (out/'shared.json').write_text(json.dumps(report,indent=2)+'\n')
        print(json.dumps(report.get('responseCounts')))
