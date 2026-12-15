"""Run against Vite preview or the deployed URL and retain a reviewable trace.
uv run --with playwright python scripts/verify-hands.py http://127.0.0.1:4173 /tmp/hands
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from control_actions import choose_option

url = sys.argv[1].rstrip('/') + '/'
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
report = {'url': url, 'pieces': {}, 'screens': [], 'errors': []}


def ready(page, piece):
    expect(page.locator('.hands-header [role=combobox]')).to_have_attribute('data-value', piece)
    page.wait_for_function("""() => {
        const audio = document.querySelector('audio'), canvas = document.querySelector('.hands-plane canvas');
        return audio && audio.readyState >= 2 && canvas && canvas.width > 300 &&
          document.querySelector('.score-note-hit') && !document.querySelector('[role=alert]');
    }""", timeout=90000)
    page.evaluate('document.fonts.ready')


def capture(page, name):
    page.wait_for_timeout(180)
    metrics = page.evaluate("""() => {
      const keys = [...document.querySelectorAll('.hands-plane [data-hand]')];
      const clip = document.querySelector('.hands-window').getBoundingClientRect();
      return {size:[innerWidth,innerHeight], overflow:document.documentElement.scrollWidth-innerWidth,
        row:document.querySelector('[data-row]').dataset.row,
        time:document.querySelector('audio').currentTime, keys:keys.map(k=>k.dataset.pitch),
        visible:keys.every(k=>{const r=k.getBoundingClientRect();return r.left>=clip.left-2 && r.right<=clip.right+2}),
        playBottom:document.querySelector('.hands-play').getBoundingClientRect().bottom};
    }""")
    report['screens'].append({'name': name, **metrics})
    page.screenshot(path=out / (name + '.png'), full_page=True)
    assert metrics['visible'] and metrics['overflow'] <= 1, metrics
    return metrics


def playback(page, piece):
    ready(page, piece)
    audio = page.locator('audio')
    play = page.locator('.hands-play')
    play.click()
    page.wait_for_function("document.querySelector('audio').currentTime > .55")
    play.click()
    paused = audio.evaluate('a=>a.currentTime')
    page.wait_for_timeout(140)
    assert audio.evaluate('a=>a.paused && a.currentTime') == paused
    page.locator('.score-note-hit').nth(3).press('Enter')
    page.wait_for_function("() => !document.querySelector('audio').seeking")
    seek = audio.evaluate('a=>a.currentTime')
    assert seek != paused and seek > 0
    progress = page.locator('.hands-progress [role=slider], .hands-progress input')
    progress.press('End')
    page.wait_for_function("() => {const a=document.querySelector('audio');return a.currentTime>a.duration-1}")
    progress.press('Home')
    page.wait_for_function("document.querySelector('audio').currentTime < .1")
    t = {'bach': 1.6, 'elise': 2.6, 'chopin': 3.33}[piece]
    audio.evaluate('(a,t)=>a.currentTime=t', t)
    page.wait_for_selector('[data-hand]')
    shot = capture(page, piece)
    assert shot['keys']
    report['pieces'][piece] = {'pause': paused, 'noteSeek': seek, 'duration': audio.evaluate('a=>a.duration')}


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    context = browser.new_context(viewport={'width': 1280, 'height': 900}, has_touch=True)
    context.tracing.start(screenshots=True, snapshots=True)
    page = context.new_page()
    page.on('pageerror', lambda error: report['errors'].append(str(error)))
    page.set_default_timeout(45000)
    try:
        page.goto(url + '?hands=bach', wait_until='domcontentloaded')
        playback(page, 'bach')
        choose_option(page.locator('.hands-controls [role=combobox]'), '0.5')
        expect(page.locator('audio')).to_have_js_property('playbackRate', .5)
        opacity = page.locator('.hands-opacity input')
        opacity.press('Home')
        expect(page.locator('.hands-plane canvas')).to_have_css('opacity', '0')
        for _ in range(9):
            opacity.press('ArrowRight')
        expect(page.locator('.hands-plane canvas')).to_have_css('opacity', '0.45')
        page.locator('.hands-header > button').tap()
        capture(page, 'translucent')
        opacity.press('End')
        key = page.locator('[data-pitch="60"]')
        key.focus()
        page.keyboard.press('ArrowRight')
        page.keyboard.down('Space')
        expect(page.locator('[data-pitch="61"]')).to_have_attribute('data-pressed', 'true')
        page.keyboard.up('Space')
        expect(page.locator('[data-pressed]')).to_have_count(0)
        expect(page.locator('.hands-window')).to_have_attribute('data-zoom', 'false')
        for piece in ('elise', 'chopin'):
            page.locator('.hands-play').click()
            choose_option(page.locator('.hands-header [role=combobox]'), piece)
            ready(page, piece)
            expect(page.locator('audio')).to_have_js_property('paused', True)
            expect(page.locator('audio')).to_have_js_property('playbackRate', .5)
            assert page.url.endswith('?hands=' + piece)
            playback(page, piece)

        audio = page.locator('audio')
        audio.evaluate('a=>a.currentTime=a.duration-.24')
        page.locator('.hands-play').click()
        page.wait_for_function("document.querySelector('audio').ended")
        page.locator('.hands-play').tap()
        page.wait_for_function("() => {const a=document.querySelector('audio');return !a.paused&&a.currentTime<3}")
        page.locator('.hands-play').click()
        page.locator('.hands-controls > button').first.click()
        expect(audio).to_have_js_property('currentTime', 0)
        page.set_viewport_size({'width': 390, 'height': 844})
        page.reload(wait_until='domcontentloaded')
        ready(page, 'chopin')
        expect(page.locator('.hands-window')).to_have_attribute('data-zoom', 'true')
        for t in (3.33, 58.1, 172.23):
            audio.evaluate('(a,t)=>a.currentTime=t', t)
            capture(page, 'mobile-' + str(t))
        page.locator('.hands-header > button').tap()
        page.locator('[data-pitch="60"]').tap(position={'x': 3, 'y': 43})
        for width, height in ((320, 700), (844, 390)):
            page.set_viewport_size({'width': width, 'height': height})
            capture(page, 'layout-' + str(width))
        page.set_viewport_size({'width': 1280, 'height': 900})
        page.goto(url, wait_until='domcontentloaded')
        page.locator('#root > *').first.wait_for()
        assert not page.locator('.hands-study').count()
        assert not page.evaluate("performance.getEntriesByType('resource').some(e=>/\\.glb|\\/Hands[-.]/.test(e.name))")
        assert not report['errors'], report
        report['passed'] = True
    except Exception:
        page.screenshot(path=out / 'failure.png', full_page=True)
        raise
    finally:
        (out / 'report.json').write_text(json.dumps(report, indent=2))
        context.tracing.stop(path=out / 'trace.zip')
        browser.close()
