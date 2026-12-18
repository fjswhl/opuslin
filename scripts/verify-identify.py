"""Real-browser end-to-end verification for Opuslin On-Device Continuous Classical Piano Identification ("连续听音识曲").

Feeds TWO REAL human piano recordings back-to-back in a single continuous microphone stream
(`Mozart K.545 9.5s -> 2.2s pause -> Bach WTC Prelude 1 11.5s`) directly through Chromium's
`getUserMedia` -> `AudioWorklet` -> `scoreIdentify.worker.ts` -> `OpuslinStreamCRNN` WASM +
`score_id_index.bin` (3,118 scores) -> `IdentifyPanel.tsx`, verifying:
  1. Direct navigation from Discover search-bar Mic button -> `#identify`
  2. Live piano-ear mini-keyboard lights up in real time while listening
  3. Locks Song #1 (Mozart K.545) while keeping the Concert Listening Desk & live piano keyboard active (`aria-pressed="true"`)
  4. Automatically transitions WITHOUT ANY CLICK to Song #2 (Bach WTC Prelude No. 1) and records both in "最近识别"
  5. Clicking "在谱架打开" jumps directly to Stand with the matched piece engraved
  6. Desktop 1366/1280 (zh-CN + en) and mobile 390x844 / 320x680 layout hygiene (0 overflow, >=44px targets)

Run:
    uv run --no-project --with playwright python scripts/verify-identify.py http://127.0.0.1:4174 artifacts/score-identify
"""

import json
import subprocess
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

origin = sys.argv[1].rstrip('/')
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
root = Path(__file__).resolve().parent.parent

report = {'url': origin, 'checks': {}, 'errors': []}


def snap(page, name):
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(180)
    page.screenshot(path=out / f'{name}.png', animations='disabled')


def check_header(page):
    res = page.evaluate("""() => {
      const h = document.querySelector('.record-header');
      const navLinks = [...document.querySelectorAll('.record-header nav > a')].filter(a => a.offsetParent !== null);
      const wrapped = navLinks.filter(a => a.getBoundingClientRect().height > 44).map(a => a.textContent?.trim());
      const overflow = document.documentElement.scrollWidth - innerWidth;
      const headerHeight = h ? Math.round(h.getBoundingClientRect().height) : 0;
      return { overflow, headerHeight, visibleLinks: navLinks.length, wrapped };
    }""")
    assert res['overflow'] <= 1, res
    assert len(res['wrapped']) == 0, res
    return res


def check_layout(page):
    res = page.evaluate("""() => {
      const overflow = document.documentElement.scrollWidth - innerWidth;
      const orb = document.querySelector('.id-orb-btn');
      const rect = orb ? orb.getBoundingClientRect() : null;
      return {
        overflow,
        orbSize: rect ? Math.round(Math.min(rect.width, rect.height)) : 0,
      };
    }""")
    assert res['overflow'] <= 1, res
    assert res['orbSize'] >= 44, res
    return res


def read_hero(page):
    return page.evaluate("""() => ({
      title: document.querySelector('.id-dock-primary.is-entering .id-hero-title')?.textContent?.trim() || '',
      orig: document.querySelector('.id-dock-primary.is-entering .id-hero-orig')?.textContent?.trim() || '',
      meta: document.querySelector('.id-dock-primary.is-entering .id-meta-line')?.textContent?.trim() || '',
      stamp: document.querySelector('.id-dock-primary.is-entering .id-stamp')?.textContent?.trim() || '',
      hasJacket: Boolean(document.querySelector('.id-col-art .jacket')),
      stillListening: document.querySelector('.id-orb-btn')?.getAttribute('aria-pressed') === 'true',
      pianoVisible: Boolean(document.querySelector('.id-piano-svg')),
      staffNotes: document.querySelectorAll('.id-staff-svg ellipse').length,
      altCount: document.querySelectorAll('.id-alt-row').length,
      historyCount: document.querySelectorAll('.id-history-card').length,
      col1H: Math.round(document.querySelector('.id-col-art')?.getBoundingClientRect().height || 0),
      col2H: Math.round(document.querySelector('.id-col-main')?.getBoundingClientRect().height || 0),
      col3H: Math.round(document.querySelector('.id-col-alts')?.getBoundingClientRect().height || 0),
    })""")


