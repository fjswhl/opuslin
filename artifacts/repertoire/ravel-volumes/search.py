"""Verify complete scores, movement searches, old album links and favourites in real Chrome."""
import csv
import json
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

base = Path(__file__).resolve().parent
origin, mode, directory = sys.argv[1:]
out = Path(directory)
out.mkdir(parents=True, exist_ok=True)
items = list(csv.DictReader((base / 'catalogue.tsv').open(), delimiter='\t'))
alias = json.loads((base / 'aliases.json').read_text())
movements = json.loads((base / 'movements.json').read_text())
phone = mode == 'phone'
errors = []
results = dict(origin=origin, mode=mode, searches=[], legacy=[], saved=[], errors=errors)
extra = {
    '2576': [('夜之加斯帕尔', 0), ('拉威尔水妖', 1), ('拉威尔 绞刑架', 2), ('Scarbo', 3),
             ('夜之幽灵 第三乐章', 3), ('史卡博', 3), ('Le Gibet', 2)],
    '4975': [('庫普蘭之墓', 0), ('库普兰之墓 第六乐章', 6), ('Rigaudon Ravel', 4),
             ('拉威尔 福尔兰舞曲', 3), ('拉威尔 托卡塔', 6)],
    '4841': [('Ravel Sonatina', 0), ('小奏鸣曲 第二乐章', 2), ('拉威尔小奏鸣曲', 0)],
}


def new(route):
    page = browser.new_page(locale='zh-CN', has_touch=phone,
                            viewport=dict(width=390, height=844) if phone else dict(width=1340, height=900))
    page.set_default_timeout(30000)
    page.on("pageerror", lambda e: errors.append(str(e)[:150]))
    page.goto(origin + '/#' + route, wait_until='domcontentloaded')
    return page


def snapshot(page, label):
    page.wait_for_function("!document.documentElement.hasAttribute('data-motion')")
    page.evaluate("document.fonts.ready")
    page.screenshot(path=out / (label + ".png"), animations="disabled")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), label


def search(page, term):
    box = page.locator('.record-search input')
    box.wait_for(state='attached')
    if not box.is_visible():
        page.locator('.search-toggle').click()
    box.fill(term)


def activate(button):
    if phone:
        button.tap()
    else:
        button.press('Enter')


def save():
    (out / 'search.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n')


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    results['browser'] = browser.version
    page = new('library')
    try:
        for row in items:
            pid, sid = row['page'], row['score_id']
            movements_count = len(movements[sid]['movement'])
            primary = [(q, max(0, i-1)) for i, q in enumerate(alias[sid])]
            for term, number in primary + extra[pid]:
                search(page, term)
                grid = page.locator('.browse-results[aria-busy=false]')
                expect(grid).to_have_attribute("data-query", term, timeout=45000)
                target = grid.locator(f'[data-piece="{sid}"] .browse-title')
                href = '#works/' + pid + ('?part=' + str(number) if number else '')
                print(term, href, flush=True)
                expect(target).to_have_attribute('href', href, timeout=5000)
                expect(target).to_be_visible()
                match = dict(query=term, id=sid, href=href)
                if '乐章' not in term:
                    response = page.request.get(origin + '/api/catalog/scores', params={'q': term, 'limit': 64})
                    assert response.ok, (term, response.status)
                    payload = response.json()
                    assert sid in [s['id'] for s in payload['items']], term
                    match['api'] = payload['total']
                if (term, number) in primary:
                    if number == 3:
                        snapshot(page, pid + '-search')
                    activate(target)
                    buttons = page.locator('.movement > .work-play')
                    expect(buttons).to_have_count(movements_count, timeout=30000)
                    expect(page.locator('.work-music a[href="#stand/score/' + sid + '"]')).to_have_count(1)
                    for button in buttons.all():
                        size = button.bounding_box()
                        assert size and min(size['width'], size['height']) >= 43, size
                    if number:
                        chosen = page.locator('.movement.chosen')
                        expect(chosen.locator('.work-index')).to_have_text(str(number).zfill(2))
                        expect(chosen.locator('strong')).to_have_text(movements[sid]['movement'][number-1]['zh'])
                        if number == 2:
                            snapshot(page, pid + '-work')
                    else:
                        expect(page.locator('.movement.chosen')).to_have_count(0)
                    page.locator('.set-back').click()
                    expect(page.locator('.record-search input')).to_have_value(term, timeout=30000)
                    expect(target).to_have_attribute('href', href, timeout=30000)
                results['searches'].append(match)
                save()
        page.close()
        page = new('albums/' + items[0]['album'])
        for row in items:
            sid = row['score_id']
            target = page.locator('.set-tracks li').nth(int(row['track']) - 1)
            expect(target.locator('a[href="#stand/score/' + sid + '"]')).to_have_count(1, timeout=30000)
            results['legacy'].append(sid)
        page.close()
        page = new('records')
        saved = [dict(id=r['score_id'], name=r['old_title'], composer=r['artist']) for r in items]
        page.evaluate("f => localStorage.setItem('pianora.favoriteScores.v1', JSON.stringify(f))", saved)
        page.reload(wait_until='domcontentloaded')
        page.locator('.music-group .favorite').first.wait_for()
        for row in items:
            sid = row['score_id']
            search(page, row['query'].split()[-1])
            expect(page.locator('.music-group a[href="#stand/score/' + sid + '"]')).to_have_count(1)
            results['saved'].append(sid)
        assert not errors, errors
    except Exception:
        page.screenshot(path=out / 'problem.png')
        raise
    finally:
        save()
        browser.close()
