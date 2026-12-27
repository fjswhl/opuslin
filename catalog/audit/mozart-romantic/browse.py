"""Verify discovery, source albums, complete queues and keyboard navigation in Chrome."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import csv
import gzip
import json
import re
import sys

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'scripts'))
from control_actions import choose_language

origin, folder = sys.argv[1:]
out = Path(folder)
out.mkdir(parents=True, exist_ok=True)
rows = defaultdict(list)
for row in csv.DictReader((Path(__file__).parent / 'catalogue.tsv').open(), delimiter='\t'):
    rows[row['page']].append(row)
albums = {a['id']: a for a in json.load(open('catalog/works/albums.json'))}
artists = dict(Mozart='莫扎特', Schubert='舒伯特', Rachmaninoff='拉赫玛尼诺夫', Brahms='勃拉姆斯', Liszt='李斯特')
cycles = {
    'mozart-sonatas': ('莫扎特 18 首钢琴奏鸣曲', 54),
    'schubert-impromptus': ('舒伯特 8 首即兴曲', 8),
    'rachmaninoff-preludes': ('拉赫玛尼诺夫 24 首前奏曲', 24),
}
report = dict(origin=origin, pages={}, indexes={}, cycles={}, errors=[])
indexes = {}


def remember_index(response):
    for path, pattern in [('albums.json', r'/assets/albums-[^/]+\.json$'),
                          ('index.json.gz', r'/assets/index\.json-[^/]+\.gz$')]:
        if re.search(pattern, response.url) and response.ok:
            indexes[path] = response.url


def snap(page, name):
    page.evaluate('document.fonts.ready')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), name
    page.screenshot(path=out / (name + '.png'), animations='disabled')


def search(page, section, term, selector):
    page.locator('.record-search input').fill(term)
    grid = page.locator('.set-grid' if section == 'albums' else '.work-rows')
    expect(grid).to_have_attribute('data-query', term)
    expect(grid.locator(selector)).to_be_visible()


def browse(page):
    for section in ('albums', 'works'):
        page.goto(origin + '/#' + section, wait_until='domcontentloaded')
        for pid, items in rows.items():
            album = albums[items[0]['album']]
            artist = artists[album['composer']]
            term = artist + ' ' + items[0]['catalogue']
            selector = '#set-' + album['id'] if section == 'albums' else f'.work-row[href="#works/{pid}"]'
            search(page, section, term, selector)
            report['pages'].setdefault(pid, {})[section] = term
            if section == 'albums' and artist == '莫扎特':
                search(page, section, term.replace('K.', 'KV '), selector)
        if section == 'albums':
            for slug, (term, count) in cycles.items():
                search(page, section, term, '#set-' + slug)
                report['cycles'][slug] = dict(term=term, tracks=count)
        page.locator('.record-search input').fill('')
    for pid, items in rows.items():
        album = albums[items[0]['album']]
        page.goto(origin + '/#works/' + pid, wait_until='domcontentloaded')
        expect(page.locator('.work-albums a[href="#albums/' + album['id'] + '"]').first).to_be_visible()
        expect(page.locator('.work-play')).to_have_count(len(items))
        state = 'partial' if pid == '5664' else 'complete'
        expect(page.locator('.work-feature .work-badge.' + state)).to_be_visible()
        gaps = 3 if pid == '5664' else 0
        expect(page.locator('.movement .missing')).to_have_count(gaps)
        expect(page.get_by_role('heading', name='相关谱本')).to_have_count(int(pid == '1846'))
        report['pages'][pid].update(state=state, playable=len(items), gaps=gaps)
        if pid in ('1846', '5664', '1836'):
            snap(page, 'work-' + pid)
        if 'cycle' in album:
            page.goto(origin + '/#albums/' + album['id'], wait_until='domcontentloaded')
            link = page.locator('.set-actions a[href="#albums/' + album['cycle']['id'] + '"]')
            expect(link).to_be_visible()
            expect(page.locator('.set-gap')).to_have_count(gaps)
            if pid == '1846':
                expect(page.get_by_role('button', name='播放主题节选')).to_be_enabled()
            if album['cycle']['order'] == 0:
                link.press('Enter')
                slug = album['cycle']['id']
                expect(page.locator('.set-play')).to_have_count(cycles[slug][1])
                expect(page.locator('.set-gap')).to_have_count(0)
                snap(page, 'cycle-' + slug)
    page.goto(origin + '/#composers/Mozart', wait_until='domcontentloaded')
    shelf = page.locator('.composer-albums')
    expect(shelf).to_be_visible()
    more = shelf.get_by_role('button', name='更多作品集')
    for _ in range(10):
        if not more.count():
            break
        more.click()
    sonatas = {items[0]['album'] for items in rows.values() if int(items[0]['work']) <= 18}
    visible = shelf.locator('.set-card').evaluate_all("cards => cards.map(c=>c.hash.split('/')[1])")
    assert len(sonatas) == 18 and sonatas <= set(visible)
    assert 'mozart-sonatas' not in visible and len(visible) == len(set(visible))
    report['composerSonatas'] = len(sonatas)
    assert set(indexes) == {'albums.json', 'index.json.gz'}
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


def skip(page):
    slug = 'schubert-impromptus'
    page.goto(origin + '/#albums/' + slug, wait_until='domcontentloaded')
    page.locator('.set-play').nth(3).press('Enter')
    report['keyboard'] = []
    for button, position, number in [('', 4, 899), ('albumNext', 5, 935), ('albumPrevious', 4, 899)]:
        if button:
            page.locator('#' + button).press('Enter')
        expect(page.locator('#albumTrack')).to_have_text(f'{position:02} / 08', timeout=70000)
        expect(page.locator('.piece-album .album-link')).to_have_attribute('href', '#albums/' + slug)
        expect(page.locator('.follow-system').first).to_be_visible(timeout=70000)
        expect(page.locator('#albumNext')).to_be_enabled()
        for selector in ('.piece-art .jacket', '.player-now .jacket'):
            expect(page.locator(selector)).to_have_attribute('data-sleeve', slug)
        title = page.locator('.piece-name h1').inner_text()
        assert str(number) in title, title
        report['keyboard'].append(dict(position=position, title=title, sleeve=slug))
    page.locator('.piece-album .album-link').press('Enter')
    expect(page.locator('.set-play')).to_have_count(8)


def touch(page):
    slug = rows['1846'][0]['album']
    page.goto(origin + '/#albums/' + slug, wait_until='domcontentloaded')
    choose_language(page, 'en')
    expect(page.get_by_role('button', name='Play theme excerpt')).to_be_visible()
    expect(page.locator('.set-tracks .set-name').first).to_contain_text('Noncommercial use only')
    snap(page, 'mobile-k331')
    page.locator('.set-actions a[href="#albums/mozart-sonatas"]').tap()
    expect(page.locator('.set-play')).to_have_count(54)
    expect(page.locator('.set-tracks .set-name').nth(30)).to_contain_text('Andante grazioso con variazioni')
    expect(page.locator('.set-tracks .set-name').nth(41)).to_contain_text('Allegro assai')
    expect(page.locator('.set-tracks .set-name').nth(44)).to_contain_text('Rondo. Allegretto (K. 494)')
    snap(page, 'mobile-mozart')
    report['englishTouch'] = True


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    report['browser'] = browser.version
    page = browser.new_page(locale='zh-CN', viewport=dict(width=1320, height=1024))
    page.set_default_timeout(25000)
    page.on('response', remember_index)
    page.on('pageerror', lambda exc: report['errors'].append(str(exc)[:200]))
    try:
        browse(page)
        skip(page)
        page.close()
        page = browser.new_page(locale='en-US', viewport=dict(width=390, height=844), has_touch=True)
        page.on('pageerror', lambda exc: report['errors'].append(str(exc)[:200]))
        touch(page)
        assert len(report['pages']) == 26 and not report['errors']
        report['passed'] = True
        print('26 work pages, 26 albums, three extended queues, keyboard and mobile passed')
    except Exception:
        print(page.url, flush=True)
        page.screenshot(path=out / 'browse-failure.png')
        raise
    finally:
        (out / 'browse.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
        browser.close()
