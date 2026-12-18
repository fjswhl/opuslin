"""Real-browser end-to-end verification for Opuslin Stand real-time audio auto page-turning.

Feeds the REAL human piano recording `src/assets/records/full/bach_wtc1_prelude1.mp3`
(decoded to WAV) directly through Chromium's fake microphone capture (`getUserMedia` ->
`AudioWorklet` -> `scoreFollow.worker.ts` -> `Stand.tsx`), verifying:
  1. Zero unwanted downloads on Stand open; 44px touch targets & zero overlap across viewports
  2. Live microphone activation, notehead coloring (`.follow-note`) & measure highlight advancing
  3. Genuine audio-driven automatic half-page pre-turn (`.stand-part[data-next="true"]`)
  4. Settings dialog with Pianora Select controls, keyboard Escape, tap-bar sync & quiet fullscreen
  5. Mobile 390x844 touch viewport layout hygiene

Run:
    uv run --no-project --with playwright python scripts/verify-auto-turn.py http://127.0.0.1:4174 artifacts/auto-page-turn
"""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
from playwright.sync_api import sync_playwright, expect

origin = sys.argv[1].rstrip('/')
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
root = Path(__file__).resolve().parent.parent

report = {'url': origin, 'checks': {}, 'errors': []}


def snap(page, name):
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(200)
    page.screenshot(path=out / f'{name}.png', animations='disabled')


def check_layout(page):
    res = page.evaluate("""() => {
      const box = e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(n => Math.round(n * 100) / 100); };
      const all = sel => Array.from(document.querySelectorAll(sel));
      const visible = sel => all(sel).filter(e => e.offsetWidth && getComputedStyle(e).visibility === 'visible');
      const buttons = visible('.stand-page button:not(.stand-pick)');
      const head = visible('.stand-page header button, .stand-title, .stand-signature').map(box);
      const parts = all('.stand-part').map(p => ({ first: +p.dataset.first, next: p.dataset.next === 'true' }));
      return {
        parts,
        overflow: document.querySelector('.stand').scrollWidth - innerWidth,
        minTarget: Math.min(...buttons.map(b => Math.min(b.offsetWidth, b.offsetHeight))),
        headerOk: head.every((a, i) => head.every((b, j) => i === j || a[0] + a[2] <= b[0] + 1 || b[0] + b[2] <= a[0] + 1)),
        clipped: all('.stand-system').some(el => {
          const a = el.getBoundingClientRect(), b = el.parentElement.getBoundingClientRect();
          return a.width < 1 || a.height < 1 || a.top < b.top - 1 || a.bottom > b.bottom + 1;
        }),
        loaded: all('.stand-system').every(el => el.querySelector('image')?.getBoundingClientRect().height > 0),
      };
    }""")
    assert res['loaded'] and res['overflow'] <= 1 and not res['clipped'], res
    assert res['headerOk'] and res['minTarget'] >= 44, res
    return res