with tempfile.TemporaryDirectory() as tmpdir:
    wav_path = Path(tmpdir) / 'continuous_2songs.wav'
    k545_mp3 = root / 'src/assets/records/full/mozart_sonata_k545_1.mp3'
    bach_mp3 = root / 'src/assets/records/full/bach_wtc1_prelude1.mp3'
    # Build continuous stream: Mozart K.545 (9.5s) -> 2.3s silence -> Bach WTC Prelude 1 (12s)
    subprocess.run(
        [
            'ffmpeg', '-v', 'error', '-y',
            '-t', '9.5', '-i', str(k545_mp3),
            '-f', 'lavfi', '-t', '2.3', '-i', 'anullsrc=r=44100:cl=mono',
            '-t', '12.0', '-i', str(bach_mp3),
            '-filter_complex',
            '[0:a]aformat=sample_rates=44100:channel_layouts=mono[a0];'
            '[1:a]aformat=sample_rates=44100:channel_layouts=mono[a1];'
            '[2:a]aformat=sample_rates=44100:channel_layouts=mono[a2];'
            '[a0][a1][a2]concat=n=3:v=0:a=1[out]',
            '-map', '[out]', '-ac', '1', '-ar', '44100', str(wav_path),
        ],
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
        for ch in ('chrome', 'msedge', None):
            try:
                browser = pw.chromium.launch(args=launch_args, **({'channel': ch} if ch else {}))
                break
            except Exception:
                continue
        assert browser is not None, 'No Chromium/Chrome/Edge browser available'

        ctx = browser.new_context(
            locale='zh-CN',
            viewport={'width': 1366, 'height': 768},
            reduced_motion='reduce',
            permissions=['microphone'],
        )
        page = ctx.new_page()
        page.on('pageerror', lambda e: report['errors'].append(str(e)[:200]))

        # 1. Start from Discover -> check header -> click Mic -> #identify
        page.goto(origin + '/#library', wait_until='domcontentloaded', timeout=60000)
        page.locator('.record-header .search-identify').wait_for(state='visible', timeout=30000)
        report['checks']['header_1366_zh'] = check_header(page)
        page.set_viewport_size({'width': 1280, 'height': 768})
        page.wait_for_timeout(120)
        report['checks']['header_1280_zh'] = check_header(page)
        page.set_viewport_size({'width': 1366, 'height': 768})
        page.wait_for_timeout(120)

        page.locator('.record-header .search-identify').click()
        page.locator('.id-orb-btn').wait_for(state='visible', timeout=30000)
        report['checks']['desktop_idle'] = check_layout(page)
        snap(page, '01-identify-idle')

        # 2. Tap seal button ONCE -> verify live piano keyboard & staff notes bloom -> locks Song #1 (Mozart K.545) while staying live!
        page.locator('.id-orb-btn').click()
        page.locator('.id-piano-bar[data-listening="true"] .is-hit').first.wait_for(state='visible', timeout=20000)
        page.wait_for_timeout(120)
        report['checks']['live_listening'] = page.evaluate("""() => ({
          litKeys: document.querySelectorAll('.id-piano-svg .is-hit').length,
          stats: document.querySelector('.id-live-stats')?.textContent?.trim() || '',
        })""")
        snap(page, '02-identify-listening')

        page.locator('.id-hero-card[data-locked="true"]').wait_for(state='visible', timeout=20000)
        page.wait_for_timeout(180)
        song1 = read_hero(page)
        report['checks']['song1_k545'] = song1
        assert '545' in (song1['title'] + ' ' + song1['orig']), song1
        assert song1['stillListening'], f'Expected continuous listening to stay active: {song1}'
        assert song1['pianoVisible'] and song1['hasJacket'], song1
        snap(page, '03-identify-continuous-song1')

        # 3. WITHOUT CLICKING ANYTHING, wait for continuous switch to Song #2 (Bach WTC Prelude No. 1)!
        page.wait_for_function(
            """() => {
              const t = (document.querySelector('.id-dock-primary.is-entering .id-hero-title')?.textContent || '') + ' ' +
                        (document.querySelector('.id-dock-primary.is-entering .id-hero-orig')?.textContent || '');
              return /846|前奏曲|Prelude/i.test(t) &&
                     document.querySelector('.id-hero-card')?.getAttribute('data-locked') === 'true';
            }""",
            timeout=25000,
        )
        page.wait_for_timeout(420)
        song2 = read_hero(page)
        report['checks']['song2_bach_auto_switch'] = song2
        assert song2['stillListening'], song2
        assert song2['historyCount'] >= 2, song2
        snap(page, '04-identify-continuous-song2')

        # 4. Click "在谱架打开" -> jumps directly to Stand with Bach WTC Prelude 1 engraved!
        page.locator('.id-hero-card').get_by_role('button', name='在谱架打开').click()
        page.locator('.stand-system image').first.wait_for(timeout=60000)
        page.wait_for_timeout(250)
        stand_hash = page.evaluate('location.hash')
        report['checks']['opened_stand'] = {'hash': stand_hash}
        assert stand_hash.startswith('#stand/score/'), stand_hash
        snap(page, '05-opened-in-stand')

        # 5. Return to #identify and verify English header + mobile viewports (390x844, 320x680)
        page.goto(origin + '/#identify', wait_until='domcontentloaded', timeout=60000)
        page.locator('.id-orb-btn').wait_for(state='visible', timeout=30000)
        page.locator('.locale-select').click()
        page.get_by_role('option', name='English').click()
        page.wait_for_timeout(180)
        report['checks']['header_1366_en'] = check_header(page)
        page.set_viewport_size({'width': 1280, 'height': 768})
        page.wait_for_timeout(120)
        report['checks']['header_1280_en'] = check_header(page)
        page.locator('.locale-select').click()
        page.get_by_role('option', name='中文').click()
        page.wait_for_timeout(120)

        mobile = {}
        for w, h in [(390, 844), (320, 680)]:
            page.set_viewport_size({'width': w, 'height': h})
            page.wait_for_timeout(220)
            mobile[f'{w}x{h}'] = check_layout(page)
            snap(page, f'06-identify-mobile-{w}')
        report['checks']['mobile_viewports'] = mobile

        browser.close()

(out / 'checks.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(report, ensure_ascii=False, indent=2))
assert not report['errors'], report['errors']
