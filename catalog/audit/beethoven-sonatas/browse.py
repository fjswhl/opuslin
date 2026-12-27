"""Check album and work search, legacy links and the separate full-score entries in Chrome."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import csv
import gzip
import json
import re
import sys
from playwright.sync_api import expect, sync_playwright


origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
rows = defaultdict(list)
for row in csv.DictReader((Path(__file__).parent / 'catalogue.tsv').open(), delimiter='\t'):
    rows[row['page']].append(row)
albums = {a['id']: a for a in json.load(open('catalog/works/albums.json'))}
report = dict(origin=origin, pages={}, aliases={}, indexes={})
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    page = browser.new_page(locale='zh-CN', viewport=dict(width=1320, height=900))
    page.set_default_timeout(25000)
    indexes = {}

    def remember_index(response):
        for path, pattern in [('albums.json', r'/assets/albums-[^/]+\.json$'),
                              ('index.json.gz', r'/assets/index\.json-[^/]+\.gz$')]:
            if re.search(pattern, response.url) and response.ok:
                indexes[path] = response.url

    page.on('response', remember_index)
    field = page.locator('.record-search input')
    try:
        for path in ('albums', 'works'):
            page.goto(origin + '/#' + path, wait_until='domcontentloaded')
            for pid, items in rows.items():
                first = items[0]
                slug, number = first['album'], first['work']
                artist = {'Schumann': '舒曼', 'Burgmüller': '布格缪勒'}.get(number, '贝多芬')
                term = artist + ' ' + first['catalogue']
                if path == 'albums' and number.isnumeric():
                    term = f'贝多芬 第 {number} 钢琴奏鸣曲'
                field.fill(term)
                grid = page.locator('.set-grid' if path == 'albums' else '.work-rows')
                expect(grid).to_have_attribute('data-query', term)
                card = '#set-' + slug if path == 'albums' else f'.work-row[href="#works/{pid}"]'
                expect(grid.locator(card)).to_be_visible()
                report['pages'].setdefault(pid, {})[path] = term
                if pid == '1485':
                    page.screenshot(path=out/(path+'-search.png'), animations='disabled')
            field.fill('')
        for pid, items in rows.items():
            page.goto(origin + '/#works/' + pid, wait_until='domcontentloaded')
            album = albums[items[0]['album']]
            expect(page.locator('.work-albums a[href="#albums/'+album['id']+'"]').first).to_be_visible()
            expect(page.locator('.work-play')).to_have_count(len(items))
            expect(page.locator('.work-feature .work-badge.complete')).to_be_visible()
            whole = len(album.get('whole', []))
            expect(page.get_by_role('heading', name='全曲谱本')).to_have_count(whole)
            report['pages'][pid].update(whole=whole, movements=len(items)-whole)
            if pid == '1474':
                # Keep all three movements and the independent full score in the same image.
                page.set_viewport_size(dict(width=1320, height=1180))
                page.evaluate('document.fonts.ready')
                page.screenshot(path=out/'waldstein.png', animations='disabled')
                page.set_viewport_size(dict(width=1320, height=900))
            for alias in album.get('aliases', []):
                page.goto(origin + '/#albums/' + alias, wait_until='domcontentloaded')
                expect(page.locator('.set-tracks li')).to_have_count(len(items)-whole)
                expect(page.locator('h1').filter(has_text=album['name'])).to_be_visible()
                report['aliases'][alias] = album['id']
        page.goto(origin + '/#composers/Beethoven', wait_until='domcontentloaded')
        shelf = page.locator('.composer-albums')
        expect(shelf).to_be_visible()
        more = shelf.get_by_role('button', name='更多作品集')
        for _ in range(10):
            if not more.count():
                break
            more.click()
        sonatas = {items[0]['album'] for items in rows.values() if items[0]['work'].isnumeric()}
        visible = shelf.locator('.set-card').evaluate_all("cards => cards.map(c=>c.hash.split('/')[1])")
        assert len(sonatas) == 32 and sonatas <= set(visible)
        report['composerSonatas'] = len(sonatas)
        assert set(indexes) == {'albums.json', 'index.json.gz'}
        # Chrome may have evicted large response bodies by the end of the search checks.
        for name, url in indexes.items():
            response = page.request.get(url)
            assert response.ok, url
            data = response.body()
            expected = (Path('catalog/works') / name).read_bytes()
            if name.endswith('.gz'):
                expected = gzip.decompress(expected)
                if data.startswith(b'\x1f\x8b'):
                    data = gzip.decompress(data)
            assert data == expected, name
            report['indexes'][name] = dict(url=response.url, uncompressedSha256=sha256(data).hexdigest())
        page.evaluate('document.fonts.ready')
        page.mouse.move(5, 5)
        shelf.evaluate("s => s.scrollIntoView()")
        page.screenshot(path=out/'beethoven.png', animations='disabled')
        assert len(report['pages']) == 34 and len(report['aliases']) == 2
        report['passed'] = True
        print('34 works, 34 albums, 5 complete scores and 2 aliases')
    except Exception:
        print(pid, term, page.url, flush=True)
        page.screenshot(path=out/'browse-failure.png')
        raise
    finally:
        (out/'browse.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
        browser.close()