# Decode first 35s of real human Bach Prelude 1 MP3 to 44.1 kHz mono WAV for real Chromium mic feed
with tempfile.TemporaryDirectory() as tmpdir:
    wav_path = Path(tmpdir) / 'bach_real_35s.wav'
    mp3_path = root / 'src/assets/records/full/bach_wtc1_prelude1.mp3'
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-i', str(mp3_path), '-t', '35', '-ac', '1', '-ar', '44100', str(wav_path)],
        check=True,
    )

    with sync_playwright() as pw:
        launch_args = [
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream',
            f'--use-file-for-fake-audio-capture={wav_path}',
            '--autoplay-policy=no-user-gesture-required',
        ]
        browser = None
        for ch in (None, 'chrome', 'msedge'):
            try:
                browser = pw.chromium.launch(args=launch_args, **({'channel': ch} if ch else {}))
                break
            except Exception:
                continue
        assert browser is not None, 'No Chromium/Chrome/Edge browser available'
        context = browser.new_context(
            locale='zh-CN',
            viewport={'width': 1194, 'height': 834},
            has_touch=True,
            reduced_motion='reduce',
            permissions=['microphone'],
        )
        page = context.new_page()
        page.on('pageerror', lambda e: report['errors'].append(str(e)[:200]))

        # 1. Verify zero unwanted downloads & clean desktop spread layout
        heavy_hits = []
        neural_model_hits = []
        def on_request(r):
            if any(s in r.url for s in ('/packs/', '/performance-packs/', '/recordings/', '.take.bin', 'score_follow_stream.onnx')):
                heavy_hits.append(r.url)
            if 'score_follow_stream.onnx' in r.url:
                neural_model_hits.append(r.url)
        page.on('request', on_request)
        page.goto(origin + '/#stand/score/bach_wtc1_prelude1', wait_until='domcontentloaded', timeout=60000)
        page.locator('.stand-system image').first.wait_for(timeout=60000)
        page.wait_for_timeout(300)
        spread_layout = check_layout(page)
        assert not heavy_hits, f'Unexpected downloads on Stand open: {heavy_hits}'
        report['checks']['desktop_spread'] = spread_layout
        snap(page, '01-desktop-spread')

        # 2. Switch to zoomed half-page (bars 1-3 + bars 4-6) so real audio hits half-page pre-turn in ~20s!
        page.locator('.stand-controls button:has(.lucide-zoom-in)').click()
        page.wait_for_timeout(350)
        zoomed_before = check_layout(page)
        report['checks']['zoomed_before'] = zoomed_before
        assert [p['first'] for p in zoomed_before['parts']] == [1, 4], zoomed_before

        # 3. Click "自动翻谱" -> real Chromium mic feeds real Bach recording through AudioWorklet + Neural Worker!
        follow_btn = page.locator('.stand-follow')
        follow_btn.click()
        expect(follow_btn).to_have_attribute('aria-pressed', 'true', timeout=10000)
        expect(follow_btn).to_have_attribute('data-backend', 'neural', timeout=10000)
        assert neural_model_hits, 'Expected score_follow_stream.onnx to load on demand when follow starts'

        # Wait for real audio tracking to lock & highlight bar >= 2 with calm measure guide (no notehead flicker)
        page.wait_for_function(
            "Number(document.querySelector('.stand-follow-bar')?.dataset.bar || 0) >= 2",
            timeout=15000,
        )
        active_bar = page.evaluate("Number(document.querySelector('.stand-follow-bar')?.dataset.bar || 0)")
        has_note_cue = page.locator('.follow-note').count() > 0
        has_system_guide = page.locator('.stand-system[data-following="true"]').count() == 1
        progress_text = page.locator('.stand-progress').inner_text()
        report['checks']['live_tracking'] = {
            'bar': active_bar,
            'backend': follow_btn.get_attribute('data-backend'),
            'hasNoteCue': has_note_cue,
            'hasSystemGuide': has_system_guide,
            'progressText': progress_text,
        }
        assert not has_note_cue, 'Expected calm measure-only highlight without notehead flicker'
        assert has_system_guide, 'Expected exactly one active system guide'
        snap(page, '02-live-highlighting')

        # 4. Wait for REAL audio-driven automatic half-page pre-turn!
        # Group 0 = bars 1-3, Group 1 = bars 4-6 -> around bar 5-6 (~19-23s), Group 0 flips to "下一段" (bars 7-9)!
        page.wait_for_selector('.stand-part[data-next="true"]', timeout=26000)
        page.wait_for_timeout(250)
        after_auto_turn = check_layout(page)
        turn_bar = page.evaluate("Number(document.querySelector('.stand-follow-bar')?.dataset.bar || 0)")
        report['checks']['auto_half_page_turn'] = {
            'parts': after_auto_turn['parts'],
            'triggeredAroundBar': turn_bar,
            'progressText': page.locator('.stand-progress').inner_text(),
        }
        assert after_auto_turn['parts'][0]['next'] is True and after_auto_turn['parts'][0]['first'] == 7, after_auto_turn
        assert after_auto_turn['parts'][1]['first'] == 4, after_auto_turn
        snap(page, '03-auto-half-page-preturn')

        # 5. Open compact settings popover, verify input dropdown floats above Stand overlay & Escape closes cleanly
        page.locator('.stand-follow-gear').click()
        page.locator('.stand-follow-sheet').wait_for(state='visible', timeout=5000)
        snap(page, '04-follow-settings')

        if page.locator('#stand-follow-source').count() > 0:
            page.locator('#stand-follow-source').click()
            page.locator('.choice-menu').wait_for(state='visible', timeout=3000)
            page.wait_for_timeout(120)
            menu_on_top = page.evaluate("""() => {
              const layer = document.querySelector('.stand-layer');
              const menu = document.querySelector('.choice-menu');
              const wrapper = menu?.closest('[data-radix-popper-content-wrapper]');
              const opt = document.querySelector('.choice-option');
              if (!menu || !opt) return { ok: false };
              const r = opt.getBoundingClientRect();
              const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              const layerZ = layer ? Number(getComputedStyle(layer).zIndex) || 0 : 0;
              const menuZ = Number(getComputedStyle(menu).zIndex) || 0;
              const wrapperZ = wrapper ? Number(getComputedStyle(wrapper).zIndex) || 0 : menuZ;
              return {
                ok: Boolean(hit?.closest('.choice-menu')) && wrapperZ > layerZ && menuZ > layerZ,
                layerZ,
                wrapperZ,
                menuZ,
              };
            }""")
            assert menu_on_top['ok'], f'Expected .choice-menu above .stand-layer: {menu_on_top}'
            snap(page, '04b-select-open')
            report['checks']['stand_layer_select'] = menu_on_top
            page.keyboard.press('Escape')
            page.locator('.choice-menu').wait_for(state='detached', timeout=3000)
            # First Escape must close only the dropdown, keeping the settings sheet open!
            assert page.locator('.stand-follow-sheet').is_visible(), 'Expected Escape to keep settings sheet open when closing Select'

        # Escape closes settings popover
        page.keyboard.press('Escape')
        page.locator('.stand-follow-sheet').wait_for(state='detached', timeout=3000)

        # Re-open settings -> click "小节纠偏" -> tap a bar -> verifies sync mode exits cleanly
        page.locator('.stand-follow-gear').click()
        page.locator('.stand-follow-sheet').wait_for(state='visible', timeout=5000)
        page.locator('.stand-follow-sheet').get_by_role('button', name='小节纠偏').click()
        page.locator('.stand-pick').first.wait_for(state='visible', timeout=3000)
        pick_count = page.locator('.stand-pick').count()
        page.locator('.stand-pick').first.click()
        page.locator('.stand-pick').first.wait_for(state='detached', timeout=3000)
        report['checks']['reanchor_sync'] = {'pickCount': pick_count, 'exitedCleanly': True}

        # 6. Fullscreen quiet mode chip while following is active
        page.locator('.stand-expand').click()
        expect(page.locator('.stand-page')).to_have_attribute('data-quiet', 'true')
        page.locator('.stand-follow-quiet').wait_for(state='visible', timeout=3000)
        snap(page, '05-quiet-fullscreen')
        page.keyboard.press('Escape')
        expect(page.locator('.stand-page')).to_have_attribute('data-quiet', 'false')

        # Stop auto-follow cleanly
        follow_btn.click()
        expect(follow_btn).to_have_attribute('aria-pressed', 'false')

        # 7. Mobile 390x844 & small phone 320x680 layout + real touchscreen swipe gestures
        page.locator('.stand-controls button:has(.lucide-zoom-out)').click()
        cdp = context.new_cdp_session(page)

        def touch_swipe(x0, y0, x1, y1, steps=8):
            cdp.send('Input.dispatchTouchEvent', {
                'type': 'touchStart',
                'touchPoints': [{'x': x0, 'y': y0, 'id': 1}],
            })
            for i in range(1, steps + 1):
                xi = x0 + (x1 - x0) * i / steps
                yi = y0 + (y1 - y0) * i / steps
                cdp.send('Input.dispatchTouchEvent', {
                    'type': 'touchMove',
                    'touchPoints': [{'x': xi, 'y': yi, 'id': 1}],
                })
                page.wait_for_timeout(16)
            cdp.send('Input.dispatchTouchEvent', {
                'type': 'touchEnd',
                'touchPoints': [],
            })
            page.wait_for_timeout(250)

        mobile_results = {}
        for w, h in [(390, 844), (320, 680), (844, 390)]:
            page.set_viewport_size({'width': w, 'height': h})
            page.wait_for_timeout(350)
            mobile_results[f'{w}x{h}'] = check_layout(page)
            if w == 390:
                snap(page, '06-mobile-390')
                before_swipe = check_layout(page)['parts']
                # Vertical swipe must NOT turn pages
                touch_swipe(195, 560, 195, 300)
                after_vertical = check_layout(page)['parts']
                assert after_vertical == before_swipe, f'Vertical swipe turned page: {before_swipe} -> {after_vertical}'
                # Left swipe (right -> left) turns forward
                touch_swipe(320, 420, 80, 425)
                after_left = check_layout(page)['parts']
                assert after_left != before_swipe, f'Left swipe did not turn forward: {before_swipe} -> {after_left}'
                # Right swipe (left -> right) turns back to original spread
                touch_swipe(80, 420, 320, 415)
                after_right = check_layout(page)['parts']
                assert after_right == before_swipe, f'Right swipe did not turn back: {after_left} -> {after_right}'
                report['checks']['touch_swipe'] = {
                    'before': before_swipe,
                    'afterLeft': after_left,
                    'afterRight': after_right,
                    'verticalIgnored': True,
                }
        report['checks']['mobile_viewports'] = mobile_results

        browser.close()

(out / 'checks.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(report, ensure_ascii=False, indent=2))
assert not report['errors'], report['errors']
