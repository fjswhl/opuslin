"""Exercise MusicXML as real SVG images, including every offscreen row.

Failures include HTML entities in XML, missing tempo symbols, converter notes
leaking into the score, a broken highlight layer, an unreadable saved page,
and a mismatch between the visible score and the clickable measure.
Run with Chrome and Playwright. A local --scores directory may mirror catalog paths.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

args = argparse.ArgumentParser()
args.add_argument('url')
args.add_argument('output', type=Path)
args.add_argument('--scores', type=Path)
args.add_argument('--fault', action='store_true', help='also break the first row image to test recovery')
opts = args.parse_args()
opts.output.mkdir(parents=True, exist_ok=True)
edition = next(s for s in json.loads(Path('catalog/collections/nifc-piano.json').read_text())['scores']
               if s['id'] == 'nifc_61bba5a378fc38')
report = {'edition': edition['id'], 'errors': []}

# The browser decodes the actual image blobs, including the second (ink) layer,
# without attaching any imported SVG to the page.
observe = """window.scoreImages = new Map();
const create = URL.createObjectURL, revoke = URL.revokeObjectURL;
URL.createObjectURL = function(blob) {
  const url = create(blob);
  if (blob.type==='image/svg+xml') scoreImages.set(url,blob);
  return url;
};
URL.revokeObjectURL = function(url) {scoreImages.delete(url);revoke(url)};
localStorage.setItem('pianora.lastPiece', JSON.stringify({id:'nifc_61bba5a378fc38'}));
"""
inspect = r"""async urls => {
  const report = {images:0, heads:0, invalid:[], warnings:0, labels:[], musicText:0};
  for (const url of urls ?? scoreImages.keys()) {
    const svg = await scoreImages.get(url).text();
    const doc = new DOMParser().parseFromString(svg,'image/svg+xml');
    const image = new Image();
    image.src = url;
    const decoded = await image.decode().then(()=>true,()=>false);
    const error = doc.querySelector('parsererror');
    if (!decoded || error) report.invalid.push([report.images, error?.textContent.slice(0,165)]);
    report.images++;
    report.heads += doc.querySelectorAll('.vf-notehead').length;
    report.warnings += (svg.match(/⚠/g) || []).length;
    for (const label of doc.querySelectorAll('text')) {
      if (/176|Legato|Loco/.test(label.textContent)) report.labels.push(label.textContent);
      if (/[\uE000-\uF8FF]/u.test(label.textContent) && svg.includes('data:font/woff2')) report.musicText++;
    }
  }
  return report;
}"""


def snapshot(page, name):
    page.locator('.desk-reader').screenshot(path=opts.output / (name+'.png'), animations='disabled')


def walk_systems(page):
    # Visit each preview in order. Visible systems retain both layers, while
    # moving off screen must release them even on a long MusicXML piece.
    seen = set()
    results = dict(images=0, heads=0, invalid=[], warnings=0, labels=[], musicText=0)
    systems = page.locator('.desk-reader .follow-system')
    while True:
        visible = page.evaluate('Array.from(scoreImages.keys())')
        assert len(visible) == 2 * systems.count() <= 4, visible
        new = [url for url in visible if url not in seen]
        assert new or systems.count() == 1
        seen.update(new)
        for k, v in page.evaluate(inspect, new).items():
            results[k] += v
        if systems.count() == 1:
            break
        preview = systems.nth(1)
        target = preview.get_attribute('data-row')
        preview.locator('.score-note-hit').first.press('Enter')
        expect(systems.first).to_have_attribute('data-row', target)
    page.locator('#seekSlider').press('Home')
    expect(systems.first).to_have_attribute('data-row', '1')
    return results


def check_recovery(page):
    # Substitute one corrupt SVG on a fresh load. The untouched page must be
    # clipped to the failed row, with seeking and highlights still working.
    # Do not restore the ending from the prior visit before injecting the
    # fault. Only mounted systems now have image URLs.
    page.add_init_script("""localStorage.removeItem('pianora.position.nifc_61bba5a378fc38');
    const OriginalBlob = window.Blob;
    window.Blob = class extends OriginalBlob {
      constructor(parts,opts) {
        if (opts?.type === 'image/svg+xml' && !window.brokenRow &&
            parts?.[0]?.includes?.('data-row-ink')) {
          window.brokenRow = true;
          parts = ['<svg>'];
        }
        super(parts,opts);
      }
    }""")
    page.goto(opts.url.rstrip('/') + '/#editor', wait_until='domcontentloaded')
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#listeningVersion')).to_have_attribute('data-value','virtuosonet',timeout=120000)
    page.locator('.desk-reader .follow-system').first.wait_for()
    page.locator('#seekSlider').press('Home')
    first = page.locator('.desk-reader .follow-system[data-row="1"]')
    first.wait_for(timeout=10000)
    assert page.evaluate("window.brokenRow")
    # A page uses a much larger viewport than a single system.
    page.wait_for_function("""() => {
      const img = document.querySelector('.follow-system[data-row="1"] image');
      return img?.height.baseVal.value > 100;
    }""", timeout=5000)
    first.locator('.score-note-hit[data-seek-bar="3"]').first.click()
    expect(page.locator('.follow-highlight')).to_have_attribute('data-bar','3')
    report['recovery'] = page.evaluate(inspect, first.locator('image').evaluate_all('(imgs)=>imgs.map(i=>i.href.baseVal)'))
    assert not report['recovery']['invalid'] and report['recovery']['images'] == 2
    assert report['recovery']['heads'] > 300
    snapshot(page, 'recovered')


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER', 'chrome'))
    page = browser.new_page(viewport={'width': 1536, 'height': 980}, locale='zh-CN',
                            has_touch=True, reduced_motion='reduce', service_workers='block')
    page.set_default_timeout(90000)
    page.on('pageerror', lambda error: report['errors'].append(str(error)))
    page.add_init_script(observe)
    if opts.scores:
        data = (opts.scores / edition['file']).read_bytes()
        assert hashlib.sha256(data).hexdigest() == edition['sha256']
        path = '/api/catalog/files/' + edition['sha256'] + '.mxl'
        page.route('**/api/catalog/scores/'+edition['id'],
                   lambda route: route.fulfill(json={**edition, 'url': path, 'number': 1500}))
        page.route('**'+path, lambda route: route.fulfill(body=data, content_type='application/vnd.recordare.musicxml'))
    try:
        page.goto(opts.url.rstrip('/') + '/#editor', wait_until='domcontentloaded')
        expect(page.locator('#listeningVersion')).to_have_attribute('data-value','virtuosonet',timeout=120000)
        page.locator('.follow-system').first.wait_for()
        report['rows'] = walk_systems(page)
        snapshot(page, 'opening')
        page.locator('.score-note-hit[data-seek-bar="3"]').first.click()
        expect(page.locator('.follow-highlight')).to_have_attribute('data-bar','3')
        page.set_viewport_size({'width':390,'height':844})
        snapshot(page,'mobile')
        page.locator('#seekSlider').press('End')
        expect(page.locator('.follow-highlight')).to_have_attribute('data-bar','79')
        page.locator('.score-note-hit[data-seek-bar="78"]').first.tap()
        expect(page.locator('.follow-highlight')).to_have_attribute('data-bar','78')
        snapshot(page,'mobile-ending')
        page.set_viewport_size({'width':1536,'height':980})
        snapshot(page,'ending')
        page.locator(".piece-options a[href='#studio']").click()
        page.get_by_role('button',name='查看谱面',exact=True).click()
        sheets=page.locator('.svg-sheet-page image')
        sheets.first.wait_for()
        report['pages']=page.evaluate(inspect, sheets.evaluate_all('(imgs)=>imgs.map(i=>i.href.baseVal)'))
        page.set_viewport_size({'width': 1536, 'height': 2050})
        page.locator('.svg-sheet-page').first.screenshot(path=opts.output/'page.png')
        page.set_viewport_size({'width': 1536, 'height': 980})
        for key in ('rows','pages'):
            check=report[key]
            assert not check['invalid'], (key,check['invalid'])
            assert check['warnings'] == 0, key
            assert check['musicText'] and any('176' in t for t in check['labels']), key
            assert any('Legato' in t for t in check['labels']), key
        assert report['pages']['heads'] > 1000
        assert report['rows']['heads'] == 2 * report['pages']['heads']
        if opts.fault:
            check_recovery(page)
        assert not report['errors'], report['errors']
    except Exception:
        page.screenshot(path=opts.output/'failure.png')
        raise
    finally:
        (opts.output/'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
        print({k:{a:b for a,b in v.items() if a!='labels'} for k,v in report.items() if isinstance(v,dict)})
        browser.close()
