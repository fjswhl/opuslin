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
artists = dict(Mendelssohn='门德尔松', Schubert='舒伯特', Rachmaninoff='拉赫玛尼诺夫',
               Brahms='勃拉姆斯', Liszt='李斯特', Tchaikovsky='柴可夫斯基', Schumann='舒曼')
cycles = {'rachmaninoff-preludes': ('拉赫玛尼诺夫 24 首前奏曲', 24)}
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
        state = 'complete'
        expect(page.locator('.work-feature .work-badge.' + state)).to_be_visible()
        gaps = 0
        expect(page.locator('.movement .missing')).to_have_count(gaps)
        expect(page.get_by_role('heading', name='相关谱本')).to_have_count(0)
        report['pages'][pid].update(state=state, playable=len(items), gaps=gaps)
        if pid in ('2569', '5664', '2716'):
            snap(page, 'work-' + pid)
        if 'cycle' in album:
            page.goto(origin + '/#albums/' + album['id'], wait_until='domcontentloaded')
            link = page.locator('.set-actions a[href="#albums/' + album['cycle']['id'] + '"]')
            expect(link).to_be_visible()
            expect(page.locator('.set-gap')).to_have_count(gaps)
            link.press('Enter')
            slug = album['cycle']['id']
            expect(page.locator('.set-play')).to_have_count(cycles[slug][1])
            expect(page.locator('.set-gap')).to_have_count(0)
            report['preludeCount'] = page.locator('.set-play').count()
            expect(page.locator('.set-name').first).to_contain_text('升 C 小调前奏曲')
            snap(page, 'cycle-' + slug)
    verified = 0
    for composer in artists:
        page.goto(origin + '/#composers/' + composer, wait_until='domcontentloaded')
        expect(page.locator('.composer-hero h1')).to_contain_text(artists[composer])
        shelf = page.locator('.composer-albums')
        expect(shelf).to_be_visible()
        more = shelf.get_by_role('button', name='更多作品集')
        for _ in range(10):
            if not more.count():
                break
            more.click()
        wanted = {items[0]['album'] for items in rows.values() if albums[items[0]['album']]['composer'] == composer}
        visible = shelf.locator('.set-card').evaluate_all("cards => cards.map(c=>c.hash.split('/')[1])")
        assert wanted and wanted <= set(visible) and len(visible) == len(set(visible)), (composer, wanted-set(visible))
        verified += len(wanted)
    report['composerAlbums'] = verified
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
    slug = rows['2716'][0]['album']
    page.goto(origin + '/#albums/' + slug, wait_until='domcontentloaded')
    expect(page.locator('.set-play')).to_have_count(12)
    report['months'] = page.locator('.set-name strong').all_inner_texts()
    assert [s.split(' · ')[0] for s in report['months']] == [
        '一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
    page.locator('.set-play').nth(1).press('Enter')
    report['keyboard'] = []
    for button, position, month in [('', 2, 'February'), ('albumNext', 3, 'March'),
                                    ('albumNext', 4, 'April'), ('albumPrevious', 3, 'March')]:
        if button:
            page.locator('#' + button).press('Enter')
        expect(page.locator('#albumTrack')).to_have_text(f'{position:02} / 12', timeout=70000)
        expect(page.locator('.piece-album .album-link')).to_have_attribute('href', '#albums/' + slug)
        expect(page.locator('.follow-system').first).to_be_visible(timeout=70000)
        expect(page.locator('#albumNext')).to_be_enabled()
        title = page.locator('.piece-name h1').inner_text()
        assert month in title, title
        report['keyboard'].append(dict(position=position, title=title, sleeve=slug))
    page.locator('.piece-album .album-link').press('Enter')
    expect(page.locator('.set-play')).to_have_count(12)


def touch(page):
    slug = rows['2034'][0]['album']
    page.goto(origin + '/#albums/' + slug, wait_until='domcontentloaded')
    choose_language(page, 'en')
    expect(page.locator('.set-play')).to_have_count(3)
    labels = page.locator('.set-tracks .set-name')
    expect(labels.first).not_to_contain_text('Noncommercial use only')
    for i in (1, 2):
        expect(labels.nth(i)).to_contain_text('ASAP · CC BY-NC-SA 4.0 · Noncommercial use only')
    snap(page, 'mobile-d664')
    page.locator('.set-play').nth(1).tap()
    expect(page.locator('#albumTrack')).to_have_text('02 / 03', timeout=70000)
    expect(page.locator('.follow-system').first).to_be_visible(timeout=70000)
    expect(page.locator('.piece-name h1')).to_contain_text('Andante')
    expect(page.locator('.source-meta')).to_contain_text('Noncommercial use only')
    snap(page, 'mobile-andante')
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
        assert len(report['pages']) == 9 and not report['errors']
        report['passed'] = True
        print('9 work pages, 9 albums, 24 preludes, keyboard and mobile passed')
    except Exception:
        print(page.url, flush=True)
        page.screenshot(path=out / 'browse-failure.png')
        raise
    finally:
        (out / 'browse.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
        browser.close()
