"""Play each indexed movement from a saved position and observe the first note and score clock."""
import argparse
from collections import Counter
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("origin")
cli.add_argument("output", type=Path)
cli.add_argument("cases", nargs="*", help="Optional page-number pairs such as 2576-2")
cli.add_argument("--phone", action="store_true")
args = cli.parse_args()
base = Path(__file__).resolve().parent
out = args.output
out.mkdir(exist_ok=True, parents=True)
data = json.loads((base / "movements.json").read_text())
scores = {r['id']: r for r in map(json.loads, (base / 'checks.jsonl').open())}
terms = json.loads((base / 'aliases.json').read_text())
observe = """
const post = MessagePort.prototype.postMessage;
window.firstNotes = [];
window.bars = [];
MessagePort.prototype.postMessage = function(...args) {
  if (args[0]?.type === 'noteOn' && window.firstNotes.length < 28) {
    window.firstNotes.push(args[0].midi);
  }
  return post.apply(this, args);
}
setInterval(() => {
  const bar = document.querySelector('.follow-highlight')?.dataset.bar;
  if (bar && window.firstNotes.length && window.bars.at(-1) !== bar) window.bars.push(bar);
}, 50);
"""


def check(browser, sid, suite, movement):
    score = scores[sid]
    pid, num, start = suite['page'], movement['number'], movement['startSec']
    case = f'{pid}-{num}'
    if args.cases and case not in args.cases:
        return
    errors = []
    viewport = dict(width=390, height=844) if args.phone else dict(width=1340, height=900)
    page = browser.new_page(locale='zh-CN', has_touch=args.phone, viewport=viewport)
    page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.add_init_script(observe)
    key = 'pianora.position.' + sid
    # The user can open either the linked movement or the search result's own play button.
    route = 'library' if args.phone else f'works/{pid}?part={num}'
    page.goto(args.origin + '/#' + route, wait_until='domcontentloaded')
    page.evaluate("key => localStorage.setItem(key, '85')", key)
    if args.phone:
        box = page.locator('.record-search input')
        box.wait_for(state='attached')
        if not box.is_visible():
            page.locator('.search-toggle').click()
        term = terms[sid][num + 1]
        box.fill(term)
        grid = page.locator('.browse-results[aria-busy=false]')
        expect(grid).to_have_attribute('data-query', term, timeout=35000)
        target = grid.locator(f'[data-piece="{sid}"]')
        expect(target.locator('.browse-title')).to_have_attribute('href', f'#works/{pid}?part={num}')
        target.get_by_role('button', name='播放《', exact=False).tap()
    else:
        target = page.locator('.movement.chosen')
        expect(target.locator('strong')).to_have_text(movement['zh'], timeout=35000)
        target.locator('button.work-play').press('Enter')
    expect(page.locator('#sourceDownload')).to_have_attribute('download', score['file'], timeout=120000)
    # The first chord may be rolled. The follow marker can still show the
    # previous bar during the opening rest of a later movement.
    notes = movement['initial']
    if (pid, num) == (4975, 5):
        # In Menuet the opening D and E grace notes can straddle the
        # lower G in performance. Check the entire figure through B and D.
        assert notes == [67, 74]
        notes = [67, 74, 76, 71, 74]
    page.wait_for_function(
        "([count, bar]) => firstNotes.length >= count && bars.some(n => Number(n) >= bar)",
        arg=[len(notes), movement['written'][0]], timeout=120000)
    page.wait_for_function("key => localStorage.getItem(key) !== '85'", arg=key, timeout=30000)
    actual = page.evaluate("""key => ({
        notes: firstNotes, bars, scoreTime: Number(localStorage.getItem(key)),
        playing: Number(document.querySelector('#seekSlider').value)
    })""", key)
    content = page.locator('#sourceDownload').evaluate("""async a => {
      const bytes = await (await fetch(a.href)).arrayBuffer();
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
        b => b.toString(16).padStart(2, '0')).join('');
    }""")
    result = dict(id=sid, movement=num, origin=args.origin, phone=args.phone, browser=browser.version,
                  startsAt=start, initial=movement['initial'], observed=actual, sha256=content, errors=errors)
    (out / (case + '.json')).write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n')
    print(case, round(start, 2), actual['scoreTime'], actual['bars'][:2],
          movement['initial'], actual['notes'][:8], flush=True)
    if num == 2:
        page.screenshot(path=out / (case + '.png'), animations='disabled')
    page.close()
    assert content == score['sha256'] and not errors, result
    first_bar = next(int(b) for b in actual['bars'] if int(b) >= movement['written'][0])
    assert first_bar <= movement['written'][0] + 1, result
    assert start - 0.5 <= actual['scoreTime'] <= start + 8, result
    assert Counter(notes) == Counter(actual['notes'][:len(notes)]), result


with sync_playwright() as pw:
    chrome = pw.chromium.launch(channel='chrome')
    for sid, suite in data.items():
        for movement in suite['movement']:
            check(chrome, sid, suite, movement)
    chrome.close()
