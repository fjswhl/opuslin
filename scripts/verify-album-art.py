"""Inspect every rendered album in Chrome. Compare the artwork without the printed labels."""
from collections import Counter
from datetime import datetime, timezone
import json
import os
import re
from pathlib import Path
import sys
from playwright.sync_api import expect, sync_playwright
from control_actions import choose_language

base, target = sys.argv[1:]
out = Path(target)
out.mkdir(exist_ok=True, parents=True)
origin = base.rstrip('/') + '/#'
catalog = json.loads(Path('catalog/works/albums.json').read_text())
openings = json.loads(Path('catalog/works/openings.json').read_text())
previews = json.loads(Path('catalog/works/sample-openings.json').read_text())
report = {'albums':len(catalog), 'openings':len(openings), 'pages':0, 'errors':[], 'overflow':[]}
gallery = {}
composers = {a['id']:a['composer'] for a in catalog}
invalid = []
inspect = """async cards => {
  const hash = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
    .map(x=>x.toString(16).padStart(2,'0')).join('');
  function lightness(hex) {
    const [r,g,b]=hex.slice(1).match(/../g).map(h=>parseInt(h,16)/255)
      .map(f=>f<=.04045?f/12.92:((f+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  window.proofs ??= [];
  return Promise.all(cards.map(async card=>{
    const slug=card.hash.slice(8);
    const svg=card.querySelector('.jacket svg');
    const texts=[...svg.querySelectorAll('text')];
    const boxes=texts.map(t=>t.getBBox());
    const overflow=boxes.some(b=>b.x<0||b.x+b.width>299||b.y<0||b.y+b.height>84);
    const overlap=boxes.some((b,i)=>boxes.slice(i+1).some(c=>b.x+b.width>c.x&&c.x+c.width>b.x&&
      b.y+b.height-1>c.y&&c.y+c.height-1>b.y));
    const [a,b]=[svg.firstElementChild,svg.lastElementChild].map(el=>lightness(el.getAttribute('fill'))+.05);
    const clone=svg.cloneNode(true);
    clone.querySelectorAll('text').forEach(t=>t.remove());
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone));
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=48;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    c.drawImage(img,0,0,48,48);
    const raster=await hash(c.getImageData(0,0,48,48).data);
    c.drawImage(canvas,0,14,48,34,0,0,12,8);
    const pixels=c.getImageData(0,0,12,8).data;
    window.proofs.push({slug,pixels});
    clone.querySelectorAll('*').forEach(el=>{
      for(const attr of ['fill','stroke','style','class','id','opacity','data-scene'])
        el.removeAttribute(attr);
    });
    const shape=await hash(new TextEncoder().encode(clone.outerHTML));
    const {scene,frame} = svg.parentElement.dataset;
    const paper = svg.firstElementChild.getAttribute('fill');
    return {slug,raster,shape,scene,frame,paper,overflow,overlap,contrast:Math.max(a/b,b/a),
      serial:texts[2].textContent,nodes:svg.querySelectorAll('*').length};
  }));
}"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER','chrome'))
    page=browser.new_page(viewport={'width':1280,'height':950},has_touch=True,reduced_motion='reduce',timezone_id='Asia/Shanghai')
    # The player opens on the daily selection. Keep BWV 846 selected across reloads.
    page.clock.set_fixed_time(datetime.fromtimestamp(20790 * 86400 + 3600, timezone.utc))
    page.set_default_timeout(15000)
    page.on('pageerror',lambda e:report['errors'].append(str(e)[:200]))
    art_asset=re.compile(r'/openings(?:-[\w-]+)?\.(?:json|js)(?:\?|$)')
    art_loads=[]
    page.on('request',lambda r:art_loads.append(r.url) if art_asset.search(r.url) else None)
    fetched=[]
    page.on('request',lambda r:fetched.append(r.url) if '/api/catalog/files/' in r.url else None)
    cards=page.locator('.set-card')
    def go(route):
        page.goto(origin+route,wait_until='domcontentloaded')
    def shot(name):
        page.evaluate('document.fonts.ready')
        if page.evaluate('document.documentElement.scrollWidth > innerWidth + 1'):
            report['overflow'].append(name)
        page.screenshot(path=out/(name+'.png'),animations='disabled')

    try:
        go('library')
        samples=page.locator('.featured-record .jacket, .album-shelf .jacket')
        expect(samples).to_have_count(len(previews))
        single=page.locator('.featured-record .single-sleeve, .album-shelf .single-sleeve')
        expect(single).to_have_count(1)
        assert single.locator('img').evaluate('async i=>{await i.decode(); return i.naturalWidth>=512}')
        prelude=single.inner_html()
        excerpts=samples.evaluate_all('items=>items.map(el=>el.innerHTML)')
        assert not art_loads, 'Discovery fetched the entire art index'
        shot('discovery')
        page.locator('.record-header nav a[href="#albums"]').press('Enter')
        cards.first.wait_for()
        report['artRequests']=len(art_loads)
        assert len(art_loads)==1
        shared=0
        page.evaluate('document.fonts.ready')
        shot('albums')
        # A separate contact sheet uses the same rendered cards, at a compact
        # type-free grid spacing. The other screenshots use the real app layout.
        sheet=page.add_style_tag(content='''
            .set-grid{max-width:904px;gap:14px;margin:auto;padding:14px;grid-template-columns:repeat(4,1fr)!important}
            .set-card .jacket{margin:0}.set-card>div,.set-card:nth-child(n+17),.record-bar{display:none!important}
        ''')
        page.locator('.set-grid').screenshot(path=out/'covers.png')
        sheet.evaluate('el=>el.remove()')
        reference=cards.first.locator('.jacket').inner_html()
        first=page.locator('.set-card').first
        while True:
            pos=len(gallery)
            expect(first).to_have_attribute('href','#albums/'+catalog[pos]['id'])
            shared+=cards.evaluate_all('(cards,html)=>cards.filter(c=>html.includes(c.querySelector(".jacket").innerHTML)).length',excerpts)
            results=cards.evaluate_all(inspect)
            report['pages']+=1
            for item in results:
                gallery[item['slug']]=item
                if item['overflow'] or item['overlap'] or item['contrast']<4.5:
                    invalid.append(item['slug'])
            if len(gallery)==len(catalog):break
            assert len(gallery)>pos, 'Pagination stalled'
            page.get_by_role('button',name='下一页').click()
        report['closestPairs']=page.evaluate("""() => {
          const best=[];
          for(const [i,a] of proofs.entries()) for(let j=0;j<i;j++) {
            const b=proofs[j];
            let sum=0;
            for(let k=0;k<a.pixels.length;k++) sum+=Math.abs(a.pixels[k]-b.pixels[k]);
            const delta=+(sum/(96*3)).toFixed(2);
            if(best.length<6||delta<best[5][0]){
              best.push([delta,a.slug,b.slug]);
              best.sort((x,y)=>x[0]-y[0]);best.length=Math.min(best.length,6);
            }
          }
          return best;
        }""")
        for key in ('raster','shape','serial'):
            counts=Counter(v[key] for v in gallery.values())
            report['unique_'+key]=len(counts)
            if len(counts)!=len(catalog):
                report['duplicate_'+key]=[v['slug'] for v in gallery.values() if counts[v[key]]>1]
        report['uniqueLayouts']=len({(a['scene'],a['frame'],a['paper']) for a in gallery.values()})
        report['artistSceneInks']=len({(composers[k],a['scene'],a['paper']) for k,a in gallery.items()})
        report['subjects']=dict(Counter(a['scene'] for a in gallery.values()))
        report['formats']=dict(Counter(a['frame'] for a in gallery.values()))
        report['palettes']=len({a['paper'] for a in gallery.values()})
        report.update(invalidLabels=invalid,minimumContrast=round(min(v['contrast'] for v in gallery.values()),2),
                      maxNodes=max(v['nodes'] for v in gallery.values()),galleryScoreDownloads=len(fetched))
        print(json.dumps(report,ensure_ascii=False)[:1100],flush=True)
        assert set(gallery)=={a['id'] for a in catalog}
        assert not set(gallery)-set(openings)
        assert all(len(openings[k]['notes'])==24 for k in gallery)
        assert all(report['unique_'+k]==len(catalog) for k in ('raster','shape','serial'))
        assert report['uniqueLayouts']==report['artistSceneInks']==len(catalog)
        assert not invalid and not fetched
        report['matchingExcerpts']=shared
        assert shared==len(excerpts)-1, 'Only the BWV 846 single has a dedicated sleeve'
        go('library')
        page.locator('.record-header .wordmark').click()
        box=page.locator('.record-search input')
        box.fill('Chopin Op.9')
        expect(first).to_have_attribute('href','#albums/chopin-nocturnes-op-9')
        assert first.locator('.jacket').inner_html()==reference
        first.press('Enter')
        cover=page.locator('.set-cover .jacket')
        assert cover.inner_html()==reference
        page.reload(wait_until='domcontentloaded')
        assert cover.inner_html()==reference
        choose_language(page,'en')
        assert cover.inner_html()==reference
        page.locator('.set-actions a').click()
        page.locator('.work-albums .album-link').wait_for()
        assert page.locator('.work-feature .jacket').inner_html()==reference
        page.locator('.work-albums .album-link').tap()
        page.set_viewport_size({'width':375,'height':812})
        shot('detail-en')
        choose_language(page,'zh-CN')
        page.locator('.set-back').tap()
        if page.locator('.set-filters button').count()>1:
            page.get_by_role('button',name='清除筛选').tap()
        expect(cards).to_have_count(20)
        shot('phone')
        page.locator('#set-bach-wtc-1').tap()
        bach=cover.inner_html()
        assert bach!=prelude, 'The WTC volume cannot be labeled as only BWV 846'
        assert page.locator('.record-bar .jacket').inner_html()==prelude
        page.locator('.record-bar .favorite').tap()
        go('records')
        expect(page.locator('.music-group .jacket')).to_have_count(1)
        page.locator('.music-group .single-sleeve img').wait_for()
        assert page.locator('.music-group .jacket').inner_html()==prelude
        go('albums/bach-wtc-1')
        cover.wait_for()
        page.set_viewport_size({'width':844,'height':390})
        shot('landscape')
        report['stableAcrossViews']=True
        page=browser.new_page(service_workers='block')
        blocked=[]
        def block_art(route):
            blocked.append(route.request.url)
            route.abort()
        page.route(art_asset,block_art)
        go('albums/chopin-nocturnes-op-9')
        expect(page.locator('.set-play')).to_have_count(3)
        expect(page.locator('.set-cover .jacket svg')).to_be_visible()
        assert blocked
        report['fallbackWithoutArtIndex']=True
        assert not report['errors'] and not report['overflow']
        (out/'failure.png').unlink(missing_ok=True)
    except Exception:
        page.screenshot(path=out/'failure.png')
        raise
    finally:
        (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        browser.close()
